#!/usr/bin/env node
import {
  buildCostQueryUrl,
  evaluateAlerts,
  fetchAiRows,
  parseCostAlarmArgs,
  postGitHubAlert,
  resolveAlertThresholds,
  summarizeAiUsage,
} from './cost-alarm-lib.mjs';

const args = parseCostAlarmArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Kullanim: node scripts/cost-alarm.mjs [--github-alert] [--window-hours=<1-168>]

  --github-alert       Esik asilinca GitHub issue ac/mevcut issue'yu kullan.
  --window-hours=<sn>  Inceleme penceresi (varsayilan 24, en fazla 168).

Ortam:
  SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL  Supabase proje URL'i (zorunlu).
  SUPABASE_SERVICE_ROLE_KEY               ai_analyses okumak icin (zorunlu).
  GH_TOKEN / GITHUB_TOKEN                 --github-alert icin GitHub token.
  GITHUB_REPOSITORY                       owner/repo (Actions'ta otomatik).
  AI_COST_ALERT_DAILY_USD                 Varsayilan 5.
  AI_FAILURE_RATE_ALERT_PERCENT           Varsayilan 25.
  AI_ALARM_MIN_SAMPLES                    Varsayilan 10.
`);
  process.exit(0);
}

if (args.error) {
  console.error(`[cost-alarm] ${args.error}`);
  process.exit(2);
}

const supabaseUrl = (
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  ''
).trim().replace(/\/+$/, '');
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

if (!supabaseUrl) {
  console.error('[cost-alarm] SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL tanimli degil.');
  process.exit(2);
}
if (!serviceKey) {
  console.error('[cost-alarm] SUPABASE_SERVICE_ROLE_KEY tanimli degil.');
  process.exit(2);
}

const now = new Date();
const sinceIso = new Date(now.getTime() - args.windowHours * 60 * 60 * 1000).toISOString();
const thresholds = resolveAlertThresholds(process.env);
const runUrl =
  process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : undefined;

try {
  const rows = await fetchAiRows({
    supabaseUrl,
    serviceKey,
    sinceIso,
    fetchImpl: fetch,
  });
  const summary = summarizeAiUsage(rows);
  const alertResult = evaluateAlerts(summary, thresholds);
  let github = null;

  if (args.githubAlert && alertResult.alerted) {
    github = await postGitHubAlert({
      repository: process.env.GITHUB_REPOSITORY,
      token: process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN,
      summary,
      thresholds,
      alerts: alertResult.alerts,
      windowHours: args.windowHours,
      nowIso: now.toISOString(),
      runUrl,
      fetchImpl: fetch,
    });
  }

  console.log(
    `[cost-alarm] ${JSON.stringify({
      at: now.toISOString(),
      windowHours: args.windowHours,
      since: sinceIso,
      queryUrl: buildCostQueryUrl({ supabaseUrl, sinceIso }).split('?')[0],
      summary,
      thresholds,
      alerts: alertResult.alerts,
      github,
      runUrl: runUrl ?? null,
    })}`,
  );

  if (alertResult.alerted && !args.githubAlert) {
    process.exit(1);
  }
} catch (error) {
  console.error(
    `[cost-alarm] hata: ${error instanceof Error ? error.message : 'COST_ALARM_FAILED'}`,
  );
  process.exit(1);
}
