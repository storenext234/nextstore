import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": Deno.env.get("SITE_URL") ?? "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

function isValidCpf(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  return digit === Number(cpf[10]);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return Response.json({ error: "Entre na sua conta." }, { status: 401, headers: cors });
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return Response.json({ error: "Sessão inválida." }, { status: 401, headers: cors });
    const { order_id, cpf } = await req.json();
    const cpfDigits = String(cpf ?? "").replace(/[^0-9]/g, "");
    if (!isValidCpf(cpfDigits)) return Response.json({ error: "CPF inválido." }, { status: 400, headers: cors });
    if (typeof order_id !== "string") return Response.json({ error: "Pedido inválido." }, { status: 400, headers: cors });
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error } = await admin.from("orders").select("*").eq("id", order_id).eq("user_id", user.id).single();
    if (error || !order || order.status !== "awaiting_payment" || order.payment_status !== "pending") return Response.json({ error: "Pedido indisponível." }, { status: 404, headers: cors });
    const { data: items } = await admin.from("order_items").select("*").eq("order_id", order_id);
    if (!items?.length) return Response.json({ error: "Pedido sem itens." }, { status: 400, headers: cors });
    const subtotal = items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0);
    if (subtotal !== order.subtotal_cents || subtotal + 1500 !== order.total_cents) return Response.json({ error: "Total inconsistente." }, { status: 409, headers: cors });
    const token = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!token) return Response.json({ error: "Pagamento ainda não configurado." }, { status: 503, headers: cors });
    const response = await fetch("https://api.mercadopago.com/v1/payments", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-Idempotency-Key": order.id }, body: JSON.stringify({ transaction_amount: order.total_cents / 100, description: "NEXT STORE - Pedido " + order.id, payment_method_id: "pix", payer: { email: user.email || order.customer_email, first_name: order.customer_name, identification: { type: "CPF", number: cpfDigits } }, external_reference: order.id, notification_url: url + "/functions/v1/mp-webhook" }) });
    const payment = await response.json();
    if (!response.ok) { console.error(payment); return Response.json({ error: "Não foi possível gerar o PIX." }, { status: 502, headers: cors }); }
    await admin.from("orders").update({ payment_id: String(payment.id), updated_at: new Date().toISOString() }).eq("id", order.id);
    const tx = payment.point_of_interaction?.transaction_data;
    return Response.json({ payment_id: payment.id, status: payment.status, qr_code: tx?.qr_code ?? null, qr_code_base64: tx?.qr_code_base64 ?? null, ticket_url: tx?.ticket_url ?? null, expires_at: payment.date_of_expiration ?? null }, { headers: cors });
  } catch (e) { console.error(e); return Response.json({ error: "Erro interno." }, { status: 500, headers: cors }); }
});