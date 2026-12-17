import "server-only";

/**
 * Sends one email straight through Resend, for people with no account on the
 * platform (Appwrite Messaging only reaches registered users). Needs the
 * secret site variable RESEND_API_KEY; the sender is the platform's own domain.
 * Returns false when the key isn't set.
 */
export async function sendDirectEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Tahaddi <noreply@tahaddi.com.de>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) throw new Error(`resend_${res.status}`);
  return true;
}

export function directEmailReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}
