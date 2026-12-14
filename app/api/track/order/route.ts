import { auth } from "@/lib/auth";
import { getAdminSession } from "@/lib/adminSession";
import { logActivity } from "@/lib/activity";
import type { OrderLine } from "@/lib/activityShared";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isTrafficSource } from "@/lib/trackShared";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|telegram|headless|lighthouse|curl|wget|python|axios|node-fetch/i;
const MAX_BODY = 4000;
const MAX_ITEMS = 50;
const MAX_QUANTITY = 999;

const done = () => new Response(null, { status: 204 });

/**
 * Alıcı WhatsApp-a sifariş göndərəndə admin jurnalına yazılır. Məhsul adı və qiymət bazadan götürülür
 * (brauzerdən gələn məbləğə etibar edilmir). Alıcının şəxsi məlumatı və IP saxlanmır.
 */
export async function POST(req: Request) {
  try {
    if (BOT_UA.test(req.headers.get("user-agent") ?? "bot")) return done();
    const site = req.headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return done();

    const raw = await req.text();
    if (raw.length > MAX_BODY) return done();
    const body = JSON.parse(raw) as Record<string, unknown>;
    const { shopId, items, kind } = body;
    if (typeof shopId !== "string" || !OBJECT_ID.test(shopId)) return done();
    if (kind !== "cart" && kind !== "product") return done();
    if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) return done();

    const wanted = new Map<string, number>();
    for (const item of items) {
      if (!item || typeof item !== "object") return done();
      const { productId, quantity } = item as Record<string, unknown>;
      if (typeof productId !== "string" || !OBJECT_ID.test(productId)) return done();
      const qty = Number.isInteger(quantity) ? Math.min(Math.max(quantity as number, 1), MAX_QUANTITY) : 1;
      wanted.set(productId, (wanted.get(productId) ?? 0) + qty);
    }

    // Eyni düyməyə ard-arda basmaq iki sifariş yazmasın.
    const rate = checkRateLimit(`order_${getClientIp(req)}_${shopId}`, 3000);
    if (!rate.allowed) return done();

    // Mağaza sahibinin və adminin öz yoxlamaları sifariş sayılmır.
    const [session, admin] = await Promise.all([auth(), getAdminSession()]);
    if (admin || session?.user?.id === shopId) return done();

    const products = await prisma.product.findMany({
      where: { userId: shopId, id: { in: [...wanted.keys()] } },
      select: { id: true, title: true, price: true },
    });
    if (products.length === 0) return done();

    const lines: OrderLine[] = products.map((p) => ({ title: p.title, price: p.price, quantity: wanted.get(p.id) ?? 1 }));
    const total = Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;

    await logActivity("order", shopId, {
      kind,
      items: lines,
      total,
      source: isTrafficSource(body.source) ? body.source : "other",
    });
    return done();
  } catch (error) {
    console.error("Order track error:", error);
    return done();
  }
}
