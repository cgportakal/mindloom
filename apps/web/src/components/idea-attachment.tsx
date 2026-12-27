import type { Messages } from '@mindloom/shared';
import type { IdeaAttachmentView } from '../lib/attachments';
import { formatDurationSeconds, formatFileSize } from '../lib/media';

function attachmentMetaParts(
  attachment: IdeaAttachmentView,
  messages: Messages,
): string[] {
  const parts: string[] = [];
  const size = formatFileSize(attachment.file_size_bytes);
  if (size) {
    parts.push(size);
  }

  const duration = formatDurationSeconds(attachment.duration_seconds);
  if (duration) {
    parts.push(duration);
  }

  if (attachment.width_px && attachment.height_px) {
    parts.push(`${attachment.width_px}×${attachment.height_px}`);
  }

  if (attachment.page_count && attachment.page_count > 0) {
    parts.push(`${attachment.page_count} ${messages.attachmentPageCount}`);
  }

  return parts;
}

export function IdeaAttachmentViewCard({
  attachment,
  messages,
}: {
  attachment: IdeaAttachmentView;
  messages: Messages;
}) {
  const meta = attachmentMetaParts(attachment, messages).join(' · ');

  if (!attachment.url) {
    return (
      <div className="timeline-attachment timeline-attachment-missing">
        <span className="timeline-attachment-name">{attachment.displayName}</span>
        <span className="status status-error">{messages.mediaUnavailable}</span>
      </div>
    );
  }

  if (attachment.kind === 'image') {
    return (
      <div className="timeline-attachment timeline-attachment-image-card">
        <a
          className="timeline-attachment-image-link"
          href={attachment.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img
            className="timeline-attachment-image"
            src={attachment.url}
            alt={attachment.displayName}
            loading="lazy"
          />
        </a>
        <div className="timeline-attachment-meta">
          <span className="timeline-attachment-name">{attachment.displayName}</span>
          <span className="status">{meta}</span>
          <a
            className="media-download"
            href={attachment.url}
            download={attachment.displayName}
          >
            {messages.mediaDownload}
          </a>
        </div>
      </div>
    );
  }

  if (attachment.kind === 'audio') {
    return (
      <div className="timeline-attachment timeline-attachment-audio">
        <audio
          className="media-audio"
          controls
          preload="metadata"
          src={attachment.url}
        />
        <div className="timeline-attachment-meta">
          <span className="timeline-attachment-name">{attachment.displayName}</span>
          <span className="status">{meta}</span>
          <a
            className="media-download"
            href={attachment.url}
            download={attachment.displayName}
          >
            {messages.mediaDownload}
          </a>
        </div>
      </div>
    );
  }

  if (attachment.kind === 'video') {
    return (
      <div className="timeline-attachment timeline-attachment-video-card">
        <video
          className="timeline-attachment-video"
          controls
          playsInline
          preload="metadata"
          src={attachment.url}
        />
        <div className="timeline-attachment-meta">
          <span className="timeline-attachment-name">{attachment.displayName}</span>
          <span className="status">{meta}</span>
          <a
            className="media-download"
            href={attachment.url}
            download={attachment.displayName}
          >
            {messages.mediaDownload}
          </a>
        </div>
      </div>
    );
  }

  const isPdf =
    attachment.mime_type.trim().toLowerCase() === 'application/pdf';

  return (
    <div className="timeline-attachment timeline-attachment-document">
      <div className="timeline-document-head">
        <span className="timeline-document-badge">
          {attachment.extension ?? messages.attachmentFileGeneric}
        </span>
        <div className="timeline-document-info">
          <span className="timeline-attachment-name">{attachment.displayName}</span>
          <span className="status">{meta}</span>
        </div>
        <div className="timeline-document-actions">
          <a
            className="media-download"
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {messages.attachmentOpen}
          </a>
          <a
            className="media-download"
            href={attachment.url}
            download={attachment.displayName}
          >
            {messages.mediaDownload}
          </a>
        </div>
      </div>
      {isPdf ? (
        <iframe
          className="timeline-document-preview"
          src={attachment.url}
          title={attachment.displayName}
          loading="lazy"
          sandbox="allow-same-origin"
          referrerPolicy="no-referrer"
        />
      ) : null}
    </div>
  );
}
