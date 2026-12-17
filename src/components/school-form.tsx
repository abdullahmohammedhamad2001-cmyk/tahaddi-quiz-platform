"use client";

import { useActionState, useState } from "react";
import { createSchool, updateSchool } from "@/app/actions/school";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { GOVERNORATES } from "@/lib/constants";
import type { ActionState } from "@/lib/types";

type Defaults = {
  name?: string;
  governorate?: string;
  city?: string;
  principal?: string | null;
  phone?: string | null;
  colorPrimary?: string | null;
  colorSecondary?: string | null;
  logoUrl?: string | null;
  showPublicNames?: boolean | null;
};

export function SchoolForm({ mode, defaults = {} }: { mode: "create" | "update"; defaults?: Defaults }) {
  const [state, action] = useActionState<ActionState, FormData>(mode === "create" ? createSchool : updateSchool, {});
  const [logoPreview, setLogoPreview] = useState<string | null>(defaults.logoUrl ?? null);
  const [primary, setPrimary] = useState(defaults.colorPrimary || "#0B1026");
  const [secondary, setSecondary] = useState(defaults.colorSecondary || "#F5B700");
  const e = state.fieldErrors;

  return (
    <form action={action} className="glass grid gap-5 p-6 md:grid-cols-[1fr_220px]">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="اسم المدرسة" name="name" errors={e}>
            <input id="name" name="name" defaultValue={defaults.name} className="input" placeholder="مثال: إعدادية الفلوجة للبنين" required />
          </Field>
        </div>
        <Field label="المحافظة" name="governorate" errors={e}>
          <select id="governorate" name="governorate" defaultValue={defaults.governorate ?? ""} className="input" required>
            <option value="" disabled>اختر المحافظة</option>
            {GOVERNORATES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </Field>
        <Field label="المدينة / القضاء" name="city" errors={e}>
          <input id="city" name="city" defaultValue={defaults.city} className="input" required />
        </Field>
        <Field label="اسم المدير" name="principal" errors={e}>
          <input id="principal" name="principal" defaultValue={defaults.principal ?? ""} className="input" />
        </Field>
        <Field label="رقم الهاتف" name="phone" errors={e}>
          <input id="phone" name="phone" defaultValue={defaults.phone ?? ""} dir="ltr" inputMode="tel" className="input text-left" placeholder="07xx xxx xxxx" />
        </Field>
        <Field label="اللون الأساسي" name="colorPrimary" errors={e}>
          <div className="flex items-center gap-2">
            <input type="color" id="colorPrimary" name="colorPrimary" value={primary} onChange={(ev) => setPrimary(ev.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
            <span dir="ltr" className="font-mono text-sm text-white/60">{primary.toUpperCase()}</span>
          </div>
        </Field>
        <Field label="اللون الثانوي" name="colorSecondary" errors={e}>
          <div className="flex items-center gap-2">
            <input type="color" id="colorSecondary" name="colorSecondary" value={secondary} onChange={(ev) => setSecondary(ev.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-white/20 bg-transparent" />
            <span dir="ltr" className="font-mono text-sm text-white/60">{secondary.toUpperCase()}</span>
          </div>
        </Field>
        <label className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-white/5 p-3 text-sm">
          <input type="checkbox" name="showPublicNames" defaultChecked={defaults.showPublicNames !== false} className="mt-1 h-4 w-4 accent-[#f5b700]" />
          <span>
            اعرض أسماء الطلاب الفائزين في لوحة الصدارة بالصفحة العامة
            <span className="block text-xs text-white/55">إذا ألغيتها، يظهر اسم المدرسة والشعبة فقط بدون أسماء الطلاب.</span>
          </span>
        </label>
        <div className="sm:col-span-2 flex flex-col gap-3">
          <FormMessage state={state} />
          <div>
            <SubmitButton>{mode === "create" ? "إنشاء المدرسة" : "حفظ التعديلات"}</SubmitButton>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div
          className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-white/20"
          style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
        >
          {logoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoPreview} alt="شعار المدرسة" className="h-full w-full object-contain" />
          ) : (
            <span className="text-5xl" aria-hidden>🏫</span>
          )}
        </div>
        <Field label="شعار المدرسة" name="logo" errors={e} hint="PNG أو JPG أو WEBP حتى 5 ميغابايت">
          <input
            id="logo"
            name="logo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="text-sm file:me-3 file:rounded-lg file:border-0 file:bg-gold file:px-3 file:py-1.5 file:font-bold file:text-navy"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              setLogoPreview(f ? URL.createObjectURL(f) : defaults.logoUrl ?? null);
            }}
          />
        </Field>
      </div>
    </form>
  );
}
