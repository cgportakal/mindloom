'use client';

import type { Messages } from '@mindloom/shared';
import Link from 'next/link';
import { useState } from 'react';
import { loadFreeTimeRecommendations } from '../app/free-time-actions';
import {
  DEFAULT_FREE_TIME_MINUTES,
  DEFAULT_FREE_TIME_MODE,
  FREE_TIME_MINUTE_PRESETS,
  FREE_TIME_MODES,
} from '../lib/free-time';
import type {
  FreeTimeMode,
  FreeTimeRecommendation,
} from '../lib/free-time-types';
import { isSafeHttpUrl } from '../lib/url-safety';

function modeLabel(mode: FreeTimeMode, messages: Messages): string {
  switch (mode) {
    case 'read':
      return messages.freeTimeModeRead;
    case 'watch':
      return messages.freeTimeModeWatch;
    case 'evening_movie':
      return messages.freeTimeModeEveningMovie;
    default:
      return messages.freeTimeModeFocus;
  }
}

function subtypeLabel(subtype: string, messages: Messages): string {
  switch (subtype) {
    case 'article':
      return messages.freeTimeSubtypeArticle;
    case 'movie':
      return messages.mediaCatalogTypeMovie;
    case 'series':
      return messages.mediaCatalogTypeSeries;
    case 'book':
      return messages.mediaCatalogTypeBook;
    case 'video':
      return messages.mediaSubtypeVideo;
    case 'music':
      return messages.mediaSubtypeMusic;
    case 'podcast':
      return messages.mediaSubtypePodcast;
    default:
      return subtype;
  }
}

function durationLabel(duration: number | null, messages: Messages): string | null {
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
    return null;
  }
  return `${Math.round(duration)} ${messages.readerMinutesSuffix}`;
}

export function FreeTimePanel({
  initialRecommendations,
  initialMode = DEFAULT_FREE_TIME_MODE,
  initialMinutes = DEFAULT_FREE_TIME_MINUTES,
  locale,
  messages,
}: {
  initialRecommendations: FreeTimeRecommendation[];
  initialMode?: FreeTimeMode;
  initialMinutes?: number;
  locale: 'tr' | 'en';
  messages: Messages;
}) {
  const [mode, setMode] = useState<FreeTimeMode>(initialMode);
  const [availableMinutes, setAvailableMinutes] = useState<number>(initialMinutes);
  const [recommendations, setRecommendations] =
    useState<FreeTimeRecommendation[]>(initialRecommendations);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(nextMode: FreeTimeMode, nextMinutes: number) {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await loadFreeTimeRecommendations({
        mode: nextMode,
        availableMinutes: nextMode === 'evening_movie' ? null : nextMinutes,
        locale,
      });
      if (result.status === 'error') {
        setError(messages.freeTimeError);
        return;
      }
      setMode(nextMode);
      if (nextMode !== 'evening_movie') {
        setAvailableMinutes(nextMinutes);
      }
      setRecommendations(result.recommendations);
    } catch {
      setError(messages.freeTimeError);
    } finally {
      setBusy(false);
    }
  }

  function selectMinutes(minutes: number) {
    const nextMode = mode === 'evening_movie' ? 'focus' : mode;
    void load(nextMode, minutes);
  }

  return (
    <section className="panel free-time-panel">
      <div className="panel-heading">
        <h2 className="panel-title">{messages.freeTimeTitle}</h2>
        <span className="status">{modeLabel(mode, messages)}</span>
      </div>
      <p className="status">{messages.freeTimeDescription}</p>

      <div className="free-time-controls">
        <div className="free-time-control-group">
          <span className="status">{messages.freeTimeDurationLabel}</span>
          <div className="free-time-chips">
            {FREE_TIME_MINUTE_PRESETS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className={`free-time-chip${mode !== 'evening_movie' && availableMinutes === minutes ? ' active' : ''}`}
                disabled={busy}
                onClick={() => selectMinutes(minutes)}
              >
                {minutes}
                {minutes === 45 ? '+' : ''} {messages.readerMinutesSuffix}
              </button>
            ))}
          </div>
        </div>

        <div className="free-time-control-group">
          <span className="status">{messages.freeTimeModeLabel}</span>
          <div className="free-time-chips">
            {FREE_TIME_MODES.map((item) => (
              <button
                key={item}
                type="button"
                className={`free-time-chip${mode === item ? ' active' : ''}`}
                disabled={busy}
                onClick={() => void load(item, availableMinutes)}
              >
                {modeLabel(item, messages)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {busy ? <p className="status">{messages.freeTimeLoading}</p> : null}
      {error ? <p className="status status-error">{error}</p> : null}

      {!busy && recommendations.length === 0 ? (
        <p className="status">
          {messages.freeTimeEmpty}{' '}
          <Link className="status" href="/media">
            {messages.freeTimeMediaRoomLink}
          </Link>
        </p>
      ) : null}

      {recommendations.length > 0 ? (
        <ul className="free-time-results">
          {recommendations.map((item) => {
            const duration = durationLabel(item.estimated_duration_minutes, messages);
            const safeCoverUrl = isSafeHttpUrl(item.cover_image_url) ? item.cover_image_url : null;
            return (
              <li className="free-time-card" key={item.node_id}>
                {safeCoverUrl ? (
                  <img
                    className="free-time-cover"
                    src={safeCoverUrl}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="free-time-cover free-time-cover-empty" aria-hidden="true">
                    {subtypeLabel(item.media_subtype, messages).slice(0, 1)}
                  </div>
                )}
                <div className="free-time-body">
                  <div className="free-time-meta">
                    <span className="free-time-type">{subtypeLabel(item.media_subtype, messages)}</span>
                    {duration ? <span className="status">{duration}</span> : null}
                  </div>
                  <Link className="free-time-title" href={item.actionHref}>
                    {item.title || messages.untitledIdea}
                  </Link>
                  <p className="free-time-reason">{item.reason}</p>
                  <Link className="free-time-open" href={item.actionHref}>
                    {messages.freeTimeOpen}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
