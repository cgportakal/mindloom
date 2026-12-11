export interface ShareIntentFile {
  path: string;
  mimeType?: string | null;
  size?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface ShareIntentData {
  text?: string | null;
  webUrl?: string | null;
  files?: ShareIntentFile[] | null;
}

export interface PlannedShareImage {
  path: string;
  mimeType: string;
  size: number | null;
  width: number | null;
  height: number | null;
  caption: string;
}

export interface ShareCapturePlan {
  text: string | null;
  images: PlannedShareImage[];
}

export const MAX_SHARED_IMAGES = 4;

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic'];

function isImageFile(file: ShareIntentFile): boolean {
  const mimeType = (file.mimeType ?? '').toLowerCase();

  if (mimeType.startsWith('image/')) {
    return true;
  }

  if (mimeType) {
    return false;
  }

  const path = file.path.toLowerCase();
  return IMAGE_EXTENSIONS.some((extension) => path.endsWith(extension));
}

/**
 * Maps a share intent to local captures.
 * - Text or URL becomes a single text capture when no images are shared.
 * - Up to MAX_SHARED_IMAGES images become one image capture each.
 * - The first image carries the shared caption; the rest get an empty caption.
 */
export function planShareCaptures(intent: ShareIntentData): ShareCapturePlan {
  const text = (intent.text ?? intent.webUrl ?? '').trim();
  const images = (intent.files ?? [])
    .filter(isImageFile)
    .slice(0, MAX_SHARED_IMAGES)
    .map((file, index) => ({
      path: file.path,
      mimeType: file.mimeType || 'image/jpeg',
      size: file.size ?? null,
      width: file.width ?? null,
      height: file.height ?? null,
      caption: index === 0 ? text : '',
    }));

  return {
    text: text || null,
    images,
  };
}
