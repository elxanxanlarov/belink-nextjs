import { auth } from "@/lib/auth";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { incrementStat } from "@/lib/shopStats";
import { isTrackEvent, isTrafficSource } from "@/lib/trackShared";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|telegram|headless|lighthouse|curl|wget|python|axios|node-fetch/i;
const MAX_BODY = 500;

const done = () => new Response(null, { status: 204 });

/** Mağaza səhifələrindən gələn statistika hadisələri. IP və şəxsi məlumat saxlanmır. */
export async function POST(req: Request) {
  try {
    if (BOT_UA.test(req.headers.get("user-agent") ?? "bot")) return done();
    // Başqa saytdan göndərilən sorğular sayılmır.
    const site = req.headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return done();

    const raw = await req.text();
    if (raw.length > MAX_BODY) return done();
    const body = JSON.parse(raw) as Record<string, unknown>;
    const { shopId, event, productId, unique } = body;
    const source = isTrafficSource(body.source) ? body.source : "other";

    if (typeof shopId !== "string" || !OBJECT_ID.test(shopId) || !isTrackEvent(event)) return done();
    const hasProduct = typeof productId === "string" && productId !== "";
    if (hasProduct && !OBJECT_ID.test(productId)) return done();
    if (event === "product_view" && !hasProduct) return done();

    const rate = checkRateLimit(`track_${getClientIp(req)}_${shopId}_${event}_${hasProduct ? productId : ""}`, 2000);
    if (!rate.allowed) return done();

    // Mağaza sahibinin və adminin öz baxışları statistikaya düşmür.
    const [session, admin] = await Promise.all([auth(), getAdminSession()]);
    if (admin || session?.user?.id === shopId) return done();

    const exists = hasProduct
      ? await prisma.product.findFirst({ where: { id: productId, userId: shopId }, select: { id: true } })
      : await prisma.user.findUnique({ where: { id: shopId }, select: { id: true } });
    if (!exists) return done();

    await incrementStat({ userId: shopId, productId: hasProduct ? productId : "", event, source });
    if (unique === true && (event === "shop_view" || event === "product_view")) {
      await incrementStat({ userId: shopId, event: "visitor", source });
    }
    return done();
  } catch (error) {
    console.error("Track error:", error);
    return done();
  }
}
