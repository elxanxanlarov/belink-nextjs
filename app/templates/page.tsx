import type { Metadata } from "next";
import TemplatesCatalog from "@/components/landing/TemplatesCatalog";

export const metadata: Metadata = {
  title: "Bütün şablonlar | Belink",
  description: "Mağaza və link-in-bio səhifən üçün hazır dizaynlar: kolleksiya üzrə filtr et, rəngləri dəyiş və nümunəyə bax.",
};

interface TemplatesPageProps {
  searchParams: Promise<{ kolleksiya?: string | string[] }>;
}

export default async function TemplatesPage({ searchParams }: TemplatesPageProps) {
  const { kolleksiya } = await searchParams;
  const initial = Array.isArray(kolleksiya) ? kolleksiya[0] : kolleksiya;
  return <TemplatesCatalog initialCollection={initial} />;
}
