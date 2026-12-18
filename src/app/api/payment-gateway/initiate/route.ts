import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// POST /api/payment-gateway/initiate
// Prepares secure payment initiation for Pakistani payment gateways (PayFast, Safepay)
export async function POST(request: NextRequest) {
  try {
    const { orderNumber, amount, customerName, customerEmail, customerPhone, gateway = "payfast" } = await request.json();

    if (!orderNumber || !amount) {
      return NextResponse.json(
        { success: false, error: "orderNumber and amount are required." },
        { status: 400 }
      );
    }

    const transactionReference = `TXN-${gateway.toUpperCase()}-${orderNumber}-${Date.now().toString().slice(-4)}`;

    if (gateway === "safepay") {
      // Safepay Architecture: Generates token/tracker URL via server-side API
      const trackerToken = crypto.randomBytes(16).toString("hex");
      return NextResponse.json({
        success: true,
        gateway: "safepay",
        transactionReference,
        token: trackerToken,
        mode: "sandbox",
        checkoutUrl: `https://sandbox.api.getsafepay.com/checkout/pay?beacon=${trackerToken}&order_id=${orderNumber}`,
        instructions: "Redirect customer to Safepay 3D secure payment window.",
      });
    }

    // Default: PayFast (APG - Avant Garde Payment Gateway) Architecture
    // Generates secure merchant checkout form data with hash
    const merchantId = process.env.PAYFAST_MERCHANT_ID || "100234_SH";
    const securedKey = process.env.PAYFAST_SECURED_KEY || "SECURED_KEY_SANDBOX_2026";
    const basketId = orderNumber;
    const txAmount = Number(amount).toFixed(2);

    // Secure payload hash calculation on server
    const dataString = `${merchantId}${securedKey}${basketId}${txAmount}`;
    const tokenHash = crypto.createHash("sha256").update(dataString).digest("hex");

    return NextResponse.json({
      success: true,
      gateway: "payfast",
      transactionReference,
      merchantId,
      basketId,
      amount: txAmount,
      currencyCode: "PKR",
      token: tokenHash,
      mode: "sandbox",
      actionUrl: "https://ipg.apps.net.pk/Ecommerce/api/Transaction/PostTransaction",
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/checkout/success?orderNumber=${encodeURIComponent(orderNumber)}`,
      message: "Gateway initiation ready. Submit payload via secure POST or redirect.",
    });
  } catch (err: any) {
    console.error("POST /api/payment-gateway/initiate error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
