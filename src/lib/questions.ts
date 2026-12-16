// Question rules shared by the form, the Excel/CSV import, the seed script and
// the demo: one place decides what a valid question is.
import { z } from "zod";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DEFAULT_POINTS,
  DEFAULT_TIME_LIMIT,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  LEVELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  STREAMS,
  STREAM_LABELS,
} from "./constants";
import type { Category, Difficulty, QuestionType, Stream, Subject } from "./types";

export type SubjectRef = Pick<Subject, "$id" | "name" | "level" | "stream">;

/** What gets stored in the questions table (without schoolId / mediaFileId). */
export type QuestionData = {
  type: QuestionType;
  subjectId: string | null;
  chapter: string | null;
  category: Category | null;
  level: number | null;
  stream: Stream | null;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: Difficulty;
  timeLimit: number;
  points: number;
};

/** Curriculum and ministry-exam questions belong to a subject (and so to a grade). */
export const needsSubject = (t: QuestionType) => t === "curriculum" || t === "exam";

const blank = (v: unknown) => (v === null || (typeof v === "string" && v.trim() === "") ? undefined : v);
const optionalText = (max: number, msg: string) => z.preprocess(blank, z.string().trim().max(max, { error: msg }).optional());

export function questionSchema(subjects: SubjectRef[]) {
  return z
    .object({
      type: z.enum(QUESTION_TYPES, { error: "اختر نوع السؤال" }),
      subjectId: optionalText(36, "المادة غير صحيحة"),
      chapter: optionalText(128, "اسم الفصل طويل جداً"),
      category: z.preprocess(blank, z.enum(CATEGORIES, { error: "اختر تصنيفاً من القائمة" }).optional()),
      level: z.preprocess(blank, z.coerce.number({ error: "اختر الصف" }).int().min(1, { error: "الصف من 1 إلى 6" }).max(6, { error: "الصف من 1 إلى 6" }).optional()),
      stream: z.preprocess(blank, z.enum(STREAMS, { error: "اختر الفرع" }).optional()),
      text: z
        .string({ error: "اكتب نص السؤال" })
        .trim()
        .min(5, { error: "نص السؤال قصير جداً" })
        .max(1000, { error: "نص السؤال أطول من 1000 حرف" }),
      options: z
        .array(z.string().trim().min(1, { error: "اكتب الخيارات الأربعة" }).max(200, { error: "الخيار أطول من 200 حرف" }), {
          error: "اكتب الخيارات الأربعة",
        })
        .length(4, { error: "اكتب الخيارات الأربعة" }),
      correctIndex: z.coerce
        .number({ error: "حدد الإجابة الصحيحة" })
        .int({ error: "حدد الإجابة الصحيحة" })
        .min(0, { error: "حدد الإجابة الصحيحة" })
        .max(3, { error: "حدد الإجابة الصحيحة" }),
      difficulty: z.preprocess(blank, z.enum(DIFFICULTIES, { error: "الصعوبة: سهل أو متوسط أو صعب" }).default("medium")),
      timeLimit: z.preprocess(
        blank,
        z.coerce.number({ error: "الوقت رقم بالثواني" }).int({ error: "الوقت رقم صحيح" }).min(5, { error: "الوقت 5 ثوانٍ على الأقل" }).max(300, { error: "الوقت 300 ثانية كحد أعلى" }).default(DEFAULT_TIME_LIMIT),
      ),
      points: z.preprocess(
        blank,
        z.coerce.number({ error: "النقاط رقم" }).int({ error: "النقاط رقم صحيح" }).min(0, { error: "النقاط لا تكون سالبة" }).max(1000, { error: "النقاط 1000 كحد أعلى" }).default(DEFAULT_POINTS),
      ),
    })
    .superRefine((q, ctx) => {
      const seen = new Set(q.options.map((o) => normalizeArabic(o)));
      if (q.options.length === 4 && seen.size < 4) {
        ctx.addIssue({ code: "custom", path: ["options"], message: "الخيارات لازم تكون مختلفة عن بعضها" });
      }
      if (needsSubject(q.type)) {
        if (!q.subjectId) ctx.addIssue({ code: "custom", path: ["subjectId"], message: "اختر المادة" });
        else if (!subjects.some((s) => s.$id === q.subjectId)) {
          ctx.addIssue({ code: "custom", path: ["subjectId"], message: "المادة غير موجودة" });
        }
        if (q.type === "curriculum" && !q.chapter) {
          ctx.addIssue({ code: "custom", path: ["chapter"], message: "اكتب الفصل أو الوحدة" });
        }
      }
      if (q.type === "general" && !q.category) {
        ctx.addIssue({ code: "custom", path: ["category"], message: "اختر التصنيف" });
      }
    })
    .transform((q): QuestionData => {
      const subject = needsSubject(q.type) ? subjects.find((s) => s.$id === q.subjectId) : undefined;
      return {
        type: q.type,
        subjectId: subject?.$id ?? null,
        chapter: needsSubject(q.type) ? (q.chapter ?? null) : null,
        // categories belong to general and competitive questions only
        category: needsSubject(q.type) ? null : (q.category ?? null),
        level: subject ? subject.level : (q.level ?? null),
        stream: subject ? subject.stream : (q.stream ?? null),
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        difficulty: q.difficulty,
        timeLimit: q.timeLimit,
        points: q.points,
      };
    });
}

/** Reads the question form (options arrive as option0..option3). */
export function questionFromForm(formData: FormData) {
  const raw = Object.fromEntries(formData) as Record<string, unknown>;
  raw.options = [0, 1, 2, 3].map((i) => String(formData.get(`option${i}`) ?? ""));
  return raw;
}

// ---------------------------------------------------------------------------
// Arabic text helpers

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** For comparing Arabic words: no diacritics, one form of alef/teh/yeh, Western digits. */
export function normalizeArabic(value: unknown) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[ً-ْٰـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// ---------------------------------------------------------------------------
// Excel / CSV import

export const IMPORT_FIELDS = [
  "type",
  "subject",
  "chapter",
  "category",
  "level",
  "stream",
  "text",
  "option0",
  "option1",
  "option2",
  "option3",
  "answer",
  "difficulty",
  "timeLimit",
  "points",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
export type ImportRow = { row: number; values: Partial<Record<ImportField, string>> };

/** Column titles in the template, in order. */
export const IMPORT_HEADERS: Record<ImportField, string> = {
  type: "النوع",
  subject: "المادة",
  chapter: "الفصل",
  category: "التصنيف",
  level: "الصف",
  stream: "الفرع",
  text: "السؤال",
  option0: "الخيار أ",
  option1: "الخيار ب",
  option2: "الخيار ج",
  option3: "الخيار د",
  answer: "الإجابة الصحيحة",
  difficulty: "الصعوبة",
  timeLimit: "الوقت (ثانية)",
  points: "النقاط",
};

const HEADER_ALIASES: Record<ImportField, string[]> = {
  type: ["النوع", "نوع السؤال", "type"],
  subject: ["المادة", "المادة الدراسية", "subject"],
  chapter: ["الفصل", "الوحدة", "الفصل او الوحدة", "chapter"],
  category: ["التصنيف", "الفئة", "category"],
  level: ["الصف", "المرحلة", "level", "grade"],
  stream: ["الفرع", "stream"],
  text: ["السؤال", "نص السؤال", "question", "text"],
  option0: ["الخيار أ", "خيار أ", "أ", "الخيار 1", "option a", "option 1", "a"],
  option1: ["الخيار ب", "خيار ب", "ب", "الخيار 2", "option b", "option 2", "b"],
  option2: ["الخيار ج", "خيار ج", "ج", "الخيار 3", "option c", "option 3", "c"],
  option3: ["الخيار د", "خيار د", "د", "الخيار 4", "option d", "option 4", "d"],
  answer: ["الإجابة الصحيحة", "الاجابة", "الجواب", "الجواب الصحيح", "answer", "correct"],
  difficulty: ["الصعوبة", "المستوى", "difficulty"],
  timeLimit: ["الوقت", "الوقت (ثانية)", "الوقت بالثواني", "الزمن", "time", "time limit"],
  points: ["النقاط", "الدرجة", "points"],
};

const headerKey = (h: unknown) => normalizeArabic(String(h ?? "").replace(/\(.*?\)/g, ""));
const HEADER_LOOKUP = new Map<string, ImportField>(
  (Object.entries(HEADER_ALIASES) as [ImportField, string[]][]).flatMap(([field, names]) => names.map((n) => [headerKey(n), field] as const)),
);

/**
 * Turns a sheet (first row = titles) into rows keyed by field. Unknown columns
 * are ignored; blank rows are skipped. `row` is the spreadsheet row number.
 */
export function sheetToRows(sheet: unknown[][]): { rows: ImportRow[]; missing: ImportField[]; error?: string } {
  const headerIndex = sheet.findIndex((r) => r.some((c) => String(c ?? "").trim() !== ""));
  if (headerIndex < 0) return { rows: [], missing: [], error: "الملف فارغ" };
  const columns = sheet[headerIndex].map((h) => HEADER_LOOKUP.get(headerKey(h)));
  const required: ImportField[] = ["type", "text", "option0", "option1", "option2", "option3", "answer"];
  const missing = required.filter((f) => !columns.includes(f));
  const rows: ImportRow[] = [];
  for (let i = headerIndex + 1; i < sheet.length; i++) {
    const values: Partial<Record<ImportField, string>> = {};
    sheet[i].forEach((cell, c) => {
      const field = columns[c];
      if (!field || cell === null || cell === undefined) return;
      const text = cell instanceof Date ? cell.toISOString() : String(cell).trim();
      if (text) values[field] = text.slice(0, 2000);
    });
    if (Object.keys(values).length > 0) rows.push({ row: i + 1, values });
  }
  return { rows, missing };
}

const TYPE_WORDS: Record<string, QuestionType> = {
  منهجي: "curriculum", منهج: "curriculum", منهجيه: "curriculum", curriculum: "curriculum",
  عام: "general", عامه: "general", general: "general",
  وزاري: "exam", وزاريه: "exam", امتحاني: "exam", "اسئله وزاريه": "exam", exam: "exam",
  تنافسي: "competitive", تنافسيه: "competitive", مسابقات: "competitive", competitive: "competitive",
};
const CATEGORY_WORDS: Record<string, Category> = {
  شعراء: "poets", شعر: "poets", الشعراء: "poets", poets: "poets",
  تاريخ: "history", التاريخ: "history", history: "history",
  علوم: "science", العلوم: "science", علمي: "science", science: "science",
  جغرافيا: "geography", جغرافيه: "geography", الجغرافيه: "geography", geography: "geography",
  "ثقافه عامه": "culture", ثقافه: "culture", "الثقافه العامه": "culture", culture: "culture",
  دين: "religion", ديني: "religion", دينيه: "religion", اسلاميه: "religion", religion: "religion",
  رياضه: "sports", الرياضه: "sports", sports: "sports",
};
const DIFFICULTY_WORDS: Record<string, Difficulty> = {
  سهل: "easy", easy: "easy", متوسط: "medium", medium: "medium", صعب: "hard", hard: "hard",
};
const STREAM_WORDS: [string, Stream][] = [
  ["علمي", "scientific"], ["scientific", "scientific"],
  ["ادبي", "literary"], ["literary", "literary"],
  ["متوسط", "general"], ["general", "general"],
];
const LEVEL_WORDS = LEVELS.map((l) => [normalizeArabic(l.label).replace(/^ال/, ""), l.value] as const);

function wordValue<T>(map: Record<string, T>, raw: string | undefined) {
  if (!raw) return undefined;
  const key = normalizeArabic(raw);
  return map[key] ?? map[key.replace(/^ال/, "")];
}

function parseLevel(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const v = normalizeArabic(raw);
  const digit = v.match(/^[1-6]$/) ?? v.match(/\b([1-6])\b/);
  if (digit) return Number(digit[1] ?? digit[0]);
  return LEVEL_WORDS.find(([w]) => v.includes(w))?.[1];
}

function parseStream(raw: string | undefined): Stream | undefined {
  if (!raw) return undefined;
  const v = normalizeArabic(raw);
  return STREAM_WORDS.find(([w]) => v.includes(w))?.[1];
}

function parseAnswer(raw: string | undefined, options: string[]): number | undefined {
  if (!raw) return undefined;
  const v = normalizeArabic(raw);
  const byLetter: Record<string, number> = { ا: 0, ب: 1, ج: 2, د: 3, a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
  if (v in byLetter) return byLetter[v];
  const i = options.findIndex((o) => normalizeArabic(o) === v);
  return i >= 0 ? i : undefined;
}

const FIELD_LABELS: Record<string, string> = {
  type: "النوع",
  subjectId: "المادة",
  chapter: "الفصل",
  category: "التصنيف",
  level: "الصف",
  stream: "الفرع",
  text: "السؤال",
  options: "الخيارات",
  correctIndex: "الإجابة الصحيحة",
  difficulty: "الصعوبة",
  timeLimit: "الوقت",
  points: "النقاط",
};

/** One spreadsheet row -> a question ready to store, or the reasons it isn't. */
export function importRowToQuestion(
  row: ImportRow,
  subjects: SubjectRef[],
): { ok: true; data: QuestionData } | { ok: false; messages: string[] } {
  const v = row.values;
  const messages: string[] = [];

  const type = wordValue(TYPE_WORDS, v.type);
  if (v.type && !type) messages.push(`النوع: "${v.type}" غير معروف (منهجي، عام، وزاري، تنافسي)`);

  const category = wordValue(CATEGORY_WORDS, v.category);
  if (v.category && !category && type !== "curriculum" && type !== "exam") {
    messages.push(`التصنيف: "${v.category}" غير معروف (${Object.values(CATEGORY_LABELS).join("، ")})`);
  }
  const difficulty = wordValue(DIFFICULTY_WORDS, v.difficulty);
  if (v.difficulty && !difficulty) messages.push(`الصعوبة: "${v.difficulty}" غير معروفة (سهل، متوسط، صعب)`);

  const level = parseLevel(v.level);
  if (v.level && !level) messages.push(`الصف: "${v.level}" غير معروف (رقم من 1 إلى 6 أو مثل: الخامس)`);
  const stream = parseStream(v.stream) ?? parseStream(v.level);
  if (v.stream && !stream) messages.push(`الفرع: "${v.stream}" غير معروف (علمي، أدبي، متوسط)`);

  let subjectId: string | undefined;
  if (type && needsSubject(type)) {
    if (!v.subject) {
      messages.push("المادة: اكتب اسم المادة");
    } else {
      const named = subjects.filter((s) => normalizeArabic(s.name) === normalizeArabic(v.subject));
      const fit = named.filter((s) => (!level || s.level === level) && (!stream || s.stream === stream));
      if (named.length === 0) messages.push(`المادة: "${v.subject}" غير موجودة في قائمة المواد`);
      else if (fit.length === 0) messages.push(`المادة: "${v.subject}" غير موجودة لهذا الصف والفرع`);
      else if (fit.length > 1) messages.push(`المادة: اكتب الصف والفرع حتى نعرف أي "${v.subject}" تقصد`);
      else subjectId = fit[0].$id;
    }
  }

  const options = [v.option0, v.option1, v.option2, v.option3].map((o) => o ?? "");
  const correctIndex = parseAnswer(v.answer, options);
  if (v.answer && correctIndex === undefined) messages.push(`الإجابة الصحيحة: "${v.answer}" لازم تكون أ أو ب أو ج أو د`);

  const parsed = questionSchema(subjects).safeParse({
    type: type ?? (v.type ? "?" : undefined),
    subjectId,
    chapter: v.chapter,
    category: category ?? undefined,
    level,
    stream,
    text: v.text ?? "",
    options,
    correctIndex: correctIndex ?? (v.answer ? 9 : undefined),
    difficulty: difficulty ?? undefined,
    timeLimit: v.timeLimit,
    points: v.points,
  });
  if (!parsed.success) {
    const already = new Set(messages.map((m) => m.split(":")[0]));
    for (const issue of parsed.error.issues) {
      const label = FIELD_LABELS[String(issue.path[0])] ?? String(issue.path[0]);
      if (already.has(label)) continue; // our own clearer message is already there
      const msg = `${label}: ${issue.message}`;
      if (!messages.includes(msg)) messages.push(msg);
      already.add(label);
    }
  }
  if (messages.length > 0 || !parsed.success) return { ok: false, messages };
  return { ok: true, data: parsed.data };
}

/** A key for spotting the same question twice. */
export const questionKey = (text: string) => normalizeArabic(text).replace(/[؟?.!،,:;"'«»()-]/g, "");

/** Example rows for the downloadable template. */
export const TEMPLATE_ROWS: string[][] = [
  ["منهجي", "الفيزياء", "الشغل والطاقة", "", "5", "علمي", "ما وحدة قياس الشغل في النظام الدولي؟", "الجول", "النيوتن", "الواط", "الباسكال", "أ", "سهل", "30", "10"],
  ["عام", "", "", "شعراء", "", "", "من صاحب قصيدة أنشودة المطر؟", "نازك الملائكة", "بدر شاكر السياب", "معروف الرصافي", "أحمد شوقي", "ب", "متوسط", "30", "15"],
  ["تنافسي", "", "", "", "", "", "ما العدد التالي: 2، 4، 8، 16، ...؟", "24", "30", "32", "36", "ج", "سهل", "20", "10"],
];

/** CSV text (with a byte-order mark so Excel shows Arabic correctly). */
export function toCsv(rows: string[][]) {
  const cell = (c: string) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export const templateCsv = () => toCsv([IMPORT_FIELDS.map((f) => IMPORT_HEADERS[f]), ...TEMPLATE_ROWS]);

// ---------------------------------------------------------------------------
// List filters (read from the page address)

export type QuestionFilters = {
  type?: QuestionType;
  subjectId?: string;
  chapter?: string;
  category?: Category;
  level?: number;
  stream?: Stream;
  difficulty?: Difficulty;
  bank?: "school" | "global";
  q?: string;
  page: number;
};

export function parseQuestionFilters(sp: Record<string, string | string[] | undefined> | URLSearchParams): QuestionFilters {
  const get = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    return s && s.trim() ? s.trim() : undefined;
  };
  const oneOf = <T extends string>(list: readonly T[], v?: string) => (v && (list as readonly string[]).includes(v) ? (v as T) : undefined);
  const level = Number(get("level"));
  const page = Number(get("page"));
  const id = get("subject");
  return {
    type: oneOf(QUESTION_TYPES, get("type")),
    subjectId: id && /^[a-zA-Z0-9._-]{1,36}$/.test(id) ? id : undefined,
    chapter: get("chapter")?.slice(0, 128),
    category: oneOf(CATEGORIES, get("category")),
    level: level >= 1 && level <= 6 ? level : undefined,
    stream: oneOf(STREAMS, get("stream")),
    difficulty: oneOf(DIFFICULTIES, get("difficulty")),
    bank: oneOf(["school", "global"] as const, get("bank")),
    q: get("q")?.slice(0, 100),
    page: Number.isInteger(page) && page > 1 ? Math.min(page, 500) : 1,
  };
}

/** Back to a query string (only the filters that are set). */
export function filtersToQuery(f: Partial<QuestionFilters>) {
  const p = new URLSearchParams();
  const put = (k: string, v: unknown) => v !== undefined && v !== "" && v !== null && p.set(k, String(v));
  put("type", f.type);
  put("subject", f.subjectId);
  put("chapter", f.chapter);
  put("category", f.category);
  put("level", f.level);
  put("stream", f.stream);
  put("difficulty", f.difficulty);
  put("bank", f.bank);
  put("q", f.q);
  if (f.page && f.page > 1) put("page", f.page);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const subjectLabel = (s: Pick<Subject, "name" | "level" | "stream">) =>
  `${s.name} · ${LEVELS.find((l) => l.value === s.level)?.label ?? s.level} ${STREAM_LABELS[s.stream]}`;

export { CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS };

/** Who may change a question: its school's teachers, or the platform owner for the shared bank. */
export function canEditQuestion(q: { schoolId: string | null }, who: { schoolId: string | null; isTeacher: boolean; isSuperAdmin: boolean }) {
  if (q.schoolId === null) return who.isSuperAdmin;
  return who.isSuperAdmin || (who.isTeacher && q.schoolId === who.schoolId);
}

/** Which bank a new question goes to. */
export function pickBank(requested: unknown, who: { schoolId: string | null; isTeacher: boolean; isSuperAdmin: boolean }): "school" | "global" | null {
  const canSchool = Boolean(who.schoolId && who.isTeacher);
  if (requested === "global" && who.isSuperAdmin) return "global";
  if (canSchool) return "school";
  return who.isSuperAdmin ? "global" : null;
}

/** Report rows for download as CSV. */
export function importReportCsv(report: { duplicates: number[]; errors: { row: number; messages: string[] }[] }) {
  const lines: string[][] = [["رقم الصف في الملف", "المشكلة"]];
  for (const e of report.errors) lines.push([String(e.row), e.messages.join(" | ")]);
  for (const d of report.duplicates) lines.push([String(d), "السؤال موجود من قبل، تم تخطيه"]);
  lines.sort((a, b) => (a[0] === "رقم الصف في الملف" ? -1 : b[0] === "رقم الصف في الملف" ? 1 : Number(a[0]) - Number(b[0])));
  return toCsv(lines);
}
