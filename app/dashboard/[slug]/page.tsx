"use client";

import Preloader from "@/components/ui/Preloader";
import React, { use, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { DashboardProduct, DashboardTab, UserProfileData } from "@/types";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { showToast } from "@/lib/swal";

const TABS: DashboardTab[] = ["products", "design", "profile", "plans", "stats"];
const toTab = (slug: string): DashboardTab | null => TABS.find((t) => t === slug) ?? null;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default function DashboardSlugPage({ params }: PageProps) {
  const { slug } = use(params);
  const { status } = useSession();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<DashboardTab>(toTab(slug) ?? "products");
  const [products, setProducts] = useState<DashboardProduct[]>([]);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tab = toTab(slug);
    if (tab) setActiveTab(tab);
  }, [slug]);

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    router.push(`/dashboard/${tab}`);
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [productsRes, profileRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/user/profile"),
      ]);

      if (productsRes.ok) {
        const prodData = await productsRes.json();
        setProducts(prodData.products || []);
      }

      if (profileRes.ok) {
        const profData = await profileRes.json();
        setProfile(profData.user || null);
      }
    } catch {
      showToast("Məlumatları yükləyərkən xəta baş verdi", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/");
    } else if (status === "authenticated") {
      loadDashboardData();
    }
  }, [status, router]);

  const handleOpenAdd = () => {
    if (!profile?.whatsappPhone) {
      Swal.fire({
        title: "WhatsApp Nömrəsi Tələb Olunur",
        text: "Məhsul yaratmaq üçün əvvəlcə profilinizdə WhatsApp nömrənizi qeyd etməlisiniz ki, müştərilər sizinlə əlaqə saxlaya bilsin.",
        icon: "info",
        confirmButtonText: "Profilə Get",
        showCancelButton: true,
        cancelButtonText: "Bağla",
        customClass: {
          popup: "rounded-3xl shadow-2xl font-sans border border-gray-100",
          confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-[#1a7a4a] text-white cursor-pointer mr-2",
          cancelButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-gray-100 text-gray-700 cursor-pointer",
        },
        buttonsStyling: false,
      }).then((result) => {
        if (result.isConfirmed) {
          router.push("/dashboard/profile?phoneInput=true");
          setActiveTab("profile");
        }
      });
      return;
    }
    router.push("/dashboard/products/new");
  };

  const handleEdit = (product: DashboardProduct) => {
    router.push(`/dashboard/products/${product.id}/edit`);
  };

  const handleDelete = async (productId: string) => {
    const result = await Swal.fire({
      title: "Məhsulu silmək istəyirsiniz?",
      text: "Bu əməliyyat geri qaytarılmır.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Bəli, sil",
      cancelButtonText: "Ləğv et",
      customClass: {
        popup: "rounded-3xl shadow-2xl font-sans border border-gray-100",
        confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-red-600 text-white cursor-pointer mr-2",
        cancelButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-gray-100 text-gray-700 cursor-pointer",
      },
      buttonsStyling: false,
    });

    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Silinmədi.");

      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setProfile((prev) => (prev ? { ...prev, productCount: Math.max(0, prev.productCount - 1) } : prev));
      showToast("Məhsul silindi", "success");
    } catch {
      showToast("Məhsul silinərkən xəta baş verdi", "error");
    }
  };

  const handleToggleFeatured = async (product: DashboardProduct) => {
    const featured = !product.featured;
    // Dərhal göstər; xəta olsa geri qaytar.
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, featured } : p)));
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured }),
      });
      if (!res.ok) throw new Error();
      showToast(featured ? "Seçilmişlərə əlavə edildi" : "Seçilmişlərdən çıxarıldı", "success");
    } catch {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, featured: !featured } : p)));
      showToast("Dəyişiklik saxlanmadı", "error");
    }
  };

  const handleProfileUpdated = (updated: UserProfileData) => {
    setProfile(updated);
  };

  if (status === "loading" || (loading && !profile)) {
    return <Preloader fullScreen text="Yüklənir..." />;
  }

  return (
    <DashboardShell
      activeTab={activeTab}
      onTabChange={handleTabChange}
      profile={profile}
      products={products}
      loading={loading}
      onAdd={handleOpenAdd}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onToggleFeatured={handleToggleFeatured}
      onProfileUpdated={handleProfileUpdated}
    />
  );
}
