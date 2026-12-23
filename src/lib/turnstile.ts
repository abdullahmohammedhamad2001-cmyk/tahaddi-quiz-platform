import "server-only";

/**
 * Cloudflare Turnstile ("I'm not a robot" without the puzzle) for public forms.
 * Turned on only when both site variables are set:
 *   TURNSTILE_SITE_KEY   (public, shown in the page)
 *   TURNSTILE_SECRET_KEY (secret, server only)
 * Without them the forms work as before (honeypot + rate limit only).
 */
export function turnstileSiteKey(): string | null {
  const site = process.env.TURNSTILE_SITE_KEY?.trim();
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  return site && secret ? site : null;
}

export type TurnstileResult = "passed" | "failed" | "unavailable";

/**
 * Checks the token the widget put in the form. "unavailable" means the check
 * could not run (the widget failed to load in the visitor's browser, or
 * Cloudflare could not be reached): the caller lets the request through with a
 * stricter rate limit, so an old browser never locks a real school out.
 */
export async function verifyTurnstile(formData: FormData, ip: string | null): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret || !turnstileSiteKey()) return "passed";

  const token = String(formData.get("cf-turnstile-response") ?? "").trim();
  if (!token) {
    return String(formData.get("turnstile") ?? "") === "unavailable" ? "unavailable" : "failed";
  }
  if (token.length > 2048) return "failed";

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return "unavailable";
    const data = (await res.json()) as { success?: boolean; action?: string };
    // a token made for another form or site is no good here
    if (data.action && data.action !== "demo_request") return "failed";
    return data.success ? "passed" : "failed";
  } catch {
    return "unavailable";
  }
}
