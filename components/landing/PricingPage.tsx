"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, ChevronDown, Gift } from "lucide-react";
import { PlanCards } from "@/components/dashboard/PlanCards";
import { landingPlanAction } from "@/components/landing/PricingSection";
import AuthModal from "@/components/modals/AuthModal";
import TermsModal from "@/components/modals/TermsModal";
import {
  CUSTOM_DESIGN_GIFT,
  EARLY_GIFT,
  EXPIRED_GRACE_DAYS,
  EXPIRING_SOON_DAYS,
  FREE_TRIAL_DAYS,
  SHOP_PLANS,
  type PlanId,
  type PlanOffer,
  type PlanPromo,
} from "@/data/shopPlans";

const { free, standard, pro } = SHOP_PLANS;

/** Cavablardakı rəqəmlər paket datasından gəlir: limit dəyişəndə mətn də özü yenilənir. */
interface FaqItem {
  q: string;
  a: string[];
  gift?: boolean;
  /** Yalnız 14 günlük sınaq təklif olunanda göstərilir. */
  trial?: boolean;
}

const FAQ: FaqItem[] = [
  {
    q: `${CUSTOM_DESIGN_GIFT.title} nədir?`,
    gift: true,
    a: [
      "Pro paket alan hər mağazaya hədiyyə olaraq ona özəl dizayn hazırlayırıq. Bu, hazır şablonlardan biri deyil: mağazanızın görünüşü sizin üçün sıfırdan yığılır.",
      "Necə işləyir: Pro paketi aldıqdan sonra WhatsApp-da bizə istədiyiniz rəngləri, üslubu (sadə, lüks, oynaq, minimal…), loqonuzu və bəyəndiyiniz nümunələri yazırsınız. Dizayner mağazanın quruluşunu (üz şəkli, məhsul kartları, kateqoriyalar, düymələr) məhsullarınıza uyğun qurur.",
      "Dizayn 24 saat ərzində hazır olur və mağazanıza birbaşa qoşulur. Hədiyyə Pro-nun bütün müddətlərinə (1 ay, 3 ay, 6 ay, 1 il) daxildir, ayrıca ödəniş yoxdur. Dizayn Pro paket aktiv olduqca mağazanızda qalır.",
    ],
  },
  {
    q: "Ödənişsiz sınaq necə işləyir?",
    trial: true,
    a: [
      `Qeydiyyatdan keçən hər yeni mağaza ${FREE_TRIAL_DAYS} gün Standart paketi tam ödənişsiz istifadə edir: bütün şablonlar və rənglər, reklam bannerləri, ${standard.limits.products} məhsul, hər məhsula ${standard.limits.images} şəkil və ${standard.statsDays} günlük statistika. Kart tələb olunmur.`,
      `Sınaq bitəndə mağaza ödənişsiz paketə keçir: Klassik dizayn, ${free.limits.products} məhsul, ${free.limits.categories} kateqoriya və hər məhsula ${free.limits.images} şəkil. Şablon və bannerləri saxlamaq üçün Standart və ya Pro paket seçə bilərsən.`,
    ],
  },
  {
    q: "Paketlər arasında fərq nədir?",
    a: [
      `${free.name}: ${free.limits.products} məhsul, hər məhsula ${free.limits.images} şəkil, səbət və WhatsApp sifarişi, Klassik dizayn, son ${free.statsDays} günün baxış sayı.`,
      `${standard.name}: ${standard.limits.products} məhsul, hər məhsula ${standard.limits.images} şəkil, bütün şablonlar, mağazanın yuxarısında reklam bannerləri (endirim, yeni kolleksiya, bayram afişası), ${standard.statsDays} günlük statistika və ən çox baxılan 5 məhsul.`,
      `${pro.name}: ${pro.limits.products} məhsul, hər məhsula ${pro.limits.images} şəkil, Standartdakı hər şey, 12 aylıq tam statistika, müştərilərin haradan gəldiyi (Instagram, TikTok, Facebook, WhatsApp, Google) və hədiyyə özəl dizayn.`,
    ],
  },
  {
    q: "Hər məhsula neçə şəkil yükləyə bilərəm?",
    a: [
      `${free.name} paketdə ${free.limits.images}, ${standard.name} paketdə ${standard.limits.images}, ${pro.name} paketdə ${pro.limits.images} şəkil. Alıcı məhsulu bütün tərəflərdən görə bilsin deyə çox şəkil satışa kömək edir.`,
      "Paket kiçiləndə əvvəl yüklədiyin şəkillər silinmir: mağazada paketə sığan qədəri görünür, paketi yüksəldəndə hamısı yenidən çıxır.",
    ],
  },
  {
    q: "Məhsullarım silinərmi?",
    a: [
      "Xeyr. Limitdən artıq məhsullar silinmir, sadəcə mağazada gizlənir və panelində qalır. Paket alanda hamısı dərhal yenidən görünür.",
    ],
  },
  {
    q: "Paketi necə alım?",
    a: [
      "Panelin Paketlər bölməsində paketi və müddəti seç, düyməyə bas. Sifariş WhatsApp vasitəsilə təsdiqlənir və ödənişdən sonra paket aktiv olur.",
      "Uzun müddət seçəndə qənaət artır: 1 illik paket aylıq ödənişdən təxminən dörddə bir ucuz başa gəlir.",
    ],
  },
  {
    q: "Paketin vaxtı bitəndə nə olur?",
    a: [
      `Bitməsinə ${EXPIRING_SOON_DAYS} gün qalmış paneldə xəbərdarlıq görürsən. Vaxt bitəndən sonra da ${EXPIRED_GRACE_DAYS} gün hər şey əvvəlki kimi işləyir ki, rahat yeniləyəsən.`,
      "Yeniləməsən, mağaza ödənişsiz paketin limitlərinə keçir. Məhsulların, şəkillərin və statistikan silinmir.",
    ],
  },
  {
    q: "Statistikada nələri görəcəyəm?",
    a: [
      "Mağazanın və hər məhsulun neçə dəfə açıldığını, neçə nəfərin baxdığını, səbətə atılanları və WhatsApp-a keçidləri. Öz baxışların sayılmır, rəqəmlər real alıcılarındır.",
      `Pro paketdə əlavə olaraq alıcıların haradan gəldiyini (Instagram, TikTok, Facebook, WhatsApp, Google və ya birbaşa link) və ${pro.statsDays === 365 ? "12 aylıq" : `${pro.statsDays} günlük`} tarixçəni görürsən. Belə hansı reklamın işlədiyini bilirsən.`,
    ],
  },
];

/** Hədiyyə linki ilə gələn ilk müştəriyə 14 günlük sınaq əvəzinə 2 aylıq hədiyyə izah olunur. */
const GIFT_FAQ: FaqItem = {
  q: `${EARLY_GIFT.months} aylıq hədiyyə necə işləyir?`,
  a: [
    `İlk müştərilərimizə özəl hədiyyədir: Standart paket ${EARLY_GIFT.months} ay tam ödənişsizdir. Bütün şablonlar və rənglər, reklam bannerləri, ${standard.limits.products} məhsul, hər məhsula ${standard.limits.images} şəkil və ${standard.statsDays} günlük statistika açılır. Kart tələb olunmur.`,
    `Mağazanızı açdığınız Google hesabı ilə daxil olub "Hədiyyəni aktiv et" düyməsinə basın. ${EARLY_GIFT.months} ay sonra avtomatik bitir, sizdən heç nə tutulmur və məhsullarınız silinmir.`,
  ],
};

const INTRO: Record<PlanOffer | "none", { title: string; text: string }> = {
  trial: {
    title: "Ödənişsiz başla, böyüdükcə paket seç",
    text: `Standart paketi ${FREE_TRIAL_DAYS} gün ödənişsiz sına. Kart tələb olunmur.`,
  },
  gift: {
    title: `Standart paket ${EARLY_GIFT.months} ay sizə özəl hədiyyə 🎁`,
    text: "Bizimlə ilk gündən olduğunuz üçün. Heç bir ödəniş və kart tələb olunmur.",
  },
  giftClaimed: {
    title: `${EARLY_GIFT.months} ay sizə özəl hədiyyəniz aktivdir 🎁`,
    text: "Standart paketin bütün imkanları açıqdır. Hədiyyə bitəndən sonra istədiyiniz paketi seçə bilərsiniz.",
  },
  none: { title: "Böyüdükcə paket seç", text: "Mağazana uyğun paketi və müddəti seç. Uzun müddətdə qənaət artır." },
};

function faqFor(offer: PlanOffer | null): FaqItem[] {
  if (offer === "trial") return FAQ;
  if (offer === null) return FAQ.filter((item) => !item.trial);
  return FAQ.map((item) => (item.trial ? GIFT_FAQ : item));
}

/** /paketler: yalnız paketlər. Telefonda kartlar alt-alta, müddət seçimi ekranın altında sabitdir; alt menyu yoxdur. */
export default function PricingPage({ offer = "trial", promo = null }: { offer?: PlanOffer | null; promo?: PlanPromo | null }) {
  const { status } = useSession();
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const intro = INTRO[offer ?? "none"];
  const onStart = (id: PlanId) => {
    if (offer === "gift" && id === "standard") router.push("/hediyye");
    else if (status === "authenticated") router.push("/dashboard/plans");
    else setAuthOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} onOpenTerms={() => setTermsOpen(true)} />
      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-[#1a7a4a]">
            belink
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 min-h-10 px-4 rounded-full text-sm font-semibold text-gray-700 hover:bg-gray-100"
          >
            <ArrowLeft size={16} /> Ana səhifə
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-14 pb-40 md:pb-20">
        <div className="flex flex-col items-center text-center gap-3 max-w-2xl mx-auto mb-8 md:mb-12">
          <span className="rounded-full px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] font-bold bg-[#e3f4e9] text-[#1a7a4a]">
            Paketlər
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#0b2a20]">
            {intro.title}
          </h1>
          <p className="text-gray-500 md:text-lg leading-relaxed">
            {intro.text}
          </p>
        </div>

        <PlanCards layout="stack" highlight="standard" offer={offer} promo={promo} renderAction={landingPlanAction(onStart, offer)} />

        <section aria-labelledby="faq" className="mt-10 md:mt-16 max-w-2xl mx-auto">
          <h2 id="faq" className="text-xl md:text-2xl font-extrabold text-gray-900 mb-4">
            Tez-tez verilən suallar
          </h2>
          <div className="flex flex-col gap-2.5">
            {faqFor(offer).map((item) => (
              <details
                key={item.q}
                open={item.gift}
                className={`group rounded-2xl border px-5 open:shadow-sm ${
                  item.gift
                    ? "bg-gradient-to-br from-amber-50 via-rose-50 to-emerald-50 border-amber-200"
                    : "bg-white border-gray-100"
                }`}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-sm md:text-base font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-2.5">
                    {item.gift && (
                      <span className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-amber-400 to-rose-500 text-white">
                        <Gift size={16} />
                      </span>
                    )}
                    {item.q}
                  </span>
                  <ChevronDown size={18} className="shrink-0 text-gray-400 transition-transform group-open:rotate-180" />
                </summary>
                <div className="flex flex-col gap-2.5 pb-4 text-sm leading-relaxed text-gray-600">
                  {item.a.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
