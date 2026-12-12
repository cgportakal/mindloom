import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../components/language-toggle';
import { SignOutButton } from '../../components/sign-out-button';
import {
  formatDurationSeconds,
  formatFileSize,
  mediaKindForBucket,
  type MediaKind,
} from '../../lib/media';
import { createSupabaseServerClient } from '../../lib/supabase/server';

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
  mind_nodes: { title: string } | { title: string }[] | null;
}

interface MediaEntry extends AttachmentRow {
  kind: MediaKind;
  url: string | null;
}

const SIGNED_URL_TTL_SECONDS = 60 * 60;

function nodeTitle(row: AttachmentRow): string {
  const relation = row.mind_nodes;
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
}

export default async function MediaRoomPage() {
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

  const { data } = await supabase
    .from('attachments')
    .select(
      'id, node_id, bucket_id, storage_path, mime_type, file_size_bytes, duration_seconds, width_px, height_px, created_at, mind_nodes!attachments_node_id_fkey(title)',
    )
    .in('bucket_id', ['audio-notes', 'visual-captures'])
    .order('created_at', { ascending: false })
    .limit(60);

  const rows = (data ?? []) as AttachmentRow[];

  const entries: MediaEntry[] = await Promise.all(
    rows.map(async (row) => {
      const { data: signed } = await supabase.storage
        .from(row.bucket_id)
        .createSignedUrl(row.storage_path, SIGNED_URL_TTL_SECONDS);

      return {
        ...row,
        kind: mediaKindForBucket(row.bucket_id),
        url: signed?.signedUrl ?? null,
      };
    }),
  );

  const audioEntries = entries.filter((entry) => entry.kind === 'audio');
  const imageEntries = entries.filter((entry) => entry.kind === 'image');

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
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="panel media-room">
        <div className="panel-heading">
          <h1 className="panel-title">{messages.mediaTitle}</h1>
          <span className="status">
            {entries.length} {messages.mediaCountLabel}
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="status">{messages.mediaEmpty}</p>
        ) : null}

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
                      <audio className="media-audio" controls preload="none" src={entry.url} />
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
