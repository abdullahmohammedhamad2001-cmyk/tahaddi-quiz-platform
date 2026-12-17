// In-browser data for the offline demo: the same shapes the Appwrite tables
// hold, seeded with a sample school. Changes stay in this browser only.
import { useSyncExternalStore } from "react";
import { gradeName } from "@/lib/constants";
import type { CurrentUser, Grade, Member, School, Section, Stream } from "@/lib/types";

export type DemoState = {
  version: number;
  loggedIn: boolean;
  user: CurrentUser;
  school: School | null;
  grades: Grade[];
  sections: Section[];
  members: Member[];
  /** fileId -> data URL */
  files: Record<string, string>;
  /** extra schools shown only on the platform-owner page */
  otherSchools: School[];
  [extra: string]: unknown;
};

const KEY = "tahaddi-demo";
const VERSION = 1;
let counter = 0;
export const newId = () => Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);

/** Fills the Appwrite system fields so demo rows look like real ones. */
export function row<T extends object>(data: T, id = newId()) {
  const now = new Date().toISOString();
  return { $id: id, $createdAt: now, $updatedAt: now, $permissions: [], $databaseId: "tahaddi", $tableId: "", $sequence: 0, ...data } as never;
}

const SCHOOL_ID = "demo-school";
const USER: CurrentUser = { id: "u-admin", name: "مدير المدرسة", email: "admin@demo.iq", isSuperAdmin: true, needsEmailCode: false };

function seed(): DemoState {
  const school: School = row(
    {
      name: "إعدادية تحدي النموذجية",
      logoFileId: null,
      governorate: "الأنبار",
      city: "الفلوجة",
      principal: "أ. خالد عبد الرحمن",
      phone: "07700000000",
      colorPrimary: "#0B1026",
      colorSecondary: "#F5B700",
      teamId: "team-demo",
      createdBy: USER.id,
    },
    SCHOOL_ID,
  );
  const gradeDefs: [number, Stream][] = [[5, "scientific"], [6, "scientific"], [5, "literary"]];
  const grades: Grade[] = gradeDefs.map(([level, stream], i) =>
    row({ schoolId: SCHOOL_ID, name: gradeName(level, stream), stream, level }, `g${i + 1}`),
  );
  const colors = ["#1E88E5", "#E53935", "#43A047", "#8E24AA"];
  const letters = ["أ", "ب", "ج", "د"];
  const sections: Section[] = grades.flatMap((g, gi) =>
    letters.slice(0, gi === 2 ? 2 : 4).map((letter, i) =>
      row(
        { schoolId: SCHOOL_ID, gradeId: g.$id, letter, color: colors[i], displayName: `${g.name} - شعبة ${letter}`, logoFileId: null, logoSource: "generated" },
        `s${gi + 1}${i + 1}`,
      ),
    ),
  );
  const members: Member[] = [
    { membershipId: "m1", userId: USER.id, name: USER.name, email: USER.email, roles: ["owner", "admin"], confirmed: true },
    { membershipId: "m2", userId: "u2", name: "أ. سارة محمود", email: "sara@demo.iq", roles: ["teacher"], confirmed: true },
    { membershipId: "m3", userId: "u3", name: "أ. عمر حسين", email: "omar@demo.iq", roles: ["teacher"], confirmed: true },
  ];
  const otherSchools: School[] = [
    row({ name: "ثانوية الرمادي للبنات", logoFileId: null, governorate: "الأنبار", city: "الرمادي", principal: "أ. هدى سالم", phone: null, colorPrimary: null, colorSecondary: null, teamId: "t2", createdBy: null }),
    row({ name: "إعدادية المنصور", logoFileId: null, governorate: "بغداد", city: "المنصور", principal: null, phone: null, colorPrimary: null, colorSecondary: null, teamId: "t3", createdBy: null }),
  ];
  return { version: VERSION, loggedIn: true, user: USER, school, grades, sections, members, files: {}, otherSchools, ...extraSeeds.reduce((a, f) => ({ ...a, ...f() }), {}) };
}

/** Later phases add their own demo tables here. */
const extraSeeds: (() => Partial<DemoState>)[] = [];
export function addSeed(f: () => Partial<DemoState>) {
  extraSeeds.push(f);
}

let state: DemoState | null = null;
const listeners = new Set<() => void>();

function load(): DemoState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null") as DemoState | null;
    if (saved && saved.version === VERSION) return { ...seed(), ...saved };
  } catch {
    /* storage may be unavailable */
  }
  return seed();
}

export function getState(): DemoState {
  return (state ??= load());
}

export function setState(update: (s: DemoState) => Partial<DemoState>) {
  state = { ...getState(), ...update(getState()) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* data URLs can exceed the quota; the demo still works for this visit */
  }
  listeners.forEach((l) => l());
}

export function resetDemo() {
  state = seed();
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

// another window of the demo (the projector) changed the data
try {
  addEventListener("storage", (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = load();
    listeners.forEach((l) => l());
  });
} catch {
  /* no window */
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useDemo = () => useSyncExternalStore(subscribe, getState, getState);

/** A short pause so spinners show, like a real request. */
export const pause = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
