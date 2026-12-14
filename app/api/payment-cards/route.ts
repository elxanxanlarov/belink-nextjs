import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";

/** Ödəniş pəncərəsində göstərilən aktiv kartlar: daxil olmuş müştəri və admin önbaxışı üçün. */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id && !(await getAdminSession())) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }

    const cards = await prisma.paymentCard.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, number: true, holder: true, bank: true },
    });
    return NextResponse.json({ cards });
  } catch (error) {
    console.error("Payment cards error:", error);
    return NextResponse.json({ error: "Kart məlumatı yüklənmədi." }, { status: 500 });
  }
}
