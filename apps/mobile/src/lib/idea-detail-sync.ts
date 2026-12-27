export type IdeaDetailPanel = 'socratic' | 'synthesis' | 'advisoryPivot' | 'actionPlan';

export type IdeaDetailRefreshSlice = 'idea' | 'timeline' | 'versions';

export interface LatestWinsGuard {
  begin: () => number;
  isLatest: (token: number) => boolean;
  invalidate: () => void;
}

/**
 * Gives every async load/refresh a monotonic token so responses that arrive
 * after a newer request or after unmount are ignored instead of overwriting
 * the current screen state.
 */
export function createLatestWinsGuard(): LatestWinsGuard {
  let current = 0;

  return {
    begin() {
      current += 1;
      return current;
    },
    isLatest(token) {
      return token === current;
    },
    invalidate() {
      current += 1;
    },
  };
}

export interface EditorDocumentSnapshot {
  title: string;
  content: string;
}

export interface LoadedDocumentSnapshot {
  title: string;
  content: string;
}

export function shouldApplyLoadedDocument(input: { editing: boolean; dirty: boolean }): boolean {
  return !input.editing && !input.dirty;
}

export function mergeLoadedDocument(input: {
  editing: boolean;
  dirty: boolean;
  loaded: LoadedDocumentSnapshot;
  current: EditorDocumentSnapshot;
}): { applied: boolean; title: string; content: string } {
  if (!shouldApplyLoadedDocument({ editing: input.editing, dirty: input.dirty })) {
    return {
      applied: false,
      title: input.current.title,
      content: input.current.content,
    };
  }

  return {
    applied: true,
    title: input.loaded.title,
    content: input.loaded.content,
  };
}

const PANEL_REFRESH_TARGETS: Record<IdeaDetailPanel, readonly IdeaDetailRefreshSlice[]> = {
  socratic: ['idea', 'timeline', 'versions'],
  synthesis: ['idea', 'versions'],
  advisoryPivot: ['idea', 'timeline', 'versions'],
  actionPlan: ['idea', 'timeline'],
};

/**
 * AI panels only refresh the slices their server actions can mutate; the
 * screen avoids a full reload (attachments, revisions, vault access check).
 */
export function refreshTargetsForPanel(panel: IdeaDetailPanel): IdeaDetailRefreshSlice[] {
  return [...PANEL_REFRESH_TARGETS[panel]];
}
