'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useMemo, useRef, useState, useTransition } from 'react';
import type { Messages } from '@mindloom/shared';
import { parseArticleMarkdown, parseInlineMarkdown, type InlineToken } from '../lib/article-markdown';
import {
  MAX_HIGHLIGHT_NOTE_LENGTH,
  type ArticleHighlight,
  type HighlightActionState,
} from '../lib/highlight';
import {
  plainTextFromMarkdown,
  progressPercentForChunk,
  resumeChunkIndex,
  splitIntoChunks,
  ttsLanguageFor,
} from '../lib/tts';
import { saveArticleProgress } from '../app/reader/actions';
import { createTextHighlight } from '../app/reader/highlight-actions';
import { useTts } from './tts-provider';

const SAVE_DEBOUNCE_MS = 1200;
const initialHighlightState: HighlightActionState = { status: 'idle' };

export interface HighlightTarget {
  id: string;
  title: string;
}

interface Selection {
  text: string;
  start: number;
  end: number;
}

function renderInline(text: string, keyPrefix: string) {
  const tokens: InlineToken[] = parseInlineMarkdown(text);

  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;

    switch (token.type) {
      case 'strong':
        return <strong key={key}>{token.text}</strong>;
      case 'em':
        return <em key={key}>{token.text}</em>;
      case 'code':
        return <code key={key}>{token.text}</code>;
      case 'link':
        return token.href.startsWith('/') ? (
          <Link key={key} href={token.href}>
            {token.text}
          </Link>
        ) : (
          <a key={key} href={token.href} target="_blank" rel="noopener noreferrer">
            {token.text}
          </a>
        );
      default:
        return <span key={key}>{token.text}</span>;
    }
  });
}

function textOffset(root: HTMLElement, node: Node, offset: number): number | null {
  if (!root.contains(node)) {
    return null;
  }

  const range = document.createRange();
  range.selectNodeContents(root);

  try {
    range.setEnd(node, offset);
  } catch {
    return null;
  }

  return range.toString().length;
}

function locateQuote(root: HTMLElement, quotedText: string) {
  const needle = quotedText.trim().slice(0, 120).toLowerCase();
  if (!needle) {
    return null;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number }[] = [];
  let combined = '';
  let current = walker.nextNode();

  while (current) {
    const text = current.textContent ?? '';
    nodes.push({ node: current as Text, start: combined.length });
    combined += text;
    current = walker.nextNode();
  }

  const index = combined.toLowerCase().indexOf(needle);
  if (index < 0) {
    return null;
  }

  const endIndex = index + needle.length;
  let startNode: Text | null = null;
  let startOffset = 0;
  let endNode: Text | null = null;
  let endOffset = 0;

  for (const entry of nodes) {
    const nodeEnd = entry.start + (entry.node.textContent?.length ?? 0);
    if (!startNode && index >= entry.start && index < nodeEnd) {
      startNode = entry.node;
      startOffset = index - entry.start;
    }
    if (startNode && endIndex <= nodeEnd) {
      endNode = entry.node;
      endOffset = endIndex - entry.start;
      break;
    }
  }

  if (!startNode || !endNode) {
    return null;
  }

  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  return range;
}

function scrollToText(root: HTMLElement, quotedText: string) {
  const range = locateQuote(root, quotedText);
  if (!range) {
    return;
  }

  const rect = range.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + rect.top - 140, behavior: 'smooth' });
}

function scrollToQuote(root: HTMLElement, quotedText: string) {
  const range = locateQuote(root, quotedText);
  if (!range) {
    return;
  }

  const rect = range.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + rect.top - 120, behavior: 'smooth' });

  const selection = window.getSelection();
  if (selection) {
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

export function ArticleReader({
  nodeId,
  title,
  locale,
  markdown,
  initialProgress,
  messages,
  targets,
  highlights,
  focusHighlightId,
}: {
  nodeId: string;
  title: string;
  locale: 'tr' | 'en';
  markdown: string;
  initialProgress: number;
  messages: Messages;
  targets: HighlightTarget[];
  highlights: ArticleHighlight[];
  focusHighlightId: string | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(initialProgress);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [note, setNote] = useState('');
  const [highlightState, highlightAction, highlightPending] = useActionState(
    createTextHighlight,
    initialHighlightState,
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const progressRef = useRef(initialProgress);
  const restoredRef = useRef(false);
  const completedRef = useRef(initialProgress >= 98);
  const noteId = useId();
  const targetSelectId = useId();
  const rateSelectId = useId();
  const voiceSelectId = useId();
  const tts = useTts();
  const listening = tts.status !== 'idle' && tts.nodeId === nodeId;
  const listeningRef = useRef(false);
  const ttsVoices = tts.voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith(ttsLanguageFor(locale).slice(0, 2)),
  );

  const blocks = useMemo(() => parseArticleMarkdown(markdown), [markdown]);
  const chunks = useMemo(() => splitIntoChunks(plainTextFromMarkdown(markdown)), [markdown]);
  const renderedBlocks = useMemo(
    () =>
      blocks.map((block, index) => {
        const key = `block-${index}`;

        switch (block.type) {
          case 'heading':
            return block.level === 3 ? (
              <h3 key={key}>{renderInline(block.text, key)}</h3>
            ) : (
              <h2 key={key}>{renderInline(block.text, key)}</h2>
            );
          case 'quote':
            return <blockquote key={key}>{renderInline(block.text, key)}</blockquote>;
          case 'list':
            return (
              <ul key={key}>
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ul>
            );
          case 'code':
            return (
              <pre key={key}>
                <code>{block.text}</code>
              </pre>
            );
          case 'divider':
            return <hr key={key} />;
          default:
            return <p key={key}>{renderInline(block.text, key)}</p>;
        }
      }),
    [blocks],
  );

  useEffect(() => {
    listeningRef.current = listening;
  }, [listening]);

  useEffect(() => {
    if (!listening) {
      return;
    }

    const element = containerRef.current;
    const chunk = tts.chunks[tts.index];
    if (!element || !chunk) {
      return;
    }

    const frame = requestAnimationFrame(() => scrollToText(element, chunk.slice(0, 80)));
    return () => cancelAnimationFrame(frame);
  }, [listening, tts.chunks, tts.index]);

  const persist = (value: number) => {
    startTransition(async () => {
      await saveArticleProgress(nodeId, value);
      setSaved(true);
    });
  };

  const scheduleSave = (value: number) => {
    setSaved(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      persist(value);
    }, SAVE_DEBOUNCE_MS);
  };

  useEffect(() => {
    if (restoredRef.current || initialProgress <= 0) {
      return;
    }

    restoredRef.current = true;
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const rect = element.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const scrollable = Math.max(0, element.offsetHeight - window.innerHeight);
      window.scrollTo({ top: top + (scrollable * initialProgress) / 100 });
    });

    return () => cancelAnimationFrame(frame);
  }, [initialProgress]);

  useEffect(() => {
    if (!focusHighlightId) {
      return;
    }

    const target = highlights.find((item) => item.id === focusHighlightId);
    const element = containerRef.current;
    if (!target || !element) {
      return;
    }

    const frame = requestAnimationFrame(() => scrollToQuote(element, target.quotedText));
    return () => cancelAnimationFrame(frame);
  }, [focusHighlightId, highlights]);

  useEffect(() => {
    const updateScrollProgress = () => {
      if (completedRef.current || listeningRef.current) {
        return;
      }

      const element = containerRef.current;
      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const scrollable = Math.max(1, element.offsetHeight - window.innerHeight);
      const ratio = (window.scrollY - top) / scrollable;
      const next = Math.min(100, Math.max(0, Math.round(ratio * 1000) / 10));

      if (next < 1) {
        return;
      }

      if (Math.abs(next - progressRef.current) < 0.5) {
        return;
      }

      progressRef.current = next;
      setProgress(next);
      scheduleSave(next);
    };

    const handleScroll = () => {
      if (scrollFrameRef.current !== null) {
        return;
      }
      scrollFrameRef.current = window.requestAnimationFrame(() => {
        scrollFrameRef.current = null;
        updateScrollProgress();
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (highlightState.status === 'success') {
      setSelection(null);
      setNote('');
    }
  }, [highlightState]);

  const markCompleted = () => {
    completedRef.current = true;
    progressRef.current = 100;
    setProgress(100);
    persist(100);
  };

  const startListening = () => {
    const rawIndex = Number(window.localStorage.getItem(`mindloom_tts_index_${nodeId}`));
    const startIndex = resumeChunkIndex(Number.isFinite(rawIndex) ? rawIndex : null, chunks.length);

    tts.start({
      nodeId,
      title,
      chunks,
      lang: ttsLanguageFor(locale),
      startIndex,
      rate: tts.rate,
      voiceURI: tts.voiceURI,
      onChunk: (next) => {
        window.localStorage.setItem(`mindloom_tts_index_${nodeId}`, String(next));
        if (next % 5 === 0) {
          void saveArticleProgress(nodeId, progressPercentForChunk(next, chunks.length));
        }
      },
      onFinish: () => {
        window.localStorage.setItem(`mindloom_tts_index_${nodeId}`, '0');
        completedRef.current = true;
        progressRef.current = 100;
        setProgress(100);
        void saveArticleProgress(nodeId, 100);
      },
    });
  };

  const captureSelection = () => {
    const element = containerRef.current;
    const activeSelection = window.getSelection();
    if (!element || !activeSelection || activeSelection.isCollapsed) {
      return;
    }

    const text = activeSelection.toString().trim();
    if (text.length < 3) {
      setSelection(null);
      return;
    }

    const start = textOffset(element, activeSelection.anchorNode ?? element, activeSelection.anchorOffset);
    const end = textOffset(element, activeSelection.focusNode ?? element, activeSelection.focusOffset);

    setSelection({
      text,
      start: start ?? 0,
      end: end ?? (start ?? 0) + text.length,
    });
  };

  const highlightError =
    highlightState.status === 'error'
      ? highlightState.code === 'QUOTE_TOO_SHORT'
        ? messages.readerHighlightTooShort
        : highlightState.code === 'QUOTE_TOO_LONG'
          ? messages.readerHighlightTooLong
          : highlightState.code === 'NOTE_TOO_LONG'
            ? messages.readerHighlightNoteTooLong
            : highlightState.code === 'UNAUTHENTICATED'
              ? messages.readerErrorUnauthenticated
              : messages.readerHighlightError
      : null;

  return (
    <div className="article-reader">
      <div className="article-progress" aria-hidden="true">
        <div className="article-progress-bar" style={{ width: `${Math.round(progress)}%` }} />
      </div>

      <div className="article-progress-row">
        <span className="status">
          {messages.readerProgress}: {Math.round(progress)}%
          {saved ? ` · ${messages.readerSaved}` : ''}
        </span>
        <button
          type="button"
          className="button-secondary"
          onClick={markCompleted}
          disabled={pending || progress >= 100}
        >
          {progress >= 100 ? messages.readerCompleted : messages.readerMarkCompleted}
        </button>
      </div>

      <div className="tts-controls">
        {listening ? (
          <>
            <span className="status">
              {tts.status === 'speaking' ? messages.readerListening : messages.readerPaused}
            </span>
            {tts.status === 'speaking' ? (
              <button type="button" className="button-secondary" onClick={tts.pause}>
                {messages.readerPause}
              </button>
            ) : (
              <button type="button" className="button-secondary" onClick={tts.resume}>
                {messages.readerResume}
              </button>
            )}
            <button type="button" className="button-secondary" onClick={tts.stop}>
              {messages.readerStop}
            </button>

            <label className="status" htmlFor={rateSelectId}>
              {messages.readerSpeed}
            </label>
            <select
              id={rateSelectId}
              className="input tts-select"
              value={tts.rate}
              onChange={(event) => tts.setRate(Number(event.target.value))}
            >
              {[0.8, 1, 1.2, 1.5].map((value) => (
                <option key={value} value={value}>
                  {value}×
                </option>
              ))}
            </select>

            <label className="status" htmlFor={voiceSelectId}>
              {messages.readerVoice}
            </label>
            <select
              id={voiceSelectId}
              className="input tts-select"
              value={tts.voiceURI ?? ''}
              onChange={(event) => tts.setVoiceURI(event.target.value || null)}
            >
              <option value="">{messages.readerAutoVoice}</option>
              {ttsVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name}
                </option>
              ))}
            </select>

            <span className="status">
              {Math.min(tts.index + 1, tts.chunks.length)}/{tts.chunks.length}
            </span>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button-secondary"
              onClick={startListening}
              disabled={!tts.ready || !tts.supported || chunks.length === 0}
            >
              {messages.readerListen}
            </button>
            {tts.ready ? (
              tts.supported ? (
                <span className="status">
                  {chunks.length} {messages.readerTtsChunksSuffix}
                </span>
              ) : (
                <span className="status status-error">{messages.readerTtsUnsupported}</span>
              )
            ) : null}
          </>
        )}
      </div>

      {listening && tts.chunks[tts.index] ? (
        <p className="tts-now-playing">{tts.chunks[tts.index]}</p>
      ) : null}

      {selection ? (
        <form className="article-highlight-bar" action={highlightAction}>
          <input type="hidden" name="mediaNodeId" value={nodeId} />
          <input type="hidden" name="quotedText" value={selection.text} />
          <input type="hidden" name="charStart" value={selection.start} />
          <input type="hidden" name="charEnd" value={selection.end} />

          <div className="article-highlight-heading">
            <strong>{messages.readerHighlightSelected}</strong>
            <button
              type="button"
              className="article-highlight-dismiss"
              onClick={() => setSelection(null)}
            >
              ×
            </button>
          </div>
          <blockquote className="article-highlight-quote">{selection.text}</blockquote>

          <label className="status" htmlFor={noteId}>
            {messages.readerHighlightNoteLabel}
          </label>
          <textarea
            id={noteId}
            className="textarea"
            name="annotation"
            value={note}
            maxLength={MAX_HIGHLIGHT_NOTE_LENGTH}
            placeholder={messages.readerHighlightNotePlaceholder}
            onChange={(event) => setNote(event.target.value)}
          />

          <label className="status" htmlFor={targetSelectId}>
            {messages.readerHighlightTargetLabel}
          </label>
          <select id={targetSelectId} className="input" name="targetIdeaId" defaultValue="">
            <option value="">{messages.readerHighlightTargetNew}</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.title.trim() || messages.untitledIdea}
              </option>
            ))}
          </select>

          <div className="article-highlight-actions">
            {highlightError ? (
              <span className="status status-error">{highlightError}</span>
            ) : (
              <span />
            )}
            <button className="button" type="submit" disabled={highlightPending}>
              {highlightPending
                ? messages.readerHighlightSubmitting
                : messages.readerHighlightSubmit}
            </button>
          </div>
        </form>
      ) : null}

      {highlightState.status === 'success' ? (
        <p className="status media-anchor-success">
          {messages.readerHighlightSuccess}{' '}
          <Link href={`/ideas/${highlightState.ideaId}`}>
            {messages.readerHighlightOpenIdea}
          </Link>
        </p>
      ) : null}

      <article
        className="article-body"
        ref={containerRef}
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
      >
        {renderedBlocks}
      </article>

      {highlights.length > 0 ? (
        <section className="article-highlights">
          <div className="panel-heading">
            <h2 className="panel-title">{messages.readerHighlightsTitle}</h2>
            <span className="status">{highlights.length}</span>
          </div>
          <ul className="article-quote-list">
            {highlights.map((highlight) => (
              <li className="article-quote" key={highlight.id}>
                <blockquote>{highlight.quotedText}</blockquote>
                {highlight.annotation ? (
                  <p className="article-quote-note">{highlight.annotation}</p>
                ) : null}
                <div className="article-quote-meta">
                  <button
                    type="button"
                    className="media-anchor-jump"
                    onClick={() => {
                      const element = containerRef.current;
                      if (element) {
                        scrollToQuote(element, highlight.quotedText);
                      }
                    }}
                  >
                    {messages.readerHighlightGoToText}
                  </button>
                  {highlight.ideaId ? (
                    <Link className="media-download" href={`/ideas/${highlight.ideaId}`}>
                      {highlight.ideaTitle.trim() || messages.untitledIdea}
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
