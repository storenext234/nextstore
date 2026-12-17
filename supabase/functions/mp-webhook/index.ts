import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
function toHex(bytes: Uint8Array) { return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function signature(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message))));
}
function equal(a: string, b: string) { if (a.length !== b.length) return false; let n = 0; for (let i = 0; i < a.length; i++) n |= a.charCodeAt(i) ^ b.charCodeAt(i); return n === 0; }
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const body = await req.json();
    const url = new URL(req.url);
    const paymentId = String(body?.data?.id ?? url.searchParams.get("data.id") ?? "");
    if (!paymentId) return new Response("Missing payment id", { status: 400 });
    const secret = Deno.env.get("MERCADOPAGO_WEBHOOK_SECRET");
    if (!secret) return new Response("Webhook secret not configured", { status: 503 });
    const sig = req.headers.get("x-signature") ?? "";
    const requestId = req.headers.get("x-request-id") ?? "";
    const parts: Record<string, string> = {};
    for (const item of sig.split(",")) { const pair = item.trim().split("="); parts[pair[0]] = pair.slice(1).join("="); }
    if (!parts.ts || !parts.v1 || !requestId) return new Response("Invalid signature headers", { status: 401 });
    const manifest = "id:" + paymentId.toLowerCase() + ";request-id:" + requestId + ";ts:" + parts.ts + ";";
    const expected = await signature(secret, manifest);
    if (!equal(expected, parts.v1.toLowerCase())) return new Response("Invalid signature", { status: 401 });
    const token = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!token) return new Response("Payment provider not configured", { status: 503 });
    const verified = await fetch("https://api.mercadopago.com/v1/payments/" + encodeURIComponent(paymentId), { headers: { Authorization: "Bearer " + token } });
    const payment = await verified.json();
    if (!verified.ok) return new Response("Could not verify payment", { status: 502 });
    if (!payment.external_reference) return new Response("Missing order reference", { status: 400 });
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const pstatus = payment.status === "approved" ? "approved" : payment.status === "rejected" ? "rejected" : payment.status === "cancelled" ? "cancelled" : "pending";
    const ostatus = pstatus === "approved" ? "paid" : pstatus === "rejected" ? "payment_failed" : "awaiting_payment";
    const { error } = await admin.from("orders").update({ payment_id: String(payment.id), payment_status: pstatus, status: ostatus, updated_at: new Date().toISOString() }).eq("id", payment.external_reference);
    if (error) { console.error(error); return new Response("Could not update order", { status: 500 }); }
    return new Response("ok", { status: 200 });
  } catch (e) { console.error(e); return new Response("Bad request", { status: 400 }); }
});