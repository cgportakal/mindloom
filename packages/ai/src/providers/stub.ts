import type { NodeType } from '../enrichment-schema';
import type {
  EnrichmentInput,
  EnrichmentProvider,
  ProviderCompletion,
  StructuredPromptInput,
} from '../provider-types';
import {
  detectSocraticCoverage,
  type SocraticCoach,
  type SocraticDimension,
} from '../socratic-schema';
import {
  DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH,
  type DocumentSynthesis,
} from '../synthesis-schema';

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

interface SocraticTemplate {
  question: string;
  suggestions: [string, string, string];
}

const SOCRATIC_TEMPLATES: Record<'tr' | 'en', Record<SocraticDimension, SocraticTemplate>> = {
  tr: {
    problem: {
      question: 'Bu fikrin çözdüğü en acil problem nedir?',
      suggestions: [
        'Müşteriler şu anda bu ihtiyacı zahmetli ve pahalı yolla karşılıyor.',
        'Sorun sık yaşanıyor ama elde hazır bir çözüm yok.',
        'İnsanlar bu konuda zaman kaybediyor ve güvenilir bir alternatif arıyor.',
      ],
    },
    audience: {
      question: 'Birincil hedef müşterin kim ve neden seni seçmeli?',
      suggestions: [
        'Şehirde yaşayan, hızlı ve güvenilir çözüm arayan genç profesyoneller.',
        'Belirli bir mahalledeki yerel sakinler ve küçük işletmeler.',
        'Online kanaldan erişilebilen, fiyat duyarlı yeni kullanıcılar.',
      ],
    },
    location: {
      question: 'Fikrin ilk kez nerede veya hangi kanalda hayata geçecek?',
      suggestions: [
        'Tek bir mahallede küçük bir fiziksel noktada başlayacak.',
        'Önce çevrimiçi kanalda test edilip sonra fiziksel konuma geçilecek.',
        'Şehir merkezinde ortak çalışma alanı veya pop-up noktada denenecek.',
      ],
    },
    solution: {
      question: 'Ürün veya hizmet tam olarak nasıl çalışacak?',
      suggestions: [
        'Basit bir akışla kullanıcıyı üç adımda sonuca ulaştıracak.',
        'Hizmeti abonelik veya randevu usulüyle sade bir operasyonla sunacak.',
        'Var olan bir aracı daha hızlı ve ucuz hale getiren bir yöntem kullanacak.',
      ],
    },
    team: {
      question: 'Bu işi kiminle ve hangi rollerle yürüteceksin?',
      suggestions: [
        'Tek başıma başlayıp ilk gelirle kritik uzmanı dışarıdan destek alacağım.',
        'Bir ortakla birlikte operasyon ve satışı paylaşacağız.',
        'Küçük bir ekip kurup her rol için net bir sorumluluk tanımlayacağız.',
      ],
    },
    capital: {
      question: 'Başlangıç sermayesi ve aylık gider tavanın ne olacak?',
      suggestions: [
        'Küçük bir başlangıç bütçesiyle minimum giderle deneme yapacağım.',
        'İlk üç ay için orta ölçekli bir sermaye ve net bir gider tavanı ayırdım.',
        'Kademeli yatırım yapıp istirdikçe bütçeyi büyüteceğim.',
      ],
    },
    revenue: {
      question: 'Gelir modelin ne olacak; müşteri neyin için ödeme yapacak?',
      suggestions: [
        'Adet başına satış veya hizmet bedeliyle gelir elde edeceğim.',
        'Aylık abonelikle düzenli ödeme alacağım.',
        'Temel hizmeti ücretsiz sunup ek özellikleri ücretlendireceğim.',
      ],
    },
    timing: {
      question: 'Neden şimdi ve benzerlerinden farkın ne olacak?',
      suggestions: [
        'Bölgede artan talep var ama mevcut seçenekler bu ihtiyacı karşılamıyor.',
        'Teknoloji ve maliyetler artık bu fikri uygulanabilir hale getirdi.',
        'Müşteri deneyiminde belirgin bir farkla ilk 100 kişiyi hızla kazanacağım.',
      ],
    },
  },
  en: {
    problem: {
      question: 'What is the most urgent problem this idea solves?',
      suggestions: [
        'Customers solve this need today in a slow and expensive way.',
        'The problem happens often but there is no reliable ready solution.',
        'People lose time on this and are looking for a trusted alternative.',
      ],
    },
    audience: {
      question: 'Who is your primary customer and why should they choose you?',
      suggestions: [
        'Young urban professionals who want a fast and reliable solution.',
        'Local residents and small businesses in one specific neighborhood.',
        'Price-sensitive online users who can be reached through digital channels.',
      ],
    },
    location: {
      question: 'Where or through which channel will the first version launch?',
      suggestions: [
        'Start with a small physical spot in one neighborhood.',
        'Test online first and move to a physical location after validation.',
        'Try a pop-up or shared space in the city center.',
      ],
    },
    solution: {
      question: 'How exactly will the product or service work?',
      suggestions: [
        'A simple flow that gets the user to the result in three steps.',
        'Offer the service through a subscription or booking model with lean operations.',
        'Use a method that makes an existing process faster and cheaper.',
      ],
    },
    team: {
      question: 'Who will run this with you and what roles will they own?',
      suggestions: [
        'Start solo and hire the key expert after the first revenue.',
        'Run operations and sales together with one co-founder.',
        'Build a small team with clear ownership for each role.',
      ],
    },
    capital: {
      question: 'What are your starting capital and monthly cost ceiling?',
      suggestions: [
        'Run a lean pilot with a small starting budget.',
        'Reserve a medium budget for the first three months with a clear cost cap.',
        'Invest in stages and grow the budget as revenue comes in.',
      ],
    },
    revenue: {
      question: 'What is your revenue model and what will customers pay for?',
      suggestions: [
        'Charge per sale or per service.',
        'Offer a monthly subscription for recurring revenue.',
        'Keep the core free and charge for premium features.',
      ],
    },
    timing: {
      question: 'Why now, and what makes this meaningfully different?',
      suggestions: [
        'Local demand is rising while current options do not meet the need.',
        'Technology and costs now make this idea feasible.',
        'A clear customer-experience edge can win the first 100 users.',
      ],
    },
  },
};

function buildStubCoach(input: StructuredPromptInput): SocraticCoach {
  const content = input.socratic?.content ?? input.user;
  const answers = input.socratic?.history.map((item) => item.answer) ?? [];
  const coverage = detectSocraticCoverage(content, answers);

  if (coverage.missing.length === 0) {
    return {
      completenessScore: 100,
      missingDimensions: [],
      focusDimension: null,
      nextQuestion: null,
      suggestions: [],
      isComplete: true,
    };
  }

  const focusDimension = coverage.missing[0];
  const template = SOCRATIC_TEMPLATES[input.locale][focusDimension];

  return {
    completenessScore: coverage.completenessScore,
    missingDimensions: coverage.missing,
    focusDimension,
    nextQuestion: template.question,
    suggestions: [...template.suggestions],
    isComplete: false,
  };
}

function buildStubSynthesis(input: StructuredPromptInput): DocumentSynthesis {
  const current = (input.synthesis?.currentContent ?? '').trimEnd();
  const timeline = (input.synthesis?.timelineText ?? '').trim();
  const heading = input.locale === 'tr' ? '## Yeni Eklemeler' : '## New Additions';

  let synthesizedContent: string;
  if (!timeline) {
    synthesizedContent =
      current || (input.locale === 'tr' ? 'Güncellenmiş doküman.' : 'Updated document.');
  } else if (!current) {
    synthesizedContent = timeline;
  } else if (current.includes(timeline)) {
    synthesizedContent = current;
  } else {
    synthesizedContent = `${current}\n\n${heading}\n\n${timeline}`;
  }

  if (synthesizedContent.length > DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH) {
    synthesizedContent = synthesizedContent
      .slice(0, DOCUMENT_SYNTHESIS_MAX_CONTENT_LENGTH)
      .trimEnd();
  }
  if (!synthesizedContent) {
    synthesizedContent =
      input.locale === 'tr' ? 'Güncellenmiş doküman.' : 'Updated document.';
  }

  const changeSummary =
    input.locale === 'tr'
      ? 'Yeni timeline kayıtları ana dokümana sentezlendi.'
      : 'New timeline entries were synthesized into the main document.';

  return { synthesizedContent, changeSummary };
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
    async completeStructured(input: StructuredPromptInput): Promise<ProviderCompletion> {
      const raw =
        input.kind === 'document_synthesis'
          ? buildStubSynthesis(input)
          : buildStubCoach(input);
      const promptTokens = estimateTokens(`${input.system}\n${input.user}`);
      const completionText =
        input.kind === 'document_synthesis'
          ? `${(raw as DocumentSynthesis).changeSummary}\n${(raw as DocumentSynthesis).synthesizedContent}`
          : [
              (raw as SocraticCoach).nextQuestion ?? '',
              (raw as SocraticCoach).missingDimensions.join(' '),
              (raw as SocraticCoach).suggestions.join(' '),
            ].join('\n');
      const completionTokens = estimateTokens(completionText);

      return {
        raw,
        usage: { promptTokens, completionTokens },
      };
    },
  };
}
