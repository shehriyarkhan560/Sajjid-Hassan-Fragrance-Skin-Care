import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import {
  getHierarchicalCategories,
  getCategoryAndSubcategoryProductCounts,
  saveMainCategory,
  deleteMainCategory,
  saveSubcategory,
  deleteSubcategory,
  saveProductType,
  deleteProductType,
} from "@/lib/category-store";

// GET /api/categories - Fetch all categories with full hierarchy and product counts
export async function GET() {
  try {
    const categories = getHierarchicalCategories();
    const { categoryCounts, subcategoryCounts } = getCategoryAndSubcategoryProductCounts();

    // Attach computed live item counts to each category and subcategory, sorted by displayOrder
    const enriched = [...categories]
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((cat) => {
        const mappedSubcategories = (cat.subcategories || [])
          .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
          .map((sub) => ({
            ...sub,
            itemCount: subcategoryCounts[sub.name] || subcategoryCounts[sub.slug] || 0,
          }));
        const directCount = categoryCounts[cat.slug] ?? categoryCounts[cat.name] ?? 0;
        const subAggregate = mappedSubcategories.reduce((sum, sub) => {
          if (sub.slug === cat.slug || sub.name === cat.name) return sum;
          return sum + (categoryCounts[sub.slug] ?? categoryCounts[sub.name] ?? 0);
        }, 0);
        return {
          ...cat,
          itemCount: directCount + subAggregate,
          subcategories: mappedSubcategories,
        };
      });

    return NextResponse.json({
      success: true,
      categories: enriched,
    });
  } catch (err: any) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Failed to fetch categories" }, { status: 500 });
  }
}

// POST /api/categories - Create or update main category, subcategory, or product type
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const body = await request.json();
    const { level, categoryData, parentId, subcategoryId } = body;

    if (level === "subcategory") {
      if (!parentId) {
        return NextResponse.json({ success: false, error: "Parent category ID is required." }, { status: 400 });
      }
      const res = saveSubcategory(parentId, categoryData);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, subcategory: res.subcategory });
    }

    if (level === "productType") {
      if (!parentId || !subcategoryId) {
        return NextResponse.json(
          { success: false, error: "Parent category ID and Subcategory ID are required." },
          { status: 400 }
        );
      }
      const res = saveProductType(parentId, subcategoryId, categoryData);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, productType: res.productType });
    }

    // Default: Main Category
    const saved = saveMainCategory(categoryData || body);
    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "SAVE_CATEGORY",
      entityType: "category",
      entityId: saved.id,
      summary: `Saved main category "${saved.name}"`,
    });
    return NextResponse.json({ success: true, category: saved });
  } catch (err: any) {
    console.error("POST /api/categories error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Failed to save category" }, { status: 500 });
  }
}

// DELETE /api/categories - Safe deletion with dependency check
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const level = searchParams.get("level") || "category";
    const categoryId = searchParams.get("id");
    const parentId = searchParams.get("parentId");
    const subcategoryId = searchParams.get("subcategoryId");

    if (!categoryId) {
      return NextResponse.json({ success: false, error: "Category ID is required" }, { status: 400 });
    }

    if (level === "subcategory") {
      if (!parentId) {
        return NextResponse.json({ success: false, error: "Parent category ID is required" }, { status: 400 });
      }
      const res = deleteSubcategory(parentId, categoryId);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    if (level === "productType") {
      if (!parentId || !subcategoryId) {
        return NextResponse.json({ success: false, error: "Parent ID and Subcategory ID required" }, { status: 400 });
      }
      const res = deleteProductType(parentId, subcategoryId, categoryId);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    // Main Category deletion
    const res = deleteMainCategory(categoryId);
    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }
    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "DELETE_CATEGORY",
      entityType: "category",
      entityId: categoryId,
      summary: `Deleted main category ${categoryId}`,
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/categories error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Failed to delete category" }, { status: 500 });
  }
}
