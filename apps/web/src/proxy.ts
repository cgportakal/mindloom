import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { buildContentSecurityPolicy, createCspNonce } from './lib/csp';
import {
  buildNotFoundHtml,
  isMalformedIdeaPath,
  resolveLocaleFromCookie,
} from './lib/idea-route';
import { getSupabasePublicEnv } from './lib/supabase-env';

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
    const headers = new Headers({
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': contentSecurityPolicy,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    if (process.env.NODE_ENV === 'production') {
      headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    return new NextResponse(buildNotFoundHtml(locale), { status: 404, headers });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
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

  // Verify and refresh the session once per request. Never trust getSession()
  // in server code; getClaims verifies the JWT signature.
  await supabase.auth.getClaims();
  response.headers.set('Content-Security-Policy', contentSecurityPolicy);

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
