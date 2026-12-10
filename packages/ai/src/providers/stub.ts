import type { NodeType } from '../enrichment-schema';
import type { EnrichmentInput, EnrichmentProvider, ProviderCompletion } from '../provider-types';

const TR_STOPWORDS = new Set([
  'bir',
  'bu',
  'şu',
  'için',
  'ile',
  'ama',
  'çok',
  'daha',
  'gibi',
  'olarak',
  'olan',
  've',
  'veya',
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
]);

const QUESTION_SETS: Record<NodeType, Record<'tr' | 'en', string[]>> = {
  business_idea: {
    tr: [
      'Hedef başlangıç sermayesi ve aylık gider tavanın nedir?',
      'Birincil hedef müşterin kim ve neden seni seçsin?',
      'Bu işi benzerlerinden ayıracak tek şey ne?',
    ],
    en: [
      'What is your starting capital and monthly cost ceiling?',
      'Who is the primary customer and why would they choose you?',
      'What is the single thing that differentiates this business?',
    ],
  },
  app_idea: {
    tr: [
      'Çözdüğün en acı verici problem nedir?',
      'İlk sürümde (MVP) hangi tek işi mükemmel yapacak?',
      'Kullanıcı bunun için ödeme yapar mı, neden?',
    ],
    en: [
      'What is the most painful problem you are solving?',
      'Which single job will the MVP do exceptionally well?',
      'Would users pay for this, and why?',
    ],
  },
  media_item: { tr: [], en: [] },
  person_note: { tr: [], en: [] },
  quick_thought: { tr: [], en: [] },
};

const TYPE_PATTERNS: Array<{ type: NodeType; pattern: RegExp }> = [
  {
    type: 'app_idea',
    pattern: /(uygulama|yazılım|mobil|platform|software|application|mobile|app\b)/iu,
  },
  {
    type: 'media_item',
    pattern: /(film|dizi|kitap|podcast|makale|belgesel|movie|book|series|article|documentary)/iu,
  },
  {
    type: 'business_idea',
    pattern: /(dükkan|dükkân|mağaza|kafe|restoran|işletme|şirket|business|shop|store|cafe|restaurant|company)/iu,
  },
  {
    type: 'person_note',
    pattern: /(konuştum|tanıştım|görüştüm|kişi|insan|met with|spoke with|person|colleague)/iu,
  },
];

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function classify(text: string): NodeType {
  for (const entry of TYPE_PATTERNS) {
    if (entry.pattern.test(text)) {
      return entry.type;
    }
  }
  return 'quick_thought';
}

function buildTitle(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const cleaned = firstLine.replace(/^[#>*\-\s]+/, '').trim();
  const candidate = cleaned || normalize(text);
  return candidate.slice(0, 80).trim() || 'Untitled capture';
}

function buildSummary(text: string): string {
  const normalized = normalize(text);
  if (normalized.length <= 240) {
    return normalized;
  }
  return `${normalized.slice(0, 239).trimEnd()}…`;
}

function buildTags(text: string, locale: 'tr' | 'en'): string[] {
  const words = text
    .toLocaleLowerCase(locale === 'tr' ? 'tr-TR' : 'en-US')
    .split(/[^\p{L}\p{N}]+/u)
    .map((word) => word.trim())
    .filter((word) => word.length >= 4 && !TR_STOPWORDS.has(word));

  return [...new Set(words)].slice(0, 5);
}

function estimateTokens(value: string): number {
  return Math.max(1, Math.ceil(value.length / 4));
}

export function createStubProvider(): EnrichmentProvider {
  return {
    id: 'stub',
    model: 'stub-deterministic',
    billingSource: 'platform_credit',
    async complete(input: EnrichmentInput): Promise<ProviderCompletion> {
      const text = normalize(input.text);
      const nodeType = classify(text);
      const title = buildTitle(input.text);
      const summary = buildSummary(input.text);
      const tags = buildTags(input.text, input.locale);
      const questions = QUESTION_SETS[nodeType][input.locale];

      const raw = { title, summary, nodeType, tags, questions };
      const promptTokens = estimateTokens(`${input.text}\n${input.existingTitle ?? ''}`);
      const completionTokens = estimateTokens(
        [title, summary, tags.join(' '), questions.join(' ')].join('\n'),
      );

      return {
        raw,
        usage: { promptTokens, completionTokens },
      };
    },
  };
}
