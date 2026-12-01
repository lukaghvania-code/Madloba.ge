import { NextRequest, NextResponse } from "next/server";
import { defaultLocale, isLocale } from "@/lib/i18n/config";

const PUBLIC_FILE = /\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$/i;

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];

  if (!first) {
    return NextResponse.redirect(new URL(`/${defaultLocale}${search}`, request.url));
  }

  const locale = isLocale(first) ? first : defaultLocale;

  if (!isLocale(first) && !PUBLIC_FILE.test(pathname)) {
    return NextResponse.redirect(new URL(`/${defaultLocale}${pathname}${search}`, request.url));
  }

  const headers = new Headers(request.headers);
  headers.set("x-locale", locale);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|go/|favicon.ico).*)"],
};
