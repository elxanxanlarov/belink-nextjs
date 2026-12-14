import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_CATEGORY_SUGGESTIONS, categoryKey } from "@/data/categorySuggestions";

/** Ən azı bu qədər mağazada olan ad təklif olunur: bir mağazaya xas ad (brend və s.) başqalarına göstərilmir. */
const MIN_SHOPS = 2;
const LIMIT = 40;

/** Digər mağazaların ən çox işlətdiyi kateqoriya adları + hazır siyahı (istifadəçinin öz kateqoriyaları çıxılır). */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }

    const [groups, own] = await Promise.all([
      // (name, userId) unikal olduğundan sətir sayı = həmin adı işlədən mağaza sayı.
      prisma.category.groupBy({ by: ["name"], _count: { _all: true } }),
      prisma.category.findMany({ where: { userId: session.user.id }, select: { name: true } }),
    ]);

    const counts = new Map<string, { name: string; shops: number }>();
    for (const g of groups) {
      const key = categoryKey(g.name);
      if (!key) continue;
      const prev = counts.get(key);
      counts.set(key, { name: prev?.name ?? g.name.trim(), shops: (prev?.shops ?? 0) + g._count._all });
    }

    const owned = new Set(own.map((c) => categoryKey(c.name)));
    const seen = new Set<string>();
    const names: string[] = [];
    const push = (name: string) => {
      const key = categoryKey(name);
      if (owned.has(key) || seen.has(key)) return;
      seen.add(key);
      names.push(name);
    };

    [...counts.values()]
      .filter((c) => c.shops >= MIN_SHOPS)
      .sort((a, b) => b.shops - a.shops)
      .forEach((c) => push(c.name));
    DEFAULT_CATEGORY_SUGGESTIONS.forEach(push);

    return NextResponse.json(
      { suggestions: names.slice(0, LIMIT) },
      { headers: { "Cache-Control": "private, max-age=300" } }
    );
  } catch {
    return NextResponse.json({ error: "Təkliflər yüklənmədi." }, { status: 500 });
  }
}
