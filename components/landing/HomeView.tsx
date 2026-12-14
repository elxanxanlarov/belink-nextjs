"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Zap, ArrowRight, Store } from "lucide-react";
import Navbar from "@/components/Navbar";
import ShopsSection from "@/components/landing/ShopsSection";
import TemplatesSection from "@/components/landing/TemplatesSection";
import HeroTemplates from "@/components/landing/HeroTemplates";
import PricingSection from "@/components/landing/PricingSection";
import { useRouter } from "next/navigation";
import type { FeaturedShop } from "@/types";
import { features } from "@/data/landingData";
import GoogleIcon from "@/assets/icons/GoogleIcon";
import AuthModal from "@/components/modals/AuthModal";
import PrivacyModal from "@/components/modals/PrivacyModal";
import TermsModal from "@/components/modals/TermsModal";
import ContactModal from "@/components/modals/ContactModal";
import ImagePreviewModal from "@/components/modals/ImagePreviewModal";
import MobileBottomNav from "@/components/MobileBottomNav";

export default function HomeView({ shops }: { shops: FeaturedShop[] }) {
  const { status } = useSession();
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState("");

  const handleOpenImagePreview = (url: string) => {
    setPreviewImageUrl(url);
    setPreviewOpen(true);
  };

  return (
    <div className="min-h-screen bg-white font-sans pb-16 md:pb-0">
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onOpenTerms={() => setTermsOpen(true)}
      />
      <PrivacyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />
      <ContactModal isOpen={contactOpen} onClose={() => setContactOpen(false)} />
      <ImagePreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        imageUrl={previewImageUrl}
      />
      <Navbar
        onGoogleClick={() => setAuthOpen(true)}
        onOpenImagePreview={handleOpenImagePreview}
      />

      <section className="pt-24 pb-16 md:pt-32 md:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-x-clip">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6">
            <span className="inline-flex items-center gap-2 bg-emerald-50 text-[#1a7a4a] text-sm font-semibold px-4 py-2 rounded-full w-fit border border-emerald-100">
              <Zap size={14} className="fill-[#1a7a4a]" />
              Sənin linkin. Sənin mağazan.
            </span>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight tracking-tight">
              Bir linklə{" "}
              <span className="text-[#1a7a4a]">biznesini böyüt.</span>
            </h1>

            <p className="text-lg text-gray-500 leading-relaxed max-w-md">
              Belink ilə öz şəxsi səhifəni yarat, məhsullarını paylaş,
              müştərilərinlə daha asan əlaqə qur.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mt-2">
              {status === "authenticated" ? (
                <Link
                  href="/dashboard/products"
                  className="flex items-center justify-center gap-2.5 bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold px-7 py-3.5 rounded-full transition-all shadow-lg shadow-emerald-200 hover:shadow-xl hover:shadow-emerald-300 active:scale-95 cursor-pointer"
                >
                  <Store size={18} /> Mağazam
                </Link>
              ) : (
                <button
                  onClick={() => setAuthOpen(true)}
                  className="flex items-center justify-center gap-2.5 border border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold px-7 py-3.5 rounded-full transition-all shadow-sm cursor-pointer"
                >
                  <GoogleIcon size={20} /> Google ilə davam et
                </button>
              )}

              <button
                onClick={() => {
                  document.getElementById("niye-belink")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex items-center justify-center gap-2 border border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold px-7 py-3.5 rounded-full transition-all shadow-sm cursor-pointer"
              >
                Niyə Belink? <ArrowRight size={18} />
              </button>
            </div>

            {/* 1000+ istifadəçi hissəsi müvəqqəti deaktiv edildi */}
          </div>

          <HeroTemplates />
        </div>
      </section>

      <ShopsSection shops={shops} />

      <TemplatesSection />

      <PricingSection
        onStart={() => (status === "authenticated" ? router.push("/dashboard/plans") : setAuthOpen(true))}
      />

      <section id="niye-belink" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-[#1a7a4a] text-sm font-semibold uppercase tracking-widest">
              Niyə Belink?
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mt-3">
              Bütün ehtiyacların bir yerdə
            </h2>
            <p className="text-gray-500 mt-3 max-w-lg mx-auto text-base">
              Məhsullarını əlavə et, linklərini paylaş və müştərilərindən sifarişləri asanlıqla qəbul et.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-6 flex flex-col items-center text-center gap-3 shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-1 transition-all duration-200"
              >
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center">
                  {f.icon}
                </div>
                <h3 className="font-bold text-gray-900 text-sm">{f.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-gray-100">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xl font-bold text-[#1a7a4a]">belink</span>
          <p className="text-sm text-gray-400">© 2026 Belink. Bütün hüquqlar qorunur.</p>
          <div className="flex gap-5 text-sm text-gray-500">
            <button
              onClick={() => setTermsOpen(true)}
              className="hover:text-gray-800 transition-colors cursor-pointer"
            >
              Şərtlər
            </button>
            <button
              onClick={() => setPrivacyOpen(true)}
              className="hover:text-gray-800 transition-colors cursor-pointer"
            >
              Məxfilik
            </button>
            <button
              onClick={() => setContactOpen(true)}
              className="hover:text-gray-800 transition-colors cursor-pointer"
            >
              Əlaqə
            </button>
          </div>
        </div>
      </footer>
      <MobileBottomNav
        onOpenAuth={() => setAuthOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />
    </div>
  );
}
