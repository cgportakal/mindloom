import { describe, expect, it } from 'vitest';
import {
  countWords,
  decodeHtmlEntities,
  extractArticle,
  isPrivateIpv4,
  isPrivateIpv6,
  normalizeArticleUrl,
} from './reader';

describe('normalizeArticleUrl', () => {
  it('accepts public http and https urls', () => {
    const result = normalizeArticleUrl('https://example.com/post?x=1');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.url.hostname).toBe('example.com');
    }
  });

  it('rejects empty and malformed urls', () => {
    expect(normalizeArticleUrl('').ok).toBe(false);
    expect(normalizeArticleUrl('not a url').ok).toBe(false);
    expect(normalizeArticleUrl(42).ok).toBe(false);
  });

  it('rejects unsupported protocols and ports', () => {
    expect(normalizeArticleUrl('ftp://example.com/file')).toEqual({
      ok: false,
      code: 'UNSUPPORTED_PROTOCOL',
    });
    expect(normalizeArticleUrl('https://example.com:8443/post').ok).toBe(false);
  });

  it('blocks private and local hosts', () => {
    for (const url of [
      'http://localhost:3000',
      'http://127.0.0.1/',
      'http://10.0.0.5/',
      'http://192.168.1.1/',
      'http://172.20.0.1/',
      'http://169.254.169.254/latest/meta-data',
      'http://[::1]/',
      'http://router.local/',
      'http://intranet/',
      'http://0x7f000001/',
      'http://2130706433/',
      'http://127.1/',
      'http://192.0.0.5/',
      'http://198.18.0.1/',
      'http://224.0.0.1/',
      'http://240.0.0.1/',
      'http://[::ffff:169.254.169.254]/',
      'http://[::a9fe:a9fe]/',
      'http://[fec0::1]/',
      'http://[ff02::1]/',
      'http://[64:ff9b::7f00:1]/',
    ]) {
      const result = normalizeArticleUrl(url);
      expect(result, url).toEqual({ ok: false, code: 'BLOCKED_HOST' });
    }
  });

  it('rejects credentialed urls', () => {
    expect(normalizeArticleUrl('https://user:pass@example.com/').ok).toBe(false);
  });

  it('allows public ip literals', () => {
    expect(normalizeArticleUrl('http://93.184.216.34/').ok).toBe(true);
  });
});

describe('private ip helpers', () => {
  it('classifies ipv4 ranges', () => {
    expect(isPrivateIpv4('10.1.2.3')).toBe(true);
    expect(isPrivateIpv4('127.0.0.1')).toBe(true);
    expect(isPrivateIpv4('172.31.255.255')).toBe(true);
    expect(isPrivateIpv4('172.32.0.1')).toBe(false);
    expect(isPrivateIpv4('8.8.8.8')).toBe(false);
  });

  it('classifies ipv6 ranges', () => {
    expect(isPrivateIpv6('::1')).toBe(true);
    expect(isPrivateIpv6('fd00::1')).toBe(true);
    expect(isPrivateIpv6('fe80::1')).toBe(true);
    expect(isPrivateIpv6('2001:4860:4860::8888')).toBe(false);
    expect(isPrivateIpv6('::ffff:192.168.1.1')).toBe(true);
  });
});

describe('decodeHtmlEntities', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeHtmlEntities('A &amp; B &lt;tag&gt; &#39;x&#39; &#x263A;')).toBe(
      "A & B <tag> 'x' ☺",
    );
  });

  it('keeps invalid code points unchanged', () => {
    expect(decodeHtmlEntities('&#x110000; &#xD800;')).toBe('&#x110000; &#xD800;');
  });
});

const ARTICLE_HTML = `<!doctype html>
<html>
  <head>
    <title>Fallback title</title>
    <meta property="og:title" content="Okuma testi &amp; makale" />
  </head>
  <body>
    <nav>Menü bağlantıları</nav>
    <article>
      <h1>Okuma testi</h1>
      <p>Bu ilk paragraf <strong>önemli</strong> bir giriş cümlesi içeriyor ve yeterince uzun.</p>
      <h2>İkinci başlık</h2>
      <p>İkinci paragraf <a href="https://example.com/kaynak">bir kaynağa</a> bağlantı veriyor.</p>
      <blockquote>Alıntı satırı burada.</blockquote>
      <ul>
        <li>Birinci madde</li>
        <li>İkinci madde</li>
      </ul>
      <pre><code>const x = 1;</code></pre>
      <p>${'Uzun metin. '.repeat(30)}</p>
    </article>
    <footer>Alt bilgi</footer>
    <script>console.log('tracking')</script>
  </body>
</html>`;

describe('extractArticle', () => {
  it('extracts a readable title and markdown body', () => {
    const article = extractArticle(ARTICLE_HTML, 'https://example.com/post');

    expect(article).not.toBeNull();
    if (!article) {
      return;
    }

    expect(article.title).toBe('Okuma testi & makale');
    expect(article.markdown).toContain('## Okuma testi');
    expect(article.markdown).toContain('**önemli**');
    expect(article.markdown).toContain('[bir kaynağa](https://example.com/kaynak)');
    expect(article.markdown).toContain('> Alıntı satırı');
    expect(article.markdown).toContain('- Birinci madde');
    expect(article.markdown).toContain('```');
    expect(article.markdown).not.toContain('tracking');
    expect(article.markdown).not.toContain('Alt bilgi');
    expect(article.wordCount).toBeGreaterThan(40);
    expect(article.estimatedMinutes).toBeGreaterThanOrEqual(1);
    expect(article.excerpt.length).toBeGreaterThan(20);
  });

  it('returns null for pages without enough text', () => {
    expect(extractArticle('<html><body><p>Kısa.</p></body></html>', 'https://example.com')).toBeNull();
  });

  it('drops navigation and sharing chrome by class name', () => {
    const html = `<html><body><main>
      <div class="cookie-banner">Çerezleri kabul etmek için tıklayın.</div>
      <div class="share-tools">Bu yazıyı paylaş.</div>
      <div class="article-text"><p><strong>Skip to main text</strong></p><p>${'Gerçek makale metni burada yer alıyor. '.repeat(12)}</p></div>
    </main></body></html>`;

    const article = extractArticle(html, 'https://example.com/post');
    expect(article).not.toBeNull();
    if (!article) {
      return;
    }

    expect(article.markdown).toContain('Gerçek makale metni');
    expect(article.markdown).not.toContain('Çerezleri');
    expect(article.markdown).not.toContain('paylaş');
    expect(article.markdown).not.toContain('Skip to');
  });

  it('drops language pickers and copyright footers', () => {
    const html = `<html><body><main>
      <p>${'Makale gövdesi burada devam ediyor. '.repeat(12)}</p>
      <p><a href="https://a.example">Türkçe</a> <a href="https://b.example">English</a> <a href="https://c.example">Deutsch</a> <a href="https://d.example">Français</a> <a href="https://e.example">Español</a> <a href="https://f.example">Italiano</a></p>
      <p>Copyright © 2026 Example Foundation, Inc.</p>
      <p>This page is licensed under a Creative Commons license.</p>
    </main></body></html>`;

    const article = extractArticle(html, 'https://example.com/post');
    expect(article).not.toBeNull();
    if (!article) {
      return;
    }

    expect(article.markdown).toContain('Makale gövdesi');
    expect(article.markdown).not.toContain('Türkçe');
    expect(article.markdown).not.toContain('Copyright');
    expect(article.markdown).not.toContain('licensed');
  });
});

describe('countWords', () => {
  it('ignores markdown punctuation', () => {
    expect(countWords('## Başlık\n\nBu **iki** kelime.')).toBe(4);
  });
});
