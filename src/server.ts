import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type D1Database = {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => any;
    first: <T = Record<string, unknown>>() => Promise<T | null>;
    all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
    run: () => Promise<unknown>;
  };
};
type Env = {
  DB?: D1Database;
  MP_ACCESS_TOKEN?: string;
  MP_WEBHOOK_SECRET?: string;
  ADMIN_TOKEN?: string;
  PUBLIC_SITE_URL?: string;
};
type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;
async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const validStatuses = new Set(["received", "paid", "preparing", "out_for_delivery", "completed", "cancelled"]);
const money = (value: unknown) => Number(value);

async function api(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;
  if (url.pathname === "/api/health" && request.method === "GET") {
    return json({ ok: true, backend: "Cloudflare Workers", database: "D1", databaseBindingAvailable: Boolean(env.DB) });
  }
  if (!env.DB) return json({ error: "Banco de dados Cloudflare D1 não está vinculado ao Worker." }, 503);

  if (url.pathname === "/api/catalog" && request.method === "GET") {
    const productRows = await env.DB.prepare("SELECT id, name, description, price, image_url AS image, category FROM products WHERE active = 1 ORDER BY created_at ASC").all();
    const addonRows = await env.DB.prepare("SELECT name, price FROM addons WHERE active = 1 ORDER BY name ASC").all();
    const settingsRows = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('delivery_fee', 'store_open')").all<{ key: string; value: string }>();
    const settings = Object.fromEntries(settingsRows.results.map((row) => [row.key, row.value]));
    return json({
      products: productRows.results,
      addons: addonRows.results,
      deliveryFee: Math.max(0, Number(settings.delivery_fee ?? 0) || 0),
      storeOpen: settings.store_open !== "false",
    });
  }

  if (url.pathname === "/api/orders" && request.method === "POST") {
    const storeSetting = await env.DB.prepare("SELECT value FROM settings WHERE key = 'store_open'").first<{ value: string }>();
    if (storeSetting?.value === "false") return json({ error: "A loja está fechada no momento. Volte em nosso próximo horário de atendimento." }, 409);
    if (!env.MP_ACCESS_TOKEN) return json({ error: "O Mercado Pago ainda não foi configurado no Cloudflare. O pedido não foi enviado." }, 503);
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Dados do pedido inválidos." }, 400); }
    const customer = body?.customer ?? {};
    const items = Array.isArray(body?.items) ? body.items : [];
    if (!String(customer.name ?? "").trim() || !String(customer.phone ?? "").trim() || !items.length || items.length > 30) {
      return json({ error: "Informe nome, WhatsApp e pelo menos um produto." }, 400);
    }
    if (!["delivery", "pickup"].includes(customer.delivery)) return json({ error: "Escolha entrega ou retirada." }, 400);
    if (String(customer.name).trim().length > 120 || String(customer.phone).trim().length > 40) return json({ error: "Confira seus dados antes de continuar." }, 400);
    if (customer.delivery === "delivery" && !String(customer.address ?? "").trim()) return json({ error: "Informe o endereço de entrega." }, 400);
    if (String(customer.address ?? "").length > 400) return json({ error: "O endereço informado é muito longo." }, 400);

    const normalized: Array<{ id: string; title: string; quantity: number; unit_price: number; note?: string }> = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return json({ error: "Quantidade inválida. Escolha entre 1 e 20 unidades por produto." }, 400);
      if (item.id === "monte-seu-acai") {
        const [size, extrasText = ""] = String(item.note ?? "").split(" • ");
        const base = size === "300ml" ? 16.9 : size === "500ml" ? 26.9 : size === "400ml" ? 21.9 : 0;
        if (!base) return json({ error: "Tamanho de açaí inválido." }, 400);
        let extraTotal = 0;
        const names = extrasText.split(",").map((s: string) => s.trim()).filter(Boolean);
        for (const name of names) {
          const extra = await env.DB.prepare("SELECT price FROM addons WHERE name = ? AND active = 1").bind(name).first<{ price: number }>();
          if (!extra) return json({ error: "Adicional indisponível: " + name }, 400);
          extraTotal += money(extra.price);
        }
        normalized.push({ id: item.id, title: "Meu Açaí Personalizado (" + size + ")", quantity, unit_price: Number((base + extraTotal).toFixed(2)), note: String(item.note ?? "") });
      } else {
        const product = await env.DB.prepare("SELECT id, name, price FROM products WHERE id = ? AND active = 1").bind(String(item.id)).first<{ id: string; name: string; price: number }>();
        if (!product) return json({ error: "Um dos produtos não está mais disponível. Atualize o cardápio." }, 409);
        normalized.push({ id: product.id, title: product.name, quantity, unit_price: money(product.price), note: String(item.note ?? "") });
      }
    }
    const subtotal = normalized.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const configuredFee = customer.delivery === "delivery"
      ? money((await env.DB.prepare("SELECT value FROM settings WHERE key = 'delivery_fee'").first<{ value: string }>())?.value ?? 0)
      : 0;
    if (!Number.isFinite(configuredFee) || configuredFee < 0) return json({ error: "A taxa de entrega está configurada incorretamente. Fale com a loja." }, 503);
    const deliveryFee = configuredFee;
    const total = Number((subtotal + deliveryFee).toFixed(2));
    if (!Number.isFinite(total) || total <= 0 || total > 100000) return json({ error: "O valor total do pedido é inválido." }, 400);
    const orderId = crypto.randomUUID();
    const origin = env.PUBLIC_SITE_URL || url.origin;
    let checkoutUrl: string | null = null;
    let preferenceId: string | null = null;
    const paymentsEnabled = false; // Keep online payments off until the owner explicitly connects Mercado Pago.
    if (paymentsEnabled && env.MP_ACCESS_TOKEN) {
      const preference = {
        items: [...normalized.map(item => ({ id: item.id, title: item.title, quantity: item.quantity, currency_id: "BRL", unit_price: item.unit_price })), ...(deliveryFee > 0 ? [{ id: "delivery-fee", title: "Taxa de entrega", quantity: 1, currency_id: "BRL", unit_price: deliveryFee }] : [])],
        external_reference: orderId,
        notification_url: origin + "/api/webhooks/mercadopago",
        back_urls: { success: origin + "/?payment=success", pending: origin + "/?payment=pending", failure: origin + "/?payment=failure" },
        auto_return: "approved",
        metadata: { order_id: orderId },
      };
      const mp = await fetch("https://api.mercadopago.com/checkout/preferences", {
        method: "POST",
        headers: { authorization: "Bearer " + env.MP_ACCESS_TOKEN, "content-type": "application/json", "x-idempotency-key": orderId },
        body: JSON.stringify(preference),
      });
      const mpData: any = await mp.json().catch(() => ({}));
      if (!mp.ok || !mpData.init_point) {
        console.error("Mercado Pago preference error", mp.status, mpData);
        return json({ error: "Não foi possível iniciar o pagamento online. Tente novamente ou fale com a loja." }, 502);
      }
      checkoutUrl = String(mpData.init_point);
      preferenceId = String(mpData.id);
    }
    await env.DB.prepare("INSERT INTO orders (id, customer_name, customer_phone, customer_address, fulfillment, subtotal, delivery_fee, total, status, payment_status, mp_preference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?, datetime('now'))")
      .bind(orderId, String(customer.name).trim().slice(0, 120), String(customer.phone).trim().slice(0, 40), String(customer.address ?? "").trim().slice(0, 400), customer.delivery === "pickup" ? "pickup" : "delivery", subtotal, deliveryFee, total, checkoutUrl ? "pending" : "awaiting_manual_confirmation", preferenceId).run();
    for (const item of normalized) {
      await env.DB.prepare("INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, note) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(), orderId, item.id, item.title, item.quantity, item.unit_price, item.note ?? "").run();
    }
    if (checkoutUrl) return json({ orderId, checkoutUrl });
    const orderLines = normalized.map(item => item.quantity + "x " + item.title + (item.note ? " (" + item.note + ")" : "") + " — " + (item.unit_price * item.quantity).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
    const message = [
      "Olá, Açaí Tropical! Quero confirmar este pedido:",
      "Pedido: " + orderId.slice(0, 8).toUpperCase(),
      ...orderLines,
      "Subtotal: " + subtotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      "Entrega: " + deliveryFee.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      "Total estimado: " + total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      "Cliente: " + String(customer.name).trim(),
      "WhatsApp: " + String(customer.phone).trim(),
      "Recebimento: " + (customer.delivery === "pickup" ? "Retirada" : "Entrega"),
      "Endereço: " + (String(customer.address ?? "").trim() || "Não informado"),
      "Confirme disponibilidade, prazo e forma de pagamento, por favor."
    ].join("\\n");
    return json({ orderId, whatsappUrl: "https://wa.me/5562994897943?text=" + encodeURIComponent(message), manualConfirmation: true });
  }

  if (url.pathname === "/api/webhooks/mercadopago" && request.method === "POST") {
    if (!env.MP_WEBHOOK_SECRET || !env.MP_ACCESS_TOKEN) return json({ error: "Credenciais de notificação do Mercado Pago não configuradas." }, 503);
    const signature = request.headers.get("x-signature") ?? "";
    const requestId = request.headers.get("x-request-id") ?? "";
    const dataId = url.searchParams.get("data.id") ?? "";
    const parts = Object.fromEntries(signature.split(",").map(part => part.trim().split("=") as [string, string]));
    if (!parts.ts || !parts.v1 || !dataId || !requestId) return json({ error: "Assinatura incompleta." }, 401);
    const manifest = "id:" + dataId + ";request-id:" + requestId + ";ts:" + parts.ts + ";";
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.MP_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest)));
    const expected = Array.from(digest).map(byte => byte.toString(16).padStart(2, "0")).join("");
    if (expected.length !== parts.v1.length || !crypto.subtle) return json({ error: "Assinatura inválida." }, 401);
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
    if (diff !== 0) return json({ error: "Assinatura inválida." }, 401);

    const event: any = await request.json().catch(() => ({}));
    if (event.type !== "payment" && event.action?.startsWith("payment.") !== true) return json({ received: true });
    const paymentResponse = await fetch("https://api.mercadopago.com/v1/payments/" + encodeURIComponent(dataId), { headers: { authorization: "Bearer " + env.MP_ACCESS_TOKEN } });
    const payment: any = await paymentResponse.json().catch(() => ({}));
    if (!paymentResponse.ok || !payment.external_reference) return json({ error: "Não foi possível validar o pagamento." }, 502);
    const order = await env.DB.prepare("SELECT id FROM orders WHERE id = ?").bind(String(payment.external_reference)).first<{ id: string }>();
    if (!order) return json({ received: true });
    const savedOrder = await env.DB.prepare("SELECT total FROM orders WHERE id = ?").bind(order.id).first<{ total: number }>();
    if (!savedOrder || payment.currency_id !== "BRL" || Math.abs(money(payment.transaction_amount) - money(savedOrder.total)) > 0.01) {
      return json({ error: "Os dados do pagamento não correspondem ao pedido." }, 409);
    }
    const approved = payment.status === "approved";
    const paymentStatus = String(payment.status ?? "unknown");
    await env.DB.prepare("UPDATE orders SET payment_status = ?, status = CASE WHEN ? = 1 THEN 'paid' ELSE status END, mp_payment_id = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(paymentStatus, approved ? 1 : 0, String(payment.id), order.id).run();
    return json({ received: true });
  }

  if (url.pathname.startsWith("/api/admin/")) {
    if (!env.ADMIN_TOKEN) return json({ error: "Token administrativo não configurado no Cloudflare." }, 503);
    const authorization = request.headers.get("authorization") ?? "";
    if (authorization !== "Bearer " + env.ADMIN_TOKEN) return json({ error: "Acesso não autorizado." }, 401);
    if (url.pathname === "/api/admin/settings" && request.method === "GET") {
      const rows = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('delivery_fee', 'store_open')").all<{ key: string; value: string }>();
      const values = Object.fromEntries(rows.results.map((row) => [row.key, row.value]));
      return json({ deliveryFee: Math.max(0, Number(values.delivery_fee ?? 0) || 0), storeOpen: values.store_open !== "false" });
    }
    if (url.pathname === "/api/admin/settings" && request.method === "PATCH") {
      const body: any = await request.json().catch(() => ({}));
      if (body.deliveryFee != null && (!Number.isFinite(Number(body.deliveryFee)) || Number(body.deliveryFee) < 0 || Number(body.deliveryFee) > 500)) {
        return json({ error: "A taxa de entrega deve estar entre R$ 0 e R$ 500." }, 400);
      }
      if (body.storeOpen != null && typeof body.storeOpen !== "boolean") return json({ error: "Estado da loja inválido." }, 400);
      if (body.deliveryFee != null) await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('delivery_fee', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(Number(body.deliveryFee).toFixed(2))).run();
      if (body.storeOpen != null) await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('store_open', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(body.storeOpen)).run();
      return json({ ok: true });
    }
    if (url.pathname === "/api/admin/orders" && request.method === "GET") {
      const result = await env.DB.prepare("SELECT id, customer_name, customer_phone, customer_address, fulfillment, total, status, payment_status, created_at, (SELECT GROUP_CONCAT(product_name || ' x' || quantity || CASE WHEN note != '' THEN ' (' || note || ')' ELSE '' END, ' | ') FROM order_items WHERE order_id = orders.id) AS items FROM orders ORDER BY created_at DESC LIMIT 100").all();
      return json({ orders: result.results });
    }
    if (url.pathname.startsWith("/api/admin/orders/") && request.method === "PATCH") {
      const id = decodeURIComponent(url.pathname.slice("/api/admin/orders/".length));
      const body: any = await request.json().catch(() => ({}));
      if (!validStatuses.has(body.status)) return json({ error: "Status inválido." }, 400);
      await env.DB.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(body.status, id).run();
      return json({ ok: true });
    }
    if (url.pathname === "/api/admin/products" && request.method === "GET") {
      const result = await env.DB.prepare("SELECT id, name, description, price, image_url, category, active, stock FROM products ORDER BY created_at DESC").all();
      return json({ products: result.results });
    }
    if (url.pathname === "/api/admin/products" && request.method === "POST") {
      const body: any = await request.json().catch(() => ({}));
      if (!body.name || !Number.isFinite(Number(body.price)) || Number(body.price) <= 0) return json({ error: "Nome e preço válido são obrigatórios." }, 400);
      const id = String(body.id || crypto.randomUUID()).slice(0, 80);
      await env.DB.prepare("INSERT INTO products (id, name, description, price, image_url, category, active, stock, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))")
        .bind(id, String(body.name).slice(0, 120), String(body.description ?? "").slice(0, 500), Number(body.price), String(body.image_url ?? ""), String(body.category ?? "Açaí"), body.active === false ? 0 : 1, Math.max(0, Number(body.stock ?? 0))).run();
      return json({ id }, 201);
    }
    if (url.pathname.startsWith("/api/admin/products/") && request.method === "PATCH") {
      const id = decodeURIComponent(url.pathname.slice("/api/admin/products/".length));
      const body: any = await request.json().catch(() => ({}));
      if (body.price != null && (!Number.isFinite(Number(body.price)) || Number(body.price) <= 0)) return json({ error: "Informe um preço válido." }, 400);
      if (body.stock != null && (!Number.isInteger(Number(body.stock)) || Number(body.stock) < 0)) return json({ error: "Informe um estoque válido." }, 400);
      if (body.name != null && !String(body.name).trim()) return json({ error: "O nome do produto não pode ficar vazio." }, 400);
      await env.DB.prepare("UPDATE products SET name = COALESCE(?, name), description = COALESCE(?, description), price = COALESCE(?, price), image_url = COALESCE(?, image_url), category = COALESCE(?, category), active = COALESCE(?, active), stock = COALESCE(?, stock), updated_at = datetime('now') WHERE id = ?")
        .bind(body.name == null ? null : String(body.name).trim().slice(0, 120), body.description == null ? null : String(body.description).slice(0, 500), body.price == null ? null : Number(body.price), body.image_url == null ? null : String(body.image_url).slice(0, 1000), body.category == null ? null : String(body.category).slice(0, 60), body.active == null ? null : (body.active ? 1 : 0), body.stock == null ? null : Number(body.stock), id).run();
      return json({ ok: true });
    }
    if (url.pathname.startsWith("/api/admin/products/") && request.method === "DELETE") {
      const id = decodeURIComponent(url.pathname.slice("/api/admin/products/".length));
      await env.DB.prepare("UPDATE products SET active = 0, updated_at = datetime('now') WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }
  }
  return json({ error: "Rota da API não encontrada." }, 404);
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;
  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;
  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), { status: 500, headers: { "content-type": "text/html; charset=utf-8" } });
}
function isH3SwallowedErrorBody(body: string): boolean {
  try { const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown }; return payload.unhandled === true && payload.message === "HTTPError"; }
  catch { return false; }
}

export default {
  async fetch(request: Request, rawEnv: unknown, ctx: unknown) {
    try {
      const requestPath = new URL(request.url).pathname;
      if (requestPath === "/api/health") {
        const raw = rawEnv as Record<string, unknown> | undefined;
        const context = ctx as Record<string, unknown> | undefined;
        const nested = (raw?.env ?? context?.env ?? context?.cloudflare) as Record<string, unknown> | undefined;
        return json({
          ok: true,
          backend: "Cloudflare Workers",
          databaseBindingAvailable: Boolean(raw?.DB ?? nested?.DB),
          environmentKeys: Object.keys(raw ?? {}),
          contextKeys: Object.keys(context ?? {}),
          nestedEnvironmentKeys: Object.keys(nested ?? {}),
        });
      }
      const env = rawEnv as Env;
      const apiResponse = await api(request, env);
      if (apiResponse) return apiResponse;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, rawEnv, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), { status: 500, headers: { "content-type": "text/html; charset=utf-8" } });
    }
  },
};
