import { useEffect } from 'react';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as Crypto from 'expo-crypto';
import { enqueueCapture } from '../db/capture-queue';
import { notifyCaptureQueued } from '../db/capture-events';
import { persistMediaFile } from '../media/media-files';
import { planShareCaptures } from './share-plan';

function ShareIntentHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent) {
      return;
    }

    let cancelled = false;

    async function handleShare() {
      const plan = planShareCaptures(shareIntent);

      if (plan.images.length === 0) {
        if (plan.text) {
          await enqueueCapture({
            clientMutationId: Crypto.randomUUID(),
            text: plan.text,
            locale: 'tr',
            captureSource: 'mobile_quick',
            capturedAt: new Date().toISOString(),
          });
        }
        return;
      }

      for (const image of plan.images) {
        const media = await persistMediaFile(image.path, Crypto.randomUUID());

        await enqueueCapture({
          clientMutationId: Crypto.randomUUID(),
          text: image.caption,
          locale: 'tr',
          captureSource: 'mobile_quick',
          capturedAt: new Date().toISOString(),
          captureKind: 'image',
          mediaUri: media.uri,
          mediaMimeType: image.mimeType,
          mediaSizeBytes: image.size ?? media.sizeBytes,
          mediaWidth: image.width ?? undefined,
          mediaHeight: image.height ?? undefined,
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
