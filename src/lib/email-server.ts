export interface EmailDeliveryStatus {
  configured: boolean;
  provider: "resend" | "none";
  hasResendKey: boolean;
  hasFromAddress: boolean;
  note: string;
}

export function getEmailDeliveryStatus(): EmailDeliveryStatus {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const from = process.env.EMAIL_FROM?.trim() || "";
  const hasResendKey =
    apiKey.length >= 12 &&
    !apiKey.toLowerCase().includes("replace-with") &&
    !apiKey.toLowerCase().includes("your-resend");
  const hasFromAddress =
    from.length >= 5 &&
    from.includes("@") &&
    !from.toLowerCase().includes("yourdomain.com");

  const configured = hasResendKey && hasFromAddress;
  return {
    configured,
    provider: configured ? "resend" : "none",
    hasResendKey,
    hasFromAddress,
    note: configured
      ? "Transactional email delivery is active via Resend."
      : "Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM (verified sender domain) in environment variables, or configure Custom SMTP in Supabase Dashboard → Auth → SMTP Settings.",
  };
}

function wrapLuxuryTemplate(params: {
  title: string;
  preheader: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${params.title}</title>
</head>
<body style="margin:0;padding:0;background-color:#0B0B0D;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#F6F1E8;">
  <span style="display:none;max-height:0;overflow:hidden;">${params.preheader}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0B0B0D;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#141418;border:1px solid rgba(200,169,106,0.45);border-radius:18px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;text-align:center;border-bottom:1px solid rgba(200,169,106,0.2);">
              <div style="font-size:11px;letter-spacing:3px;color:#C8A96A;text-transform:uppercase;font-weight:700;">
                SAJID HASSAN
              </div>
              <div style="font-size:10px;letter-spacing:2px;color:#E1CD9D;text-transform:uppercase;margin-top:4px;">
                Fragrance &amp; Skin Care • Ocean Mall, Karachi
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 14px;font-size:22px;color:#FFFFFF;font-family:Georgia,serif;">${params.title}</h1>
              <div style="font-size:14px;line-height:1.65;color:#E8E2D6;">
                ${params.bodyHtml}
              </div>
              <div style="text-align:center;margin:28px 0 20px;">
                <a href="${params.ctaUrl}" style="display:inline-block;background-color:#C8A96A;color:#0B0B0D;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:1.2px;text-transform:uppercase;padding:14px 28px;border-radius:10px;">
                  ${params.ctaLabel}
                </a>
              </div>
              <p style="font-size:11px;line-height:1.5;color:#A89E8B;word-break:break-all;margin:16px 0 0;">
                If the button does not work, copy and paste this secure link into your browser:<br />
                <a href="${params.ctaUrl}" style="color:#E1CD9D;">${params.ctaUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#0F0F12;border-top:1px solid rgba(200,169,106,0.2);font-size:11px;color:#9A9080;line-height:1.5;">
              ${params.footerNote}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  title: string;
  preheader: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
}): Promise<{ sent: boolean; provider: "resend" | "none"; error?: string }> {
  const status = getEmailDeliveryStatus();
  if (!status.configured) {
    return { sent: false, provider: "none", error: status.note };
  }

  const html = wrapLuxuryTemplate({
    title: params.title,
    preheader: params.preheader,
    bodyHtml: params.bodyHtml,
    ctaLabel: params.ctaLabel,
    ctaUrl: params.ctaUrl,
    footerNote: params.footerNote,
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM!.trim(),
        to: [params.to.trim()],
        subject: params.subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Resend email delivery failed:", res.status, errText);
      return {
        sent: false,
        provider: "resend",
        error: `Email provider returned HTTP ${res.status}. Verify sender domain & RESEND_API_KEY.`,
      };
    }

    return { sent: true, provider: "resend" };
  } catch (err: any) {
    console.error("Email network error:", err);
    return {
      sent: false,
      provider: "resend",
      error: err?.message || "Failed to send email.",
    };
  }
}
