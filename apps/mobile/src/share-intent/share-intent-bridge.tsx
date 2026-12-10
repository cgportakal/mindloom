import { useEffect } from 'react';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as Crypto from 'expo-crypto';
import { enqueueCapture } from '../db/capture-queue';
import { notifyCaptureQueued } from '../db/capture-events';
import { persistMediaFile } from '../media/media-files';

const MAX_SHARED_IMAGES = 4;

function ShareIntentHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent) {
      return;
    }

    let cancelled = false;

    async function handleShare() {
      const text = (shareIntent.text ?? shareIntent.webUrl ?? '').trim();
      const images = (shareIntent.files ?? [])
        .filter((file) => (file.mimeType ?? '').startsWith('image/'))
        .slice(0, MAX_SHARED_IMAGES);

      if (images.length === 0) {
        if (text) {
          await enqueueCapture({
            clientMutationId: Crypto.randomUUID(),
            text,
            locale: 'tr',
            captureSource: 'mobile_quick',
            capturedAt: new Date().toISOString(),
          });
        }
        return;
      }

      for (const [index, file] of images.entries()) {
        const media = await persistMediaFile(file.path, Crypto.randomUUID());

        await enqueueCapture({
          clientMutationId: Crypto.randomUUID(),
          text: index === 0 ? text : '',
          locale: 'tr',
          captureSource: 'mobile_quick',
          capturedAt: new Date().toISOString(),
          captureKind: 'image',
          mediaUri: media.uri,
          mediaMimeType: file.mimeType ?? 'image/jpeg',
          mediaSizeBytes: file.size ?? media.sizeBytes,
          mediaWidth: file.width ?? undefined,
          mediaHeight: file.height ?? undefined,
        });
      }
    }

    void handleShare()
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          notifyCaptureQueued();
          resetShareIntent();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hasShareIntent, resetShareIntent, shareIntent]);

  return null;
}

export default function ShareIntentBridge() {
  return (
    <ShareIntentProvider>
      <ShareIntentHandler />
    </ShareIntentProvider>
  );
}
