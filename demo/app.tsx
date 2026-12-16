import { useEffect, type ReactNode } from "react";
import Home from "@/app/page";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/app/(auth)/login/login-form";
import { RegisterForm } from "@/app/(auth)/register/register-form";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";
import { HomeView } from "@/app/dashboard/home-view";
import { GradesView } from "@/app/dashboard/grades/grades-view";
import { SectionsView } from "@/app/dashboard/sections/sections-view";
import { TeachersView } from "@/app/dashboard/teachers/teachers-view";
import { AdminView } from "@/app/admin/admin-view";
import { PageHeader } from "@/components/ui";
import { SchoolForm } from "@/components/school-form";
import { fileUrl } from "@/lib/files";
import { navigate, useRoute } from "./router";
import { resetDemo, useDemo, type DemoState } from "./store";
import { demoQuestions, demoSubjects } from "./phase2-data";

type Route = {
  path: string;
  /** "dashboard" pages need a signed-in user and render inside the dashboard shell */
  kind: "public" | "auth" | "dashboard" | "full";
  title: string;
  render: (s: DemoState, query: URLSearchParams) => ReactNode;
};

export const routes: Route[] = [
  { path: "/", kind: "public", title: "الصفحة الرئيسية", render: () => <Home /> },
  { path: "/login", kind: "auth", title: "تسجيل الدخول", render: () => <LoginForm /> },
  { path: "/register", kind: "auth", title: "حساب جديد", render: () => <RegisterForm /> },
  {
    path: "/dashboard",
    kind: "dashboard",
    title: "لوحة المدرسة",
    render: (s) => (
      <HomeView
        user={s.user}
        school={s.school}
        isSchoolAdmin
        grades={s.grades}
        sections={s.sections}
        teacherCount={s.members.filter((m) => m.roles.includes("teacher")).length}
      />
    ),
  },
  { path: "/dashboard/grades", kind: "dashboard", title: "الصفوف", render: (s) => <GradesView grades={s.grades} sections={s.sections} isSchoolAdmin /> },
  {
    path: "/dashboard/sections",
    kind: "dashboard",
    title: "الشعب",
    render: (s, q) => <SectionsView grades={s.grades} sections={s.sections} isSchoolAdmin gradeParam={q.get("grade") ?? undefined} />,
  },
  { path: "/dashboard/teachers", kind: "dashboard", title: "المعلمون", render: (s) => <TeachersView members={s.members} currentUserId={s.user.id} /> },
  {
    path: "/dashboard/school",
    kind: "dashboard",
    title: "بيانات المدرسة",
    render: (s) =>
      s.school && (
        <div className="rise">
          <PageHeader title="بيانات المدرسة" subtitle="الاسم والشعار والألوان تظهر في شاشة العرض والتقارير." />
          <SchoolForm
            key={s.school.$updatedAt}
            mode="update"
            defaults={{ ...s.school, logoUrl: s.school.logoFileId ? fileUrl("school-logos", s.school.logoFileId) : null }}
          />
        </div>
      ),
  },
  {
    path: "/admin",
    kind: "dashboard",
    title: "إدارة المنصة",
    render: (s) => {
      const schools = [...(s.school ? [s.school] : []), ...s.otherSchools];
      return (
        <AdminView
          schools={schools}
          counts={{ schools: schools.length, grades: s.grades.length + 9, sections: s.sections.length + 24, questions: demoQuestions(s).length }}
          subjects={demoSubjects(s)}
        />
      );
    },
  },
];

/** Later phases register their own demo pages. */
export function addRoutes(more: Route[]) {
  routes.push(...more);
}

function DemoBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-gold/30 bg-navy/95 px-3 py-2 text-center text-xs text-white/75 backdrop-blur">
      <span>نسخة عرض ببيانات تجريبية، بدون اتصال بـ Appwrite. التعديلات تبقى في هذا المتصفح فقط.</span>
      <button type="button" className="font-bold text-gold hover:underline" onClick={() => { resetDemo(); navigate("/dashboard"); }}>
        إعادة البيانات التجريبية
      </button>
    </div>
  );
}

export function App() {
  const path = useRoute();
  const state = useDemo();
  const [pathname, search = ""] = path.split("?");
  const route = routes.find((r) => r.path === pathname) ?? routes[0];
  const needsLogin = (route.kind === "dashboard" || route.kind === "full") && !state.loggedIn;

  useEffect(() => {
    if (needsLogin) navigate("/login", { replace: true });
  }, [needsLogin]);
  useEffect(() => {
    document.title = `${route.title} | تحدي (نسخة عرض)`;
  }, [route.title]);
  if (needsLogin) return null;

  const content = route.render(state, new URLSearchParams(search));
  return (
    <div className="pb-14">
      {route.kind === "auth" ? (
        <AuthShell>{content}</AuthShell>
      ) : route.kind === "dashboard" ? (
        <DashboardShell user={state.user} school={state.school} isSchoolAdmin>
          {content}
        </DashboardShell>
      ) : (
        content
      )}
      <DemoBar />
    </div>
  );
}
