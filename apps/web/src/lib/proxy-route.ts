const PROTECTED_APP_PREFIXES = ['/ideas', '/vault', '/media', '/reader', '/settings'];
const SUPABASE_SESSION_COOKIE_PATTERN = /^sb-.+-auth-token(?:\.\d+)?$/;

export function isProtectedAppPath(pathname: string): boolean {
  return PROTECTED_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function hasSupabaseSessionCookie(cookies: Array<{ name: string }>): boolean {
  return cookies.some((cookie) => SUPABASE_SESSION_COOKIE_PATTERN.test(cookie.name));
}
