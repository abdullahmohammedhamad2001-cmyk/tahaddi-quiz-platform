import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/**
 * The visitor's IP address. On Appwrite Sites the x-appwrite-client-ip header
 * is set by Appwrite and replaces anything the visitor sends, so it can't be
 * forged. Locally (next dev) there is none and rate limits are skipped.
 */
export async function clientIp(): Promise<string | null> {
  const ip = (await headers()).get("x-appwrite-client-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/** One-way hash of the IP, so the raw address is never stored. */
export function ipHash(ip: string): string {
  const salt = process.env.APPWRITE_SITE_PROJECT_ID || process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "tahaddi";
  return createHash("sha256").update(`tahaddi-rate:${salt}:${ip}`).digest("hex");
}
