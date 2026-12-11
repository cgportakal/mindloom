import { splitDocumentLines } from './versioning';

export type DiffRowType = 'same' | 'added' | 'removed';

export interface DiffRow {
  type: DiffRowType;
  text: string;
}

const MAX_DIFF_CELLS = 1_000_000;

function naiveDiff(before: string[], after: string[]): DiffRow[] {
  const rows: DiffRow[] = before.map((text) => ({ type: 'removed', text }));
  return rows.concat(after.map((text) => ({ type: 'added', text })));
}

/**
 * Line-based LCS diff. Rows are ordered as they appear in the target document,
 * with removals emitted just before the additions that replace them.
 */
export function diffLines(beforeContent: string, afterContent: string): DiffRow[] {
  const before = splitDocumentLines(beforeContent);
  const after = splitDocumentLines(afterContent);

  if (before.length === 0 && after.length === 0) {
    return [];
  }

  if (before.length * after.length > MAX_DIFF_CELLS) {
    return naiveDiff(before, after);
  }

  const rowsCount = before.length;
  const columnsCount = after.length;
  const table: Uint32Array[] = Array.from(
    { length: rowsCount + 1 },
    () => new Uint32Array(columnsCount + 1),
  );

  for (let row = rowsCount - 1; row >= 0; row -= 1) {
    for (let column = columnsCount - 1; column >= 0; column -= 1) {
      table[row][column] =
        before[row] === after[column]
          ? table[row + 1][column + 1] + 1
          : Math.max(table[row + 1][column], table[row][column + 1]);
    }
  }

  const rows: DiffRow[] = [];
  let row = 0;
  let column = 0;

  while (row < rowsCount && column < columnsCount) {
    if (before[row] === after[column]) {
      rows.push({ type: 'same', text: before[row] });
      row += 1;
      column += 1;
    } else if (table[row + 1][column] >= table[row][column + 1]) {
      rows.push({ type: 'removed', text: before[row] });
      row += 1;
    } else {
      rows.push({ type: 'added', text: after[column] });
      column += 1;
    }
  }

  while (row < rowsCount) {
    rows.push({ type: 'removed', text: before[row] });
    row += 1;
  }

  while (column < columnsCount) {
    rows.push({ type: 'added', text: after[column] });
    column += 1;
  }

  return rows;
}
