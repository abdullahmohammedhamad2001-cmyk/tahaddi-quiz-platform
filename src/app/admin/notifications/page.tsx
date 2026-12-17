import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Query } from "node-appwrite";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/appwrite/server";
import { emailableUserIds, emailProviderReady } from "@/lib/notify";
import { NotificationsView, type SentMessage } from "./notifications-view";

export const metadata: Metadata = { title: "الإشعارات" };

export default async function NotificationsPage() {
  const user = await requireUser();
  if (!user.isSuperAdmin) redirect("/dashboard");

  const [ready, recipients, recent] = await Promise.all([
    emailProviderReady(),
    emailableUserIds().then((ids) => ids.length).catch(() => 0),
    createAdminClient()
      .then(({ messaging }) =>
        messaging.listMessages({ queries: [Query.equal("providerType", "email"), Query.orderDesc("$createdAt"), Query.limit(15)] }),
      )
      .then(({ messages }) =>
        messages.map<SentMessage>((m) => ({
          id: m.$id,
          subject: String((m.data as { subject?: string }).subject ?? ""),
          status: m.status,
          delivered: m.deliveredTotal,
          errors: m.deliveryErrors?.length ?? 0,
          at: m.$createdAt,
        })),
      )
      .catch(() => [] as SentMessage[]),
  ]);

  return <NotificationsView ready={ready} recipients={recipients} recent={recent} />;
}
