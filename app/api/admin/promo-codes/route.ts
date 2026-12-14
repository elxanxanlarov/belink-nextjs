import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { SHOP_PLANS } from "@/data/shopPlans";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { MAX_PROMO_DISCOUNT, MAX_PROMO_PRODUCTS, PROMO_CODE_PATTERN, normalizePromoCode } from "@/lib/promo";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

const PROMO_SELECT = {
  id: true,
  code: true,
  standardProducts: true,
  discountPercent: true,
  maxUses: true,
  usedCount: true,
  expiresAt: true,
  active: true,
  createdAt: true,
} as const;

/** Boş sahə → `null`, tam ədəd deyilsə və ya aralıqdan kənardırsa → `undefined`. */
function optionalInt(value: unknown, min: number, max: number): number | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
}

export async function GET() {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);
    const codes = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" }, select: PROMO_SELECT });
    return NextResponse.json({ codes });
  } catch (error) {
    console.error("Admin promo codes error:", error);
    return bad("Promo kodlar yüklənmədi.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return bad("Yanlış sorğu.");

    const code = normalizePromoCode(body.code);
    if (!PROMO_CODE_PATTERN.test(code)) return bad("Kod 3-20 simvol olmalıdır: hərf, rəqəm, - və _.");

    const min = SHOP_PLANS.standard.limits.products + 1;
    const standardProducts = optionalInt(body.standardProducts, min, MAX_PROMO_PRODUCTS);
    if (standardProducts === undefined) return bad(`Məhsul sayı ${min} ilə ${MAX_PROMO_PRODUCTS} arasında olmalıdır.`);
    const discountPercent = optionalInt(body.discountPercent, 0, MAX_PROMO_DISCOUNT);
    if (discountPercent === undefined) return bad(`Endirim 0 ilə ${MAX_PROMO_DISCOUNT}% arasında olmalıdır.`);
    if (!standardProducts && !discountPercent) return bad("Ən azı bir güzəşt yazın: məhsul sayı və ya endirim.");
    const maxUses = optionalInt(body.maxUses, 1, 1_000_000);
    if (maxUses === undefined) return bad("İstifadə sayı yanlışdır.");

    let expiresAt: Date | null = null;
    if (body.expiresOn) {
      // Seçilmiş günün sonuna qədər (Bakı vaxtı) işləyir.
      expiresAt = new Date(`${String(body.expiresOn)}T23:59:59+04:00`);
      if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) return bad("Bitmə tarixi gələcəkdə olmalıdır.");
    }

    const promo = await prisma.promoCode.create({
      data: { code, standardProducts, discountPercent: discountPercent ?? 0, maxUses, expiresAt, staffEmail: session.email },
      select: PROMO_SELECT,
    });
    return NextResponse.json({ code: promo }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return bad("Bu kod artıq var.", 409);
    }
    console.error("Admin promo code create error:", error);
    return bad("Promo kod yaradılmadı.", 500);
  }
}
