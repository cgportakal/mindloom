'use client';

import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  addCatalogMediaAction,
  searchMediaCatalogAction,
} from '../app/media/catalog-actions';
import { catalogCandidateKey } from '../lib/media-catalog';
import type {
  AddCatalogMediaErrorCode,
  MediaCatalogCandidate,
  MediaCatalogSearchErrorCode,
} from '../lib/media-catalog-types';

function subtypeLabel(candidate: MediaCatalogCandidate, messages: Messages): string {
  if (candidate.subtype === 'movie') {
    return messages.mediaCatalogTypeMovie;
  }
  if (candidate.subtype === 'series') {
    return messages.mediaCatalogTypeSeries;
  }
  return messages.mediaCatalogTypeBook;
}

export function MediaCatalogSearch({ messages }: { messages: Messages }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState<MediaCatalogCandidate[]>([]);
  const [usedStub, setUsedStub] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<string[]>([]);

  function searchErrorForCode(code: MediaCatalogSearchErrorCode): string {
    switch (code) {
      case 'INVALID_QUERY':
        return messages.mediaCatalogQueryInvalid;
      case 'UNAUTHENTICATED':
        return messages.readerErrorUnauthenticated;
      case 'PROVIDER_NOT_CONFIGURED':
        return messages.mediaCatalogProviderMissing;
      default:
        return messages.mediaCatalogSearchFailed;
    }
  }

  function addErrorForCode(code: AddCatalogMediaErrorCode): string {
    switch (code) {
      case 'UNAUTHENTICATED':
        return messages.readerErrorUnauthenticated;
      case 'INVALID_REQUEST':
        return messages.mediaCatalogSearchFailed;
      default:
        return messages.mediaCatalogAddFailed;
    }
  }

  async function search() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    setCandidates([]);
    setUsedStub(false);
    setSearched(false);

    try {
      const result = await searchMediaCatalogAction({ query });
      if (result.status === 'error') {
        setError(searchErrorForCode(result.code));
        return;
      }
      setCandidates(result.candidates);
      setUsedStub(result.usedStub);
      setSearched(true);
    } catch {
      setError(messages.mediaCatalogSearchFailed);
    } finally {
      setBusy(false);
    }
  }

  async function addCandidate(candidate: MediaCatalogCandidate) {
    const key = catalogCandidateKey(candidate);
    if (addingKey) {
      return;
    }

    setAddingKey(key);
    setError(null);
    setNotice(null);

    try {
      const result = await addCatalogMediaAction(candidate);
      if (result.status === 'error') {
        setError(addErrorForCode(result.code));
        return;
      }
      setAddedKeys((current) => (current.includes(key) ? current : [...current, key]));
      setNotice(messages.mediaCatalogAdded);
      router.refresh();
    } catch {
      setError(messages.mediaCatalogAddFailed);
    } finally {
      setAddingKey(null);
    }
  }

  return (
    <div className="media-catalog">
      <div className="panel-heading">
        <h3 className="panel-title">{messages.mediaCatalogTitle}</h3>
      </div>
      <p className="status">{messages.mediaCatalogDescription}</p>

      <form
        className="article-link-form"
        onSubmit={(event) => {
          event.preventDefault();
          void search();
        }}
      >
        <label className="status" htmlFor="media-catalog-query">
          {messages.mediaCatalogLabel}
        </label>
        <div className="article-link-row">
          <input
            id="media-catalog-query"
            className="input"
            name="query"
            type="search"
            placeholder={messages.mediaCatalogPlaceholder}
            autoComplete="off"
            maxLength={120}
            required
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="button" type="submit" disabled={busy}>
            {busy ? messages.mediaCatalogSearching : messages.mediaCatalogSearch}
          </button>
        </div>
      </form>

      {error ? <p className="status status-error">{error}</p> : null}
      {notice ? <p className="status status-success">{notice}</p> : null}
      {usedStub ? <p className="status">{messages.mediaCatalogStubNotice}</p> : null}

      {searched && candidates.length === 0 ? (
        <p className="status">{messages.mediaCatalogEmpty}</p>
      ) : null}

      {candidates.length > 0 ? (
        <ul className="media-catalog-results">
          {candidates.map((candidate) => {
            const key = catalogCandidateKey(candidate);
            const added = addedKeys.includes(key);
            const adding = addingKey === key;
            const meta = [
              subtypeLabel(candidate, messages),
              candidate.creator,
              candidate.year ? String(candidate.year) : null,
              candidate.rating !== null
                ? `${messages.mediaCatalogRating}: ${candidate.rating.toFixed(1)}/10`
                : null,
            ].filter(Boolean);

            return (
              <li className="media-catalog-result" key={key}>
                {candidate.coverUrl ? (
                  <img
                    className="media-catalog-cover"
                    src={candidate.coverUrl}
                    alt={candidate.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="media-catalog-cover media-catalog-cover-empty" aria-hidden="true">
                    {subtypeLabel(candidate, messages).slice(0, 1)}
                  </div>
                )}
                <div className="media-catalog-body">
                  <strong className="media-catalog-title">{candidate.title}</strong>
                  <span className="status">{meta.join(' · ')}</span>
                  {candidate.summary ? (
                    <p className="media-catalog-summary">{candidate.summary}</p>
                  ) : null}
                  {candidate.providers.length > 0 ? (
                    <span className="status">
                      {messages.mediaCatalogProviders}: {candidate.providers.join(', ')}
                    </span>
                  ) : null}
                  <div className="media-catalog-actions">
                    <button
                      className="serendipity-button primary"
                      type="button"
                      disabled={adding || added}
                      onClick={() => void addCandidate(candidate)}
                    >
                      {added
                        ? messages.mediaCatalogAddedLabel
                        : adding
                          ? messages.mediaCatalogAdding
                          : messages.mediaCatalogAdd}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
