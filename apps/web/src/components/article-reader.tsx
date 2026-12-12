'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import type { Messages } from '@mindloom/shared';
import { parseArticleMarkdown, parseInlineMarkdown, type InlineToken } from '../lib/article-markdown';
import { saveArticleProgress } from '../app/reader/actions';

const SAVE_DEBOUNCE_MS = 1200;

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

export function ArticleReader({
  nodeId,
  markdown,
  initialProgress,
  messages,
}: {
  nodeId: string;
  markdown: string;
  initialProgress: number;
  messages: Messages;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(initialProgress);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef(initialProgress);
  const restoredRef = useRef(false);
  const completedRef = useRef(initialProgress >= 98);

  const blocks = useMemo(() => parseArticleMarkdown(markdown), [markdown]);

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
    const handleScroll = () => {
      if (completedRef.current) {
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

      // A stray scroll to the very top (for example when a button is focused)
      // must not erase saved reading progress.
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

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const markCompleted = () => {
    completedRef.current = true;
    progressRef.current = 100;
    setProgress(100);
    persist(100);
  };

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

      <article className="article-body" ref={containerRef}>
        {blocks.map((block, index) => {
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
        })}
      </article>
    </div>
  );
}
