export interface HealthPayload {
  status: 'ok' | 'degraded';
  service: 'mindloom-web';
  checks: { database: 'ok' | 'error' };
  timestamp: string;
}

export interface HealthResult {
  status: number;
  payload: HealthPayload;
}

export type HealthFetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface HealthCheckOptions {
  url?: string;
  publishableKey?: string;
  fetchImpl?: HealthFetch;
  timeoutMs?: number;
  now?: Date;
}

async function probeDatabase(
  url: string,
  publishableKey: string,
  fetchImpl: HealthFetch,
  timeoutMs: number,
): Promise<boolean> {
  try {
    const response = await fetchImpl(
      `${url.replace(/\/+$/, '')}/rest/v1/rpc/health_ping`,
      {
        method: 'GET',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${publishableKey}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Uptime izleme ucu icin veritabani erisimini anonim (publishable) anahtarla
 * yoklar. Tablo okumasi gerektirmeyen public.health_ping() RPC'si kullanilir;
 * hicbir kullanici verisi veya secret dondurulmez. Ortam eksikse veya Supabase
 * ulasilamazsa 503 + degraded doner.
 */
export async function checkHealth(options: HealthCheckOptions = {}): Promise<HealthResult> {
  const url = (options.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
  const publishableKey = (
    options.publishableKey ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    ''
  ).trim();
  const fetchImpl: HealthFetch = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const timeoutMs = options.timeoutMs ?? 3000;
  const now = options.now ?? new Date();

  const databaseOk =
    url.length > 0 && publishableKey.length > 0
      ? await probeDatabase(url, publishableKey, fetchImpl, timeoutMs)
      : false;

  return {
    status: databaseOk ? 200 : 503,
    payload: {
      status: databaseOk ? 'ok' : 'degraded',
      service: 'mindloom-web',
      checks: { database: databaseOk ? 'ok' : 'error' },
      timestamp: now.toISOString(),
    },
  };
}
