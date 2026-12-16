import { createSessionClient } from "@/lib/appwrite/server";
import { BUCKETS } from "@/lib/appwrite/ids";

const ALLOWED = new Set<string>(Object.values(BUCKETS));

/**
 * Serves a stored file (school or section logo) with the signed-in user's own
 * session, so Appwrite's file permissions decide who may see it.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[bucket]/[fileId]">) {
  const { bucket, fileId } = await ctx.params;
  if (!ALLOWED.has(bucket) || !/^[a-zA-Z0-9._-]{1,36}$/.test(fileId)) {
    return new Response("Not found", { status: 404 });
  }
  const session = await createSessionClient();
  if (!session) return new Response("Unauthorized", { status: 401 });
  try {
    const meta = await session.storage.getFile({ bucketId: bucket, fileId });
    const data = await session.storage.getFileView({ bucketId: bucket, fileId });
    return new Response(data, {
      headers: {
        "Content-Type": meta.mimeType || "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
