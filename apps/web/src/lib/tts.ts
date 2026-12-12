export const MAX_TTS_CHUNK_LENGTH = 220;

/** Converts stored article markdown into plain text suitable for speech. */
export function plainTextFromMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~]/g, ' ')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?…])\s+/u);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function splitLongSentence(sentence: string, maxLength: number): string[] {
  if (sentence.length <= maxLength) {
    return [sentence];
  }

  const pieces: string[] = [];
  let rest = sentence;

  while (rest.length > maxLength) {
    const window = rest.slice(0, maxLength);
    const breakAt = Math.max(
      window.lastIndexOf(', '),
      window.lastIndexOf('; '),
      window.lastIndexOf(': '),
      window.lastIndexOf(' '),
    );
    const cut = breakAt > maxLength * 0.4 ? breakAt + 1 : maxLength;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }

  if (rest) {
    pieces.push(rest);
  }

  return pieces;
}

/** Splits text into speech-sized chunks, keeping sentence boundaries where possible. */
export function splitIntoChunks(text: string, maxLength = MAX_TTS_CHUNK_LENGTH): string[] {
  const sentences = splitSentences(text);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    for (const piece of splitLongSentence(sentence, maxLength)) {
      if (!current) {
        current = piece;
        continue;
      }

      if (current.length + 1 + piece.length <= maxLength) {
        current = `${current} ${piece}`;
      } else {
        chunks.push(current);
        current = piece;
      }
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export function ttsLanguageFor(locale: 'tr' | 'en'): string {
  return locale === 'tr' ? 'tr-TR' : 'en-US';
}

export function resumeChunkIndex(saved: number | null, total: number): number {
  if (saved === null || !Number.isInteger(saved) || saved < 0 || saved >= total) {
    return 0;
  }

  return saved;
}

export function progressPercentForChunk(index: number, total: number): number {
  if (total <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(((index + 1) / total) * 1000) / 10));
}

export function pickVoice<T extends { lang: string; default?: boolean }>(
  voices: T[],
  lang: string,
): T | null {
  const prefix = lang.slice(0, 2).toLowerCase();
  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix));
  if (!matching.length) {
    return null;
  }

  return matching.find((voice) => voice.default) ?? matching[0];
}
