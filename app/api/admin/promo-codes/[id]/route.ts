import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

interface RouteProps {
  params: Promise<{ id: string }>;
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Kodu söndürür və ya yandırır. Kodu almış müştərilərin güzəşti dəyişmir. */
export async function PATCH(req: NextRequest, { params }: RouteProps) {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);
    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış kod identifikatoru.");

    const body = await req.json().catch(() => null);
    if (typeof body?.active !== "boolean") return bad("Yanlış sorğu.");

    const { count } = await prisma.promoCode.updateMany({ where: { id }, data: { active: body.active } });
    if (count === 0) return bad("Kod tapılmadı.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin promo code update error:", error);
    return bad("Dəyişiklik yadda saxlanmadı.", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteProps) {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);
    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış kod identifikatoru.");

    const { count } = await prisma.promoCode.deleteMany({ where: { id } });
    if (count === 0) return bad("Kod tapılmadı.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin promo code delete error:", error);
    return bad("Kod silinmədi.", 500);
  }
}
