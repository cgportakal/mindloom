'use server';

import { isLocale } from '@mindloom/shared';
import {
  isFreeTimeMode,
  parseFreeTimeMinutes,
  recommendFreeTime,
} from '../lib/free-time';
import { loadFreeTimeCandidates } from '../lib/free-time-data';
import type { FreeTimeActionState } from '../lib/free-time-types';
import { createSupabaseServerClient } from '../lib/supabase/server';

export async function loadFreeTimeRecommendations(input: {
  mode: string;
  availableMinutes: number | null;
  locale: string;
}): Promise<FreeTimeActionState> {
  if (!input || typeof input.mode !== 'string' || !isFreeTimeMode(input.mode)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }
  if (typeof input.locale !== 'string' || !isLocale(input.locale)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const availableMinutes = parseFreeTimeMinutes(input.availableMinutes, input.mode);
  if (availableMinutes === 'invalid') {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  try {
    const candidates = await loadFreeTimeCandidates(supabase);
    const recommendations = recommendFreeTime({
      candidates,
      mode: input.mode,
      availableMinutes,
      locale: input.locale,
    });
    return {
      status: 'success',
      mode: input.mode,
      availableMinutes,
      recommendations,
    };
  } catch {
    return { status: 'error', code: 'FAILED' };
  }
}
