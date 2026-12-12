export const MAX_ARTICLE_BYTES = 512_000;
export const ARTICLE_FETCH_TIMEOUT_MS = 12_000;

export type ArticleUrlError = 'INVALID_URL' | 'UNSUPPORTED_PROTOCOL' | 'BLOCKED_HOST';

export type ArticleUrlResult =
  | { ok: true; url: URL }
  | { ok: false; code: ArticleUrlError };

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  '169.254.169.254',
]);

const BLOCKED_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.home.arpa'];

function parseIpv4(host: string): number[] | null {
  const parts = host.split('.');
  if (parts.length !== 4) {
    return null;
  }

  const numbers = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : Number.NaN));
  if (numbers.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) {
    return null;
  }

  return numbers;
}

export function isPrivateIpv4(host: string): boolean {
  const numbers = parseIpv4(host);
  if (!numbers) {
    return false;
  }

  const [a, b] = numbers;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 88 && numbers[2] === 99) ||
    (a === 198 && b >= 18 && b <= 19) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

function ipv6ToBytes(host: string): number[] | null {
  let normalized = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (normalized.includes('.')) {
    const lastColon = normalized.lastIndexOf(':');
    const ipv4 = parseIpv4(normalized.slice(lastColon + 1));
    if (!ipv4) {
      return null;
    }
    normalized =
      normalized.slice(0, lastColon + 1) +
      `${((ipv4[0] << 8) | ipv4[1]).toString(16)}:${((ipv4[2] << 8) | ipv4[3]).toString(16)}`;
  }

  const halves = normalized.split('::');
  if (halves.length > 2) {
    return null;
  }

  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0) {
    return null;
  }

  const groups = [...head, ...Array.from({ length: missing }, () => '0'), ...tail];
  if (groups.length !== 8 || groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) {
    return null;
  }

  return groups.flatMap((group) => {
    const value = Number.parseInt(group, 16);
    return [value >> 8, value & 0xff];
  });
}

export function isPrivateIpv6(host: string): boolean {
  const bytes = ipv6ToBytes(host);
  if (!bytes) {
    return false;
  }

  const isLoopback = bytes.slice(0, 15).every((byte) => byte === 0) && bytes[15] === 1;
  const isUnspecified = bytes.every((byte) => byte === 0);
  const isUniqueLocal = (bytes[0] & 0xfe) === 0xfc;
  const isLinkLocal = bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0x80;
  const isSiteLocal = bytes[0] === 0xfe && (bytes[1] & 0xc0) === 0xc0;
  const isMulticast = bytes[0] === 0xff;
  const isIpv4Compatible = bytes.slice(0, 12).every((byte) => byte === 0);
  const isNat64 =
    bytes[0] === 0x00 &&
    bytes[1] === 0x64 &&
    bytes[2] === 0xff &&
    bytes[3] === 0x9b &&
    bytes.slice(4, 12).every((byte) => byte === 0);
  const isMappedIpv4 =
    bytes.slice(0, 10).every((byte) => byte === 0) &&
    bytes[10] === 0xff &&
    bytes[11] === 0xff &&
    isPrivateIpv4(`${bytes[12]}.${bytes[13]}.${bytes[14]}.${bytes[15]}`);

  return (
    isLoopback ||
    isUnspecified ||
    isUniqueLocal ||
    isLinkLocal ||
    isSiteLocal ||
    isMulticast ||
    isIpv4Compatible ||
    isNat64 ||
    isMappedIpv4
  );
}

export function isBlockedIpAddress(address: string): boolean {
  return isPrivateIpv4(address) || isPrivateIpv6(address);
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (!host) {
    return true;
  }

  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return true;
  }

  if (host.includes(':') && isPrivateIpv6(host)) {
    return true;
  }

  if (parseIpv4(host) && isPrivateIpv4(host)) {
    return true;
  }

  // Single-label hosts usually point at intranet machines.
  return !host.includes('.') && !host.includes(':') && !parseIpv4(host);
}

export function normalizeArticleUrl(raw: unknown): ArticleUrlResult {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, code: 'INVALID_URL' };
  }

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, code: 'INVALID_URL' };
  }

  if (url.username || url.password) {
    return { ok: false, code: 'INVALID_URL' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, code: 'UNSUPPORTED_PROTOCOL' };
  }

  if (isBlockedHostname(url.hostname)) {
    return { ok: false, code: 'BLOCKED_HOST' };
  }

  if (url.port && url.port !== '80' && url.port !== '443') {
    return { ok: false, code: 'INVALID_URL' };
  }

  return { ok: true, url };
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

function codePointToString(value: number, fallback: string): string {
  if (
    !Number.isInteger(value) ||
    value <= 0 ||
    value > 0x10ffff ||
    (value >= 0xd800 && value <= 0xdfff)
  ) {
    return fallback;
  }

  try {
    return String.fromCodePoint(value);
  } catch {
    return fallback;
  }
}

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) =>
      codePointToString(Number.parseInt(hex, 16), match),
    )
    .replace(/&#(\d+);/g, (match, dec: string) =>
      codePointToString(Number.parseInt(dec, 10), match),
    )
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

function stripTags(value: string): string {
  return decodeHtmlEntities(value.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function metaContent(html: string, attribute: 'property' | 'name', key: string): string | null {
  const pattern = new RegExp(
    `<meta[^>]*${attribute}=["']${key}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i',
  );
  const direct = pattern.exec(html);
  if (direct) {
    return decodeHtmlEntities(direct[1]).trim();
  }

  const reversed = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attribute}=["']${key}["'][^>]*>`,
    'i',
  );
  const match = reversed.exec(html);
  return match ? decodeHtmlEntities(match[1]).trim() : null;
}

function extractTitle(html: string): string {
  const ogTitle = metaContent(html, 'property', 'og:title');
  if (ogTitle) {
    return ogTitle;
  }

  const twitterTitle = metaContent(html, 'name', 'twitter:title');
  if (twitterTitle) {
    return twitterTitle;
  }

  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1) {
    return stripTags(h1[1]);
  }

  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return titleTag ? stripTags(titleTag[1]) : '';
}

function toInlineMarkdown(fragment: string): string {
  let value = fragment
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<(strong|b)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<code(?:\s[^>]*)?>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(
      /<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_, href: string, text: string) => `[${text.trim()}](${href.trim()})`,
    );

  value = value.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(value)
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

function htmlFragmentToMarkdown(fragment: string): string {
  let value = fragment
    .replace(/<(script|style|noscript|svg|iframe|form|nav|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(
      /<(div|section|ul|ol|header)[^>]*(?:class|id)=["'][^"']*(?:nav|menu|banner|sidebar|footer|share|cookie|related|newsletter|donate|fundraiser|social|breadcrumb|skip)[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi,
      ' ',
    )
    .replace(/<a[^>]*>\s*(?:skip|jump)[^<]*<\/a>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  value = value
    .replace(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi, (_, text: string) => `\n\n## ${toInlineMarkdown(text)}\n\n`)
    .replace(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_, text: string) => `\n\n## ${toInlineMarkdown(text)}\n\n`)
    .replace(/<h3(?:\s[^>]*)?>([\s\S]*?)<\/h3>/gi, (_, text: string) => `\n\n### ${toInlineMarkdown(text)}\n\n`)
    .replace(/<h[4-6](?:\s[^>]*)?>([\s\S]*?)<\/h[4-6]>/gi, (_, text: string) => `\n\n**${toInlineMarkdown(text)}**\n\n`)
    .replace(/<blockquote(?:\s[^>]*)?>([\s\S]*?)<\/blockquote>/gi, (_, text: string) => {
      const inner = toInlineMarkdown(text)
        .split('\n')
        .filter(Boolean)
        .map((line) => `> ${line}`)
        .join('\n');
      return `\n\n${inner}\n\n`;
    })
    .replace(/<pre(?:\s[^>]*)?>([\s\S]*?)<\/pre>/gi, (_, text: string) => {
      const inner = decodeHtmlEntities(text.replace(/<[^>]+>/g, '')).trim();
      return `\n\n\`\`\`\n${inner}\n\`\`\`\n\n`;
    })
    .replace(/<li(?:\s[^>]*)?>([\s\S]*?)<\/li>/gi, (_, text: string) => `\n- ${toInlineMarkdown(text)}\n`)
    .replace(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi, (_, text: string) => {
      const inline = toInlineMarkdown(text);
      return inline ? `\n\n${inline}\n\n` : ' ';
    })
    .replace(/<hr\s*\/?>/gi, '\n\n---\n\n')
    .replace(/<figure[\s\S]*?<\/figure>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  value = decodeHtmlEntities(value)
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+|\s+$/g, '');

  return value;
}

function pickContentHtml(html: string): string {
  const article = /<article[^>]*>([\s\S]*?)<\/article>/i.exec(html);
  if (article) {
    return article[1];
  }

  const main = /<main[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  if (main) {
    return main[1];
  }

  const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  return body ? body[1] : html;
}

function stripBoilerplateBlocks(markdown: string): string {
  const blocks = markdown.split(/\n{2,}/);

  return blocks
    .filter((block) => {
      const trimmed = block.trim();
      if (!trimmed) {
        return false;
      }

      const plain = trimmed
        .replace(/[#>*`_[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (/^(skip to|jump to|navigation|menu)\b/i.test(plain)) {
        return false;
      }

      // Language pickers and link farms.
      if ((trimmed.match(/\]\(/g) ?? []).length >= 5) {
        return false;
      }

      if (/^(copyright\b|©|this page is licensed\b|all rights reserved\b)/i.test(plain)) {
        return false;
      }

      const isStructured =
        /^#{2,3}\s/.test(trimmed) || /^>/.test(trimmed) || /^[-*]\s/.test(trimmed) || /^```/.test(trimmed);

      return !(
        !isStructured &&
        plain.length < 100 &&
        !/[.!?…:;”"']$/.test(plain)
      );
    })
    .join('\n\n');
}

export interface ExtractedArticle {
  title: string;
  markdown: string;
  excerpt: string;
  wordCount: number;
  estimatedMinutes: number;
}

export function countWords(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`[\]()_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain ? plain.split(' ').length : 0;
}

export function extractArticle(html: string, sourceUrl: string): ExtractedArticle | null {
  const title = extractTitle(html);
  const container = pickContentHtml(html);
  const markdown = stripBoilerplateBlocks(htmlFragmentToMarkdown(container));

  if (!markdown) {
    return null;
  }

  const wordCount = countWords(markdown);
  if (wordCount < 40) {
    return null;
  }

  const excerpt =
    markdown
      .split('\n\n')
      .map((block) => block.replace(/^#+\s*/, '').trim())
      .find((block) => block.length >= 40) ?? '';

  const fallbackHost = (() => {
    try {
      return new URL(sourceUrl).hostname;
    } catch {
      return '';
    }
  })();

  return {
    title: (title || fallbackHost || sourceUrl).slice(0, 200),
    markdown,
    excerpt: excerpt.slice(0, 240),
    wordCount,
    estimatedMinutes: Math.max(1, Math.round(wordCount / 200)),
  };
}
