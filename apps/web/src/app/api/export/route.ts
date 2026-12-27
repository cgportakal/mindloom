import { Readable } from 'node:stream';
import JSZip from 'jszip';
import { NextResponse, type NextRequest } from 'next/server';
import {
  attachmentZipPath,
  exportZipName,
  fetchAllExportRows,
  ideaFolderName,
  timelineEntryFileName,
} from '../../../lib/export';
import { createRateLimiter } from '../../../lib/rate-limit';
import {
  createSupabaseAccessTokenClient,
  createSupabaseServerClient,
} from '../../../lib/supabase/server';
import { isVaultUnlockedCookie, VAULT_UNLOCK_COOKIE } from '../../../lib/vault';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

interface NodeRow {
  id: string;
  workspace_id: string;
  title: string;
  current_content_md: string;
  node_type: string;
  stage: string;
  capture_source: string;
  metadata: unknown;
  created_at: string;
  updated_at: string;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

interface VersionRow {
  id: string;
  node_id: string;
  branch_id: string | null;
  version_number: number;
  author_kind: string;
  title_snapshot: string;
  content_md_snapshot: string;
  change_summary: string | null;
  created_at: string;
}

interface TimelineRow {
  id: string;
  node_id: string;
  entry_type: string;
  body_md: string;
  transcript_text: string | null;
  ocr_text: string | null;
  structured_payload: unknown;
  created_at: string;
}

interface LinkRow {
  workspace_id: string;
  source_node_id: string;
  target_node_id: string;
  link_type: string;
  similarity_score: number | null;
  context_note: string | null;
  created_at: string;
}

interface AttachmentRow {
  id: string;
  node_id: string;
  timeline_entry_id: string | null;
  bucket_id: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  created_at: string;
}

// Documented export contract: attachment downloads are capped at 200 MB total.
const MAX_ATTACHMENT_BYTES = 200 * 1024 * 1024;
const exportRateLimiter = createRateLimiter({ limit: 3, windowMs: 10 * 60 * 1000 });

export async function GET(request: NextRequest): Promise<Response> {
  let supabase = await createSupabaseServerClient();
  const {
    data: { user: cookieUser },
  } = await supabase.auth.getUser();

  let user = cookieUser;

  if (!user) {
    const header = request.headers.get('authorization') ?? '';
    const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
    if (token) {
      const tokenClient = createSupabaseAccessTokenClient(token);
      const {
        data: { user: tokenUser },
      } = await tokenClient.auth.getUser(token);
      if (tokenUser) {
        user = tokenUser;
        supabase = tokenClient;
      }
    }
  }

  if (!user) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }

  const rateLimit = exportRateLimiter.check(user.id);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { 'retry-after': String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  const { data: membershipRows, error: membershipError } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .order('workspace_id', { ascending: true });

  if (membershipError) {
    return NextResponse.json({ error: 'EXPORT_QUERY_FAILED' }, { status: 500 });
  }

  const workspaceIds = Array.from(
    new Set(
      ((membershipRows ?? []) as Array<{ workspace_id: string }>)
        .map((row) => row.workspace_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  );

  if (workspaceIds.length === 0) {
    return NextResponse.json({ error: 'WORKSPACE_NOT_FOUND' }, { status: 403 });
  }

  const { data: vaultNodeData, error: vaultNodeError } = await supabase
    .from('mind_nodes')
    .select('id')
    .in('workspace_id', workspaceIds)
    .eq('is_vault', true)
    .limit(1);

  if (vaultNodeError) {
    return NextResponse.json({ error: 'EXPORT_QUERY_FAILED' }, { status: 500 });
  }
  const hasVaultNodes = Array.isArray(vaultNodeData) && vaultNodeData.length > 0;

  if (hasVaultNodes) {
    const cookieToken = request.cookies.get(VAULT_UNLOCK_COOKIE)?.value;
    const unlocked =
      Boolean(cookieUser) &&
      isVaultUnlockedCookie(cookieToken, user.id, { env: process.env });
    if (!unlocked) {
      if (cookieUser) {
        return NextResponse.redirect(new URL('/vault?next=/api/export', request.url));
      }
      return NextResponse.json({ error: 'VAULT_LOCKED' }, { status: 403 });
    }
  }

  const [nodesResult, versionsResult, timelineResult, linksResult, attachmentsResult, workspacesResult] =
    await Promise.all([
      fetchAllExportRows<NodeRow>((from, to) =>
        supabase
          .from('mind_nodes')
          .select(
            'id, workspace_id, title, current_content_md, node_type, stage, capture_source, metadata, created_at, updated_at, allow_ai_processing, is_vault',
          )
          .in('workspace_id', workspaceIds)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      ),
      fetchAllExportRows<VersionRow>((from, to) =>
        supabase
          .from('node_versions')
          .select(
            'id, node_id, branch_id, version_number, author_kind, title_snapshot, content_md_snapshot, change_summary, created_at',
          )
          .in('workspace_id', workspaceIds)
          .order('node_id', { ascending: true })
          .order('version_number', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      ),
      fetchAllExportRows<TimelineRow>((from, to) =>
        supabase
          .from('timeline_entries')
          .select(
            'id, node_id, entry_type, body_md, transcript_text, ocr_text, structured_payload, created_at',
          )
          .in('workspace_id', workspaceIds)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      ),
      fetchAllExportRows<LinkRow>((from, to) =>
        supabase
          .from('node_links')
          .select(
            'workspace_id, source_node_id, target_node_id, link_type, similarity_score, context_note, created_at',
          )
          .in('workspace_id', workspaceIds)
          .order('created_at', { ascending: true })
          .order('source_node_id', { ascending: true })
          .order('target_node_id', { ascending: true })
          .range(from, to),
      ),
      fetchAllExportRows<AttachmentRow>((from, to) =>
        supabase
          .from('attachments')
          .select(
            'id, node_id, timeline_entry_id, bucket_id, storage_path, mime_type, file_size_bytes, duration_seconds, created_at',
          )
          .in('workspace_id', workspaceIds)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      ),
      fetchAllExportRows<{ id: string; name: string; default_locale: string }>((from, to) =>
        supabase
          .from('workspaces')
          .select('id, name, default_locale')
          .in('id', workspaceIds)
          .order('id', { ascending: true })
          .range(from, to),
      ),
    ]);

  if (
    [
      nodesResult,
      versionsResult,
      timelineResult,
      linksResult,
      attachmentsResult,
      workspacesResult,
    ].some((result) => Boolean(result.error))
  ) {
    return NextResponse.json({ error: 'EXPORT_QUERY_FAILED' }, { status: 500 });
  }

  const nodes = (nodesResult.data ?? []) as NodeRow[];
  const versions = (versionsResult.data ?? []) as VersionRow[];
  const timeline = (timelineResult.data ?? []) as TimelineRow[];
  const links = (linksResult.data ?? []) as LinkRow[];
  const attachments = (attachmentsResult.data ?? []) as AttachmentRow[];
  const workspaces = workspacesResult.data ?? [];

  const zip = new JSZip();
  const folderByNode = new Map<string, string>();
  const versionsByNode = new Map<string, VersionRow[]>();
  const timelineByNode = new Map<string, TimelineRow[]>();
  const attachmentsByNode = new Map<string, AttachmentRow[]>();

  for (const version of versions) {
    versionsByNode.set(version.node_id, [...(versionsByNode.get(version.node_id) ?? []), version]);
  }
  for (const entry of timeline) {
    timelineByNode.set(entry.node_id, [...(timelineByNode.get(entry.node_id) ?? []), entry]);
  }
  for (const attachment of attachments) {
    attachmentsByNode.set(attachment.node_id, [
      ...(attachmentsByNode.get(attachment.node_id) ?? []),
      attachment,
    ]);
  }

  const ideasIndex: Array<{ id: string; title: string; folder: string }> = [];

  for (const node of nodes) {
    const folder = `ideas/${ideaFolderName(node.title, node.id)}`;
    folderByNode.set(node.id, folder);
    ideasIndex.push({ id: node.id, title: node.title, folder });

    const nodeLinks = links.filter(
      (link) => link.source_node_id === node.id || link.target_node_id === node.id,
    );

    const versionsForNode = versionsByNode.get(node.id) ?? [];
    const timelineForNode = timelineByNode.get(node.id) ?? [];
    const attachmentsForNode = attachmentsByNode.get(node.id) ?? [];

    zip.file(
      `${folder}/idea.json`,
      JSON.stringify(
        {
          ...node,
          versions: versionsForNode,
          timeline: timelineForNode,
          links: nodeLinks,
          attachments: attachmentsForNode,
        },
        null,
        2,
      ),
    );

    zip.file(`${folder}/content.md`, node.current_content_md ?? '');

    for (const version of versionsForNode) {
      const fileName = `v${String(version.version_number).padStart(4, '0')}-${version.author_kind}.md`;
      zip.file(
        `${folder}/versions/${fileName}`,
        `# ${version.title_snapshot || node.title || 'Untitled'}\n\n${version.content_md_snapshot ?? ''}\n`,
      );
    }

    for (const entry of timelineForNode) {
      const parts = [`# ${entry.entry_type}`, '', entry.body_md ?? ''];
      if (entry.transcript_text) {
        parts.push('', '## Transcript', '', entry.transcript_text);
      }
      if (entry.ocr_text) {
        parts.push('', '## OCR', '', entry.ocr_text);
      }
      zip.file(
        `${folder}/timeline/${timelineEntryFileName(entry.created_at, entry.entry_type, entry.id)}`,
        parts.join('\n'),
      );
    }
  }

  zip.file('workspaces.json', JSON.stringify(workspaces, null, 2));
  zip.file('ideas.json', JSON.stringify(ideasIndex, null, 2));
  zip.file('links.json', JSON.stringify(links, null, 2));

  const attachmentManifest: Array<Record<string, unknown>> = [];
  let downloadedBytes = 0;

  for (const attachment of attachments) {
    const zipPath = attachmentZipPath(attachment.bucket_id, attachment.storage_path);
    const entry: Record<string, unknown> = {
      ...attachment,
      zipPath,
      included: false,
    };

    if (downloadedBytes + attachment.file_size_bytes > MAX_ATTACHMENT_BYTES) {
      entry.skipped = 'SIZE_LIMIT';
      attachmentManifest.push(entry);
      continue;
    }

    const { data: file, error } = await supabase.storage
      .from(attachment.bucket_id)
      .download(attachment.storage_path);

    if (error || !file) {
      entry.skipped = 'DOWNLOAD_FAILED';
      attachmentManifest.push(entry);
      continue;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    zip.file(zipPath, bytes);
    downloadedBytes += bytes.byteLength;
    entry.included = true;
    attachmentManifest.push(entry);
  }

  zip.file('attachments.json', JSON.stringify(attachmentManifest, null, 2));

  const generatedAt = new Date();
  zip.file(
    'export.json',
    JSON.stringify(
      {
        formatVersion: 1,
        generatedAt: generatedAt.toISOString(),
        userId: user.id,
        counts: {
          workspaces: workspaces.length,
          ideas: nodes.length,
          versions: versions.length,
          timelineEntries: timeline.length,
          links: links.length,
          attachments: attachments.length,
        },
      },
      null,
      2,
    ),
  );

  zip.file(
    'README.md',
    [
      '# MindLoom dışa aktarımı',
      '',
      `Oluşturma: ${generatedAt.toISOString()}`,
      '',
      '## Yapı',
      '',
      '- `export.json`: arşiv meta verisi ve sayaçlar',
      '- `workspaces.json`, `ideas.json`, `links.json`, `attachments.json`',
      '- `ideas/<slug>-<id>/idea.json`: düğüm, versiyonlar, zaman akışı, bağlar, ekler',
      '- `ideas/.../content.md`: güncel içerik',
      '- `ideas/.../versions/`: sürüm anlık görüntüleri',
      '- `ideas/.../timeline/`: zaman akışı kayıtları (transkript/OCR dahil)',
      '- `files/<bucket>/...`: indirilen medya ekleri',
      '',
      '> Medya dosyaları toplam 200 MB ile sınırlıdır; sınıra takılanlar `attachments.json` içinde `SIZE_LIMIT` olarak işaretlenir.',
      '',
    ].join('\n'),
  );

  const stream = zip.generateNodeStream({
    type: 'nodebuffer',
    streamFiles: true,
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return new Response(Readable.toWeb(stream as Readable) as unknown as ReadableStream<Uint8Array>, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="${exportZipName(generatedAt)}"`,
      'cache-control': 'no-store',
    },
  });
}
