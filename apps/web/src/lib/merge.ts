import { splitDocumentLines } from './versioning';

export interface MergeHunk {
  start: number;
  end: number;
  lines: string[];
}

export interface MergeConflict {
  index: number;
  base: string[];
  ours: string[];
  theirs: string[];
}

export type MergeSegment =
  | { type: 'text'; lines: string[] }
  | ({ type: 'conflict' } & MergeConflict);

export interface MergeResult {
  segments: MergeSegment[];
  conflicts: MergeConflict[];
  hasConflicts: boolean;
}

export type MergeChoice = 'ours' | 'theirs';

export const MAX_MERGE_CELLS = 1_000_000;

function lcsTable(base: string[], variant: string[]): Uint32Array[] {
  const table: Uint32Array[] = Array.from(
    { length: base.length + 1 },
    () => new Uint32Array(variant.length + 1),
  );

  for (let row = base.length - 1; row >= 0; row -= 1) {
    for (let column = variant.length - 1; column >= 0; column -= 1) {
      table[row][column] =
        base[row] === variant[column]
          ? table[row + 1][column + 1] + 1
          : Math.max(table[row + 1][column], table[row][column + 1]);
    }
  }

  return table;
}

/** Edit hunks that turn `base` into `variant` (base ranges replaced by lines). */
export function computeHunks(base: string[], variant: string[]): MergeHunk[] {
  if (base.length * variant.length > MAX_MERGE_CELLS) {
    const equal = base.length === variant.length && base.every((line, i) => line === variant[i]);
    return equal ? [] : [{ start: 0, end: base.length, lines: variant }];
  }

  const table = lcsTable(base, variant);
  const hunks: MergeHunk[] = [];
  let row = 0;
  let column = 0;
  let hunk: { start: number; removed: number; lines: string[] } | null = null;

  while (row < base.length && column < variant.length) {
    if (base[row] === variant[column]) {
      if (hunk) {
        hunks.push({ start: hunk.start, end: hunk.start + hunk.removed, lines: hunk.lines });
        hunk = null;
      }
      row += 1;
      column += 1;
    } else {
      hunk ??= { start: row, removed: 0, lines: [] };

      if (table[row + 1][column] >= table[row][column + 1]) {
        hunk.removed += 1;
        row += 1;
      } else {
        hunk.lines.push(variant[column]);
        column += 1;
      }
    }
  }

  if (row < base.length || column < variant.length) {
    hunk ??= { start: row, removed: 0, lines: [] };
    hunk.removed += base.length - row;
    hunk.lines.push(...variant.slice(column));
  }

  if (hunk) {
    hunks.push({ start: hunk.start, end: hunk.start + hunk.removed, lines: hunk.lines });
  }

  return hunks;
}

function applyHunksToRegion(
  base: string[],
  start: number,
  end: number,
  hunks: MergeHunk[],
): string[] {
  const result: string[] = [];
  let cursor = start;

  for (const hunk of [...hunks].sort((a, b) => a.start - b.start)) {
    if (hunk.start > cursor) {
      result.push(...base.slice(cursor, hunk.start));
    }

    result.push(...hunk.lines);
    cursor = hunk.end;
  }

  if (cursor < end) {
    result.push(...base.slice(cursor, end));
  }

  return result;
}

function sameLines(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((line, index) => line === b[index]);
}

interface HunkGroup {
  start: number;
  end: number;
  ours: MergeHunk[];
  theirs: MergeHunk[];
}

function groupHunks(ours: MergeHunk[], theirs: MergeHunk[]): HunkGroup[] {
  const entries = [
    ...ours.map((hunk) => ({ hunk, side: 'ours' as const })),
    ...theirs.map((hunk) => ({ hunk, side: 'theirs' as const })),
  ].sort((a, b) => a.hunk.start - b.hunk.start || a.hunk.end - b.hunk.end);

  const groups: HunkGroup[] = [];

  for (const entry of entries) {
    const last = groups[groups.length - 1];
    const isInsertionAtSamePoint =
      last !== undefined &&
      entry.hunk.start === last.start &&
      entry.hunk.start === entry.hunk.end &&
      last.start === last.end;
    const overlaps = last !== undefined && entry.hunk.start < last.end;

    if (last && (overlaps || isInsertionAtSamePoint)) {
      last.start = Math.min(last.start, entry.hunk.start);
      last.end = Math.max(last.end, entry.hunk.end);
      last[entry.side].push(entry.hunk);
    } else {
      groups.push({
        start: entry.hunk.start,
        end: entry.hunk.end,
        ours: entry.side === 'ours' ? [entry.hunk] : [],
        theirs: entry.side === 'theirs' ? [entry.hunk] : [],
      });
    }
  }

  return groups;
}

/** Three-way line merge. `ours` is the active branch, `theirs` the source branch. */
export function mergeThreeWay(baseContent: string, oursContent: string, theirsContent: string): MergeResult {
  const base = splitDocumentLines(baseContent);
  const ours = splitDocumentLines(oursContent);
  const theirs = splitDocumentLines(theirsContent);

  const groups = groupHunks(computeHunks(base, ours), computeHunks(base, theirs));
  const segments: MergeSegment[] = [];
  const conflicts: MergeConflict[] = [];
  let cursor = 0;

  for (const group of groups) {
    if (group.start > cursor) {
      segments.push({ type: 'text', lines: base.slice(cursor, group.start) });
    }

    const baseLines = base.slice(group.start, group.end);
    const oursLines =
      group.ours.length > 0
        ? applyHunksToRegion(base, group.start, group.end, group.ours)
        : baseLines;
    const theirsLines =
      group.theirs.length > 0
        ? applyHunksToRegion(base, group.start, group.end, group.theirs)
        : baseLines;

    if (group.ours.length === 0) {
      segments.push({ type: 'text', lines: theirsLines });
    } else if (group.theirs.length === 0) {
      segments.push({ type: 'text', lines: oursLines });
    } else if (sameLines(oursLines, theirsLines)) {
      segments.push({ type: 'text', lines: oursLines });
    } else {
      const conflict: MergeConflict = {
        index: conflicts.length,
        base: baseLines,
        ours: oursLines,
        theirs: theirsLines,
      };

      conflicts.push(conflict);
      segments.push({ type: 'conflict', ...conflict });
    }

    cursor = group.end;
  }

  if (cursor < base.length) {
    segments.push({ type: 'text', lines: base.slice(cursor) });
  }

  return {
    segments,
    conflicts,
    hasConflicts: conflicts.length > 0,
  };
}

/** Applies the per-conflict choices and returns the merged content. */
export function resolveMerge(
  result: MergeResult,
  choices: Record<number, MergeChoice>,
): string {
  const lines: string[] = [];

  for (const segment of result.segments) {
    if (segment.type === 'text') {
      lines.push(...segment.lines);
    } else {
      lines.push(...(choices[segment.index] === 'theirs' ? segment.theirs : segment.ours));
    }
  }

  return lines.join('\n');
}

/** Chooses a merged title: only one side changed, identical, or ours wins. */
export function mergeTitles(baseTitle: string, oursTitle: string, theirsTitle: string): string {
  if (oursTitle === theirsTitle) {
    return oursTitle;
  }

  if (oursTitle === baseTitle) {
    return theirsTitle;
  }

  if (theirsTitle === baseTitle) {
    return oursTitle;
  }

  return oursTitle;
}
