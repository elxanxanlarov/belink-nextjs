"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AdminDashboardStats, AdminTabType, CustomerUserItem, StaffUser } from "@/types";
import { ADMIN_TAB_SLUGS, DEFAULT_ADMIN_STATS, adminTabFromPath } from "@/data/adminData";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminStats } from "@/components/admin/AdminStats";
import { CustomersTable } from "@/components/admin/CustomersTable";
import { AdminStatsView } from "@/components/admin/AdminStatsView";
import { FeaturedShopsManager } from "@/components/admin/FeaturedShopsManager";
import { EtirafInvitesManager } from "@/components/admin/EtirafInvitesManager";
import { CustomerEtirafsModal } from "@/components/admin/CustomerEtirafsModal";
import { CustomerPlanModal } from "@/components/admin/CustomerPlanModal";
import { CustomerStatsModal } from "@/components/admin/CustomerStatsModal";
import { TemplatesManager } from "@/components/admin/TemplatesManager";
import { CustomerPreviewManager } from "@/components/admin/CustomerPreviewManager";
import { ActivityLogView } from "@/components/admin/ActivityLogView";
import { PaymentCardsManager } from "@/components/admin/PaymentCardsManager";
import { PromoCodesManager } from "@/components/admin/PromoCodesManager";
import { PlanRequestsView } from "@/components/admin/PlanRequestsView";
import type { ResolvedPlan } from "@/lib/shopPlan";
import Swal from "sweetalert2";
import { confirmLogout, showToast } from "@/lib/swal";

export interface AdminClientPageProps {
  secretId: string;
}

export const AdminClientPage: React.FC<AdminClientPageProps> = ({ secretId }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentStaff, setCurrentStaff] = useState<StaffUser | null>(null);
  const [customers, setCustomers] = useState<CustomerUserItem[]>([]);
  const [stats, setStats] = useState<AdminDashboardStats>(DEFAULT_ADMIN_STATS);

  // Aktiv bölmə URL-dən oxunur ki, səhifə yenilənəndə eyni bölmədə qalsın.
  const pathname = usePathname();
  const activeTab = adminTabFromPath(pathname);
  const setActiveTab = (tab: AdminTabType) => {
    const slug = ADMIN_TAB_SLUGS[tab];
    window.history.pushState(null, "", `/admin-panel/${secretId}${slug ? `/${slug}` : ""}`);
    window.scrollTo(0, 0);
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [etirafCustomer, setEtirafCustomer] = useState<CustomerUserItem | null>(null);
  const [planCustomerId, setPlanCustomerId] = useState<string | null>(null);
  const [statsCustomer, setStatsCustomer] = useState<CustomerUserItem | null>(null);
  const [pendingPayments, setPendingPayments] = useState(0);

  // Gözləyən çeklərin sayı menyuda görünsün deyə bölmə açılmasa da yoxlanılır.
  useEffect(() => {
    if (!isAuthenticated) return;
    const check = () =>
      fetch("/api/admin/plan-requests?status=pending", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setPendingPayments(data.pendingCount ?? 0);
        })
        .catch(() => undefined);
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated]);

  const loadAdminData = async () => {
    try {
      setLoadingData(true);
      const res = await fetch("/api/admin/customers");
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
        setStats(data.stats || DEFAULT_ADMIN_STATS);
        setCurrentStaff(data.currentStaff || null);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleLoginSuccess = (user: StaffUser) => {
    setIsAuthenticated(true);
    setCurrentStaff(user);
    loadAdminData();
  };

  const handleLogout = async () => {
    const confirmed = await confirmLogout();
    if (!confirmed) return;

    await fetch("/api/admin/auth/logout", { method: "POST" });
    setIsAuthenticated(false);
    setCurrentStaff(null);
  };

  const handleFeaturedChange = async (orderedIds: string[]) => {
    const previous = customers;
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));
    const added = orderedIds.length > previous.filter((c) => c.isFeatured).length;
    const removed = orderedIds.length < previous.filter((c) => c.isFeatured).length;

    setCustomers((prev) =>
      prev.map((c) => {
        const order = orderById.get(c.id);
        return { ...c, isFeatured: order !== undefined, featuredOrder: order ?? null };
      })
    );

    try {
      const res = await fetch("/api/admin/featured-shops", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: orderedIds }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Dəyişikliyi yadda saxlamaq mümkün olmadı.");
      }
      showToast(
        added
          ? "Mağaza ana səhifəyə əlavə edildi"
          : removed
            ? "Mağaza ana səhifədən çıxarıldı"
            : "Sıralama yadda saxlanıldı",
        "success"
      );
    } catch (error) {
      setCustomers(previous);
      showToast(
        error instanceof Error ? error.message : "Dəyişikliyi yadda saxlamaq mümkün olmadı.",
        "error"
      );
    }
  };

  /** Müştərini silmək: istifadəçi adını yazaraq təsdiq tələb olunur, geri qaytarılmır. */
  const handleDeleteCustomer = async (customer: CustomerUserItem) => {
    const confirmText = customer.username ?? customer.email ?? customer.id;
    const result = await Swal.fire({
      title: "Müştərini silmək?",
      html: `<p style="font-size:14px;color:#4b5563;line-height:1.6">
        <b>${confirmText}</b> hesabı və bütün məlumatları silinəcək: məhsullar, kateqoriyalar,
        ödəniş tarixçəsi, etiraflar və statistika. <b>Bu əməliyyat geri qaytarılmır.</b><br/><br/>
        Təsdiq üçün <b>${confirmText}</b> yazın:</p>`,
      input: "text",
      inputPlaceholder: confirmText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Bəli, sil",
      cancelButtonText: "Ləğv et",
      reverseButtons: true,
      inputValidator: (value) => (value.trim() === confirmText ? null : "Yazdığınız ad uyğun gəlmir."),
      customClass: {
        popup: "rounded-3xl shadow-2xl font-sans border border-gray-100",
        confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-red-600 text-white hover:bg-red-700 cursor-pointer",
        cancelButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-gray-100 text-gray-700 cursor-pointer mr-2",
        input: "rounded-2xl text-sm",
      },
      buttonsStyling: false,
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Müştəri silinmədi.");
      setCustomers((prev) => prev.filter((c) => c.id !== customer.id));
      showToast("Müştəri silindi", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Müştəri silinmədi.", "error");
    }
  };

  const handlePlanUpdated = (id: string, plan: ResolvedPlan) =>
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, plan } : c)));

  const planCustomer = customers.find((c) => c.id === planCustomerId) ?? null;

  if (loadingData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-emerald-50/40 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1a7a4a] text-white flex items-center justify-center font-extrabold text-xl shadow-lg shadow-emerald-100 animate-pulse">
            b
          </div>
          <div className="w-6 h-6 border-2 border-[#1a7a4a] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-gray-500">Yüklənir...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginForm secretId={secretId} onSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <AdminSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        currentStaff={currentStaff}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        badges={{ payments: pendingPayments }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          activeTab={activeTab}
          currentStaff={currentStaff}
          onRefresh={loadAdminData}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        <main className="p-4 sm:p-8 flex flex-col gap-6 max-w-7xl">
          <AdminStats stats={stats} />

          {activeTab === "customers" && (
            <CustomersTable
              customers={customers}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onManagePlan={(c) => setPlanCustomerId(c.id)}
              onShowStats={setStatsCustomer}
              onShowEtirafs={setEtirafCustomer}
              onDelete={handleDeleteCustomer}
            />
          )}

          {activeTab === "payments" && <PlanRequestsView onPendingCount={setPendingPayments} />}

          {activeTab === "cards" && <PaymentCardsManager />}

          {activeTab === "promo" && <PromoCodesManager />}

          {activeTab === "activity" && <ActivityLogView />}

          {activeTab === "etiraf" && <EtirafInvitesManager />}

          {activeTab === "homeShops" && (
            <FeaturedShopsManager customers={customers} onChange={handleFeaturedChange} />
          )}

          {activeTab === "templates" && <TemplatesManager customers={customers} />}

          {activeTab === "preview" && <CustomerPreviewManager secretId={secretId} customers={customers} />}

          {activeTab === "stats" && <AdminStatsView />}
        </main>
      </div>

      {planCustomer && (
        <CustomerPlanModal
          customer={planCustomer}
          onClose={() => setPlanCustomerId(null)}
          onUpdated={handlePlanUpdated}
        />
      )}

      {statsCustomer && (
        <CustomerStatsModal
          shop={{
            id: statsCustomer.id,
            title: statsCustomer.shopName || statsCustomer.name || statsCustomer.username || "Mağaza",
          }}
          onClose={() => setStatsCustomer(null)}
        />
      )}

      {etirafCustomer && (
        <CustomerEtirafsModal customer={etirafCustomer} onClose={() => setEtirafCustomer(null)} />
      )}
    </div>
  );
};

export default AdminClientPage;
