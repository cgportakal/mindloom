export interface VersionSnapshot {
  title: string;
  content: string;
}

export interface VersionStats {
  titleChanged: boolean;
  linesAdded: number;
  linesRemoved: number;
}

export function versionLabel(versionNumber: number): string {
  return `v${versionNumber}`;
}

function splitLines(content: string): string[] {
  const normalized = content.replace(/\r\n/g, '\n');

  if (!normalized.trim()) {
    return [];
  }

  const lines = normalized.split('\n');

  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  return lines;
}

export { splitLines as splitDocumentLines };

/**
 * Line-level change counts between two document snapshots.
 * Order-insensitive multiset diff is enough for the change summary; the
 * line-by-line diff view is handled separately.
 */
export function computeVersionStats(
  previous: VersionSnapshot,
  next: VersionSnapshot,
): VersionStats {
  const titleChanged = previous.title.trim() !== next.title.trim();
  const previousLines = splitLines(previous.content);
  const nextLines = splitLines(next.content);
  const remaining = new Map<string, number>();

  for (const line of previousLines) {
    remaining.set(line, (remaining.get(line) ?? 0) + 1);
  }

  let linesAdded = 0;

  for (const line of nextLines) {
    const count = remaining.get(line) ?? 0;

    if (count > 0) {
      remaining.set(line, count - 1);
    } else {
      linesAdded += 1;
    }
  }

  let linesRemoved = 0;

  for (const count of remaining.values()) {
    linesRemoved += count;
  }

  return { titleChanged, linesAdded, linesRemoved };
}
