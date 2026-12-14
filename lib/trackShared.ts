export const TRACK_EVENTS = [
  "shop_view",
  "product_view",
  "cart_add",
  "whatsapp_click",
  "social_click",
] as const;
export type TrackEvent = (typeof TRACK_EVENTS)[number];

/** Bazada saxlanan bütün hadisələr; `visitor` server tərəfindən baxışla birlikdə yazılır. */
export type StatEvent = TrackEvent | "visitor";

export const TRAFFIC_SOURCES = ["instagram", "tiktok", "facebook", "whatsapp", "google", "direct", "other"] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

export const TRAFFIC_SOURCE_LABELS: Record<TrafficSource, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  google: "Google",
  direct: "Birbaşa link",
  other: "Digər",
};

export const isTrackEvent = (value: unknown): value is TrackEvent =>
  typeof value === "string" && (TRACK_EVENTS as readonly string[]).includes(value);

export const isTrafficSource = (value: unknown): value is TrafficSource =>
  typeof value === "string" && (TRAFFIC_SOURCES as readonly string[]).includes(value);

const HOST_RULES: [TrafficSource, RegExp][] = [
  ["instagram", /(^|\.)instagram\.com$/],
  ["tiktok", /(^|\.)tiktok\.com$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me)$/],
  ["whatsapp", /(^|\.)(whatsapp\.com|wa\.me)$/],
  ["google", /(^|\.)google\.[a-z.]+$/],
];

const UTM_ALIASES: Record<string, TrafficSource> = {
  instagram: "instagram",
  ig: "instagram",
  tiktok: "tiktok",
  facebook: "facebook",
  fb: "facebook",
  whatsapp: "whatsapp",
  wa: "whatsapp",
  google: "google",
};

/** utm_source üstündür; yoxdursa referrer. Öz domenimizdən keçid "birbaşa" sayılır. */
export function trafficSource(utm: string | null, referrer: string, ownHost: string): TrafficSource {
  if (utm) return UTM_ALIASES[utm.toLowerCase().trim()] ?? "other";
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (host === ownHost) return "direct";
    return HOST_RULES.find(([, rule]) => rule.test(host))?.[0] ?? "other";
  } catch {
    return "direct";
  }
}
