import type { Metadata } from "next";
import { requireSchoolAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { fileUrl } from "@/lib/files";
import { SchoolForm } from "@/components/school-form";

export const metadata: Metadata = { title: "بيانات المدرسة" };

export default async function SchoolPage() {
  const { school } = await requireSchoolAdmin();
  return (
    <div className="rise">
      <PageHeader title="بيانات المدرسة" subtitle="الاسم والشعار والألوان تظهر في شاشة العرض والتقارير." />
      <SchoolForm
        mode="update"
        defaults={{
          ...school,
          logoUrl: school.logoFileId ? fileUrl("school-logos", school.logoFileId) : null,
        }}
      />
    </div>
  );
}
