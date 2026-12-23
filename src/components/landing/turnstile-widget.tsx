"use client";

import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __tahaddiTurnstile?: Promise<TurnstileApi>;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!window.__tahaddiTurnstile) {
    window.__tahaddiTurnstile = new Promise<TurnstileApi>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT;
      s.async = true;
      s.defer = true;
      s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("no_turnstile")));
      s.onerror = () => {
        window.__tahaddiTurnstile = undefined;
        reject(new Error("turnstile_load"));
      };
      document.head.appendChild(s);
      // a blocked or very slow script: don't leave the form waiting forever
      setTimeout(() => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile_timeout"))), 15000);
    });
  }
  return window.__tahaddiTurnstile;
}

/**
 * Cloudflare Turnstile inside the form. The widget adds a hidden
 * cf-turnstile-response field. If it can't load (old browser, blocked
 * network), it adds turnstile=unavailable instead so the form still sends.
 * `resetKey` changes after every submit: tokens are single-use.
 */
export function TurnstileWidget({ siteKey, resetKey }: { siteKey: string; resetKey: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !box.current || widgetId.current) return;
        try {
          widgetId.current = ts.render(box.current, {
            sitekey: siteKey,
            language: "ar",
            theme: "dark",
            action: "demo_request",
            "refresh-expired": "auto",
            "error-callback": (code: string) => {
              // 110xxx: bad setup or unsupported browser, the widget won't recover
              if (String(code).startsWith("110") || String(code).startsWith("300")) setUnavailable(true);
              return true;
            },
            "unsupported-callback": () => setUnavailable(true),
          });
        } catch {
          setUnavailable(true);
        }
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetId.current);
        } catch {
          // already gone
        }
      }
      widgetId.current = null;
    };
  }, [siteKey]);

  // new token after every submit
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (widgetId.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetId.current);
      } catch {
        // ignore
      }
    }
  }, [resetKey]);

  return (
    <div className="flex min-h-[65px] justify-center sm:col-span-2">
      <div ref={box} />
      {unavailable && <input type="hidden" name="turnstile" value="unavailable" />}
    </div>
  );
}
