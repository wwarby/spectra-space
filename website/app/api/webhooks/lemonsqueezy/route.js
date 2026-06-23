import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  // Verify webhook signature
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Missing LEMONSQUEEZY_WEBHOOK_SECRET env var");
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const hmac = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  if (hmac !== signature) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody);
  const eventName = payload.meta.event_name;

  if (eventName === "order_refunded") {
    const orderId = payload.data.id;
    const apiKey = process.env.LEMONSQUEEZY_API_KEY;

    if (!apiKey) {
      console.error("Missing LEMONSQUEEZY_API_KEY env var");
      return NextResponse.json({ error: "API key not configured" }, { status: 500 });
    }

    try {
      // 1. Find license keys for this order
      const keysResponse = await fetch(
        `https://api.lemonsqueezy.com/v1/license-keys?filter[order_id]=${orderId}`,
        { headers: { Authorization: `Bearer ${apiKey}` } }
      );
      const keysData = await keysResponse.json();

      // 2. Disable each license key
      if (keysData && keysData.data) {
        for (const key of keysData.data) {
          await fetch(`https://api.lemonsqueezy.com/v1/license-keys/${key.id}`, {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/vnd.api+json",
            },
            body: JSON.stringify({
              data: {
                type: "license-keys",
                id: key.id,
                attributes: { disabled: true },
              },
            }),
          });
        }
      }
    } catch (err) {
      console.error("Error processing order refund in webhook:", err);
      return NextResponse.json({ error: "Failed to process refund" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
