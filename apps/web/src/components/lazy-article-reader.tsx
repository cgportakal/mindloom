'use client';

import dynamic from 'next/dynamic';
import { useMemo, type ComponentProps } from 'react';
import { PanelSkeleton } from './panel-skeleton';

type ArticleReaderProps = ComponentProps<typeof import('./article-reader').ArticleReader>;

export function LazyArticleReader(props: ArticleReaderProps) {
  const Component = useMemo(
    () =>
      dynamic(() => import('./reader-panel').then((module) => module.ReaderPanel), {
        ssr: false,
        loading: () => <PanelSkeleton label={props.messages.loadingLabel} />,
      }),
    [props.messages.loadingLabel],
  );
  return <Component {...props} />;
}
