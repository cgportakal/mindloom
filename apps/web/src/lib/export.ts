const TR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

/** Dosya adlarında kullanılabilir ASCII slug üretir. */
export function slugifyTitle(title: string, fallbackId: string): string {
  const normalized = (title ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıİöşü]/g, (char) => TR_MAP[char] ?? char)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');

  return normalized || fallbackId.slice(0, 8);
}

export function ideaFolderName(title: string, id: string): string {
  return `${slugifyTitle(title, id)}-${id.slice(0, 8)}`;
}

/** ZIP içinde güvenli (Windows'ta da açılabilir) giriş adı. */
export function safeEntryName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function attachmentZipPath(bucket: string, storagePath: string): string {
  const segments = storagePath
    .split('/')
    .filter((segment) => segment.length > 0)
    .map(safeEntryName);
  return `files/${bucket}/${segments.join('/')}`;
}

export function exportTimestamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `-${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}`
  );
}

export function exportZipName(date: Date): string {
  return `mindloom-export-${exportTimestamp(date)}.zip`;
}

export function timelineEntryFileName(createdAt: string, entryType: string, id: string): string {
  const stamp = createdAt.replace(/[:.]/g, '-');
  return `${stamp}-${safeEntryName(entryType)}-${id.slice(0, 8)}.md`;
}
