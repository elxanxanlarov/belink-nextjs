import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { parsePaymentCard } from "@/lib/paymentCard";
import { prisma } from "@/lib/prisma";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

interface RouteProps {
  params: Promise<{ id: string }>;
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** { active } → göstər/gizlət; { number, holder, bank } → kartı redaktə et. */
export async function PATCH(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış kart identifikatoru.");

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return bad("Yanlış sorğu.");

    let data: { active: boolean } | { number: string; holder: string; bank: string };
    if (typeof body.active === "boolean") {
      data = { active: body.active };
    } else {
      const parsed = parsePaymentCard(body);
      if ("error" in parsed) return bad(parsed.error);
      const duplicate = await prisma.paymentCard.findFirst({
        where: { number: parsed.data.number, id: { not: id } },
        select: { id: true },
      });
      if (duplicate) return bad("Bu kart artıq əlavə edilib.", 409);
      data = parsed.data;
    }

    const { count } = await prisma.paymentCard.updateMany({
      where: { id },
      data: { ...data, staffEmail: session.email },
    });
    if (count === 0) return bad("Kart tapılmadı.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin payment card update error:", error);
    return bad("Dəyişiklik yadda saxlanmadı.", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteProps) {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);

    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış kart identifikatoru.");

    const { count } = await prisma.paymentCard.deleteMany({ where: { id } });
    if (count === 0) return bad("Kart tapılmadı.", 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin payment card delete error:", error);
    return bad("Kart silinmədi.", 500);
  }
}
