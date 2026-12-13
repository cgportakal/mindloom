const START_COMMAND = /^\/start(?:@[A-Za-z0-9_]+)?(?:\s+([A-Za-z0-9-]+))?\s*$/;

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'audio/ogg': '.ogg',
  'audio/opus': '.opus',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/wav': '.wav',
};

export function parseStartCommand(text) {
  if (typeof text !== 'string') {
    return null;
  }

  const match = START_COMMAND.exec(text.trim());
  if (!match) {
    return null;
  }

  return { code: match[1] ?? null };
}

function largestPhoto(photos) {
  return photos.reduce((best, item) => {
    const size = (item.file_size ?? 0) || (item.width ?? 0) * (item.height ?? 0);
    const bestSize = (best.file_size ?? 0) || (best.width ?? 0) * (best.height ?? 0);
    return size > bestSize ? item : best;
  }, photos[0]);
}

export function classifyMessage(message) {
  if (!message || typeof message !== 'object') {
    return { kind: 'unsupported' };
  }

  if (typeof message.text === 'string' && message.text.trim().length > 0) {
    const command = parseStartCommand(message.text);
    if (command) {
      return { kind: 'command', code: command.code };
    }

    return { kind: 'text', text: message.text.trim() };
  }

  if (Array.isArray(message.photo) && message.photo.length > 0) {
    const photo = largestPhoto(message.photo);
    return {
      kind: 'photo',
      fileId: photo.file_id,
      mimeType: 'image/jpeg',
      caption: typeof message.caption === 'string' ? message.caption.trim() : '',
    };
  }

  if (message.voice) {
    return {
      kind: 'audio',
      fileId: message.voice.file_id,
      mimeType: message.voice.mime_type || 'audio/ogg',
      caption: typeof message.caption === 'string' ? message.caption.trim() : '',
    };
  }

  if (message.audio) {
    return {
      kind: 'audio',
      fileId: message.audio.file_id,
      mimeType: message.audio.mime_type || 'audio/mpeg',
      caption: typeof message.caption === 'string' ? message.caption.trim() : '',
    };
  }

  if (message.document && /^audio\//i.test(message.document.mime_type ?? '')) {
    return {
      kind: 'audio',
      fileId: message.document.file_id,
      mimeType: message.document.mime_type,
      caption: typeof message.caption === 'string' ? message.caption.trim() : '',
    };
  }

  return { kind: 'unsupported' };
}

export function extensionForMime(mimeType) {
  return MIME_EXTENSIONS[mimeType] ?? '.bin';
}

export function captureMutationId(chatId, updateId) {
  return `tg:${chatId}:${updateId}`;
}

export function buildCaptureRows({ workspaceId, userId, chatId, updateId, classified, now }) {
  const mutationId = captureMutationId(chatId, updateId);
  const kind = classified.kind;
  const text = kind === 'text' ? classified.text : classified.caption || '';

  const node = {
    workspace_id: workspaceId,
    created_by: userId,
    client_mutation_id: mutationId,
    node_type: 'quick_thought',
    capture_source: 'telegram_bot',
    title: '',
    current_content_md: text,
  };

  const entryType = kind === 'audio' ? 'voice_memo' : kind === 'photo' ? 'image_capture' : 'text_note';

  const timeline = {
    workspace_id: workspaceId,
    client_mutation_id: `${mutationId}:entry`,
    entry_type: entryType,
    body_md: text,
    structured_payload: {
      captured_at: (now ?? new Date()).toISOString(),
      channel: 'telegram',
      telegram_update_id: updateId,
      ...(kind === 'audio' || kind === 'photo' ? { capture_kind: kind } : {}),
    },
  };

  const media =
    kind === 'audio' || kind === 'photo'
      ? {
          fileId: classified.fileId,
          mimeType: classified.mimeType,
          bucket: kind === 'audio' ? 'audio-notes' : 'visual-captures',
          extension: extensionForMime(classified.mimeType),
        }
      : null;

  return { mutationId, node, timeline, media, replyText: text };
}

export function nextOffset(updates) {
  if (!Array.isArray(updates) || updates.length === 0) {
    return null;
  }

  const max = updates.reduce(
    (value, update) => Math.max(value, Number(update.update_id) || 0),
    0,
  );

  return max > 0 ? max + 1 : null;
}

export function replyPreview(text, limit = 60) {
  const trimmed = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.length > limit ? `${trimmed.slice(0, limit - 1)}…` : trimmed;
}
