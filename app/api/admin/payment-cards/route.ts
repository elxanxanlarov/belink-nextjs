import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { MAX_PAYMENT_CARDS, parsePaymentCard } from "@/lib/paymentCard";
import { prisma } from "@/lib/prisma";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

const CARD_SELECT = { id: true, number: true, holder: true, bank: true, active: true } as const;

export async function GET() {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);

    const cards = await prisma.paymentCard.findMany({ orderBy: { createdAt: "asc" }, select: CARD_SELECT });
    return NextResponse.json({ cards });
  } catch (error) {
    console.error("Admin payment cards error:", error);
    return bad("Kartlar yüklənmədi.", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return bad("Yanlış sorğu.");
    const parsed = parsePaymentCard(body);
    if ("error" in parsed) return bad(parsed.error);

    const [total, duplicate] = await Promise.all([
      prisma.paymentCard.count(),
      prisma.paymentCard.findFirst({ where: { number: parsed.data.number }, select: { id: true } }),
    ]);
    if (duplicate) return bad("Bu kart artıq əlavə edilib.", 409);
    if (total >= MAX_PAYMENT_CARDS) return bad(`Ən çox ${MAX_PAYMENT_CARDS} kart əlavə etmək olar.`);

    const card = await prisma.paymentCard.create({
      data: { ...parsed.data, staffEmail: session.email },
      select: CARD_SELECT,
    });
    return NextResponse.json({ card }, { status: 201 });
  } catch (error) {
    console.error("Admin payment card create error:", error);
    return bad("Kart əlavə edilmədi.", 500);
  }
}
