import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient, setSessionCookie } from "@/lib/appwrite/server";
import { sendWelcome } from "@/lib/notify";
import { requestOrigin } from "@/lib/origin";

/** Google sends the browser back here (via Appwrite) with a one-time tokenId (older servers: userId) and secret. */
export async function GET(request: NextRequest) {
  const origin = await requestOrigin();
  const params = request.nextUrl.searchParams;
  const tokenId = params.get("tokenId") ?? params.get("userId");
  const secret = params.get("secret");
  if (!tokenId || !secret) return NextResponse.redirect(`${origin}/login?google=failed`);
  let userId: string;
  try {
    const { account } = await createAdminClient();
    const session = await account.createSession({ tokenId, secret });
    await setSessionCookie(session.secret, session.expire);
    userId = session.userId;
  } catch {
    return NextResponse.redirect(`${origin}/login?google=failed`);
  }
  await sendWelcome(userId, origin);
  return NextResponse.redirect(`${origin}/dashboard`);
}
