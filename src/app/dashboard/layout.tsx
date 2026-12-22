import { getSchoolContext } from "@/lib/auth";
import { isAppwriteConfigured } from "@/lib/appwrite/server";
import { SetupNotice } from "@/components/setup-notice";
import { DashboardShell } from "./dashboard-shell";
import { PRIVATE_PAGE } from "@/lib/seo";

// school screens are private: keep them out of search results
export const metadata = PRIVATE_PAGE;

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  if (!isAppwriteConfigured()) return <SetupNotice />;
  const { user, school, isSchoolAdmin } = await getSchoolContext();
  return (
    <DashboardShell user={user} school={school} isSchoolAdmin={isSchoolAdmin}>
      {children}
    </DashboardShell>
  );
}
