import { Suspense } from 'react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import type { MindNodeSummary } from '@mindloom/db';
import { getMessages, isLocale, type Messages } from '@mindloom/shared';
import { CapturePanel } from '../components/capture-panel';
import { DueReminders, type DueReminderItem } from '../components/due-reminders';
import { FreeTimePanel } from '../components/free-time-panel';
import { IdeaFilters } from '../components/idea-filters';
import { IdeaList } from '../components/idea-list';
import { LanguageToggle } from '../components/language-toggle';
import { LoginForm } from '../components/login-form';
import { ReminderAutoSync } from '../components/reminder-auto-sync';
import { SerendipityPanel } from '../components/serendipity-panel';
import { SignOutButton } from '../components/sign-out-button';
import {
  DEFAULT_FREE_TIME_MINUTES,
  DEFAULT_FREE_TIME_MODE,
  recommendFreeTime,
} from '../lib/free-time';
import { loadFreeTimeCandidates } from '../lib/free-time-data';
import {
  buildIdeaSearchQuery,
  firstParam,
  parseStageFilter,
} from '../lib/ideas';
import { ensureWeeklyOffers } from '../lib/serendipity-data';
import { unwrapSupabaseResult } from '../lib/supabase/query';
import { createSupabaseServerClient } from '../lib/supabase/server';

export const dynamic = 'force-dynamic';

function HomeDashboardSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton skeleton-panel" aria-hidden="true" />
      <div className="skeleton skeleton-panel" aria-hidden="true" />
      <section className="workshop" aria-hidden="true">
        <div className="panel">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
        </div>
        <div className="panel">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
        </div>
      </section>
    </div>
  );
}

async function HomeDashboard({
  userId,
  query,
  stage,
  locale,
  dateLocale,
  messages,
}: {
  userId: string;
  query: string | null;
  stage: ReturnType<typeof parseStageFilter>;
  locale: 'tr' | 'en';
  dateLocale: string;
  messages: Messages;
}) {
  const supabase = await createSupabaseServerClient();

  let request = supabase
    .from('mind_nodes')
    .select('id, title, current_content_md, stage, created_at')
    .eq('created_by', userId)
    .eq('is_vault', false)
    .order('created_at', { ascending: false })
    .limit(50);

  if (stage) {
    request = request.eq('stage', stage);
  }

  if (query) {
    request = request.textSearch('search_vector', query, {
      type: 'websearch',
      config: 'simple',
    });
  }

  const [ideasData, dueData, weeklySeeds, freeTimeCandidates] = await Promise.all([
    unwrapSupabaseResult(request, {
      source: 'web',
      action: 'home.ideas.list',
      route: '/',
      routeType: 'page',
    }),
    unwrapSupabaseResult(
      supabase
        .from('reminders')
        .select('id, node_id, remind_at, mind_nodes!reminders_node_id_fkey(title, is_vault)')
        .eq('user_id', userId)
        .eq('status', 'sent')
        .order('remind_at', { ascending: true })
        .limit(5),
      {
        source: 'web',
        action: 'home.reminders.due',
        route: '/',
        routeType: 'page',
      },
    ),
    ensureWeeklyOffers(supabase, userId),
    loadFreeTimeCandidates(supabase),
  ]);

  const ideas = (ideasData ?? []) as MindNodeSummary[];

  const dueReminders: DueReminderItem[] = ((dueData ?? []) as Array<{
    id: string;
    node_id: string;
    remind_at: string;
    mind_nodes:
      | { title: string; is_vault?: boolean }
      | Array<{ title: string; is_vault?: boolean }>
      | null;
  }>).map((row) => {
    const node = Array.isArray(row.mind_nodes) ? row.mind_nodes[0] : row.mind_nodes;
    return {
      id: row.id,
      nodeId: row.node_id,
      title: node?.is_vault
        ? messages.vaultHiddenTitle
        : node?.title?.trim() || messages.untitledIdea,
      remindAt: row.remind_at,
    };
  });

  const freeTimeRecommendations = recommendFreeTime({
    candidates: freeTimeCandidates,
    mode: DEFAULT_FREE_TIME_MODE,
    availableMinutes: DEFAULT_FREE_TIME_MINUTES,
    locale,
  });

  return (
    <>
      <CapturePanel locale={locale} messages={messages} />

      <DueReminders
        reminders={dueReminders}
        messages={messages}
        dateLocale={dateLocale}
      />

      <FreeTimePanel
        initialRecommendations={freeTimeRecommendations}
        initialMode={DEFAULT_FREE_TIME_MODE}
        initialMinutes={DEFAULT_FREE_TIME_MINUTES}
        locale={locale}
        messages={messages}
      />

      <SerendipityPanel items={weeklySeeds} messages={messages} />

      <section className="workshop">
        <aside className="panel workshop-sidebar">
          <div className="panel-heading">
            <h1 className="panel-title">{messages.workshopTitle}</h1>
            <span className="status">
              {ideas.length} {messages.ideasFound}
            </span>
          </div>

          <IdeaFilters messages={messages} query={query} stage={stage} />

          <IdeaList
            ideas={ideas}
            messages={messages}
            locale={locale}
            emptyMessage={query || stage ? messages.noSearchResults : messages.emptyInbox}
          />
        </aside>

        <section className="panel workshop-main">
          <div className="empty-state">
            <h2>{messages.selectIdea}</h2>
            <p className="status">{messages.selectIdeaHint}</p>
          </div>
        </section>
      </section>
    </>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; stage?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawQuery = firstParam(params.q) ?? '';
  const query = buildIdeaSearchQuery(rawQuery);
  const stage = parseStageFilter(firstParam(params.stage));

  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="app-shell hero">
        <LoginForm messages={messages} />
        <div style={{ marginTop: 24 }}>
          <LanguageToggle locale={locale} messages={messages} />
        </div>
      </main>
    );
  }

  return (
    <>
      <ReminderAutoSync />
      <main className="app-shell wide">
        <header className="topbar">
          <div>
            <div className="brand">{messages.appName}</div>
            <div className="status">{user.email}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link className="status" href="/media">
              {messages.mediaTitle}
            </Link>
            <Link className="status" href="/reader">
              {messages.readerTitle}
            </Link>
            <Link className="status" href="/vault">
              {messages.vaultTitle}
            </Link>
            <Link className="status" href="/settings/ai">
              {messages.aiSettingsLink}
            </Link>
            <Link className="status" href="/settings/channels">
              {messages.channelsSettingsLink}
            </Link>
            <a className="status" href="/api/export" download>
              {messages.exportLink}
            </a>
            <LanguageToggle locale={locale} messages={messages} />
            <SignOutButton messages={messages} />
          </div>
        </header>

        <Suspense fallback={<HomeDashboardSkeleton label={messages.loadingLabel} />}>
          <HomeDashboard
            userId={user.id}
            query={query}
            stage={stage}
            locale={locale}
            dateLocale={dateLocale}
            messages={messages}
          />
        </Suspense>
      </main>
    </>
  );
}
