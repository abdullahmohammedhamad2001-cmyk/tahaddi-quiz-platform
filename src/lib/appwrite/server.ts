import "server-only";
import { Account, Client, Functions, Messaging, Storage, TablesDB, Teams, Users } from "node-appwrite";
import { cookies, headers } from "next/headers";

export const SESSION_COOKIE = "tahaddi_session";

export function appwriteEnv() {
  const endpoint =
    process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || process.env.APPWRITE_ENDPOINT || process.env.APPWRITE_SITE_API_ENDPOINT;
  const project =
    process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.APPWRITE_SITE_PROJECT_ID;
  const key = process.env.APPWRITE_API_KEY;
  return { endpoint, project, key };
}

/** True when running on Appwrite Sites, which sends a short-lived key with every request. */
function onAppwriteSites() {
  return Boolean(process.env.APPWRITE_SITE_ID);
}

export function isAppwriteConfigured() {
  const { endpoint, project, key } = appwriteEnv();
  return Boolean(endpoint && project && (key || onAppwriteSites()));
}

/**
 * The server key for this request. On Appwrite Sites every request carries an
 * ephemeral key in the x-appwrite-key header (limited to the site's scopes), so
 * no long-lived key is stored. Locally, APPWRITE_API_KEY from .env.local is used.
 */
async function serverKey() {
  if (onAppwriteSites()) {
    try {
      const fromHeader = (await headers()).get("x-appwrite-key");
      if (fromHeader) return fromHeader;
    } catch {
      // outside a request (e.g. at build time): fall through
    }
  }
  return appwriteEnv().key || process.env.APPWRITE_SITE_API_KEY;
}

function baseClient() {
  const { endpoint, project } = appwriteEnv();
  if (!endpoint || !project) {
    throw new Error("APPWRITE_NOT_CONFIGURED");
  }
  return new Client().setEndpoint(endpoint).setProject(project);
}

/** Server-only client with the API key. Bypasses permissions: authorize before using it. */
export async function createAdminClient() {
  const key = await serverKey();
  if (!key) throw new Error("APPWRITE_NOT_CONFIGURED");
  const client = baseClient().setKey(key);
  return {
    account: new Account(client),
    db: new TablesDB(client),
    storage: new Storage(client),
    teams: new Teams(client),
    users: new Users(client),
    functions: new Functions(client),
    messaging: new Messaging(client),
  };
}

/** A client for one session secret, e.g. right after sign-in before the cookie is read back. */
export function createClientForSecret(secret: string) {
  const client = baseClient().setSession(secret);
  return { account: new Account(client) };
}

/** Stores a session secret in the httpOnly cookie the server reads on every request. */
export async function setSessionCookie(secret: string, expire: string) {
  (await cookies()).set(SESSION_COOKIE, secret, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expire),
  });
}

/** Client acting as the signed-in user: Appwrite enforces row and file permissions. */
export async function createSessionClient() {
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!secret || !isAppwriteConfigured()) return null;
  const client = baseClient().setSession(secret);
  return {
    account: new Account(client),
    db: new TablesDB(client),
    storage: new Storage(client),
    teams: new Teams(client),
  };
}
