import { NextRequest, NextResponse } from "next/server";
import {
  hashPassword,
  validateAdminPasswordStrength,
  saveAdminAccountAsync,
  UserRecord,
} from "@/lib/auth-server";
import {
  isAdminSetupCompleted,
  markAdminSetupCompleted,
  isSetupKeyConfigured,
  verifySetupKey,
  getClientIp,
  getIpLockoutStatus,
  getCloudConfigError,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cloudErr = getCloudConfigError();
  if (cloudErr) {
    return NextResponse.json(
      {
        success: false,
        setupRequired: true,
        serverConfigured: false,
        error: cloudErr,
        lockout: { locked: false, lockedUntil: null, remainingSeconds: 0 },
      },
      { status: 500 }
    );
  }

  try {
    const ip = getClientIp(request);
    const [setupCompleted, lockout] = await Promise.all([
      isAdminSetupCompleted(),
      getIpLockoutStatus(ip),
    ]);
    return NextResponse.json({
      success: true,
      setupRequired: !setupCompleted,
      serverConfigured: isSetupKeyConfigured(),
      lockout,
    });
  } catch (err: any) {
    console.error("GET /api/admin/setup error:", err);
    return NextResponse.json(
      {
        success: false,
        setupRequired: true,
        serverConfigured: false,
        error: err?.message || "Database configuration error.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const cloudErr = getCloudConfigError();
    if (cloudErr) {
      return NextResponse.json(
        { success: false, serverNotConfigured: true, error: cloudErr },
        { status: 500 }
      );
    }

    if (await isAdminSetupCompleted()) {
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
          error:
            "Server not configured: SETUP_KEY is missing or too short (min 8 chars) in server environment variables.",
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

    await saveAdminAccountAsync(adminUser);
    await markAdminSetupCompleted(adminUser.id);

    return NextResponse.json(
      {
        success: true,
        message: "Administrator account configured. One-time setup is now permanently disabled.",
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/admin/setup error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to complete administrator setup.",
      },
      { status: 500 }
    );
  }
}
