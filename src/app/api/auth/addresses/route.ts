import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionToken,
  getUserSavedAddresses,
  saveUserAddress,
  updateUserAddress,
  deleteUserAddress,
} from "@/lib/auth-server";

function getAuthenticatedUserId(request: NextRequest): string | null {
  const cookieToken = request.cookies.get("sh_auth_token")?.value;
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  const token = cookieToken || headerToken;
  if (!token) return null;
  const session = verifySessionToken(token);
  return session?.userId || null;
}

export async function GET(request: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const addresses = getUserSavedAddresses(userId);
    return NextResponse.json({ success: true, addresses });
  } catch (err: any) {
    console.error("GET /api/auth/addresses error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { recipientName, phone, addressLine, city, isDefault } = body;

    if (!recipientName || !phone || !addressLine || !city) {
      return NextResponse.json(
        { success: false, error: "Recipient name, phone, address, and city are all required." },
        { status: 400 }
      );
    }

    const saved = saveUserAddress(userId, {
      recipientName,
      phone,
      addressLine,
      city,
      isDefault: Boolean(isDefault),
    });

    return NextResponse.json({ success: true, address: saved });
  } catch (err: any) {
    console.error("POST /api/auth/addresses error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, recipientName, phone, addressLine, city, isDefault } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Address ID is required." }, { status: 400 });
    }

    const updated = updateUserAddress(userId, id, {
      ...(recipientName && { recipientName }),
      ...(phone && { phone }),
      ...(addressLine && { addressLine }),
      ...(city && { city }),
      ...(isDefault !== undefined && { isDefault: Boolean(isDefault) }),
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: "Address not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, address: updated });
  } catch (err: any) {
    console.error("PUT /api/auth/addresses error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get("id");
    if (!addressId) {
      return NextResponse.json({ success: false, error: "Address ID is required." }, { status: 400 });
    }

    const deleted = deleteUserAddress(userId, addressId);
    return NextResponse.json({ success: deleted });
  } catch (err: any) {
    console.error("DELETE /api/auth/addresses error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
