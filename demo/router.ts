// Tiny in-page router for the offline demo. Next.js routes are paths like
// "/dashboard/sections?grade=g1"; the demo keeps the path in memory and mirrors
// a plain #name into the address bar (the only kind the viewer keeps).
import { useSyncExternalStore } from "react";

let current = "/dashboard";
const listeners = new Set<() => void>();

export const hashFor = (path: string) => "#" + (path.split("?")[0].replace(/^\//, "").replace(/[^a-zA-Z0-9]+/g, "-") || "home");

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  if (path === current) return;
  current = path;
  try {
    if (opts.replace) history.replaceState(null, "", hashFor(path));
    else history.pushState({ path }, "", hashFor(path));
  } catch {
    /* some frames refuse history changes */
  }
  window.scrollTo({ top: 0 });
  listeners.forEach((l) => l());
}

/** Known paths; "/host/:id" style patterns match "#host-<id>". */
export function startRouter(known: string[]) {
  const fromHash = () => {
    const exact = known.find((p) => !p.includes(":") && hashFor(p) === location.hash);
    if (exact) return exact;
    for (const p of known.filter((k) => k.includes(":"))) {
      const prefix = hashFor(p.split("/:")[0]) + "-";
      if (location.hash.startsWith(prefix) && location.hash.length > prefix.length) return `${p.split("/:")[0]}/${location.hash.slice(prefix.length)}`;
    }
    return undefined;
  };
  current = fromHash() ?? "/dashboard";
  addEventListener("popstate", (e) => {
    current = (e.state as { path?: string } | null)?.path ?? fromHash() ?? "/dashboard";
    listeners.forEach((l) => l());
  });
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const getPath = () => current;
export const useRoute = () => useSyncExternalStore(subscribe, getPath, getPath);
