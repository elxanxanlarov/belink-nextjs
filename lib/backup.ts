import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bakuDate } from "@/lib/shopStats";
import { escapeHtml, sendTelegram, sendTelegramDocument } from "@/lib/telegram";
import { createZip } from "@/lib/zip";

// Bazanın gündəlik nüsxəsi: hər kolleksiya ayrıca JSON (MongoDB Extended JSON, mongoimport --jsonArray ilə bərpa olunur).

type Doc = Record<string, Prisma.JsonValue>;

/** Müvəqqəti girişlər: bərpa üçün lazım deyil, sızsa isə hesaba giriş verir. */
const SKIPPED_COLLECTIONS = new Set(["sessions"]);

/** Nüsxəyə düşməyən gizli sahələr. */
const SECRET_FIELDS: Record<string, string[]> = {
  accounts: ["refresh_token", "access_token", "id_token", "session_state"],
  staff: ["password"],
};

const PAGE_SIZE = 1000;
/** Telegram botu ən çox 50 MB fayl göndərə bilir. */
const MAX_ZIP_BYTES = 49 * 1024 * 1024;

export interface BackupResult {
  fileName: string;
  bytes: number;
  counts: Record<string, number>;
}

async function firstBatch(command: Prisma.InputJsonObject): Promise<Doc[]> {
  const res = (await prisma.$runCommandRaw(command)) as { cursor?: { firstBatch?: Doc[] } };
  if (!Array.isArray(res.cursor?.firstBatch)) throw new Error("Baza gözlənilməz cavab qaytardı.");
  return res.cursor.firstBatch;
}

async function collectionNames(): Promise<string[]> {
  const list = await firstBatch({ listCollections: 1, nameOnly: true, cursor: { batchSize: PAGE_SIZE } });
  return list
    .filter((c) => c.type === "collection")
    .map((c) => String(c.name))
    .filter((name) => !name.startsWith("system.") && !SKIPPED_COLLECTIONS.has(name))
    .sort();
}

/** Bütün sənədləri _id sırası ilə, səhifə-səhifə oxuyur. */
async function readCollection(name: string): Promise<Doc[]> {
  const secrets = SECRET_FIELDS[name] ?? [];
  const docs: Doc[] = [];
  for (;;) {
    const last = docs.at(-1)?._id;
    const page = await firstBatch({
      find: name,
      filter: last === undefined ? {} : { _id: { $gt: last as Prisma.InputJsonValue } },
      sort: { _id: 1 },
      limit: PAGE_SIZE,
      batchSize: PAGE_SIZE,
      singleBatch: true,
    });
    if (page.length === 0) return docs;
    for (const doc of page) {
      for (const field of secrets) delete doc[field];
      docs.push(doc);
    }
  }
}

export async function createBackup(now: Date = new Date()): Promise<BackupResult & { zip: Buffer }> {
  const counts: Record<string, number> = {};
  const entries = [];
  for (const name of await collectionNames()) {
    const docs = await readCollection(name);
    counts[name] = docs.length;
    entries.push({ name: `${name}.json`, data: Buffer.from(JSON.stringify(docs, null, 1), "utf8") });
  }
  // Boş nüsxə "uğurlu" görünməsin.
  if (!counts.users) throw new Error("Bazada istifadəçi tapılmadı, nüsxə yaradılmadı.");

  const info = { createdAt: now.toISOString(), counts, skipped: [...SKIPPED_COLLECTIONS], removedFields: SECRET_FIELDS };
  entries.unshift({ name: "info.json", data: Buffer.from(JSON.stringify(info, null, 2), "utf8") });

  const zip = createZip(entries, new Date(now.getTime() + 4 * 3_600_000));
  return { fileName: `belink-backup-${bakuDate(now)}.zip`, bytes: zip.length, counts, zip };
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Nüsxəni yaradıb bildiriş botuna göndərir. Alınmasa, səbəbi də Telegram-a yazır və xəta atır. */
export async function sendBackup(): Promise<BackupResult> {
  try {
    const { zip, ...result } = await createBackup();
    if (zip.length > MAX_ZIP_BYTES) throw new Error(`Fayl Telegram üçün çox böyükdür (${formatSize(zip.length)}).`);

    const { counts } = result;
    const sent = await sendTelegramDocument({
      fileName: result.fileName,
      data: zip,
      contentType: "application/zip",
      caption: [
        "🗄 <b>Belink gündəlik backup</b>",
        "",
        `İstifadəçi: <b>${counts.users}</b>`,
        `Məhsul: <b>${counts.products ?? 0}</b>`,
        `Kateqoriya: <b>${counts.categories ?? 0}</b>`,
        `Həcm: ${formatSize(zip.length)}`,
      ].join("\n"),
    });
    if (!sent) throw new Error("Fayl Telegram-a göndərilmədi.");
    return result;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Naməlum xəta";
    await sendTelegram(
      { text: `⚠️ <b>Belink backup alınmadı</b>\n\n${escapeHtml(reason.slice(0, 500))}` },
      { force: true }
    );
    throw error;
  }
}
