import type { DemoStep } from "@/lib/demo";
import { SAMPLE_PROMO, promoLabel } from "@/lib/promo";

/** /qeydiyyat/numune: ilk dəfə gələn müştərinin yolu, Google girişindən panelə qədər. */
export const SIGNUP_DEMO_PATH = "/qeydiyyat/numune";

export const SIGNUP_DEMO_STEPS = [
  { id: "giris", label: "Google ilə daxil olur", hint: "Qutunu işarələyib Google düyməsinə basın. Nümunədə real giriş olmur." },
  { id: "ad", label: "Ad və promo kod yazır", hint: `Ad özü kiçik hərfə çevrilir. Promo koda ${promoLabel(SAMPLE_PROMO.code)} yazıb yoxlayın.` },
  { id: "magaza", label: "Mağazanın adı", hint: "1/4: yazdığı istifadəçi adı hazır gəlir, istəsə dəyişir." },
  { id: "dizayn", label: "Dizayn seçir", hint: "2/4: Klassik seçili gəlir, başqasını da seçə bilər." },
  { id: "elaqe", label: "Əlaqə nömrəsi", hint: "3/4: WhatsApp nömrəsi və sosial şəbəkələr." },
  { id: "mehsul", label: "İlk məhsul", hint: "4/4: şəkil, ad və qiymət. Boş da keçə bilər." },
  { id: "hazir", label: "Mağaza hazırdır", hint: "Paketi və promo kodu burada görür. “Panelə keç” basın." },
  { id: "panel", label: "Panelinə düşür", hint: "Məhsulları burada idarə edir." },
  { id: "paket", label: "Paketlərə baxır", hint: `${promoLabel(SAMPLE_PROMO.code)} yazıbsa Standartda ${SAMPLE_PROMO.standardProducts} məhsul görür. Kodu burada da yaza bilər.` },
] as const satisfies readonly DemoStep[];

export type SignupDemoStepId = (typeof SIGNUP_DEMO_STEPS)[number]["id"];

export const isSignupDemoStep = (value: unknown): value is SignupDemoStepId => SIGNUP_DEMO_STEPS.some((s) => s.id === value);

/** Onboarding addımlarının sırası. */
export const SIGNUP_ONBOARDING: readonly SignupDemoStepId[] = ["magaza", "dizayn", "elaqe", "mehsul"];

export const signupDemoScreen = (id: string, promo = false) => `${SIGNUP_DEMO_PATH}/ekran?addim=${id}${promo ? "&promo=1" : ""}`;
