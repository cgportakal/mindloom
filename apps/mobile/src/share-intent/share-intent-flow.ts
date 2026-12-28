import type { Locale } from '@mindloom/shared';
import type { EnqueueCaptureInput } from '../db/capture-queue';
import type { ShareCapturePlan } from './share-plan';

export type ShareFlowError = 'AUTH_REQUIRED' | 'SHARE_CAPTURE_FAILED';

export type ShareFlowResult = { ok: true } | { ok: false; code: ShareFlowError };

export interface ShareCaptureFlowDeps {
  userId: string | null;
  plan: ShareCapturePlan;
  enqueueCapture: (input: EnqueueCaptureInput) => Promise<unknown>;
  persistMediaFile: (
    sourceUri: string,
    fileId: string,
  ) => Promise<{ uri: string; sizeBytes: number }>;
  removeMediaFile?: (uri: string) => Promise<boolean>;
  nextId: () => string;
  nowIso?: () => string;
  locale?: Locale;
}

export async function saveSharedCaptureFlow(
  deps: ShareCaptureFlowDeps,
): Promise<ShareFlowResult> {
  if (!deps.userId) {
    return { ok: false, code: 'AUTH_REQUIRED' };
  }

  if (deps.plan.images.length === 0 && !deps.plan.text) {
    return { ok: true };
  }

  const now = deps.nowIso ?? (() => new Date().toISOString());
  const locale = deps.locale ?? 'tr';
  let pendingPersistedUri: string | null = null;

  try {
    if (deps.plan.images.length === 0) {
      await deps.enqueueCapture({
        clientMutationId: deps.nextId(),
        userId: deps.userId,
        text: deps.plan.text ?? '',
        locale,
        captureSource: 'mobile_quick',
        capturedAt: now(),
      });
      return { ok: true };
    }

    for (const image of deps.plan.images) {
      const media = await deps.persistMediaFile(image.path, deps.nextId());
      pendingPersistedUri = media.uri;
      await deps.enqueueCapture({
        clientMutationId: deps.nextId(),
        userId: deps.userId,
        text: image.caption,
        locale,
        captureSource: 'mobile_quick',
        capturedAt: now(),
        captureKind: 'image',
        mediaUri: media.uri,
        mediaMimeType: image.mimeType,
        mediaSizeBytes: image.size ?? media.sizeBytes,
        mediaWidth: image.width ?? undefined,
        mediaHeight: image.height ?? undefined,
      });
      pendingPersistedUri = null;
    }

    return { ok: true };
  } catch {
    if (pendingPersistedUri && deps.removeMediaFile) {
      await deps.removeMediaFile(pendingPersistedUri).catch(() => false);
    }
    return { ok: false, code: 'SHARE_CAPTURE_FAILED' };
  }
}
