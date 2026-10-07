import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, localeCookieName, resolveLocale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    const locale = resolveLocale(request.cookies.get(localeCookieName)?.value);
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  const segment = request.nextUrl.pathname.split("/")[1];
  // Unknown prefixes must reach the App Router's 404, never /az/<unknown>.
  if (!isLocale(segment)) return NextResponse.next();
  return handleI18nRouting(request);
}

export const config = {
  matcher: [
    "/((?!api|_next|_vercel|.*\\..*).*)",
    // Locale routes also need request context when their path contains a dot.
    "/(az|en)/:path*",
  ],
};
