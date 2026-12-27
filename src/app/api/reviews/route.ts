import { NextRequest, NextResponse } from "next/server";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import { Review } from "@/types";
import { getAllReviews, saveProductReview } from "@/lib/store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const REVIEWS_FILE = path.join(process.cwd(), "data", "reviews.json");

function readLocalReviews(): Review[] {
  try {
    if (fs.existsSync(REVIEWS_FILE)) {
      return JSON.parse(fs.readFileSync(REVIEWS_FILE, "utf-8"));
    }
  } catch (e) {}
  return getAllReviews();
}

function writeLocalReviews(reviews: Review[]): void {
  try {
    const dir = path.dirname(REVIEWS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2), "utf-8");
  } catch (e) {}
}

// GET /api/reviews?productId=...&all=true
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    const showAll = searchParams.get("all") === "true"; // For admin dashboard

    if (showAll) {
      const auth = await requireAdminFromRequest(request);
      if (!auth.authorized) {
        return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
      }
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      let query = supabase.from("reviews").select("*").order("created_at", { ascending: false });

      if (productId) {
        query = query.eq("product_id", productId);
      }
      if (!showAll) {
        query = query.eq("is_approved", true);
      }

      const { data, error } = await query;
      if (!error && data) {
        const reviews: Review[] = data.map((row: any) => ({
          id: row.id,
          productId: row.product_id,
          authorName: row.author_name,
          authorEmail: row.author_email,
          authorCity: row.author_city,
          rating: Number(row.rating),
          title: row.title,
          comment: row.comment,
          createdAt: row.created_at,
          isVerifiedPurchase: Boolean(row.is_verified_purchase),
          isApproved: Boolean(row.is_approved ?? true),
        }));

        return NextResponse.json({ success: true, reviews, source: "supabase" });
      }
    }

    let localReviews = readLocalReviews();
    if (productId) {
      localReviews = localReviews.filter((r) => r.productId === productId);
    }
    if (!showAll) {
      localReviews = localReviews.filter((r) => r.isApproved !== false);
    }
    return NextResponse.json({ success: true, reviews: localReviews });
  } catch (err: any) {
    console.error("GET /api/reviews error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/reviews
export async function POST(request: NextRequest) {
  try {
    const reviewData: Review = await request.json();

    if (!reviewData || !reviewData.productId || !reviewData.authorName || !reviewData.rating || !reviewData.comment) {
      return NextResponse.json({ error: "Missing required review fields" }, { status: 400 });
    }

    const newRev: Review = {
      ...reviewData,
      id: reviewData.id || `rev-${Date.now()}`,
      createdAt: new Date().toISOString(),
      isApproved: reviewData.isApproved ?? true,
      isVerifiedPurchase: reviewData.isVerifiedPurchase ?? true,
    };

    const current = readLocalReviews();
    writeLocalReviews([newRev, ...current]);

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      await supabase.from("reviews").insert({
        product_id: newRev.productId,
        author_name: newRev.authorName,
        author_email: newRev.authorEmail || null,
        author_city: newRev.authorCity || null,
        rating: newRev.rating,
        title: newRev.title || null,
        comment: newRev.comment,
        is_verified_purchase: newRev.isVerifiedPurchase,
        is_approved: newRev.isApproved,
      });
    }

    return NextResponse.json({ success: true, review: newRev });
  } catch (err: any) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: err?.message || "Failed to submit review" }, { status: 500 });
  }
}

// PATCH /api/reviews (Approve / Reject review - Admin only)
export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { reviewId, isApproved } = await request.json();
    if (!reviewId) {
      return NextResponse.json({ error: "reviewId is required" }, { status: 400 });
    }

    const current = readLocalReviews();
    const idx = current.findIndex((r) => r.id === reviewId);
    if (idx >= 0) {
      current[idx].isApproved = Boolean(isApproved);
      writeLocalReviews(current);
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      await supabase.from("reviews").update({ is_approved: Boolean(isApproved) }).eq("id", reviewId);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: isApproved ? "APPROVE_REVIEW" : "HIDE_REVIEW",
      entityType: "review",
      entityId: reviewId,
      summary: `${isApproved ? "Approved" : "Hidden"} review ${reviewId}`,
    });

    return NextResponse.json({ success: true, reviews: current });
  } catch (err: any) {
    console.error("PATCH /api/reviews error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}

// DELETE /api/reviews?id=... (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Review id is required" }, { status: 400 });

    const current = readLocalReviews();
    const filtered = current.filter((r) => r.id !== id);
    writeLocalReviews(filtered);

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      await supabase.from("reviews").delete().eq("id", id);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "DELETE_REVIEW",
      entityType: "review",
      entityId: id,
      summary: `Deleted review ${id}`,
    });

    return NextResponse.json({ success: true, reviews: filtered });
  } catch (err: any) {
    console.error("DELETE /api/reviews error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
