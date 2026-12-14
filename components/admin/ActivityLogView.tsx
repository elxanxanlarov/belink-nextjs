"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Crown,
  ExternalLink,
  Link2,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  PackagePlus,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { SHOP_PLANS, isPaidPlanId } from "@/data/shopPlans";
import { TRAFFIC_SOURCE_LABELS, isTrafficSource } from "@/lib/trackShared";
import {
  ACTIVITY_GROUPS,
  ACTIVITY_LABELS,
  type ActivityGroup,
  type ActivityItem,
  type ActivityResponse,
  type ActivitySummary,
  type ActivityType,
} from "@/lib/activityShared";

const REFRESH_MS = 30_000;
const TZ = "Asia/Baku";

const TYPE_STYLE: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  signup: { icon: UserPlus, className: "bg-emerald-100 text-emerald-700" },
  login: { icon: LogIn, className: "bg-sky-100 text-sky-700" },
  logout: { icon: LogOut, className: "bg-gray-100 text-gray-500" },
  order: { icon: MessageCircle, className: "bg-[#25d366] text-white" },
  product_create: { icon: PackagePlus, className: "bg-violet-100 text-violet-700" },
  product_delete: { icon: Trash2, className: "bg-red-100 text-red-600" },
  shop_link: { icon: Link2, className: "bg-teal-100 text-teal-700" },
  plan_change: { icon: Crown, className: "bg-amber-100 text-amber-700" },
  plan_request: { icon: ShoppingCart, className: "bg-orange-100 text-orange-700" },
};

const timeFmt = new Intl.DateTimeFormat("az-AZ", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("az-AZ", { timeZone: TZ, day: "numeric", month: "long", weekday: "long" });
/** Bakı günü "YYYY-MM-DD" (qruplaşdırma üçün). */
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

function dayLabel(key: string, sample: Date): string {
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86_400_000));
  if (key === today) return "Bu gün";
  if (key === yesterday) return "Dünən";
  return dayFmt.format(sample);
}

const money = (n: number) => `${Math.round(n * 100) / 100} AZN`;

/** Hadisənin bir cümləlik təsviri. */
function describe(item: ActivityItem): string {
  const m = item.meta ?? {};
  switch (item.type) {
    case "signup":
      return "qeydiyyatdan keçdi";
    case "login":
      return "panelə daxil oldu";
    case "logout":
      return "hesabdan çıxdı";
    case "order":
      return `${m.kind === "cart" ? "səbətdən" : "məhsul səhifəsindən"} WhatsApp sifarişi${m.total ? ` · ${money(m.total)}` : ""}`;
    case "product_create":
      return `“${m.title ?? "məhsul"}” əlavə etdi`;
    case "product_delete":
      return `“${m.title ?? "məhsul"}” sildi`;
    case "shop_link":
      return `belink.az/${m.username ?? ""} linkini seçdi`;
    case "plan_change": {
      const who = m.staff ? ` · ${m.staff}` : "";
      if (m.action === "activate" && isPaidPlanId(m.plan)) {
        return `${SHOP_PLANS[m.plan].name} paketi aktiv edildi · ${m.months} ay · ${money(m.amount ?? 0)}${who}`;
      }
      if (m.action === "deactivate") return `paket söndürüldü, ödənişsiz paketə keçdi${who}`;
      if (m.action === "lifetime") return `müddətsiz premium verildi${who}`;
      if (m.action === "setExpiry") return `paketin bitmə tarixi dəyişdirildi${who}`;
      if (m.action === "trial") return "Standart paketin 14 günlük ödənişsiz sınağını başlatdı";
      if (m.action === "promo") return `promo kod yazdı: ${m.code ?? ""}`;
      if (m.action === "gift" && m.staff) return `Standart paket hədiyyə verildi: ${m.months ?? 2} ay ödənişsiz${who}`;
      if (m.action === "gift") return `ilk müştəri hədiyyəsini aktiv etdi: Standart, ${m.months ?? 2} ay ödənişsiz`;
      if (m.action === "reject") return `ödəniş çeki rədd edildi${who}`;
      return `paket dəyişdi${who}`;
    }
    case "plan_request":
      return isPaidPlanId(m.plan)
        ? `${SHOP_PLANS[m.plan].name} paketi üçün ödəniş çeki göndərdi · ${m.months} ay · ${money(m.amount ?? 0)} · təsdiq gözləyir`
        : "paket üçün ödəniş çeki göndərdi";
  }
}

/** Jurnalın bir səhifəsi; alınmasa `null`. */
async function fetchPage(url: string): Promise<ActivityResponse | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    return res.ok ? ((await res.json()) as ActivityResponse) : null;
  } catch {
    return null;
  }
}

export const ActivityLogView: React.FC = () => {
  const [group, setGroup] = useState<ActivityGroup>("all");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [summary, setSummary] = useState<ActivitySummary | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [pagesLoaded, setPagesLoaded] = useState(1);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const buildUrl = useCallback(
    (cursor?: string) => {
      const params = new URLSearchParams();
      if (group !== "all") params.set("group", group);
      if (debounced) params.set("q", debounced);
      if (cursor) params.set("cursor", cursor);
      return `/api/admin/activity?${params}`;
    },
    [group, debounced]
  );
  const firstUrl = buildUrl();
  // Filtr dəyişib, amma yeni nəticə hələ gəlməyib.
  const loading = loadedUrl !== firstUrl;

  /** Birinci səhifənin nəticəsini ekrana yazır. */
  const applyFirst = useCallback((url: string, data: ActivityResponse | null) => {
    if (data) {
      setItems(data.items);
      setNextCursor(data.nextCursor);
      setSummary(data.summary);
      setPagesLoaded(1);
      setUpdatedAt(new Date());
    }
    setFailed(data === null);
    setLoadedUrl(url);
  }, []);

  /** Birinci səhifəni yenidən yükləyir (düymə ilə və hər 30 saniyədən bir). */
  const loadFirst = useCallback(async () => {
    const id = ++requestId.current;
    const data = await fetchPage(firstUrl);
    if (id === requestId.current) applyFirst(firstUrl, data);
  }, [firstUrl, applyFirst]);

  // Filtr və ya axtarış dəyişəndə.
  useEffect(() => {
    const id = ++requestId.current;
    fetchPage(firstUrl).then((data) => {
      if (id === requestId.current) applyFirst(firstUrl, data);
    });
  }, [firstUrl, applyFirst]);

  const refresh = async () => {
    setRefreshing(true);
    await loadFirst();
    setRefreshing(false);
  };

  // Yalnız birinci səhifəyə baxılanda avtomatik yenilənir ki, "daha çox" ilə açılan siyahı itməsin.
  useEffect(() => {
    if (pagesLoaded > 1) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadFirst();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [loadFirst, pagesLoaded]);

  const loadMore = async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(nextCursor), { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data: ActivityResponse = await res.json();
      setItems((prev) => [...prev, ...data.items]);
      setNextCursor(data.nextCursor);
      setPagesLoaded((n) => n + 1);
    } catch {
      // düymə qalır, yenidən cəhd etmək olar
    } finally {
      setLoadingMore(false);
    }
  };

  const days: { key: string; label: string; items: ActivityItem[] }[] = [];
  for (const item of items) {
    const date = new Date(item.createdAt);
    const key = dayKey(date);
    const last = days[days.length - 1];
    if (last?.key === key) last.items.push(item);
    else days.push({ key, label: dayLabel(key, date), items: [item] });
  }

  const cards: [string, string, string][] = summary
    ? [
        ["Bu gün giriş", String(summary.logins), "text-sky-700"],
        ["Yeni qeydiyyat", String(summary.signups), "text-emerald-700"],
        ["WhatsApp sifarişi", String(summary.orders), "text-[#128c4a]"],
        ["Sifarişlərin məbləği", money(summary.orderTotal), "text-gray-900"],
      ]
    : [];

  return (
    <div className="flex flex-col gap-5">
      {cards.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {cards.map(([label, value, color]) => (
            <div key={label} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
              <p className={`mt-1.5 text-2xl font-black tabular-nums ${color}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xs p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Mağaza, link, ad və ya e-poçt ilə axtar"
              className="w-full min-h-11 pl-10 pr-4 rounded-2xl bg-gray-50 border border-gray-100 text-sm outline-none focus:border-[#1a7a4a] focus:bg-white"
            />
          </label>
          <button
            onClick={refresh}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-2xl bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-700 cursor-pointer"
          >
            <RefreshCw size={15} className={loading || refreshing ? "animate-spin" : ""} /> Yenilə
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {(Object.keys(ACTIVITY_GROUPS) as ActivityGroup[]).map((id) => (
            <button
              key={id}
              onClick={() => setGroup(id)}
              aria-pressed={group === id}
              className={`shrink-0 min-h-10 px-4 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                group === id ? "bg-[#1a7a4a] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {ACTIVITY_GROUPS[id].label}
            </button>
          ))}
        </div>

        {updatedAt && (
          <p className="text-[11px] text-gray-400">
            Son yenilənmə: {timeFmt.format(updatedAt)} · hər 30 saniyədən bir avtomatik yenilənir
          </p>
        )}
      </div>

      {failed ? (
        <p className="bg-white rounded-3xl border border-gray-100 p-10 text-center text-sm font-semibold text-red-700">
          Jurnal yüklənmədi. Yenidən cəhd edin.
        </p>
      ) : loading && items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-16 flex justify-center">
          <Loader2 size={26} className="animate-spin text-[#1a7a4a]" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
          <p className="text-sm font-bold text-gray-700">Hələ qeyd yoxdur</p>
          <p className="mt-1 text-xs text-gray-400">
            Girişlər, qeydiyyatlar, WhatsApp sifarişləri və məhsul dəyişiklikləri baş verdikcə burada görünəcək.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {days.map((day) => (
            <section key={day.key} className="flex flex-col gap-2">
              <h3 className="px-1 text-xs font-extrabold uppercase tracking-wider text-gray-400">
                {day.label} · {day.items.length}
              </h3>
              <ul className="bg-white rounded-3xl border border-gray-100 shadow-xs divide-y divide-gray-50 overflow-hidden">
                {day.items.map((item) => (
                  <ActivityRow key={item.id} item={item} />
                ))}
              </ul>
            </section>
          ))}

          {nextCursor && (
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="self-center inline-flex items-center gap-2 min-h-11 px-6 rounded-full bg-white border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-60"
            >
              {loadingMore && <Loader2 size={15} className="animate-spin" />} Daha çox göstər
            </button>
          )}
        </div>
      )}
    </div>
  );
};

function ActivityRow({ item }: { item: ActivityItem }) {
  const style = TYPE_STYLE[item.type] ?? TYPE_STYLE.login;
  const Icon = style.icon;
  const user = item.user;
  const who = user?.shopName || user?.name || item.meta?.name || item.meta?.email || "Naməlum istifadəçi";
  const handle = user?.username && !user.username.startsWith("pending_") ? user.username : null;
  const email = user?.email ?? item.meta?.email ?? null;
  const order = item.type === "order" ? item.meta : null;
  const source = order && isTrafficSource(order.source) ? TRAFFIC_SOURCE_LABELS[order.source] : null;

  return (
    <li className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
      <span className={`shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center ${style.className}`}>
        <Icon size={18} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-gray-900 leading-snug">
              <span className="inline-flex items-center gap-1.5 align-middle font-extrabold">
                {user?.image && (
                  <Image src={user.image} alt="" width={18} height={18} unoptimized className="rounded-full object-cover" />
                )}
                {who}
              </span>{" "}
              <span className="text-gray-600">{describe(item)}</span>
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-gray-400">
              <span className="font-bold text-gray-500">{ACTIVITY_LABELS[item.type]}</span>
              {handle && (
                <a
                  href={`/${handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-[#1a7a4a] hover:underline"
                >
                  belink.az/{handle} <ExternalLink size={10} />
                </a>
              )}
              {email && <span className="truncate">{email}</span>}
              {source && <span>Mənbə: {source}</span>}
            </p>
          </div>
          <time dateTime={item.createdAt} className="shrink-0 text-xs font-bold tabular-nums text-gray-400">
            {timeFmt.format(new Date(item.createdAt))}
          </time>
        </div>

        {order?.items && order.items.length > 0 && (
          <div className="mt-2.5 rounded-2xl bg-gray-50 border border-gray-100 px-3.5 py-2.5">
            <ul className="flex flex-col gap-1">
              {order.items.map((line, i) => (
                <li key={`${line.title}-${i}`} className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate text-gray-700">
                    <span className="font-bold tabular-nums">{line.quantity}×</span> {line.title}
                  </span>
                  <span className="shrink-0 font-bold tabular-nums text-gray-600">{money(line.price * line.quantity)}</span>
                </li>
              ))}
            </ul>
            {typeof order.total === "number" && (
              <p className="mt-2 pt-2 border-t border-gray-200 flex justify-between text-xs font-extrabold text-gray-900">
                <span>Cəmi</span>
                <span className="tabular-nums">{money(order.total)}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default ActivityLogView;
