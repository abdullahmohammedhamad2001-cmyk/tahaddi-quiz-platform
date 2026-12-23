import { z } from "zod";
import { GOVERNORATES, LOGO_TYPES, MAX_LOGO_BYTES, SECTION_LETTERS } from "./constants";
import { normalizePhone, parseIdentifier, type Identifier } from "./identity";

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, { error: "اختر لوناً صحيحاً" });

const optionalText = (max: number, msg: string) =>
  z
    .string()
    .trim()
    .max(max, { error: msg })
    .optional()
    .transform((v) => (v ? v : null));

/** Email or phone number, parsed into an Identifier. */
const identifier = z
  .string({ error: "اكتب البريد الإلكتروني أو رقم الهاتف" })
  .trim()
  .min(1, { error: "اكتب البريد الإلكتروني أو رقم الهاتف" })
  .transform((v, ctx): Identifier => {
    const id = parseIdentifier(v);
    if (!id) {
      ctx.addIssue({ code: "custom", message: "اكتب بريداً صحيحاً أو رقم هاتف مثل 07701234567" });
      return z.NEVER;
    }
    return id;
  });

export const loginSchema = z.object({
  identifier,
  password: z.string().min(1, { error: "اكتب كلمة المرور" }),
});

/** Sign-up email: a real address the 6-digit code can reach. */
const signupEmail = z
  .string({ error: "اكتب البريد الإلكتروني" })
  .trim()
  .min(1, { error: "اكتب البريد الإلكتروني" })
  .transform((v, ctx) => {
    const id = parseIdentifier(v);
    if (!id || id.kind !== "email") {
      ctx.addIssue({ code: "custom", message: "اكتب بريداً إلكترونياً صحيحاً مثل name@gmail.com" });
      return z.NEVER;
    }
    return id.email;
  });

/** Sign-up phone number, stored on the account in E.164 form. */
const signupPhone = z
  .string({ error: "اكتب رقم الهاتف" })
  .trim()
  .min(1, { error: "اكتب رقم الهاتف" })
  .transform((v, ctx) => {
    const phone = normalizePhone(v);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "اكتب رقم هاتف صحيحاً مثل 07701234567" });
      return z.NEVER;
    }
    return phone;
  });

export const registerSchema = z.object({
  name: z.string().trim().min(2, { error: "اكتب اسمك (حرفان على الأقل)" }).max(128),
  email: signupEmail,
  phone: signupPhone,
  password: z.string().min(8, { error: "كلمة المرور 8 أحرف على الأقل" }).max(256),
});

export const schoolSchema = z.object({
  name: z.string().trim().min(3, { error: "اسم المدرسة 3 أحرف على الأقل" }).max(128, { error: "اسم المدرسة طويل جداً" }),
  governorate: z.enum(GOVERNORATES, { error: "اختر المحافظة" }),
  city: z.string().trim().min(2, { error: "اكتب المدينة أو القضاء" }).max(64),
  principal: optionalText(128, "اسم المدير طويل جداً"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{0,20}$/, { error: "رقم الهاتف غير صحيح" })
    .optional()
    .transform((v) => (v ? v : null)),
  colorPrimary: hexColor,
  colorSecondary: hexColor,
  // a checkbox: present = "on", missing = off
  showPublicNames: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export const demoRequestSchema = z.object({
  name: z.string().trim().min(2, { error: "اكتب اسمك" }).max(120, { error: "الاسم طويل جداً" }),
  // Bots send one random English word here; real requests name the school in
  // Arabic (or Kurdish) script, or in more than one word.
  schoolName: z
    .string()
    .trim()
    .min(3, { error: "اكتب اسم المدرسة" })
    .max(160, { error: "اسم المدرسة طويل جداً" })
    .refine((v) => /[\u0600-\u06FF]/.test(v) || v.split(/\s+/).length >= 2, { error: "اكتب اسم المدرسة كاملاً" }),
  // Iraqi numbers only (07…, 9647…, +9647…, Arabic digits too), saved as +9647…
  phone: z
    .string()
    .trim()
    .max(32, { error: "اكتب رقم هاتف صحيحاً" })
    .transform((v, ctx) => {
      const phone = normalizePhone(v);
      if (!phone || !/^\+9647\d{9}$/.test(phone)) {
        ctx.addIssue({ code: "custom", message: "اكتب رقم هاتف عراقي، مثل 07701234567" });
        return z.NEVER;
      }
      return phone;
    }),
  email: z.union([z.literal(""), z.email({ error: "البريد الإلكتروني غير صحيح" })]).optional(),
  governorate: z.union([z.literal(""), z.enum(GOVERNORATES)]).optional(),
  message: z.string().trim().max(1000, { error: "الرسالة طويلة جداً (1000 حرف كحد أقصى)" }).optional(),
});

export const gradeSchema = z.object({
  level: z.coerce.number({ error: "اختر الصف" }).int().min(1, { error: "اختر الصف" }).max(6),
  stream: z.enum(["scientific", "literary", "general"], { error: "اختر الفرع" }),
  name: z.string().trim().min(2, { error: "اكتب اسم الصف" }).max(64, { error: "اسم الصف طويل جداً" }),
});

export const sectionSchema = z.object({
  gradeId: z.string().min(1, { error: "اختر الصف" }).max(36),
  letter: z.enum(SECTION_LETTERS, { error: "اختر حرف الشعبة" }),
  color: hexColor,
  displayName: z.string().trim().max(96, { error: "الاسم طويل جداً" }).optional(),
});

export const sectionUpdateSchema = z.object({
  sectionId: z.string().min(1).max(36),
  color: hexColor,
  displayName: z.string().trim().min(2, { error: "اكتب اسم الشعبة" }).max(96, { error: "الاسم طويل جداً" }),
});

export const teacherSchema = z.object({
  name: z.string().trim().min(2, { error: "اكتب اسم المعلم أو المدرس" }).max(128),
  identifier,
  password: z.string().min(8, { error: "كلمة المرور 8 أحرف على الأقل" }).max(256),
  role: z.enum(["teacher", "admin"], { error: "اختر الصلاحية" }),
});

/** Optional image upload (logo). Returns null when no file was chosen. */
export function readImageFile(value: FormDataEntryValue | null): { file: File | null; error?: string } {
  if (!value || typeof value === "string" || value.size === 0) return { file: null };
  if (!LOGO_TYPES.includes(value.type)) return { file: null, error: "الصورة لازم تكون PNG أو JPG أو WEBP" };
  if (value.size > MAX_LOGO_BYTES) return { file: null, error: "حجم الصورة أكبر من 5 ميغابايت" };
  return { file: value };
}

export function fieldErrors(err: z.ZodError) {
  return z.flattenError(err).fieldErrors as Record<string, string[] | undefined>;
}

export const subjectSchema = z.object({
  name: z.string().trim().min(2, { error: "اكتب اسم المادة" }).max(96, { error: "الاسم طويل جداً" }),
  level: z.coerce.number({ error: "اختر الصف" }).int().min(1, { error: "اختر الصف" }).max(6),
  stream: z.enum(["scientific", "literary", "general"], { error: "اختر الفرع" }),
});

/** The 6-digit code Appwrite emails; Arabic-Indic digits are accepted too. */
export const emailCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/\s/g, ""))
    .refine((v) => /^\d{6}$/.test(v), "الكود 6 أرقام"),
});
