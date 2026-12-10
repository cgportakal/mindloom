import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { MindNodeSummary } from '@mindloom/db';
import { getMessages, isLocale } from '@mindloom/shared';
import { AiEnrichPanel } from '../../../components/ai-enrich-panel';
import { IdeaDocument } from '../../../components/idea-document';
import { IdeaList } from '../../../components/idea-list';
import { LanguageToggle } from '../../../components/language-toggle';
import { NoteComposer } from '../../../components/note-composer';
import { SignOutButton } from '../../../components/sign-out-button';
import { StageSwitcher } from '../../../components/stage-switcher';
import {
  entryTypeLabel,
  isUuid,
  stageLabel,
} from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export const dynamic = 'force-dynamic';

interface IdeaDetail {
  id: string;
  title: string;
  current_content_md: string;
  stage: string;
  created_at: string;
  updated_at: string;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

interface TimelineEntry {
  id: string;
  entry_type: string;
  body_md: string;
  structured_payload: { from_stage?: string; to_stage?: string } | null;
  created_at: string;
}

export default async function IdeaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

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
    redirect('/login');
  }

  const { data: ideaData } = await supabase
    .from('mind_nodes')
    .select('id, title, current_content_md, stage, created_at, updated_at, allow_ai_processing, is_vault')
    .eq('id', id)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!ideaData) {
    notFound();
  }

  const idea = ideaData as IdeaDetail;

  const [{ data: timelineData }, { data: recentData }] = await Promise.all([
    supabase
      .from('timeline_entries')
      .select('id, entry_type, body_md, structured_payload, created_at')
      .eq('node_id', idea.id)
      .order('created_at', { ascending: true })
      .limit(200),
    supabase
      .from('mind_nodes')
      .select('id, title, current_content_md, stage, created_at')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const entries = (timelineData ?? []) as TimelineEntry[];
  const recentIdeas = (recentData ?? []) as MindNodeSummary[];

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <Link className="brand" href="/">
          {messages.appName}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="workshop detail">
        <aside className="panel workshop-sidebar">
          <Link className="status" href="/">
            {messages.detailBack}
          </Link>
          <div className="panel-heading">
            <h2 className="panel-title">{messages.allIdeas}</h2>
          </div>
          <IdeaList
            ideas={recentIdeas}
            messages={messages}
            locale={locale}
            activeId={idea.id}
            emptyMessage={messages.emptyInbox}
          />
        </aside>

        <article className="panel workshop-main">
          <div className="metadata-row">
            <StageSwitcher
              ideaId={idea.id}
              currentStage={idea.stage}
              messages={messages}
            />
            <span className="status">
              {new Date(idea.created_at).toLocaleString(dateLocale)}
            </span>
          </div>

          <IdeaDocument
            ideaId={idea.id}
            initialTitle={idea.title}
            initialContent={idea.current_content_md}
            messages={messages}
          />

          <AiEnrichPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            messages={messages}
          />
        </article>

        <aside className="panel workshop-timeline">
          <div className="panel-heading">
            <h2 className="panel-title">{messages.timelineTitle}</h2>
            <span className="status">{entries.length}</span>
          </div>

          <NoteComposer ideaId={idea.id} messages={messages} />

          {entries.length === 0 ? (
            <p className="status">{messages.timelineEmpty}</p>
          ) : (
            <div className="timeline-list">
              {entries.map((entry) => {
                const body = entry.body_md.trim();
                const payload = entry.structured_payload;
                const stageChangeText =
                  entry.entry_type === 'stage_change' &&
                  payload?.from_stage &&
                  payload?.to_stage
                    ? `${stageLabel(payload.from_stage, messages) ?? payload.from_stage} → ${
                        stageLabel(payload.to_stage, messages) ?? payload.to_stage
                      }`
                    : '';

                return (
                  <div className="timeline-entry" key={entry.id}>
                    <div className="timeline-entry-meta">
                      <span className="entry-type">
                        {entryTypeLabel(entry.entry_type, messages)}
                      </span>
                      <time dateTime={entry.created_at}>
                        {new Date(entry.created_at).toLocaleString(dateLocale)}
                      </time>
                    </div>
                    {body || stageChangeText ? (
                      <div className="timeline-entry-body">{body || stageChangeText}</div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}
