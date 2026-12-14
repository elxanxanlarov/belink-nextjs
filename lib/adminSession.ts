import { cookies } from "next/headers";
import { verifyAdminToken } from "@/lib/adminAuth";
import type { AdminSessionPayload } from "@/types";

/** Server komponentlərində və route-larda admin sessiyası; yoxdursa `null`. */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const token = (await cookies()).get("belink_admin_token")?.value;
  return token ? verifyAdminToken(token) : null;
}
