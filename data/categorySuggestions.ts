/**
 * Kateqoriya seçəndə təklif olunan hazır adlar. Digər mağazaların ən çox işlətdiyi adlar
 * (/api/categories/suggestions) bunların önünə əlavə olunur.
 */
export const DEFAULT_CATEGORY_SUGGESTIONS = [
  "Qadın geyimi",
  "Kişi geyimi",
  "Uşaq geyimi",
  "Ayaqqabı",
  "Çanta",
  "Aksesuar",
  "Zinət əşyaları",
  "Saat",
  "Kosmetika",
  "Ətir",
  "Dəriyə qulluq",
  "Saça qulluq",
  "Gül və buket",
  "Hədiyyə qutuları",
  "Şirniyyat və tort",
  "Ev əşyaları",
  "Mətbəx",
  "Dekor",
  "Tekstil",
  "Elektronika",
  "Telefon aksesuarları",
  "Oyuncaq",
  "İdman",
  "Kitab",
  "Dəftərxana",
  "Əl işi",
  "Endirim",
  "Yeni gələnlər",
] as const;

/** Müqayisə üçün: böyük/kiçik hərf və artıq boşluqlar fərq etməsin. */
export function categoryKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("az");
}
