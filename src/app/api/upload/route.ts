import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import { requireAdminFromRequest } from "@/lib/auth-server";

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

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/jpg",
];

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

async function processSingleFile(
  file: File,
  index: number = 0,
  targetFolder: string = "products"
): Promise<{ url: string; filename: string; storage: string }> {
  const mimeType = file.type || "image/jpeg";

  if (!ALLOWED_MIME_TYPES.includes(mimeType) && !mimeType.startsWith("image/")) {
    throw new Error(`Invalid file type: ${mimeType}. Please upload JPG, PNG, or WEBP images.`);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File "${file.name}" exceeds the maximum allowed size of 15MB.`);
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Clean filename sanitization with single extension
  const rawExt = path.extname(file.name) || (mimeType.includes("png") ? ".png" : mimeType.includes("webp") ? ".webp" : ".jpg");
  const ext = rawExt.toLowerCase();
  const rawBase = path.basename(file.name, rawExt);
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
  const timestamp = Date.now();
  const filename = `${timestamp}_${index}_${cleanBase}${ext}`;

  // 1. PRODUCTION MODE: Supabase Cloud Storage (Bucket: 'products' or 'banners')
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const bucket = targetFolder === "banners" ? "banners" : "products";
      const storagePath =
        targetFolder === "products" || targetFolder === "banners"
          ? filename
          : `${targetFolder}/${filename}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(storagePath, buffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (!uploadError && uploadData) {
        const { data: publicUrlData } = supabase.storage
          .from(bucket)
          .getPublicUrl(uploadData.path || storagePath);

        if (publicUrlData?.publicUrl) {
          return {
            url: publicUrlData.publicUrl,
            filename,
            storage: "supabase",
          };
        }
      } else {
        console.warn("Supabase storage upload error, falling back:", uploadError?.message);
      }
    } catch (storageErr) {
      console.warn("Supabase storage error:", storageErr);
    }
  }

  // 2. LOCAL DEV: Write to public/images/{targetFolder} on disk
  try {
    const uploadDir = path.join(process.cwd(), "public", "images", targetFolder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/images/${targetFolder}/${filename}`;
    return {
      url: publicUrl,
      filename,
      storage: "local",
    };
  } catch (fsErr: any) {
    // 3. SERVERLESS FALLBACK: Data URL for read-only lambdas
    console.warn("Filesystem read-only or error, using DataURL fallback:", fsErr?.message);
    const base64Data = buffer.toString("base64");
    const dataUrl = `data:${mimeType};base64,${base64Data}`;

    return {
      url: dataUrl,
      filename,
      storage: "data-url",
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const rawFolder = (formData.get("folder") as string) || "products";
    const folder = ALLOWED_FOLDERS.includes(rawFolder) ? rawFolder : "products";

    // Store asset folders require Administrator privileges; customer receipts remain allowed
    if (folder !== "receipts") {
      const auth = requireAdminFromRequest(request);
      if (!auth.authorized) {
        return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
      }
    }

    // Collect all files from "files" and "file" fields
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
      return NextResponse.json({ error: "No image file provided in upload request." }, { status: 400 });
    }

    const results = [];
    for (let i = 0; i < allFiles.length; i++) {
      const file = allFiles[i];
      const res = await processSingleFile(file, i, folder);
      results.push(res);
    }

    return NextResponse.json({
      success: true,
      url: results[0]?.url,
      urls: results.map((r) => r.url),
      files: results,
      count: results.length,
    });
  } catch (err: any) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: err?.message || "Failed to upload image" }, { status: 500 });
  }
}
