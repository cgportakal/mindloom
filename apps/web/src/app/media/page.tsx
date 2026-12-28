import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { MindNodeSummary } from '@mindloom/db';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../components/language-toggle';
import { MediaAnchorPlayer, type AnchorTarget, type MediaAnchorItem } from '../../components/media-anchor-player';
import { MediaCatalogSearch } from '../../components/media-catalog-search';
import { MediaLinkForm } from '../../components/media-link-form';
import { SignOutButton } from '../../components/sign-out-button';
import {
  formatDurationSeconds,
  formatFileSize,
  mediaKindForBucket,
  type MediaKind,
} from '../../lib/media';
import { isSafeEmbedUrl, isSafeHttpUrl } from '../../lib/url-safety';
import { signStoragePaths, signedUrlKey } from '../../lib/signed-urls';
import { createSupabaseServerClient } from '../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../lib/supabase/query';

export const dynamic = 'force-dynamic';

interface AttachmentRow {
  id: string;
  node_id: string;
  bucket_id: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  width_px: number | null;
  height_px: number | null;
  created_at: string;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface MediaEntry extends AttachmentRow {
  kind: MediaKind;
  url: string | null;
}

interface AnchorRow {
  id: string;
  attachment_id: string;
  timestamp_seconds: number;
  note_md: string;
  linked_idea_node_id: string | null;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface MediaLinkRow {
  node_id: string;
  media_subtype: string;
  source_url: string | null;
  playable_stream_url: string | null;
  creator_or_author: string | null;
  release_year: number | null;
  cover_image_url: string | null;
  external_rating: number | string | null;
  summary: string | null;
  external_catalog_source: string | null;
  watch_or_listen_providers: unknown;
  created_at: string;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

function catalogKindLabel(subtype: string, messages: ReturnType<typeof getMessages>): string | null {
  if (subtype === 'movie') {
    return messages.mediaCatalogTypeMovie;
  }
  if (subtype === 'series') {
    return messages.mediaCatalogTypeSeries;
  }
  if (subtype === 'book') {
    return messages.mediaCatalogTypeBook;
  }
  return null;
}

function providerNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const names: string[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const provider = (item as { provider?: unknown }).provider;
    if (typeof provider === 'string' && provider.trim() && !names.includes(provider.trim())) {
      names.push(provider.trim());
    }
  }
  return names.slice(0, 5);
}

const SIGNED_URL_TTL_SECONDS = 60 * 60;

function nodeTitle(row: AttachmentRow): string {
  const relation = row.mind_nodes;
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
}

function relationTitle(
  relation: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null,
): string {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
}

function relationIsVault(
  relation: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null,
): boolean {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.is_vault === true;
}

function parseInitialSeek(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    return null;
  }

  const seconds = Number(value);
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 86_400) {
    return null;
  }

  return seconds;
}

export default async function MediaRoomPage({
  searchParams,
}: {
  searchParams: Promise<{ attachment?: string | string[]; t?: string | string[] }>;
}) {
  const { attachment: attachmentParam, t: timeParam } = await searchParams;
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
    route: '/media',
    routeType: 'page',
  } as const;

  const data = await unwrapSupabaseResult(
    supabase
      .from('attachments')
      .select(
        'id, node_id, bucket_id, storage_path, mime_type, file_size_bytes, duration_seconds, width_px, height_px, created_at, mind_nodes!attachments_node_id_fkey(title, is_vault)',
      )
      .in('bucket_id', ['audio-notes', 'visual-captures'])
      .order('created_at', { ascending: false })
      .limit(60),
    { ...context, action: 'media.attachments.list' },
  );

  const rows = ((data ?? []) as AttachmentRow[]).filter(
    (row) => !relationIsVault(row.mind_nodes),
  );

  const signedUrlMap = await unwrapSupabaseResult(
    signStoragePaths(
      supabase,
      rows.map((row) => ({ bucketId: row.bucket_id, storagePath: row.storage_path })),
      SIGNED_URL_TTL_SECONDS,
    ),
    { ...context, action: 'media.attachments.sign' },
  );

  const entries: MediaEntry[] = rows.map((row) => ({
    ...row,
    kind: mediaKindForBucket(row.bucket_id),
    url: signedUrlMap?.get(signedUrlKey(row.bucket_id, row.storage_path)) ?? null,
  }));

  const audioEntries = entries.filter((entry) => entry.kind === 'audio');
  const imageEntries = entries.filter((entry) => entry.kind === 'image');

  const audioIds = audioEntries.map((entry) => entry.id);

  const anchorData =
    audioIds.length > 0
      ? await unwrapSupabaseResult(
          supabase
            .from('attachment_highlights')
            .select(
              'id, attachment_id, timestamp_seconds, note_md, linked_idea_node_id, mind_nodes!attachment_highlights_linked_idea_node_id_fkey(title, is_vault)',
            )
            .in('attachment_id', audioIds)
            .order('timestamp_seconds', { ascending: true }),
          { ...context, action: 'media.attachments.highlights' },
        )
      : [];

  const targetData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, title')
      .eq('created_by', user.id)
      .eq('is_vault', false)
      .order('created_at', { ascending: false })
      .limit(20),
    { ...context, action: 'media.targets.list' },
  );

  const linkData = await unwrapSupabaseResult(
    supabase
      .from('media_items')
      .select(
        'node_id, media_subtype, source_url, playable_stream_url, creator_or_author, release_year, cover_image_url, external_rating, summary, external_catalog_source, watch_or_listen_providers, created_at, mind_nodes!media_items_node_id_fkey(title, is_vault)',
      )
      .in('media_subtype', ['video', 'music', 'podcast', 'movie', 'series', 'book'])
      .order('created_at', { ascending: false })
      .limit(50),
    { ...context, action: 'media.links.list' },
  );

  const mediaLinks = ((linkData ?? []) as MediaLinkRow[]).filter(
    (row) => !relationIsVault(row.mind_nodes),
  );
  const catalogCards = mediaLinks.filter((row) =>
    row.media_subtype === 'movie' || row.media_subtype === 'series' || row.media_subtype === 'book',
  );
  const streamLinks = mediaLinks.filter(
    (row) => row.media_subtype === 'video' || row.media_subtype === 'music' || row.media_subtype === 'podcast',
  );

  const anchorRows = ((anchorData ?? []) as AnchorRow[]).filter(
    (row) => !relationIsVault(row.mind_nodes),
  );
  const targets: AnchorTarget[] = ((targetData ?? []) as MindNodeSummary[]).map((node) => ({
    id: node.id,
    title: node.title,
  }));

  const anchorsByAttachment = new Map<string, MediaAnchorItem[]>();
  for (const row of anchorRows) {
    const list = anchorsByAttachment.get(row.attachment_id) ?? [];
    list.push({
      id: row.id,
      timestampSeconds: row.timestamp_seconds,
      note: row.note_md,
      ideaId: row.linked_idea_node_id,
      ideaTitle: relationTitle(row.mind_nodes),
    });
    anchorsByAttachment.set(row.attachment_id, list);
  }

  const focusedAttachmentId =
    typeof attachmentParam === 'string' ? attachmentParam : attachmentParam?.[0] ?? null;
  const requestedSeek = parseInitialSeek(timeParam);

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <Link className="brand" href="/">
            {messages.appName}
          </Link>
          <div className="status">{user.email}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="status" href="/reader">
            {messages.readerTitle}
          </Link>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="panel media-room">
        <div className="panel-heading">
          <h1 className="panel-title">{messages.mediaTitle}</h1>
          <span className="status">
            {entries.length + mediaLinks.length} {messages.mediaCountLabel}
          </span>
        </div>

        {entries.length === 0 && mediaLinks.length === 0 ? (
          <p className="status">{messages.mediaEmpty}</p>
        ) : null}

        <div className="media-section">
          <MediaCatalogSearch messages={messages} />

          {catalogCards.length > 0 ? (
            <ul className="media-library-list">
              {catalogCards.map((card) => {
                const title = relationTitle(card.mind_nodes) || messages.untitledIdea;
                const kind = catalogKindLabel(card.media_subtype, messages) ?? card.media_subtype;
                const rating =
                  typeof card.external_rating === 'number'
                    ? card.external_rating
                    : typeof card.external_rating === 'string' && card.external_rating.trim()
                      ? Number(card.external_rating)
                      : null;
                const meta = [
                  kind,
                  card.creator_or_author,
                  card.release_year ? String(card.release_year) : null,
                  rating !== null && Number.isFinite(rating)
                    ? `${messages.mediaCatalogRating}: ${rating.toFixed(1)}/10`
                    : null,
                ].filter(Boolean);
                const providers = providerNames(card.watch_or_listen_providers);
                const safeCoverUrl = isSafeHttpUrl(card.cover_image_url) ? card.cover_image_url : null;

                return (
                  <li className="media-library-card" key={card.node_id}>
                    {safeCoverUrl ? (
                      <img
                        className="media-library-cover"
                        src={safeCoverUrl}
                        alt={title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="media-library-cover media-library-cover-empty" aria-hidden="true">
                        {kind.slice(0, 1)}
                      </div>
                    )}
                    <div className="media-library-body">
                      <div className="media-meta">
                        <Link className="media-title" href={`/ideas/${card.node_id}`}>
                          {title}
                        </Link>
                        <span className="status">{meta.join(' · ')}</span>
                      </div>
                      {card.summary ? <p className="media-library-summary">{card.summary}</p> : null}
                      {providers.length > 0 ? (
                        <span className="status">
                          {messages.mediaCatalogProviders}: {providers.join(', ')}
                        </span>
                      ) : null}
                      {card.source_url && isSafeHttpUrl(card.source_url) ? (
                        <a
                          className="media-download"
                          href={card.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {messages.mediaLinkOpen}
                        </a>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="media-section">
          <h2 className="panel-title">{messages.mediaLinksTitle}</h2>
          <MediaLinkForm messages={messages} />

          {streamLinks.length === 0 ? (
            <p className="status">{messages.mediaLinksEmpty}</p>
          ) : (
            <ul className="media-embed-list">
              {streamLinks.map((link) => {
                const title = relationTitle(link.mind_nodes) || messages.untitledIdea;
                const subtypeLabel =
                  link.media_subtype === 'video'
                    ? messages.mediaSubtypeVideo
                    : link.media_subtype === 'music'
                      ? messages.mediaSubtypeMusic
                      : messages.mediaSubtypePodcast;

                const safeSourceUrl = isSafeHttpUrl(link.source_url) ? link.source_url : null;
                const safeEmbedUrl = isSafeEmbedUrl(link.source_url) ? link.source_url : null;
                const safeStreamUrl = isSafeHttpUrl(link.playable_stream_url) ? link.playable_stream_url : null;

                return (
                  <li className="media-embed-card" key={link.node_id}>
                    <div className="media-meta">
                      <Link className="media-title" href={`/ideas/${link.node_id}`}>
                        {title}
                      </Link>
                      <span className="status">{subtypeLabel}</span>
                    </div>

                    {link.media_subtype === 'podcast' && safeStreamUrl ? (
                      <audio className="media-audio" controls preload="none" src={safeStreamUrl} />
                    ) : safeEmbedUrl ? (
                      <div className="media-embed-frame">
                        <iframe
                          src={safeEmbedUrl}
                          title={title}
                          loading="lazy"
                          sandbox="allow-scripts allow-presentation"
                          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                        />
                      </div>
                    ) : (
                      <span className="status status-error">{messages.mediaUnavailable}</span>
                    )}

                    {safeSourceUrl ? (
                      <a className="media-download" href={safeSourceUrl} target="_blank" rel="noopener noreferrer">
                        {messages.mediaLinkOpen}
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {audioEntries.length > 0 ? (
          <div className="media-section">
            <h2 className="panel-title">{messages.mediaAudio}</h2>
            <ul className="media-list">
              {audioEntries.map((entry) => {
                const duration = formatDurationSeconds(entry.duration_seconds);
                const title = nodeTitle(entry) || messages.untitledIdea;

                return (
                  <li className="media-item" key={entry.id}>
                    <div className="media-meta">
                      <Link className="media-title" href={`/ideas/${entry.node_id}`}>
                        {title}
                      </Link>
                      <span className="status">
                        {[formatFileSize(entry.file_size_bytes), duration, new Date(entry.created_at).toLocaleString(dateLocale)]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>

                    {entry.url ? (
                      <MediaAnchorPlayer
                        attachmentId={entry.id}
                        src={entry.url}
                        messages={messages}
                        targets={targets}
                        anchors={anchorsByAttachment.get(entry.id) ?? []}
                        initialSeekSeconds={
                          focusedAttachmentId === entry.id ? requestedSeek : null
                        }
                      />
                    ) : (
                      <span className="status status-error">{messages.mediaUnavailable}</span>
                    )}

                    {entry.url ? (
                      <a className="media-download" href={entry.url} download>
                        {messages.mediaDownload}
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {imageEntries.length > 0 ? (
          <div className="media-section">
            <h2 className="panel-title">{messages.mediaImages}</h2>
            <ul className="media-grid">
              {imageEntries.map((entry) => {
                const title = nodeTitle(entry) || messages.untitledIdea;

                return (
                  <li className="media-tile" key={entry.id}>
                    {entry.url ? (
                      <img
                        className="media-image"
                        src={entry.url}
                        alt={title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="media-image media-image-missing">
                        {messages.mediaUnavailable}
                      </div>
                    )}

                    <div className="media-meta">
                      <Link className="media-title" href={`/ideas/${entry.node_id}`}>
                        {title}
                      </Link>
                      <span className="status">
                        {formatFileSize(entry.file_size_bytes)}
                        {entry.width_px && entry.height_px
                          ? ` · ${entry.width_px}×${entry.height_px}`
                          : ''}
                      </span>
                    </div>

                    {entry.url ? (
                      <a className="media-download" href={entry.url} download>
                        {messages.mediaDownload}
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>
    </main>
  );
}
