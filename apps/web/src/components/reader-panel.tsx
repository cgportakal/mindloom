'use client';

import type { ComponentProps } from 'react';
import { ArticleReader } from './article-reader';
import { TtsProvider } from './tts-provider';

type ArticleReaderProps = ComponentProps<typeof ArticleReader>;

export function ReaderPanel(props: ArticleReaderProps) {
  return (
    <TtsProvider messages={props.messages}>
      <ArticleReader {...props} />
    </TtsProvider>
  );
}
