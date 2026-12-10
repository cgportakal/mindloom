export interface SyncErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function classifySyncError(error: SyncErrorLike): 'transient' | 'permanent' {
  if (error.status === 408 || error.status === 429) {
    return 'transient';
  }

  if (error.status && error.status >= 500) {
    return 'transient';
  }

  if (error.status && error.status >= 400) {
    return 'permanent';
  }

  if (error.code === 'PGRST301' || error.code === 'PGRST302') {
    return 'permanent';
  }

  if (error.code === 'MEDIA_FILE_MISSING' || error.code === 'MEDIA_URI_MISSING') {
    return 'permanent';
  }

  if (error.code && error.code.startsWith('PGRST') && error.code !== 'PGRST000') {
    return 'permanent';
  }

  if (error.message && /network|fetch|timeout|abort|dns|offline/i.test(error.message)) {
    return 'transient';
  }

  // Unknown errors default to retryable; this avoids dropping user captures.
  return 'transient';
}
