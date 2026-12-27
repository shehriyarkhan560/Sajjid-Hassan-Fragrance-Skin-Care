import { NextRequest, NextResponse } from "next/server";
import {
  getAllUsers,
  saveAllUsers,
  hashPassword,
  validateAdminPasswordStrength,
  UserRecord,
} from "@/lib/auth-server";
import {
  isAdminSetupCompleted,
  markAdminSetupCompleted,
  isSetupKeyConfigured,
  verifySetupKey,
  getClientIp,
  getIpLockoutStatus,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const lockout = getIpLockoutStatus(ip);
  return NextResponse.json({
    success: true,
    setupRequired: !isAdminSetupCompleted(),
    serverConfigured: isSetupKeyConfigured(),
    lockout,
  });
}

export async function POST(request: NextRequest) {
  try {
    if (isAdminSetupCompleted()) {
      return NextResponse.json(
        {
          success: false,
          error: "One-time setup has already been completed and is permanently disabled.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const setupKey = String(body.setupKey || "");
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const confirmPassword = String(body.confirmPassword || "");

    if (!isSetupKeyConfigured()) {
      return NextResponse.json(
        {
          success: false,
          serverNotConfigured: true,
          error: "Server not configured: SETUP_KEY is missing or too short (min 8 chars) in server environment variables.",
        },
        { status: 500 }
      );
    }

    if (!setupKey) {
      return NextResponse.json(
        { success: false, error: "Secret setup key is required." },
        { status: 400 }
      );
    }

    if (!verifySetupKey(setupKey)) {
      return NextResponse.json(
        { success: false, error: "Invalid setup key. Access denied." },
        { status: 403 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid administrator email address." },
        { status: 400 }
      );
    }

    const pwdError = validateAdminPasswordStrength(password);
    if (pwdError) {
      return NextResponse.json({ success: false, error: pwdError }, { status: 400 });
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Password and confirmation do not match." },
        { status: 400 }
      );
    }

    const { salt, hash } = hashPassword(password);
    const adminUser: UserRecord = {
      id: `admin-${Date.now()}`,
      fullName: "Administrator",
      email,
      phone: "",
      role: "admin",
      emailVerified: true,
      isActive: true,
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };

    // Preserve customer accounts, replace any unconfigured/seeded admin records
    const existingUsers = getAllUsers();
    const nonAdminUsers = existingUsers.filter(
      (u) => u.role !== "admin" && u.email.toLowerCase() !== email
    );
    nonAdminUsers.unshift(adminUser);
    saveAllUsers(nonAdminUsers);

    markAdminSetupCompleted(adminUser.id);

    return NextResponse.json(
      {
        success: true,
        message: "Administrator account configured. One-time setup is now permanently disabled.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/setup error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to complete administrator setup." },
      { status: 500 }
    );
  }
}
