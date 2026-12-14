import type { DemoStep } from "@/lib/demo";
import type { PreviewStateId } from "@/lib/planPreview";
import type { DashboardTab } from "@/types";

/** /hediyye/numune: hədiyyə linkini alan müştərinin yolu, addım-addım. */
export const GIFT_DEMO_PATH = "/hediyye/numune";

export const GIFT_DEMO_STEPS = [
  { id: "mesaj", label: "Mesaj gəlir", hint: "Müştəri bu mesajı WhatsApp-da alır. Linkə basın." },
  { id: "giris", label: "Linkə daxil olur", hint: "Yaşıl düymə Google girişini açır. Nümunədə giriş tələb olunmur." },
  { id: "hediyye", label: "Hədiyyəni görür", hint: "Promo kodu varsa yazır (promo1 yoxlayın), sonra “Hədiyyəni aktiv et” basır." },
  { id: "aktiv", label: "Aktiv oldu", hint: "2 ay dərhal başladı, sizə Telegram bildirişi gəlir. “Şablon seç” basın." },
  { id: "dizayn", label: "Dizaynı qurur", hint: "Klassik seçili gəlir, istədiyini seçə bilər. Axıra qədər keçin." },
  { id: "panel", label: "Panelinə düşür", hint: "Standart paket açıqdır. Menyudakı bölmələrə də baxa bilərsiniz." },
  { id: "paket", label: "Paketini yoxlayır", hint: "Hədiyyənin nə vaxt bitdiyi burada yazılır." },
  { id: "magaza", label: "Alıcı nə görür", hint: "Müştərinin öz alıcılarına görünən mağaza." },
  { id: "bitir", label: "Bitməyə 4 gün qalır", hint: "Panelə girəndə xatırlatma görür." },
  { id: "bitdi", label: "Hədiyyə bitir", hint: "Ödənişsiz paketə keçir: 30-dan artıq məhsul gizlənir, silinmir." },
  { id: "yeni", label: "Yeni hesab girsə", hint: "Linki hədiyyə tarixindən sonra qeydiyyatdan keçən biri açsa." },
] as const satisfies readonly DemoStep[];

export type GiftDemoStepId = (typeof GIFT_DEMO_STEPS)[number]["id"];

export const isGiftDemoStep = (value: unknown): value is GiftDemoStepId => GIFT_DEMO_STEPS.some((s) => s.id === value);

/** Panel ekranları: hansı paket vəziyyəti və hansı bölmə. */
export const GIFT_DEMO_PANELS: Partial<Record<GiftDemoStepId, { state: PreviewStateId; tab: DashboardTab }>> = {
  dizayn: { state: "giftActive", tab: "design" },
  panel: { state: "giftActive", tab: "products" },
  paket: { state: "giftActive", tab: "plans" },
  bitir: { state: "giftExpiring", tab: "products" },
  bitdi: { state: "giftEnded", tab: "products" },
};

/** Çərçivənin içindəki ekran. `setup=1` dizayn köməkçisini açır. */
export const giftDemoScreen = (id: string, promo = false) =>
  `${GIFT_DEMO_PATH}/ekran?addim=${id}${id === "dizayn" ? "&setup=1" : ""}${promo ? "&promo=1" : ""}`;
