import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  isSupabaseServerConfigured,
  createServerClient,
  getSupabaseConfigDiagnostics,
} from "@/lib/supabase/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";

const ALLOWED_FOLDERS = [
  "products",
  "banners",
  "bottles",
  "bundles",
  "testers",
  "receipts",
  "categories",
  "brands",
  "genders",
  "notes",
  "seasons",
  "sections",
];

// SVG intentionally disallowed to prevent stored XSS attacks
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_RECEIPT_SIZE = 5 * 1024 * 1024; // 5MB

function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: ".png" };
  }
  // GIF: 47 49 46 38
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return { mime: "image/gif", ext: ".gif" };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }
  // AVIF: ....ftypavif / ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return { mime: "image/avif", ext: ".avif" };
    }
  }
  return null;
}

function getBucketForFolder(folder: string): string {
  if (folder === "banners") return "banners";
  if (folder === "receipts") return "receipts";
  return "products";
}

function isServerlessReadOnly(): boolean {
  return Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

async function processSingleFile(
  file: File,
  index: number,
  targetFolder: string
): Promise<{ url: string; filename: string; storage: string; path: string; bucket?: string }> {
  const declaredMime = (file.type || "").toLowerCase();
  const maxBytes = targetFolder === "receipts" ? MAX_RECEIPT_SIZE : MAX_FILE_SIZE;

  if (file.size === 0) {
    throw new Error(`File "${file.name}" is empty.`);
  }
  if (file.size > maxBytes) {
    throw new Error(
      `File "${file.name}" exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))}MB.`
    );
  }
  if (declaredMime && !ALLOWED_MIME_TYPES.has(declaredMime)) {
    throw new Error(
      `Invalid file type "${declaredMime}". Only JPG, PNG, WebP, GIF, and AVIF images are allowed (SVG is blocked for security).`
    );
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Verify real file signature (magic bytes) to prevent spoofed extensions
  const detected = detectImageType(buffer);
  if (!detected) {
    throw new Error(
      `File "${file.name}" is not a valid JPG, PNG, WebP, GIF, or AVIF image.`
    );
  }

  const rawBase = path.basename(file.name, path.extname(file.name));
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 50) || "image";
  const timestamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 7);
  const filename = `${timestamp}_${index}_${rand}_${cleanBase}${detected.ext}`;

  const supabaseReady = isSupabaseServerConfigured();
  const serverless = isServerlessReadOnly();

  // 1. SUPABASE PERSISTENT CLOUD STORAGE (Primary in production & when configured)
  if (supabaseReady) {
    const supabase = createServerClient();
    const bucket = getBucketForFolder(targetFolder);
    const storagePath =
      targetFolder === "products" || targetFolder === "banners" || targetFolder === "receipts"
        ? filename
        : `${targetFolder}/${filename}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: detected.mime,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadError || !uploadData) {
      const msg = uploadError?.message || "Unknown Supabase Storage error";
      throw new Error(
        `Persistent cloud storage upload failed (bucket "${bucket}"): ${msg}. Verify that the "${bucket}" bucket exists, is public (for products/banners), and SUPABASE_SERVICE_ROLE_KEY is configured.`
      );
    }

    if (bucket === "receipts") {
      const { data: signedData, error: signedErr } = await supabase.storage
        .from(bucket)
        .createSignedUrl(uploadData.path || storagePath, 60 * 60 * 24 * 7);
      if (signedErr || !signedData?.signedUrl) {
        throw new Error(`Receipt uploaded but failed to create secure link: ${signedErr?.message}`);
      }
      return {
        url: signedData.signedUrl,
        filename,
        storage: "supabase",
        path: uploadData.path || storagePath,
        bucket,
      };
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(uploadData.path || storagePath);

    if (!publicUrlData?.publicUrl) {
      throw new Error(`Supabase upload succeeded but public URL could not be generated for bucket "${bucket}".`);
    }

    return {
      url: publicUrlData.publicUrl,
      filename,
      storage: "supabase",
      path: uploadData.path || storagePath,
      bucket,
    };
  }

  // 2. On serverless hosts (Vercel/Netlify), refuse silent ephemeral/base64 fallback
  if (serverless) {
    const diag = getSupabaseConfigDiagnostics();
    throw new Error(
      `Image upload requires persistent Supabase Storage on Vercel. ${diag.reason || "Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables."}`
    );
  }

  // 3. LOCAL DEVELOPMENT ONLY: Persist to public/images/{targetFolder}
  const uploadDir = path.join(process.cwd(), "public", "images", targetFolder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const filePath = path.join(uploadDir, filename);
  fs.writeFileSync(filePath, buffer);

  return {
    url: `/images/${targetFolder}/${filename}`,
    filename,
    storage: "local",
    path: `${targetFolder}/${filename}`,
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const rawFolder = ((formData.get("folder") as string) || "products").toLowerCase().trim();
    const folder = ALLOWED_FOLDERS.includes(rawFolder) ? rawFolder : "products";

    // Store asset folders require Administrator authentication; customer payment receipts allowed with strict validation
    if (folder !== "receipts") {
      const auth = await requireAdminFromRequest(request);
      if (!auth.authorized) {
        return NextResponse.json(
          { success: false, error: auth.error || "Unauthorized" },
          { status: auth.status || 401 }
        );
      }
    }

    const allFiles: File[] = [];
    const filesList = formData.getAll("files") as File[];
    const singleFile = formData.get("file") as File | null;

    if (filesList && filesList.length > 0) {
      for (const f of filesList) {
        if (f && typeof f === "object" && f.name) allFiles.push(f);
      }
    }
    if (singleFile && typeof singleFile === "object" && singleFile.name && allFiles.length === 0) {
      allFiles.push(singleFile);
    }

    if (allFiles.length === 0) {
      return NextResponse.json(
        { success: false, error: "No image file provided in upload request." },
        { status: 400 }
      );
    }

    if (allFiles.length > 10) {
      return NextResponse.json(
        { success: false, error: "Maximum 10 images can be uploaded at once." },
        { status: 400 }
      );
    }

    const results = [];
    for (let i = 0; i < allFiles.length; i++) {
      const res = await processSingleFile(allFiles[i], i, folder);
      results.push(res);
    }

    return NextResponse.json({
      success: true,
      url: results[0]?.url,
      urls: results.map((r) => r.url),
      files: results,
      storage: results[0]?.storage,
      count: results.length,
    });
  } catch (err: any) {
    console.error("POST /api/upload error:", err);
    const status = err?.message?.includes("requires persistent Supabase Storage") ? 503 : 400;
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to upload image." },
      { status }
    );
  }
}

// DELETE /api/upload - Safely remove an uploaded image from Supabase Storage or local disk (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error || "Unauthorized" },
        { status: auth.status || 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { searchParams } = new URL(request.url);
    const imageUrl = String(body.url || searchParams.get("url") || "").trim();

    if (!imageUrl) {
      return NextResponse.json(
        { success: false, error: "Image URL is required for deletion." },
        { status: 400 }
      );
    }

    // 1. Supabase Storage URL deletion
    if (isSupabaseServerConfigured() && imageUrl.includes("/storage/v1/object/")) {
      const match = imageUrl.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(\?|$)/);
      if (match) {
        const bucket = match[1];
        const storagePath = decodeURIComponent(match[2]);
        if (!["products", "banners", "receipts"].includes(bucket)) {
          return NextResponse.json({ success: false, error: "Invalid storage bucket." }, { status: 400 });
        }
        const supabase = createServerClient();
        const { error } = await supabase.storage.from(bucket).remove([storagePath]);
        if (error) {
          return NextResponse.json(
            { success: false, error: `Failed to remove image from storage: ${error.message}` },
            { status: 500 }
          );
        }
        await recordAdminAuditLog({
          actorEmail: auth.email,
          action: "DELETE_IMAGE",
          entityType: "storage",
          entityId: `${bucket}/${storagePath}`,
          summary: `Deleted image from Supabase bucket "${bucket}"`,
        });
        return NextResponse.json({ success: true, deleted: true, storage: "supabase" });
      }
    }

    // 2. Local image deletion (strictly confined to public/images/)
    if (imageUrl.startsWith("/images/")) {
      const rel = imageUrl.replace(/^\/images\//, "");
      const safeSegments = rel
        .split("/")
        .filter(Boolean)
        .map((s) => path.basename(decodeURIComponent(s)));
      if (safeSegments.length === 0) {
        return NextResponse.json({ success: false, error: "Invalid image path." }, { status: 400 });
      }
      const rootImagesDir = path.resolve(process.cwd(), "public", "images");
      const targetPath = path.resolve(rootImagesDir, ...safeSegments);
      if (!targetPath.startsWith(rootImagesDir + path.sep)) {
        return NextResponse.json({ success: false, error: "Invalid image path." }, { status: 400 });
      }
      if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
        fs.unlinkSync(targetPath);
        await recordAdminAuditLog({
          actorEmail: auth.email,
          action: "DELETE_IMAGE",
          entityType: "storage",
          entityId: rel,
          summary: `Deleted local image "/images/${rel}"`,
        });
        return NextResponse.json({ success: true, deleted: true, storage: "local" });
      }
      return NextResponse.json({ success: true, deleted: false, message: "File not found on disk." });
    }

    return NextResponse.json({
      success: true,
      deleted: false,
      message: "External URL removed from reference only.",
    });
  } catch (err: any) {
    console.error("DELETE /api/upload error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete image." },
      { status: 500 }
    );
  }
}
