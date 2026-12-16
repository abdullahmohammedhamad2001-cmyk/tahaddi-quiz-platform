import "server-only";
import { Account, Client, Functions, Storage, TablesDB, Teams, Users } from "node-appwrite";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "tahaddi_session";

export function appwriteEnv() {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || process.env.APPWRITE_ENDPOINT;
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || process.env.APPWRITE_PROJECT_ID;
  const key = process.env.APPWRITE_API_KEY;
  return { endpoint, project, key };
}

export function isAppwriteConfigured() {
  const { endpoint, project, key } = appwriteEnv();
  return Boolean(endpoint && project && key);
}

function baseClient() {
  const { endpoint, project } = appwriteEnv();
  if (!endpoint || !project) {
    throw new Error("APPWRITE_NOT_CONFIGURED");
  }
  return new Client().setEndpoint(endpoint).setProject(project);
}

/** Server-only client with the API key. Bypasses permissions: authorize before using it. */
export function createAdminClient() {
  const { key } = appwriteEnv();
  if (!key) throw new Error("APPWRITE_NOT_CONFIGURED");
  const client = baseClient().setKey(key);
  return {
    account: new Account(client),
    db: new TablesDB(client),
    storage: new Storage(client),
    teams: new Teams(client),
    users: new Users(client),
    functions: new Functions(client),
  };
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
