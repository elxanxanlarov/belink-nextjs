"use client";

import React, { useState } from "react";
import { BarChart3, Users, Search, Gift, Package, Store, Trash2, Clock3 } from "lucide-react";
import { CustomersTableProps, CustomerUserItem } from "@/types";
import { Table, ColumnDefinition } from "@/components/ui/Table";
import { Input } from "@/components/ui/Input";
import { AvatarImage } from "@/components/ui/AvatarImage";
import { getShopTemplate } from "@/data/shopTemplates";
import { PLAN_LAUNCH_AT, SHOP_PLANS } from "@/data/shopPlans";
import { formatAzDate, isExpiringSoon, isOverLimit } from "@/lib/shopPlan";
import { hasShop } from "@/components/admin/CustomerEtirafsModal";

type PlanFilter = "all" | "over" | "paid" | "expiring" | "expired";

const PLAN_FILTERS: { id: PlanFilter; label: string }[] = [
  { id: "all", label: "Hamısı" },
  { id: "over", label: "Limiti keçən" },
  { id: "paid", label: "Paketi olan" },
  { id: "expiring", label: "7 günə bitən" },
  { id: "expired", label: "Bitmiş" },
];

/** Buraxılışdan əvvəl də ödənişsiz limitlə müqayisə olunur ki, kimin keçdiyi görünsün. */
function isCustomerOver(c: CustomerUserItem): boolean {
  if (c.plan.plan !== "free") return isOverLimit(c.plan, c.productCount, c.categoryCount);
  const free = SHOP_PLANS.free.limits;
  return c.productCount > free.products || c.categoryCount > free.categories;
}

function matchesPlanFilter(c: CustomerUserItem, filter: PlanFilter): boolean {
  switch (filter) {
    case "over":
      return isCustomerOver(c);
    case "paid":
      return c.plan.status === "active" || c.plan.status === "grace";
    case "expiring":
      return isExpiringSoon(c.plan);
    case "expired":
      return c.plan.status === "grace" || (c.plan.plan === "free" && c.plan.expiresAt !== null);
    default:
      return true;
  }
}

function planLabel(c: CustomerUserItem): string {
  if (c.plan.status === "lifetime") return "Müddətsiz";
  if (c.plan.status === "trial") return "Sınaq";
  return SHOP_PLANS[c.plan.plan].name;
}

const TABLE_COLUMNS: ColumnDefinition[] = [
  { header: "Müştəri" },
  { header: "Mağaza Adı" },
  { header: "İstifadəçi Adı" },
  { header: "Məhsul Sayı" },
  { header: "Etiraf" },
  { header: "Paket" },
  { header: "Qeydiyyat Tarixi" },
  { header: "Bax", className: "text-right" },
];

const PLAN_LAUNCH_LABEL = PLAN_LAUNCH_AT
  ? `${formatAzDate(PLAN_LAUNCH_AT)}, saat ${new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Baku",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(PLAN_LAUNCH_AT))}-dək`
  : null;

export const CustomersTable: React.FC<CustomersTableProps> = ({
  customers,
  searchQuery,
  onSearchChange,
  onManagePlan,
  onShowStats,
  onShowEtirafs,
  onDelete,
}) => {
  const [planFilter, setPlanFilter] = useState<PlanFilter>("all");

  const filteredCustomers = customers.filter((c) => {
    if (!matchesPlanFilter(c, planFilter)) return false;
    const q = searchQuery.toLowerCase().trim();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.shopName && c.shopName.toLowerCase().includes(q)) ||
      (c.username && c.username.toLowerCase().includes(q))
    );
  });

  const emptyState = (
    <div className="p-12 text-center flex flex-col items-center gap-2">
      <Users size={36} className="text-gray-300" />
      <p className="text-sm font-bold text-gray-600">Müştəri tapılmadı</p>
      <p className="text-xs text-gray-400">Axtarışa uyğun və ya qeydiyyatdan keçmiş istifadəçi yoxdur.</p>
    </div>
  );

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden flex flex-col">
      {PLAN_LAUNCH_LABEL && (
        <div role="note" className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <Clock3 size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong>Admin xatırlatması:</strong> Mövcud müştərilərin mağazaları Bakı vaxtı ilə{" "}
            <strong>{PLAN_LAUNCH_LABEL}</strong> hazırkı vəziyyətdə qalacaq. Məhsullar silinmir; limitdən artıq olanlar
            güzəşt müddəti bitəndən sonra ictimai mağazada gizlənə bilər.
          </p>
        </div>
      )}
      <div className="p-5 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-gray-900 text-base">Qeydiyyatdan Keçmiş Müştərilər</h3>
          <p className="text-xs text-gray-400 mt-0.5">Platformadakı istifadəçilərin siyahısı</p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Ad, email, mağaza ilə axtar..."
            icon={<Search size={16} />}
            className="!rounded-full !py-2.5 !text-xs"
          />
        </div>
      </div>

      <div className="px-5 sm:px-6 py-3 flex gap-2 overflow-x-auto border-b border-gray-100" role="group" aria-label="Paket filtri">
        {PLAN_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setPlanFilter(f.id)}
            aria-pressed={planFilter === f.id}
            className={`shrink-0 min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              planFilter === f.id ? "bg-[#1a7a4a] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {f.label} ({customers.filter((c) => matchesPlanFilter(c, f.id)).length})
          </button>
        ))}
      </div>

      <Table
        columns={TABLE_COLUMNS}
        isEmpty={filteredCustomers.length === 0}
        emptyState={emptyState}
      >
        {filteredCustomers.map((customer) => (
          <tr key={customer.id} className="hover:bg-gray-50/60 transition-colors">
            <td className="px-6 py-4">
              <div className="flex items-center gap-3">
                <AvatarImage
                  src={customer.image}
                  alt={customer.name || "Customer"}
                  size={36}
                  fallbackInitials={customer.name ? customer.name[0] : "U"}
                />
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-gray-900 truncate">
                    {customer.name || "Adsız"}
                  </span>
                  <span className="text-xs text-gray-400 truncate">{customer.email}</span>
                </div>
              </div>
            </td>
            <td className="px-6 py-4 font-semibold text-gray-700">
              {customer.shopName || (
                <span className="text-xs text-gray-300 italic">Təyin edilməyib</span>
              )}
            </td>
            <td className="px-6 py-4">
              {customer.username ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a7a4a] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                  @{customer.username}
                </span>
              ) : (
                <span className="text-xs text-gray-300 italic">—</span>
              )}
            </td>
            <td className="px-6 py-4">
              <span
                title={isCustomerOver(customer) ? "Limiti keçib" : undefined}
                className={`font-bold text-xs px-2.5 py-1 rounded-full whitespace-nowrap ${
                  isCustomerOver(customer) ? "bg-red-50 text-red-800" : "bg-gray-100 text-gray-800"
                }`}
              >
                {customer.productCount} məhsul, {customer.categoryCount} kat.
              </span>
            </td>
            <td className="px-6 py-4">
              {customer.etirafCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onShowEtirafs(customer)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#8b1424] bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-full whitespace-nowrap cursor-pointer hover:bg-rose-100"
                >
                  <Gift size={12} /> Var ({customer.etirafCount})
                </button>
              ) : (
                <span className="text-xs font-semibold text-gray-400 bg-gray-50 px-2.5 py-1 rounded-full">Yox</span>
              )}
            </td>
            <td className="px-6 py-4">
              <button
                type="button"
                onClick={() => onManagePlan(customer)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  customer.plan.hasPremium
                    ? "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
                    : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Package size={13} /> {planLabel(customer)}
              </button>
              {customer.plan.hasPremium && (
                <span className="block mt-1 text-[11px] font-semibold text-gray-500 whitespace-nowrap">
                  {customer.plan.expiresAt && `${formatAzDate(customer.plan.expiresAt)} · `}
                  {getShopTemplate(customer.shopTemplate).name}
                </span>
              )}
            </td>
            <td className="px-6 py-4 text-xs text-gray-500">
              {new Date(customer.createdAt).toLocaleDateString("az-AZ", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center justify-end gap-1.5">
                {hasShop(customer) && (
                  <a
                    href={`/${customer.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Mağazaya bax"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 whitespace-nowrap"
                  >
                    <Store size={13} /> Mağaza
                  </a>
                )}
                {hasShop(customer) && (
                  <button
                    type="button"
                    onClick={() => onShowStats(customer)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 whitespace-nowrap cursor-pointer"
                  >
                    <BarChart3 size={13} /> Statistika
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onShowEtirafs(customer)}
                  title="Etiraflara bax"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 whitespace-nowrap cursor-pointer"
                >
                  <Gift size={13} /> Etiraflar
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(customer)}
                  title="Müştərini sil"
                  aria-label={`${customer.username ?? customer.email ?? "Müştərini"} sil`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-red-100 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
};

export default CustomersTable;
