/*
 * Idempotent Appwrite setup for "تحدي".
 * Creates (or completes) the database, every table with its columns and indexes,
 * the storage buckets, and the generate-section-logo Function. Safe to run again:
 * anything that already exists is left as it is.
 *
 *   npm run appwrite:setup                # create what is missing
 *   npm run appwrite:setup -- --redeploy  # also upload a fresh Function deployment
 *
 * Reads from .env.local: APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY
 * (or the NEXT_PUBLIC_ versions of the first two), optional APPWRITE_DATABASE_ID,
 * optional SUPER_ADMIN_EMAIL.
 */
import { AppwriteException, Client, Query, Runtime, Storage, TablesDB, Functions, Users } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import type { ProjectKeyScopes, TablesDBIndexType, OrderBy } from "node-appwrite";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import * as tar from "tar";
import { buckets, functions, tables, type ColumnDef } from "../appwrite/schema";
import { BUCKETS, DATABASE_ID, SUPER_ADMIN_LABEL } from "../src/lib/appwrite/ids";

const ENDPOINT = process.env.APPWRITE_ENDPOINT || process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const PROJECT = process.env.APPWRITE_PROJECT_ID || process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const KEY = process.env.APPWRITE_API_KEY;
const REDEPLOY = process.argv.includes("--redeploy");

if (!ENDPOINT || !PROJECT || !KEY) {
  console.error("✗ ناقص: APPWRITE_ENDPOINT و APPWRITE_PROJECT_ID و APPWRITE_API_KEY في ملف .env.local");
  process.exit(1);
}

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT).setKey(KEY);
const db = new TablesDB(client);
const storage = new Storage(client);
const fns = new Functions(client);
const users = new Users(client);

const isNotFound = (e: unknown) => e instanceof AppwriteException && e.code === 404;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const log = (msg: string) => console.log(msg);

async function ensureDatabase() {
  try {
    await db.get({ databaseId: DATABASE_ID });
    log(`• قاعدة البيانات موجودة: ${DATABASE_ID}`);
  } catch (e) {
    if (!isNotFound(e)) throw e;
    await db.create({ databaseId: DATABASE_ID, name: "تحدي" });
    log(`✓ أنشأت قاعدة البيانات: ${DATABASE_ID}`);
  }
}

async function createColumn(tableId: string, c: ColumnDef) {
  const base = { databaseId: DATABASE_ID, tableId, key: c.key, required: !!c.required };
  switch (c.type) {
    case "varchar":
      return db.createVarcharColumn({ ...base, size: c.size, xdefault: c.required ? undefined : c.default, array: c.array });
    case "text":
      return db.createTextColumn({ ...base, xdefault: c.required ? undefined : c.default });
    case "integer":
      return db.createIntegerColumn({ ...base, min: c.min, max: c.max, xdefault: c.required ? undefined : c.default });
    case "float":
      return db.createFloatColumn({ ...base, min: c.min, max: c.max, xdefault: c.required ? undefined : c.default });
    case "boolean":
      return db.createBooleanColumn({ ...base, xdefault: c.required ? undefined : c.default });
    case "enum":
      return db.createEnumColumn({ ...base, elements: c.elements, xdefault: c.required ? undefined : c.default });
    case "datetime":
      return db.createDatetimeColumn(base);
  }
}

async function waitForColumns(tableId: string) {
  for (let i = 0; i < 60; i++) {
    const { columns } = await db.listColumns({ databaseId: DATABASE_ID, tableId, queries: [Query.limit(100)] });
    const states = (columns as { key: string; status: string }[]).map((c) => c.status);
    if (states.some((s) => s === "failed" || s === "stuck")) {
      throw new Error(`عمود فشل في جدول ${tableId}`);
    }
    if (states.every((s) => s === "available")) return;
    await sleep(1000);
  }
  throw new Error(`انتهى الانتظار لأعمدة الجدول ${tableId}`);
}

async function ensureTables() {
  for (const t of tables) {
    try {
      await db.getTable({ databaseId: DATABASE_ID, tableId: t.id });
      await db.updateTable({ databaseId: DATABASE_ID, tableId: t.id, name: t.name, permissions: t.permissions, rowSecurity: true });
      log(`• الجدول موجود: ${t.id}`);
    } catch (e) {
      if (!isNotFound(e)) throw e;
      await db.createTable({ databaseId: DATABASE_ID, tableId: t.id, name: t.name, permissions: t.permissions, rowSecurity: true });
      log(`✓ أنشأت الجدول: ${t.id}`);
    }

    const { columns } = await db.listColumns({ databaseId: DATABASE_ID, tableId: t.id, queries: [Query.limit(100)] });
    const have = new Set((columns as { key: string }[]).map((c) => c.key));
    for (const c of t.columns) {
      if (have.has(c.key)) continue;
      await createColumn(t.id, c);
      log(`  ✓ عمود ${t.id}.${c.key}`);
    }
    await waitForColumns(t.id);

    const { indexes } = await db.listIndexes({ databaseId: DATABASE_ID, tableId: t.id, queries: [Query.limit(100)] });
    const haveIdx = new Set(indexes.map((i) => i.key));
    for (const idx of t.indexes) {
      if (haveIdx.has(idx.key)) continue;
      await db.createIndex({
        databaseId: DATABASE_ID,
        tableId: t.id,
        key: idx.key,
        type: idx.type as TablesDBIndexType,
        columns: idx.columns,
        orders: idx.orders as OrderBy[] | undefined,
      });
      log(`  ✓ فهرس ${t.id}.${idx.key}`);
    }
  }
}

async function ensureBuckets() {
  for (const b of buckets) {
    const props = {
      bucketId: b.id,
      name: b.name,
      permissions: [] as string[], // file-level permissions only
      fileSecurity: true,
      maximumFileSize: b.maximumFileSize,
      allowedFileExtensions: b.allowedFileExtensions,
    };
    try {
      await storage.getBucket({ bucketId: b.id });
      await storage.updateBucket(props);
      log(`• المخزن موجود: ${b.id}`);
    } catch (e) {
      if (!isNotFound(e)) throw e;
      await storage.createBucket(props);
      log(`✓ أنشأت المخزن: ${b.id}`);
    }
  }
}

async function packFunction(dir: string) {
  const abs = resolve(process.cwd(), dir);
  const out = join(mkdtempSync(join(tmpdir(), "tahaddi-fn-")), "code.tar.gz");
  const entries = ["package.json", "src", "assets", "fonts"].filter((f) => existsSync(join(abs, f)));
  await tar.c({ gzip: true, file: out, cwd: abs, portable: true }, entries);
  return out;
}

async function ensureFunctions() {
  for (const f of functions) {
    const props = {
      functionId: f.id,
      name: f.name,
      runtime: Runtime.Node22,
      execute: [] as string[], // only the server (API key) may run it
      timeout: f.timeout,
      entrypoint: f.entrypoint,
      commands: f.commands,
      scopes: [...f.scopes] as ProjectKeyScopes[],
    };
    let fn;
    try {
      fn = await fns.get({ functionId: f.id });
      fn = await fns.update(props);
      log(`• الدالة موجودة: ${f.id}`);
    } catch (e) {
      if (!isNotFound(e)) throw e;
      fn = await fns.create(props);
      log(`✓ أنشأت الدالة: ${f.id}`);
    }

    const vars = { DATABASE_ID, SECTION_LOGOS_BUCKET_ID: BUCKETS.sectionLogos };
    const { variables } = await fns.listVariables({ functionId: f.id });
    for (const [key, value] of Object.entries(vars)) {
      const existing = variables.find((v) => v.key === key);
      if (!existing) {
        await fns.createVariable({ functionId: f.id, variableId: key.toLowerCase().replace(/_/g, "-"), key, value });
      } else if (existing.value !== value) {
        await fns.updateVariable({ functionId: f.id, variableId: existing.$id, key, value });
      }
    }

    if (!fn.deploymentId || REDEPLOY) {
      const archive = await packFunction(f.dir);
      await fns.createDeployment({
        functionId: f.id,
        code: InputFile.fromPath(archive, "code.tar.gz"),
        activate: true,
        entrypoint: f.entrypoint,
        commands: f.commands,
      });
      log(`✓ رفعت نسخة جديدة من الدالة ${f.id} (البناء يكمل في Appwrite خلال دقيقة تقريباً)`);
    } else {
      log(`  النسخة الفعالة موجودة، لرفع نسخة جديدة: npm run appwrite:setup -- --redeploy`);
    }
  }
}

async function ensureSuperAdmin() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  if (!email) return;
  const { users: found } = await users.list({ queries: [Query.equal("email", email)] });
  const u = found[0];
  if (!u) {
    log(`! لم أجد مستخدماً بالبريد ${email}. سجّل حساباً بالمنصة أولاً ثم شغّل السكربت مرة ثانية.`);
    return;
  }
  if (!u.labels.includes(SUPER_ADMIN_LABEL)) {
    await users.updateLabels({ userId: u.$id, labels: [...u.labels, SUPER_ADMIN_LABEL] });
  }
  log(`✓ ${email} مدير عام للمنصة (superadmin)`);
}

async function main() {
  log(`إعداد Appwrite للمشروع ${PROJECT} على ${ENDPOINT}\n`);
  await ensureDatabase();
  await ensureTables();
  await ensureBuckets();
  await ensureFunctions();
  await ensureSuperAdmin();
  log("\n✓ اكتمل الإعداد");
}

main().catch((e) => {
  console.error("✗ فشل الإعداد:", e instanceof AppwriteException ? `${e.code} ${e.type}: ${e.message}` : e);
  process.exit(1);
});
