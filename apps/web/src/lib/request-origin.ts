export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }

  const host = request.headers.get('host');
  if (!host) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    const expectedHost = host.toLowerCase();
    return (
      originUrl.host.toLowerCase() === expectedHost &&
      originUrl.host.toLowerCase() === requestUrl.host.toLowerCase()
    );
  } catch {
    return false;
  }
}
