import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import type { MindNodeSummary } from '@mindloom/db';
import { getMessages, isLocale } from '@mindloom/shared';
import {
  LazyActionPlanPanel as ActionPlanPanel,
  LazyAdvisoryBoardPanel as AdvisoryBoardPanel,
  LazyAiEnrichPanel as AiEnrichPanel,
  LazyDocumentSynthesisPanel as DocumentSynthesisPanel,
  LazyMarketResearchPanel as MarketResearchPanel,
} from '../../../components/lazy-ai-panels';
import { DocumentUpload } from '../../../components/document-upload';
import { VideoUpload } from '../../../components/video-upload';
import { IdeaAttachmentViewCard } from '../../../components/idea-attachment';
import { IdeaDocument } from '../../../components/idea-document';
import { IdeaList } from '../../../components/idea-list';
import { LanguageToggle } from '../../../components/language-toggle';
import { NoteComposer } from '../../../components/note-composer';
import { ProjectTaskList, type ProjectTaskItem } from '../../../components/project-task-list';
import { LazySocraticCoachPanel as SocraticCoachPanel } from '../../../components/lazy-ai-panels';
import { TimelineRevisionEditor } from '../../../components/timeline-revision-editor';
import { ReminderPanel, type ReminderItem } from '../../../components/reminder-panel';
import { SignOutButton } from '../../../components/sign-out-button';
import { StageSwitcher } from '../../../components/stage-switcher';
import { VaultControls } from '../../../components/vault-controls';
import { VaultLockButton } from '../../../components/vault-lock-button';
import { VaultLockedView } from '../../../components/vault-locked-view';
import { VersionPanel, type VersionItem } from '../../../components/version-panel';
import { BranchPanel, type BranchItem } from '../../../components/branch-panel';
import { parseStoredActionPlanRow } from '../../../lib/action-plan';
import {
  parseStoredAdvisoryBoardRow,
} from '../../../lib/advisory-board';
import {
  ATTACHMENT_SIGNED_URL_TTL_SECONDS,
  buildIdeaAttachmentView,
  groupAttachmentsByTimelineEntry,
  TIMELINE_ATTACHMENT_BUCKETS,
  type IdeaAttachmentRow,
} from '../../../lib/attachments';
import {
  entryTypeLabel,
  isUuid,
  previewDocumentText,
  stageLabel,
} from '../../../lib/ideas';
import { parseStoredMarketResearchRow } from '../../../lib/market-research';
import { formatDurationSeconds } from '../../../lib/media';
import { parseStoredSocraticSession, toSocraticSessionView } from '../../../lib/socratic';
import { isVaultUnlocked } from '../../../lib/vault-server';
import { signStoragePaths, signedUrlKey } from '../../../lib/signed-urls';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../lib/supabase/query';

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
  active_branch_id: string | null;
}

interface TimelinePayload {
  from_stage?: string;
  to_stage?: string;
  change_summary?: string;
  branch_name?: string;
  question?: string;
  dimension?: string;
}

interface TimelineEntry {
  id: string;
  entry_type: string;
  body_md: string;
  transcript_text: string | null;
  ocr_text: string | null;
  extracted_text: string | null;
  structured_payload: TimelinePayload | null;
  created_at: string;
}

interface RelatedNodeRelation {
  id: string;
  title: string;
  is_vault?: boolean;
}

interface RelatedLinkRow {
  similarity_score: number | null;
  mind_nodes: RelatedNodeRelation | RelatedNodeRelation[] | null;
}

interface RelatedIdea {
  id: string;
  title: string;
  similarity: number;
}

interface IdeaAnchorAttachment {
  bucket_id: string;
  storage_path: string;
  duration_seconds: number | null;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface IdeaAnchorRow {
  id: string;
  attachment_id: string;
  timestamp_seconds: number;
  note_md: string;
  attachments: IdeaAnchorAttachment | IdeaAnchorAttachment[] | null;
}

interface IdeaQuoteMedia {
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface IdeaQuoteRow {
  id: string;
  media_node_id: string;
  quoted_text: string | null;
  user_annotation: string | null;
  media_items: IdeaQuoteMedia | IdeaQuoteMedia[] | null;
}

function firstRelation<T>(relation: T | T[] | null): T | null {
  if (!relation) {
    return null;
  }

  return Array.isArray(relation) ? relation[0] ?? null : relation;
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

  const context = {
    source: 'web',
    route: `/ideas/${id}`,
    routeType: 'page',
  } as const;

  const accessData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, is_vault')
      .eq('id', id)
      .eq('created_by', user.id)
      .maybeSingle(),
    { ...context, action: 'idea.access' },
  );

  if (!accessData) {
    notFound();
  }

  const access = accessData as { id: string; is_vault: boolean };
  const vaultLocked = access.is_vault && !(await isVaultUnlocked(user.id));

  if (vaultLocked) {
    const hasPinData = await unwrapSupabaseResult(supabase.rpc('has_vault_pin'), {
      ...context,
      action: 'idea.vault.pin',
    });
    return (
      <VaultLockedView
        locale={locale}
        messages={messages}
        hasPin={hasPinData === true}
      />
    );
  }

  const ideaData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, title, current_content_md, stage, created_at, updated_at, allow_ai_processing, is_vault, active_branch_id')
      .eq('id', id)
      .eq('created_by', user.id)
      .maybeSingle(),
    { ...context, action: 'idea.detail' },
  );

  if (!ideaData) {
    notFound();
  }

  const idea = ideaData as IdeaDetail;

  const [timelineData, revisionData, sessionData, attachmentData, marketResearchData, advisoryBoardData, actionPlanData, projectTasksData, recentData, versionsData, branchesData, anchorData, quoteData, reminderData, outgoingLinks, incomingLinks] =
    await Promise.all([
      unwrapSupabaseResult(
        supabase
          .from('timeline_entries')
          .select('id, entry_type, body_md, transcript_text, ocr_text, extracted_text, structured_payload, created_at')
          .eq('node_id', idea.id)
          .order('created_at', { ascending: true })
          .limit(200),
        { ...context, action: 'idea.timeline.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('timeline_entry_revisions')
          .select('timeline_entry_id, corrected_text, created_at')
          .eq('node_id', idea.id)
          .order('created_at', { ascending: false })
          .limit(200),
        { ...context, action: 'idea.revisions.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('ai_sessions')
          .select('id, messages, unanswered_questions, completeness_score, updated_at')
          .eq('node_id', idea.id)
          .eq('created_by', user.id)
          .eq('session_mode', 'socratic_5w1h')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        { ...context, action: 'idea.socratic.session' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('attachments')
          .select(
            'id, timeline_entry_id, bucket_id, storage_path, mime_type, file_size_bytes, duration_seconds, width_px, height_px, original_file_name, page_count, created_at',
          )
          .eq('node_id', idea.id)
          .in('bucket_id', [...TIMELINE_ATTACHMENT_BUCKETS])
          .order('created_at', { ascending: true })
          .limit(100),
        { ...context, action: 'idea.attachments.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('ai_analyses')
          .select('id, provider_model, estimated_cost_usd, result_structured, created_at')
          .eq('node_id', idea.id)
          .eq('analysis_type', 'location_market_research')
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        { ...context, action: 'idea.marketResearch.session' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('ai_analyses')
          .select('id, provider_model, estimated_cost_usd, result_structured, created_at')
          .eq('node_id', idea.id)
          .eq('analysis_type', 'advisory_board_swot')
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        { ...context, action: 'idea.advisoryBoard.session' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('ai_analyses')
          .select('id, provider_model, estimated_cost_usd, result_structured, created_at')
          .eq('node_id', idea.id)
          .eq('analysis_type', 'action_plan_mvp')
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        { ...context, action: 'idea.actionPlan.session' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('project_tasks')
          .select(
            'id, title, description_md, status, priority, estimated_cost_amount, due_date, sort_order',
          )
          .eq('node_id', idea.id)
          .order('sort_order', { ascending: true })
          .limit(80),
        { ...context, action: 'idea.projectTasks.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('mind_nodes')
          .select('id, title, current_content_md, stage, created_at')
          .eq('created_by', user.id)
          .eq('is_vault', false)
          .order('created_at', { ascending: false })
          .limit(30),
        { ...context, action: 'idea.recentIdeas.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('node_versions')
          .select('id, version_number, author_kind, change_summary, created_at')
          .eq('node_id', idea.id)
          .order('created_at', { ascending: false })
          .limit(50),
        { ...context, action: 'idea.versions.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('node_branches')
          .select('id, name, display_title, hypothesis_note, status, forked_from_version_id')
          .eq('node_id', idea.id)
          .order('created_at', { ascending: true }),
        { ...context, action: 'idea.branches.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('attachment_highlights')
          .select(
            'id, attachment_id, timestamp_seconds, note_md, attachments!attachment_highlights_attachment_id_fkey(bucket_id, storage_path, duration_seconds, mind_nodes!attachments_node_id_fkey(title, is_vault))',
          )
          .eq('linked_idea_node_id', idea.id)
          .order('timestamp_seconds', { ascending: true }),
        { ...context, action: 'idea.attachmentHighlights.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('media_highlights')
          .select(
            'id, media_node_id, quoted_text, user_annotation, media_items!media_highlights_media_node_id_fkey(mind_nodes!media_items_node_id_fkey(title, is_vault))',
          )
          .eq('linked_idea_node_id', idea.id)
          .eq('highlight_kind', 'text_quote')
          .order('created_at', { ascending: true }),
        { ...context, action: 'idea.mediaHighlights.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('reminders')
          .select('id, remind_at, status, natural_language_input, snooze_count')
          .eq('node_id', idea.id)
          .eq('user_id', user.id)
          .order('remind_at', { ascending: true })
          .limit(20),
        { ...context, action: 'idea.reminders.list' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('node_links')
          .select(
            'similarity_score, mind_nodes!node_links_target_node_id_fkey(id, title, is_vault)',
          )
          .eq('source_node_id', idea.id)
          .eq('link_type', 'semantic_auto')
          .order('similarity_score', { ascending: false })
          .limit(5),
        { ...context, action: 'idea.links.outgoing' },
      ),
      unwrapSupabaseResult(
        supabase
          .from('node_links')
          .select(
            'similarity_score, mind_nodes!node_links_source_node_id_fkey(id, title, is_vault)',
          )
          .eq('target_node_id', idea.id)
          .eq('link_type', 'semantic_auto')
          .order('similarity_score', { ascending: false })
          .limit(5),
        { ...context, action: 'idea.links.incoming' },
      ),
    ]);

  const entries = (timelineData ?? []) as TimelineEntry[];
  const storedSocraticSession = parseStoredSocraticSession(sessionData);
  const socraticSession = storedSocraticSession
    ? toSocraticSessionView(storedSocraticSession)
    : null;
  const attachmentRows = (attachmentData ?? []) as IdeaAttachmentRow[];
  const signedUrlMap = await unwrapSupabaseResult(
    signStoragePaths(
      supabase,
      attachmentRows.map((row) => ({
        bucketId: row.bucket_id,
        storagePath: row.storage_path,
      })),
      ATTACHMENT_SIGNED_URL_TTL_SECONDS,
    ),
    { ...context, action: 'idea.attachments.sign' },
  );
  const signedAttachments = attachmentRows.map((row) =>
    buildIdeaAttachmentView(
      row,
      signedUrlMap?.get(signedUrlKey(row.bucket_id, row.storage_path)) ?? null,
      messages.attachmentFallbackName,
    ),
  );
  const { byEntry: attachmentsByEntry, unlinked: unlinkedAttachments } =
    groupAttachmentsByTimelineEntry(signedAttachments);
  const marketResearchReport = parseStoredMarketResearchRow(marketResearchData);
  const advisoryBoardReport = parseStoredAdvisoryBoardRow(advisoryBoardData);
  const actionPlanReport = parseStoredActionPlanRow(actionPlanData);
  const projectTasks = (projectTasksData ?? []) as ProjectTaskItem[];
  const actionPlanImported = actionPlanReport
    ? projectTasks.some(
        (task) =>
          typeof task.description_md === 'string' &&
          task.description_md.includes(`[plan:${actionPlanReport.id}]`),
      )
    : false;
  const latestRevisionByEntry = new Map<string, string>();
  for (const revision of (revisionData ?? []) as Array<{
    timeline_entry_id: string;
    corrected_text: string;
  }>) {
    if (!latestRevisionByEntry.has(revision.timeline_entry_id)) {
      latestRevisionByEntry.set(revision.timeline_entry_id, revision.corrected_text);
    }
  }
  const relatedIdeas: RelatedIdea[] = [];
  for (const row of [...((outgoingLinks ?? []) as RelatedLinkRow[]), ...((incomingLinks ?? []) as RelatedLinkRow[])]) {
    const node = firstRelation(row.mind_nodes);
    if (!node || node.id === idea.id || node.is_vault) {
      continue;
    }
    if (relatedIdeas.some((item) => item.id === node.id)) {
      continue;
    }
    relatedIdeas.push({
      id: node.id,
      title: node.title?.trim() || messages.untitledIdea,
      similarity: row.similarity_score ?? 0,
    });
  }
  relatedIdeas.sort((a, b) => b.similarity - a.similarity);
  const recentIdeas = (recentData ?? []) as MindNodeSummary[];
  const versions = (versionsData ?? []) as VersionItem[];
  const branches = (branchesData ?? []) as BranchItem[];
  const ideaAnchors = ((anchorData ?? []) as IdeaAnchorRow[]).filter((anchor) => {
    const attachment = firstRelation(anchor.attachments);
    return !firstRelation(attachment?.mind_nodes ?? null)?.is_vault;
  });
  const ideaQuotes = ((quoteData ?? []) as IdeaQuoteRow[]).filter((quote) => {
    const media = firstRelation(quote.media_items);
    return !firstRelation(media?.mind_nodes ?? null)?.is_vault;
  });
  const reminders: ReminderItem[] = ((reminderData ?? []) as Array<{
    id: string;
    remind_at: string;
    status: string;
    natural_language_input: string | null;
    snooze_count: number;
  }>).map((row) => ({
    id: row.id,
    remindAt: row.remind_at,
    status: row.status,
    naturalText: row.natural_language_input,
    snoozeCount: row.snooze_count,
  }));

  let headVersionId: string | null = null;

  if (idea.active_branch_id) {
    const branchData = await unwrapSupabaseResult(
      supabase
        .from('node_branches')
        .select('head_version_id')
        .eq('id', idea.active_branch_id)
        .maybeSingle(),
      { ...context, action: 'idea.branch.head' },
    );

    headVersionId = (branchData?.head_version_id as string | null) ?? null;
  }

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <Link className="brand" href="/">
          {messages.appName}
        </Link>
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
          {idea.is_vault ? (
            <VaultLockButton messages={messages} redirectTo="/" />
          ) : null}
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
            <VaultControls
              ideaId={idea.id}
              isVault={idea.is_vault}
              messages={messages}
            />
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

          <SocraticCoachPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            initialSession={socraticSession}
            messages={messages}
          />

          <DocumentSynthesisPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            messages={messages}
          />

          <MarketResearchPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            initialReport={marketResearchReport}
            messages={messages}
          />

          <AdvisoryBoardPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            initialReport={advisoryBoardReport}
            messages={messages}
          />

          <ActionPlanPanel
            ideaId={idea.id}
            locale={locale}
            allowAiProcessing={idea.allow_ai_processing}
            isVault={idea.is_vault}
            initialPlan={actionPlanReport}
            initialImported={actionPlanImported}
            messages={messages}
          />

          <ProjectTaskList
            tasks={projectTasks}
            locale={locale}
            dateLocale={dateLocale}
            currencyCode={actionPlanReport?.plan.currency ?? 'TRY'}
            messages={messages}
          />

          {unlinkedAttachments.length > 0 ? (
            <section className="attachment-gallery">
              <div className="panel-heading">
                <h2 className="panel-title">{messages.attachmentsTitle}</h2>
                <span className="status">{unlinkedAttachments.length}</span>
              </div>
              <div className="timeline-entry-attachments">
                {unlinkedAttachments.map((attachment) => (
                  <IdeaAttachmentViewCard
                    key={attachment.id}
                    attachment={attachment}
                    messages={messages}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {relatedIdeas.length > 0 ? (
            <section className="related-idea-section">
              <div className="panel-heading">
                <h2 className="panel-title">{messages.relatedIdeasTitle}</h2>
                <span className="status">{relatedIdeas.length}</span>
              </div>
              <ul className="related-idea-list">
                {relatedIdeas.map((related) => (
                  <li className="related-idea-item" key={related.id}>
                    <Link className="related-idea-link" href={`/ideas/${related.id}`}>
                      {related.title}
                    </Link>
                    <span className="status">
                      {Math.round(related.similarity * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {ideaAnchors.length > 0 ? (
            <section className="media-anchor-section">
              <div className="panel-heading">
                <h2 className="panel-title">{messages.mediaAnchorsTitle}</h2>
                <span className="status">{ideaAnchors.length}</span>
              </div>
              <ul className="media-anchor-list">
                {ideaAnchors.map((anchor) => {
                  const attachment = firstRelation(anchor.attachments);
                  const mediaTitle =
                    firstRelation(attachment?.mind_nodes ?? null)?.title?.trim() ??
                    messages.untitledIdea;
                  const stamp = formatDurationSeconds(anchor.timestamp_seconds) ?? '0:00';
                  const playerHref = `/media?attachment=${anchor.attachment_id}&t=${anchor.timestamp_seconds}`;

                  return (
                    <li className="media-anchor-chip" key={anchor.id}>
                      <Link className="media-anchor-jump" href={playerHref}>
                        {stamp}
                      </Link>
                      <span className="media-anchor-note">{anchor.note_md}</span>
                      <span className="status">{mediaTitle}</span>
                      <Link className="media-download" href={playerHref}>
                        {messages.mediaAnchorPlay}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {ideaQuotes.length > 0 ? (
            <section className="article-highlights">
              <div className="panel-heading">
                <h2 className="panel-title">{messages.readerIdeaQuotesTitle}</h2>
                <span className="status">{ideaQuotes.length}</span>
              </div>
              <ul className="article-quote-list">
                {ideaQuotes.map((quote) => {
                  const media = firstRelation(quote.media_items);
                  const sourceTitle =
                    firstRelation(media?.mind_nodes ?? null)?.title?.trim() ??
                    messages.untitledIdea;
                  const readerHref = `/reader/${quote.media_node_id}?highlight=${quote.id}`;

                  return (
                    <li className="article-quote" key={quote.id}>
                      <blockquote>{quote.quoted_text}</blockquote>
                      {quote.user_annotation ? (
                        <p className="article-quote-note">{quote.user_annotation}</p>
                      ) : null}
                      <div className="article-quote-meta">
                        <Link className="media-anchor-jump" href={readerHref}>
                          {messages.readerHighlightGoToText}
                        </Link>
                        <span className="status">{sourceTitle}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <VersionPanel
            ideaId={idea.id}
            versions={versions}
            headVersionId={headVersionId}
            messages={messages}
            dateLocale={dateLocale}
          />

          <BranchPanel
            ideaId={idea.id}
            branches={branches}
            activeBranchId={idea.active_branch_id}
            versionOptions={versions.map((version) => ({
              id: version.id,
              version_number: version.version_number,
            }))}
            messages={messages}
          />
        </article>

        <aside className="panel workshop-timeline">
          <div className="panel-heading">
            <h2 className="panel-title">{messages.timelineTitle}</h2>
            <span className="status">{entries.length}</span>
          </div>

          <ReminderPanel
            ideaId={idea.id}
            reminders={reminders}
            messages={messages}
            dateLocale={dateLocale}
          />

          <NoteComposer ideaId={idea.id} messages={messages} />
          <DocumentUpload ideaId={idea.id} messages={messages} />
          <VideoUpload ideaId={idea.id} messages={messages} />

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
                const versionText =
                  entry.entry_type === 'version_snapshot' ||
                  entry.entry_type === 'branch_merge'
                    ? (payload?.change_summary ?? '')
                    : entry.entry_type === 'branch_fork'
                      ? (payload?.branch_name ?? '')
                      : '';
                const entryText = body || stageChangeText || versionText;
                const socraticQuestion =
                  entry.entry_type === 'socratic_qa' ? (payload?.question ?? '') : '';
                const revisionText = latestRevisionByEntry.get(entry.id) ?? null;
                const editableText =
                  revisionText ??
                  entry.transcript_text ??
                  entry.ocr_text ??
                  entry.extracted_text ??
                  '';
                const documentPreview = entry.extracted_text
                  ? previewDocumentText(entry.extracted_text)
                  : null;
                const entryAttachments = attachmentsByEntry.get(entry.id) ?? [];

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
                    {entryAttachments.length > 0 ? (
                      <div className="timeline-entry-attachments">
                        {entryAttachments.map((attachment) => (
                          <IdeaAttachmentViewCard
                            key={attachment.id}
                            attachment={attachment}
                            messages={messages}
                          />
                        ))}
                      </div>
                    ) : null}
                    {socraticQuestion ? (
                      <div className="timeline-entry-media-text">
                        <span className="timeline-entry-media-label">
                          {messages.socraticQuestionMeta}
                        </span>
                        {socraticQuestion}
                      </div>
                    ) : null}
                    {entryText ? (
                      <div className="timeline-entry-body">{entryText}</div>
                    ) : null}
                    {revisionText ? (
                      <div className="timeline-entry-media-text">
                        <span className="timeline-entry-media-label">
                          {messages.mobileRevisionLabel}
                        </span>
                        {revisionText}
                      </div>
                    ) : (
                      <>
                        {entry.transcript_text ? (
                          <div className="timeline-entry-media-text">
                            <span className="timeline-entry-media-label">
                              {messages.timelineTranscriptLabel}
                            </span>
                            {entry.transcript_text}
                          </div>
                        ) : null}
                        {entry.ocr_text ? (
                          <div className="timeline-entry-media-text">
                            <span className="timeline-entry-media-label">
                              {messages.timelineOcrLabel}
                            </span>
                            {entry.ocr_text}
                          </div>
                        ) : null}
                        {documentPreview ? (
                          <div className="timeline-entry-media-text">
                            <span className="timeline-entry-media-label">
                              {messages.entryDocument}
                            </span>
                            {documentPreview.text}
                            {documentPreview.truncated ? (
                              <span className="timeline-entry-media-label">
                                {messages.timelineDocumentTruncated}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </>
                    )}
                    {editableText ? (
                      <TimelineRevisionEditor
                        ideaId={idea.id}
                        entryId={entry.id}
                        initialText={editableText}
                        messages={messages}
                      />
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
