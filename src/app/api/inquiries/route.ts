import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireAdminFromRequest } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const INQUIRIES_FILE = path.join(process.cwd(), "data", "inquiries.json");

interface InquiryRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  createdAt: string;
}

function readInquiries(): InquiryRecord[] {
  try {
    if (fs.existsSync(INQUIRIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(INQUIRIES_FILE, "utf-8"));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function writeInquiries(list: InquiryRecord[]) {
  const dir = path.dirname(INQUIRIES_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(list, null, 2), "utf-8");
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }
  return NextResponse.json({ success: true, inquiries: readInquiries() });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();
    const message = String(body?.message || "").trim();

    if (!name || !phone || !message) {
      return NextResponse.json(
        { success: false, error: "Name, phone, and message are required." },
        { status: 400 }
      );
    }

    const record: InquiryRecord = {
      id: `inq-${Date.now()}`,
      name,
      phone,
      email: body?.email ? String(body.email).trim() : undefined,
      subject: body?.subject ? String(body.subject).trim() : "Product Inquiry",
      message,
      createdAt: new Date().toISOString(),
    };

    const list = readInquiries();
    writeInquiries([record, ...list]);
    return NextResponse.json({ success: true, inquiry: record });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save inquiry." },
      { status: 500 }
    );
  }
}
