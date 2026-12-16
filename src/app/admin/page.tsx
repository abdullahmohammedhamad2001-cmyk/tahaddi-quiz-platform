import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Query } from "node-appwrite";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { DATABASE_ID, TABLES } from "@/lib/appwrite/ids";
import { AdminView } from "./admin-view";
import type { School, Subject } from "@/lib/types";

export const metadata: Metadata = { title: "إدارة المنصة" };

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/dashboard");

  // Platform owner only: read across all schools with the server key.
  const { db } = createAdminClient();
  const [{ rows: schools, total }, grades, sections, questions, { rows: subjects }] = await Promise.all([
    db.listRows<School>({ databaseId: DATABASE_ID, tableId: TABLES.schools, queries: [Query.orderDesc("$createdAt"), Query.limit(200)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.grades, queries: [Query.limit(1)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.sections, queries: [Query.limit(1)] }),
    db.listRows({ databaseId: DATABASE_ID, tableId: TABLES.questions, queries: [Query.limit(1)] }),
    db.listRows<Subject>({ databaseId: DATABASE_ID, tableId: TABLES.subjects, queries: [Query.limit(500)] }),
  ]);

  return <AdminView schools={schools} counts={{ schools: total, grades: grades.total, sections: sections.total, questions: questions.total }} subjects={subjects} />;
}
