import Image from "next/image";
import { LegalFooter } from "@/components/legal-footer";
import { logout } from "@/app/actions/auth";
import { SidebarNav, type NavItem } from "@/components/sidebar-nav";
import { fileUrl } from "@/lib/files";
import { displayContact } from "@/lib/identity";
import type { CurrentUser, School } from "@/lib/types";

export function navItems(school: School | null, isSchoolAdmin: boolean, isSuperAdmin: boolean): NavItem[] {
  const items: NavItem[] = [{ href: "/dashboard", label: "الرئيسية", icon: "🏠" }];
  if (school) {
    items.push(
      { href: "/dashboard/grades", label: "الصفوف", icon: "🎓" },
      { href: "/dashboard/sections", label: "الشعب وشعاراتها", icon: "🛡️" },
    );
    if (isSchoolAdmin) {
      items.push(
        { href: "/dashboard/teachers", label: "المعلمون والمدرسون", icon: "👩‍🏫" },
        { href: "/dashboard/school", label: "بيانات المدرسة", icon: "🏫" },
      );
    }
  }
  if (school) items.push({ href: "/dashboard/competitions", label: "المسابقات", icon: "🏆" }, { href: "/dashboard/leaderboard", label: "ترتيب الشعب", icon: "📊" });
  if (school || isSuperAdmin) items.push({ href: "/dashboard/questions", label: "بنك الأسئلة", icon: "❓" });
  if (isSuperAdmin) {
    items.push({ href: "/admin", label: "إدارة المنصة", icon: "👑" });
    items.push({ href: "/admin/notifications", label: "الإشعارات", icon: "✉️" });
  }
  return items;
}

export function DashboardShell({
  user,
  school,
  isSchoolAdmin,
  children,
}: {
  user: CurrentUser;
  school: School | null;
  isSchoolAdmin: boolean;
  children: React.ReactNode;
}) {
  const items = navItems(school, isSchoolAdmin, user.isSuperAdmin);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden print:!hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto border-l border-white/10 bg-navy-2/80 p-5 md:flex">
        <div className="flex items-center gap-3">
          <Image src="/assets/img/logo.png" alt="تحدي" width={48} height={48} className="rounded-xl" />
          <div>
            <p className="font-display text-2xl leading-none gold-text">تحدي</p>
            <p className="mt-1 text-xs text-white/50">منصة المسابقات المدرسية</p>
          </div>
        </div>
        {school && (
          <div className="glass flex items-center gap-3 p-3">
            {school.logoFileId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fileUrl("school-logos", school.logoFileId)} alt={`شعار ${school.name}`} className="h-10 w-10 rounded-lg object-cover" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/15 text-xl">🏫</span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{school.name}</p>
              <p className="truncate text-xs text-white/50">{school.governorate} · {school.city}</p>
            </div>
          </div>
        )}
        <SidebarNav items={items} />
        <div className="mt-auto border-t border-white/10 pt-4">
          <p className="truncate text-sm font-semibold">{user.name || displayContact(user.email)}</p>
          <p className="truncate text-xs text-white/50" dir="ltr">{displayContact(user.email)}</p>
          <form action={logout} className="mt-3">
            <button className="btn btn-ghost w-full text-sm">تسجيل الخروج</button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden flex items-center justify-between border-b border-white/10 bg-navy-2/80 p-4 md:hidden">
          <p className="font-display text-2xl gold-text">تحدي</p>
          <form action={logout}><button className="btn btn-ghost text-sm">خروج</button></form>
        </header>
        <div className="overflow-x-auto border-b border-white/10 px-3 py-2 md:hidden"><SidebarNav items={items} horizontal /></div>
        <main className="mx-auto w-full max-w-6xl flex-1 p-5 md:p-8">{children}</main>
        <LegalFooter className="border-t border-white/10" />
      </div>
    </div>
  );
}
