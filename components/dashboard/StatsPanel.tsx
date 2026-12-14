"use client";

import React, { useState } from "react";
import Image from "next/image";
import { cldImage } from "@/lib/cloudinaryUrl";
import { BAKU_OFFSET_MS } from "@/lib/shopPlan";
import { TRAFFIC_SOURCE_LABELS } from "@/lib/trackShared";
import type { StatsDailyPoint, StatsProductRow, StatsSourceRow, StatsTotals } from "@/types";

type Metric = "views" | "visitors" | "whatsappClicks";

const METRIC_LABELS: Record<Metric, string> = {
  views: "Mağaza baxışı",
  visitors: "Ziyarətçi",
  whatsappClicks: "WhatsApp kliki",
};

const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];

const shortDay = (date: string) => `${Number(date.slice(8))} ${MONTHS_SHORT[Number(date.slice(5, 7)) - 1]}`;
/** "1 388": server və brauzerdə eyni nəticə üçün toLocaleString işlədilmir. */
const num = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, " ");

interface ChartPoint {
  key: string;
  label: string;
  value: number;
}

/** Uzun dövrdə günlər həftəyə yığılır ki, sütunlar oxunaqlı qalsın. */
function toPoints(daily: StatsDailyPoint[], metric: Metric): ChartPoint[] {
  if (daily.length <= 31) return daily.map((d) => ({ key: d.date, label: shortDay(d.date), value: d[metric] }));
  const points: ChartPoint[] = [];
  for (let end = daily.length; end > 0; end -= 7) {
    const week = daily.slice(Math.max(0, end - 7), end);
    points.unshift({
      key: week[0].date,
      label: `${shortDay(week[0].date)} – ${shortDay(week[week.length - 1].date)}`,
      value: week.reduce((sum, d) => sum + d[metric], 0),
    });
  }
  return points;
}

/** Ox üçün yuvarlaq maksimum. */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  const candidate = [1, 2, 2.5, 5, 10].find((m) => m * step >= value) ?? 10;
  return candidate * step;
}

export function DailyChart({ daily, metrics }: { daily: StatsDailyPoint[]; metrics: Metric[] }) {
  const [metric, setMetric] = useState<Metric>(metrics[0]);
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);

  const points = toPoints(daily, metric);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const current = active !== null ? points[active] : null;

  return (
    <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-extrabold text-gray-900">
          {METRIC_LABELS[metric]}, {daily.length > 31 ? "həftəlik" : "günlük"}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {metrics.length > 1 && (
            <div role="group" aria-label="Göstərici" className="inline-flex bg-gray-100 p-1 rounded-full">
              {metrics.map((m) => (
                <button
                  key={m}
                  onClick={() => setMetric(m)}
                  aria-pressed={metric === m}
                  className={`min-h-9 px-3.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    metric === m ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                  }`}
                >
                  {METRIC_LABELS[m]}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => setAsTable((v) => !v)}
            className="min-h-9 px-3.5 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            {asTable ? "Qrafik" : "Cədvəl"}
          </button>
        </div>
      </div>

      {asTable ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="py-2 font-semibold">Tarix</th>
                <th className="py-2 font-semibold text-right">{METRIC_LABELS[metric]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-900">
              {[...points].reverse().map((p) => (
                <tr key={p.key}>
                  <td className="py-2">{p.label}</td>
                  <td className="py-2 text-right font-bold tabular-nums">{num(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div>
          <p className="text-sm text-gray-600 min-h-6" aria-live="polite">
            {current ? (
              <>
                {current.label}: <strong className="text-gray-900 tabular-nums">{num(current.value)}</strong>
              </>
            ) : (
              <>
                Cəmi: <strong className="text-gray-900 tabular-nums">{num(total)}</strong>
              </>
            )}
          </p>
          <div className="mt-2 grid grid-cols-[auto_1fr] gap-x-3">
            <div className="h-48 flex flex-col justify-between items-end text-[11px] text-gray-500 tabular-nums" aria-hidden="true">
              <span className="-translate-y-1/2">{num(max)}</span>
              <span>{num(max / 2)}</span>
              <span className="translate-y-1/2">0</span>
            </div>
            <div
              className="relative h-48 border-b border-gray-300"
              onMouseLeave={() => setActive(null)}
              role="group"
              aria-label={METRIC_LABELS[metric]}
            >
              <div className="absolute inset-x-0 top-0 border-t border-gray-100" />
              <div className="absolute inset-x-0 top-1/2 border-t border-gray-100" />
              <div className="absolute inset-0 flex">
                {points.map((p, i) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-label={`${p.label}: ${p.value}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    onClick={() => setActive(i)}
                    className="flex-1 min-w-0 h-full flex items-end justify-center px-px focus-visible:outline-2 focus-visible:outline-[#1a7a4a]"
                  >
                    <span
                      className={`block w-full max-w-6 rounded-t transition-colors ${
                        active === i ? "bg-[#0f5c37]" : "bg-[#1a7a4a]"
                      }`}
                      style={{ height: p.value === 0 ? 0 : `max(3px, ${(p.value / max) * 100}%)` }}
                    />
                  </button>
                ))}
              </div>
            </div>
            <span />
            <div className="flex justify-between pt-2 text-[11px] text-gray-500" aria-hidden="true">
              <span>{points[0]?.label.split(" – ")[0]}</span>
              <span>{points[points.length - 1]?.label.split(" – ").pop()}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function StatTiles({ totals, keys }: { totals: StatsTotals; keys: (keyof StatsTotals)[] }) {
  const labels: Record<keyof StatsTotals, string> = {
    views: "Mağaza baxışı",
    visitors: "Ziyarətçi (təxmini)",
    productViews: "Məhsul baxışı",
    cartAdds: "Səbətə əlavə",
    whatsappClicks: "WhatsApp kliki",
    socialClicks: "Sosial link kliki",
  };
  return (
    <dl className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {keys.map((key) => (
        <div key={key} className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-5">
          <dt className="text-xs sm:text-sm text-gray-500 font-medium">{labels[key]}</dt>
          <dd className="text-2xl sm:text-3xl font-black text-gray-900 tabular-nums mt-1">{num(totals[key])}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SourceBars({ sources }: { sources: StatsSourceRow[] }) {
  const total = sources.reduce((sum, s) => sum + s.count, 0);
  const max = Math.max(1, ...sources.map((s) => s.count));
  return (
    <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
      <h3 className="text-base font-extrabold text-gray-900">Ziyarətçilər haradan gəlir</h3>
      {total === 0 ? (
        <p className="text-sm text-gray-500">Bu dövrdə hələ ziyarətçi yoxdur.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sources.map((s) => (
            <li key={s.source} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
              <span className="font-semibold text-gray-700 truncate">{TRAFFIC_SOURCE_LABELS[s.source]}</span>
              <span className="block h-3">
                <span className="block h-full rounded-r bg-[#1a7a4a]" style={{ width: `${(s.count / max) * 100}%` }} />
              </span>
              <span className="text-gray-900 font-bold tabular-nums">
                {num(s.count)} <span className="font-medium text-gray-500">({Math.round((s.count / total) * 100)}%)</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ProductStatsTable({ products, title }: { products: StatsProductRow[]; title: string }) {
  return (
    <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
      <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
      {products.length === 0 ? (
        <p className="text-sm text-gray-500">Bu dövrdə hələ məhsul baxışı yoxdur.</p>
      ) : (
        <div className="overflow-x-auto max-h-[28rem] overflow-y-auto">
          <table className="w-full text-sm min-w-[26rem]">
            <thead className="text-gray-500">
              <tr>
                <th className="py-2 text-left font-semibold">Məhsul</th>
                <th className="py-2 px-2 text-right font-semibold">Baxış</th>
                <th className="py-2 px-2 text-right font-semibold">Səbət</th>
                <th className="py-2 pl-2 text-right font-semibold">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-900">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-2">
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="relative w-10 h-10 shrink-0 rounded-xl overflow-hidden bg-gray-100">
                        <Image src={cldImage(p.imageUrl, 300)} alt="" fill unoptimized className="object-cover" />
                      </span>
                      <span className="font-semibold line-clamp-2 break-words">{p.title}</span>
                    </span>
                  </td>
                  <td className="px-2 text-right tabular-nums">{num(p.views)}</td>
                  <td className="px-2 text-right tabular-nums">{num(p.cartAdds)}</td>
                  <td className="pl-2 text-right tabular-nums font-bold">{num(p.whatsappClicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const DAY_LABELS: Record<number, string> = { 7: "7 gün", 30: "30 gün", 90: "90 gün", 365: "12 ay" };

export function DaysPicker({
  value,
  max = 365,
  onChange,
}: {
  value: number;
  max?: number;
  onChange: (days: number) => void;
}) {
  const options = [7, 30, 90, 365].filter((d) => d <= max);
  if (options.length < 2) return null;
  return (
    <div role="group" aria-label="Dövr" className="inline-flex bg-gray-100 p-1 rounded-full">
      {options.map((d) => (
        <button
          key={d}
          onClick={() => onChange(d)}
          aria-pressed={value === d}
          className={`min-h-10 px-4 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            value === d ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {DAY_LABELS[d]}
        </button>
      ))}
    </div>
  );
}

/** Nümunə statistika (admin önbaxışı üçün): sabit, təsadüfi olmayan rəqəmlər. */
export function sampleDaily(days: number): StatsDailyPoint[] {
  const now = Date.now() + BAKU_OFFSET_MS;
  return Array.from({ length: days }, (_, i) => {
    const wave = Math.round(34 + 18 * Math.sin(i / 1.7) + (i % 7) * 4);
    return {
      date: new Date(now - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
      views: wave,
      visitors: Math.round(wave * 0.6),
      whatsappClicks: Math.round(wave * 0.12),
    };
  });
}
