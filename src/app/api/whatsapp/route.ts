import { NextRequest, NextResponse } from "next/server";
import { getServerWhatsAppTemplates, saveServerWhatsAppTemplate } from "@/lib/server-store";
import { WhatsAppTemplate } from "@/types";

// GET /api/whatsapp
export async function GET() {
  try {
    const templates = await getServerWhatsAppTemplates();
    return NextResponse.json({ success: true, templates });
  } catch (err: any) {
    console.error("GET /api/whatsapp error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/whatsapp
export async function POST(request: NextRequest) {
  try {
    const body: WhatsAppTemplate = await request.json();

    if (!body || !body.trigger || !body.content) {
      return NextResponse.json({ success: false, error: "Trigger and content are required." }, { status: 400 });
    }

    if (!body.id) {
      body.id = `wt-${body.trigger}`;
    }

    const updated = await saveServerWhatsAppTemplate(body);
    return NextResponse.json({ success: true, templates: updated, template: body });
  } catch (err: any) {
    console.error("POST /api/whatsapp error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
