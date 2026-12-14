import { SHOP_TEMPLATES, isRestrictedTemplate } from "@/data/shopTemplates";
import { getAdminSession } from "@/lib/adminSession";
import type { ShopTemplate } from "@/types";

/** Nümunə səhifəsi üçün premium şablon; qaralama və xüsusi dizaynı yalnız admin görür. */
export async function findViewableTemplate(id: string): Promise<ShopTemplate | null> {
  const template = SHOP_TEMPLATES.find((t) => t.premium && t.id === id);
  if (!template) return null;
  if (isRestrictedTemplate(template) && !(await getAdminSession())) return null;
  return template;
}
