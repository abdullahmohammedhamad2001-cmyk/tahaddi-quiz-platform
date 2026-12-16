import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: the real check happens on the server against Appwrite.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("tahaddi_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/host/:path*", "/display/:path*"],
};
