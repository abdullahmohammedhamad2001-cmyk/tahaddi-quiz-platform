import "server-only";
import { headers } from "next/headers";

/** The public origin of this request, e.g. https://tahaddi-quiz.appwrite.network */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

/** Google sign-in shows only once the Google provider is set up in Appwrite and GOOGLE_LOGIN=on. */
export function googleLoginEnabled(): boolean {
  return process.env.GOOGLE_LOGIN === "on";
}
