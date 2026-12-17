/**
 * Sign-in identifiers: an email address or a phone number.
 *
 * Appwrite signs in with email + password only, so an account made with a
 * phone number gets a stand-in email built from the number. Nothing is ever
 * sent to it (the domain is reserved and can't receive mail), and the UI
 * shows the phone number in its place.
 */

/** Reserved domain (RFC 2606) for the stand-in email of phone accounts. */
export const PHONE_EMAIL_DOMAIN = "phone.tahaddi.invalid";

export type Identifier = { kind: "email"; email: string } | { kind: "phone"; phone: string };

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function latinDigits(s: string) {
  return s.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_DIGITS.indexOf(d);
    return String(i >= 0 ? i : PERSIAN_DIGITS.indexOf(d));
  });
}

/**
 * Turns what a person types into an E.164 number, or null.
 * Iraqi forms are understood: 07XX XXX XXXX, 7XX XXX XXXX, 9647…, 009647…, +9647….
 * Other countries need the + and country code.
 */
export function normalizePhone(input: string): string | null {
  let s = latinDigits(input.trim()).replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (/^07\d{9}$/.test(s)) return `+964${s.slice(1)}`;
  if (/^7\d{9}$/.test(s)) return `+964${s}`;
  if (/^9647\d{9}$/.test(s)) return `+${s}`;
  if (/^\+[1-9]\d{7,14}$/.test(s)) return s;
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseIdentifier(input: string): Identifier | null {
  const s = input.trim();
  if (s.includes("@")) {
    const email = s.toLowerCase();
    if (!EMAIL_RE.test(email) || email.endsWith(`@${PHONE_EMAIL_DOMAIN}`)) return null;
    return { kind: "email", email };
  }
  const phone = normalizePhone(s);
  return phone ? { kind: "phone", phone } : null;
}

/** The stand-in email for an account made with a phone number. */
export function phoneEmail(phone: string) {
  return `${phone.replace(/^\+/, "")}@${PHONE_EMAIL_DOMAIN}`;
}

/** What to show for an account's email: the phone number for phone accounts. */
export function displayContact(email: string | null | undefined): string {
  if (!email) return "";
  const suffix = `@${PHONE_EMAIL_DOMAIN}`;
  return email.endsWith(suffix) ? `+${email.slice(0, -suffix.length)}` : email;
}

/** True for the stand-in email a phone-only account gets: no mail can reach it. */
export function isPhoneEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${PHONE_EMAIL_DOMAIN}`);
}
