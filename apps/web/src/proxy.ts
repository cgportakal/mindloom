import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { buildContentSecurityPolicy, createCspNonce } from './lib/csp';
import {
  buildNotFoundHtml,
  isMalformedIdeaPath,
  resolveLocaleFromCookie,
} from './lib/idea-route';
import { hasSupabaseSessionCookie, isProtectedAppPath } from './lib/proxy-route';
import { getSupabasePublicEnv } from './lib/supabase-env';
import { SUPABASE_COOKIE_OPTIONS } from './lib/supabase/cookie-options';

function setSecurityHeaders(headers: Headers, contentSecurityPolicy: string) {
  headers.set('Content-Security-Policy', contentSecurityPolicy);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabasePublicEnv();
  const nonce = createCspNonce();
  const contentSecurityPolicy = buildContentSecurityPolicy({
    nonce,
    supabaseUrl: url,
    isDev: process.env.NODE_ENV === 'development',
  });
  request.headers.set('x-nonce', nonce);
  request.headers.set('Content-Security-Policy', contentSecurityPolicy);

  // Return 404 before a Suspense loading boundary can stream a 200 status.
  if (isMalformedIdeaPath(request.nextUrl.pathname)) {
    const locale = resolveLocaleFromCookie(request.cookies.get('mindloom_locale')?.value);
    const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
    setSecurityHeaders(headers, contentSecurityPolicy);
    return new NextResponse(buildNotFoundHtml(locale), { status: 404, headers });
  }

  const pathname = request.nextUrl.pathname;
  const protectedPath = isProtectedAppPath(pathname);
  const hasSessionCookie = hasSupabaseSessionCookie(request.cookies.getAll());
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookieOptions: SUPABASE_COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }

        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Verify and refresh the session when one exists, and use the verified
  // claims to gate protected app routes. Never trust getSession() on server.
  let authenticated = false;
  if (hasSessionCookie || protectedPath) {
    const { data: claimsData } = await supabase.auth.getClaims();
    authenticated = Boolean(claimsData?.claims);
  }

  if (protectedPath && !authenticated) {
    const redirectResponse = NextResponse.redirect(new URL('/login', request.url));
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    setSecurityHeaders(redirectResponse.headers, contentSecurityPolicy);
    return redirectResponse;
  }

  response.headers.set('Content-Security-Policy', contentSecurityPolicy);

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
