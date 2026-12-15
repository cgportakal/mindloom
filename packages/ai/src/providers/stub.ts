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
import type {
  MarketPlaceEvidence,
  MarketResearchReport,
} from '../market-research-schema';
import type { AdvisoryBoardReport } from '../advisory-board-schema';
import type { ActionPlan } from '../action-plan-schema';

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

function buildStubMarketResearch(input: StructuredPromptInput): MarketResearchReport {
  const isTr = input.locale === 'tr';
  const context = input.marketResearch;
  const location = context?.locationQuery?.trim() || (isTr ? 'hedef bölge' : 'target location');
  const category = context?.businessCategory?.trim() || (isTr ? 'iş fikri' : 'business idea');
  const rawCurrency = context?.currencyCode?.trim().toUpperCase() ?? '';
  const currency = rawCurrency.length === 3 ? rawCurrency : isTr ? 'TRY' : 'USD';
  const places = context?.places ?? [];
  const webEvidence = context?.webEvidence ?? [];

  const fallbackPlaces: MarketPlaceEvidence[] = isTr
    ? [
        {
          name: `${category} — Örnek İşletme 1`,
          address: `${location} merkez`,
          rating: 4.2,
          reviewCount: 86,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: category,
          reviews: [
            {
              text: 'Fiyatlar yüksek, yoğun saatlerde bekleme süresi uzun.',
              rating: 3,
            },
          ],
        },
        {
          name: `${category} — Örnek İşletme 2`,
          address: `${location} merkez`,
          rating: 4.5,
          reviewCount: 142,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: category,
          reviews: [
            {
              text: 'Hizmet güzel ancak paket veya hızlı çözüm seçenekleri sınırlı.',
              rating: 4,
            },
          ],
        },
      ]
    : [
        {
          name: `${category} — Sample Business 1`,
          address: `${location} center`,
          rating: 4.2,
          reviewCount: 86,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: category,
          reviews: [
            {
              text: 'Prices are high and waits are long during peak hours.',
              rating: 3,
            },
          ],
        },
        {
          name: `${category} — Sample Business 2`,
          address: `${location} center`,
          rating: 4.5,
          reviewCount: 142,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: category,
          reviews: [
            {
              text: 'Good service, but fast and flexible options are limited.',
              rating: 4,
            },
          ],
        },
      ];

  const sourcePlaces = places.length > 0 ? places : fallbackPlaces;
  const competitors = sourcePlaces.slice(0, 6).map((place) => ({
    name: place.name,
    rating: place.rating,
    reviewCount: place.reviewCount,
    priceLevel: place.priceLevel,
    note:
      place.reviews[0]?.text.trim().slice(0, 300) ??
      (isTr ? 'Yerel rakip gözlemi.' : 'Local competitor observation.'),
  }));

  const density =
    places.length <= 1 ? 'low' : places.length <= 3 ? 'medium' : 'saturated';
  const competitionScore = density === 'low' ? 3 : density === 'medium' ? 6 : 9;
  const densityLabel = isTr
    ? density === 'low'
      ? 'düşük'
      : density === 'medium'
        ? 'orta'
        : 'doygun'
    : density;

  const trAmounts = currency === 'TRY' ? [150_000, 500_000] : [5_000, 15_000];
  const [minAmount, maxAmount] = trAmounts;
  const capitalItems = isTr
    ? [
        {
          category: 'Mekân ve kurulum',
          range: `${Math.round(minAmount * 0.35)}-${Math.round(maxAmount * 0.4)} ${currency}`,
          note: 'Kira depozitosu, tadilat ve temel kurulum.',
        },
        {
          category: 'Ekipman ve ilk stok',
          range: `${Math.round(minAmount * 0.25)}-${Math.round(maxAmount * 0.3)} ${currency}`,
          note: 'Faaliyet için gerekli ekipman ve başlangıç stoğu.',
        },
        {
          category: 'Pazarlama ve yasal giderler',
          range: `${Math.round(minAmount * 0.1)}-${Math.round(maxAmount * 0.15)} ${currency}`,
          note: 'Lisans, izin ve ilk müşteri kazanımı.',
        },
      ]
    : [
        {
          category: 'Premises and setup',
          range: `${Math.round(minAmount * 0.35)}-${Math.round(maxAmount * 0.4)} ${currency}`,
          note: 'Deposit, fit-out and basic setup.',
        },
        {
          category: 'Equipment and initial stock',
          range: `${Math.round(minAmount * 0.25)}-${Math.round(maxAmount * 0.3)} ${currency}`,
          note: 'Core equipment and opening inventory.',
        },
        {
          category: 'Marketing and legal costs',
          range: `${Math.round(minAmount * 0.1)}-${Math.round(maxAmount * 0.15)} ${currency}`,
          note: 'Licensing, permits and first customer acquisition.',
        },
      ];

  const citations: Array<{ title: string; url: string }> = [];
  const seenUrls = new Set<string>();
  for (const item of webEvidence) {
    try {
      const url = new URL(item.url.trim());
      if ((url.protocol === 'http:' || url.protocol === 'https:') && !seenUrls.has(url.href)) {
        seenUrls.add(url.href);
        citations.push({
          title: item.title.trim().slice(0, 300) || url.href,
          url: url.href,
        });
      }
    } catch {
      // Skip malformed evidence URLs.
    }
    if (citations.length >= 5) break;
  }
  if (citations.length === 0) {
    const slug = encodeURIComponent(
      `${location}-${category}`.toLocaleLowerCase('tr-TR').slice(0, 60),
    );
    citations.push(
      {
        title: isTr
          ? `Demo kaynak: ${category} pazar notları (stub)`
          : `Demo source: ${category} market notes (stub)`,
        url: `https://example.com/mindloom-stub/${slug}-trends`,
      },
      {
        title: isTr
          ? `Demo kaynak: ${location} yerel pazar görünümü (stub)`
          : `Demo source: ${location} local market outlook (stub)`,
        url: `https://example.com/mindloom-stub/${slug}-local`,
      },
    );
  }

  return {
    executiveVerdict: {
      summary: isTr
        ? `${location} bölgesinde ${category} alanı ${sourcePlaces.length} işletme sinyaliyle incelendi; rekabet yoğunluğu ${densityLabel} görünüyor. Farklılaşma için müşteri yorumlarındaki fiyat ve hız beklentilerine odaklanmak gerekiyor.`
        : `${location} shows ${sourcePlaces.length} local business signals for ${category}; competition density looks ${densityLabel}. Differentiation should focus on price transparency and speed expectations seen in reviews.`,
      competitionScore,
    },
    localCompetitionSummary: {
      density,
      competitors,
      opportunityGaps: isTr
        ? [
            'Şeffaf fiyatlandırma ve net paketlerle yorumlardaki fiyat beklentisine yanıt vermek.',
            'Yoğun saatlerde bekleme süresini azaltan hızlı ve öngörülebilir bir deneyim sunmak.',
            'Bölgede yeterince karşılanmayan bir ihtiyaç için uzmanlaşmış konumlandırma yapmak.',
          ]
        : [
            'Respond to price expectations in reviews with transparent pricing and clear packages.',
            'Offer a fast, predictable experience that reduces peak-hour waiting.',
            'Build a focused positioning around an underserved local need.',
          ],
      demandTrends: isTr
        ? [
            `${location} bölgesinde ${category} talebi yerel yoğunluk ve tekrar eden müşteri ihtiyaçlarıyla şekilleniyor.`,
            'Müşteriler hızlı erişim, şeffaf fiyat ve güvenilir kaliteyi birlikte bekliyor.',
            'Dijital görünürlük ve paket/hızlı çözüm seçenekleri tercih edilme oranını artırabilir.',
          ]
        : [
            `Demand for ${category} in ${location} is shaped by local density and recurring customer needs.`,
            'Customers expect fast access, transparent pricing and reliable quality together.',
            'Digital visibility and packaged/fast options can improve preference.',
          ],
    },
    estimatedCapitalBreakdown: {
      minAmount,
      maxAmount,
      currency,
      items: capitalItems,
    },
    regulatoryAndOperationalNotes: isTr
      ? [
          'Faaliyet izinleri, işletme ruhsatı ve sektöre özel belgeler bölgeye göre değişebilir; başlamadan önce yerel yönetimden teyit alın.',
          'Tedarikçi, kira ve personel maliyetlerini sözleşmeyle sabitleyip nakit akışı için en az 3 aylık tampon bütçe ayırın.',
        ]
      : [
          'Permits, business licences and sector-specific documents vary by location; confirm them with local authorities before launch.',
          'Lock supplier, rent and staffing assumptions with contracts and keep at least a 3-month cash buffer.',
        ],
    citations,
  };
}

function buildStubAdvisoryBoard(input: StructuredPromptInput): AdvisoryBoardReport {
  const isTr = input.locale === 'tr';
  const context = input.advisoryBoard;
  const title = context?.title?.trim().slice(0, 120) || (isTr ? 'Bu fikir' : 'This idea');
  const currency = context?.currencyCode?.trim().toUpperCase().slice(0, 3) || (isTr ? 'TRY' : 'USD');
  const hasResearch = Boolean(context?.researchContext?.trim());

  return {
    executiveSummary: isTr
      ? `${title} için danışma kurulu dört açıdan inceledi: finansal varsayımlar netleşmeli, ilk 100 müşteri kanalı somutlaşmalı ve en güçlü kırılganlıklar için pivot seçenekleri hazır tutulmalı.${hasResearch ? ' Pazar araştırması bağlamı değerlendirmeye dahil edildi.' : ''}`
      : `The advisory board reviewed ${title} from four angles: financial assumptions must be explicit, the first-100-customer channel must be concrete, and pivot options should be ready for the most fragile risks.${hasResearch ? ' Market research context was included in the review.' : ''}`,
    personaReviews: [
      {
        persona: 'finance',
        headline: isTr
          ? 'Başabaş noktası ve nakit tamponu yazılı olmalı'
          : 'Break-even and cash buffer must be explicit',
        assessment: isTr
          ? `Başlangıç maliyetleri ${currency} cinsinden kalemlere ayrılmalı; sabit giderlerin kaç aylık nakit tamponuyla karşılanacağı ve başabaş için gereken aylık gelir net tanımlanmalı.`
          : `Starting costs should be itemized in ${currency}; the monthly fixed costs, cash buffer months and the monthly revenue needed for break-even must be explicit.`,
        keyQuestions: isTr
          ? ['Aylık sabit gider tavanı nedir?', 'Başabaşa kaç ayda ulaşılması bekleniyor?']
          : ['What is the monthly fixed-cost ceiling?', 'How many months to break-even are expected?'],
        recommendations: isTr
          ? ['En az 3 aylık nakit tamponu ayır.', 'Kritik maliyetleri sözleşmeyle sabitle.']
          : ['Reserve at least a 3-month cash buffer.', 'Lock critical costs with contracts.'],
      },
      {
        persona: 'marketing',
        headline: isTr
          ? 'İlk 100 müşteri tek bir kanaldan gelmeli'
          : 'First 100 customers should come from one channel',
        assessment: isTr
          ? 'Konumlandırma tek cümleyle anlatılmalı ve ilk müşteri kazanımı için en olası tek kanal seçilip ölçülmeli.'
          : 'Positioning should fit in one sentence, and one most likely acquisition channel should be chosen and measured for the first customers.',
        keyQuestions: isTr
          ? ['İlk 100 müşteri tam olarak nereden gelecek?', 'Ağızdan ağıza yayılımı tetikleyen şey ne?']
          : ['Where exactly will the first 100 customers come from?', 'What triggers word-of-mouth?'],
        recommendations: isTr
          ? ['Tek kanalda 2 haftalık küçük bir kampanya testi yap.', 'Teklifi tek bir net faydaya indir.']
          : ['Run a 2-week small campaign test in one channel.', 'Reduce the offer to one clear benefit.'],
      },
      {
        persona: 'devil_advocate',
        headline: isTr
          ? 'Talep zayıfsa veya maliyetler kaçarsa model hızla sıkışır'
          : 'Weak demand or cost creep can squeeze the model quickly',
        assessment: isTr
          ? 'En olası başarısızlık nedenleri: yeterli talep olmaması, müşteri edinme maliyetinin geliri aşması ve operasyonel maliyetlerin kontrolden çıkması. Her biri için erken uyarı sinyali tanımlanmalı.'
          : 'The most likely failure modes are insufficient demand, acquisition cost exceeding revenue, and operational costs drifting out of control. Early warning signals should be defined for each.',
        keyQuestions: isTr
          ? ['Hangi sinyal gelirse 4 hafta içinde pivot edilmeli?', 'Bu iş 12 ay sonra kapanırsa en olası sebep ne olur?']
          : ['Which signal should trigger a pivot within 4 weeks?', 'If this closes in 12 months, what is the most likely reason?'],
        recommendations: isTr
          ? ['Öldürme kriterini baştan yaz.', 'Haftalık tek bir birim ekonomi metriği izle.']
          : ['Define kill criteria upfront.', 'Track one unit-economics metric weekly.'],
      },
      {
        persona: 'customer',
        headline: isTr
          ? 'Müşteri neden alışkanlığını bırakıp sana gelsin?'
          : 'Why would a customer break their habit for you?',
        assessment: isTr
          ? 'Müşteri için değişim maliyeti düşük, güven ve hız yüksek olmalı. İlk deneyimde yaşanacak en küçük sürtünme kaybı büyütür.'
          : 'Switching cost should be low while trust and speed are high. The smallest friction in the first experience will amplify churn.',
        keyQuestions: isTr
          ? ['Müşteri bugün bu ihtiyacı nasıl karşılıyor?', 'İlk deneyimde onu en çok ne ikna eder?']
          : ['How does the customer solve this today?', 'What convinces them most in the first experience?'],
        recommendations: isTr
          ? ['İlk deneyimi tek adımda tamamlanacak kadar sadeleştir.', 'Gerçek 5 müşteriyle görüşüp itirazları not et.']
          : ['Simplify the first experience to a single step.', 'Interview 5 real customers and record objections.'],
      },
    ],
    swot: {
      strengths: isTr
        ? ['Odaklı ve anlaşılır bir fikir tanımı', 'Hızlı deneme yapılabilecek yalın kapsam']
        : ['Focused and clear idea definition', 'Lean scope that allows fast experiments'],
      weaknesses: isTr
        ? ['Finansal varsayımların henüz sayısallaşmaması', 'İlk müşteri kanalının netleşmemesi']
        : ['Financial assumptions are not yet quantified', 'First customer channel is not clear'],
      opportunities: isTr
        ? ['Bölgede yeterince karşılanmayan bir ihtiyaca odaklanmak', 'Dijital görünürlükle ilk müşterilere hızlı ulaşmak']
        : ['Focus on an underserved local need', 'Reach first customers quickly through digital visibility'],
      threats: isTr
        ? ['Benzer işletmelerin hızlı kopyalaması', 'Kira ve tedarik maliyetlerindeki artış']
        : ['Fast copying by similar businesses', 'Rising rent and supply costs'],
    },
    leanCanvas: {
      problem: isTr
        ? 'Hedef müşterinin mevcut çözümü yavaş, pahalı veya güvenilir değil.'
        : 'The target customer’s current alternative is slow, expensive or unreliable.',
      customerSegments: isTr
        ? 'Bölgedeki ilk benimseyici müşteri grubu.'
        : 'Early adopter customer segment in the target location.',
      uniqueValueProposition: isTr
        ? 'Tek adımda hızlı, şeffaf ve güvenilir sonuç.'
        : 'Fast, transparent and reliable outcome in one step.',
      solution: isTr
        ? 'Sadeleştirilmiş hizmet akışı ve net paketler.'
        : 'Simplified service flow and clear packages.',
      channels: isTr
        ? 'Yerel ağızdan ağıza + tek dijital kanal.'
        : 'Local word-of-mouth + one digital channel.',
      revenueStreams: isTr
        ? `Satış başına gelir ve/veya aylık abonelik (${currency}).`
        : `Per-sale revenue and/or monthly subscription (${currency}).`,
      costStructure: isTr
        ? 'Mekân/kira, tedarik, ekip ve müşteri kazanımı.'
        : 'Premises/rent, supply, team and customer acquisition.',
      keyMetrics: isTr
        ? 'İlk 100 müşteri, tekrar alma oranı, müşteri edinme maliyeti.'
        : 'First 100 customers, repeat rate, customer acquisition cost.',
      unfairAdvantage: isTr
        ? 'Henüz yok; yerel uzmanlaşma ve müşteri ilişkisiyle inşa edilmeli.'
        : 'Not yet; build it through local specialization and customer relationships.',
    },
    riskPivots: isTr
      ? [
          {
            risk: 'Yeterli talep oluşmaması',
            mitigation: '4 haftalık ön talep testi ve gerçek müşteri görüşmeleri yap.',
            pivot: 'Fiziksel nokta yerine önce çevrimiçi veya pop-up pilotla başla.',
          },
          {
            risk: 'Müşteri edinme maliyetinin geliri aşması',
            mitigation: 'Tek kanalda küçük bütçeli kampanya testi ve düzenli CAC ölçümü yap.',
            pivot: 'B2B işletmelere toplu hizmet veya abonelik modeline geç.',
          },
          {
            risk: 'Operasyon ve sabit maliyetlerin sürpriz büyümesi',
            mitigation: 'Kira, tedarik ve personel varsayımlarını sözleşmeyle sabitle.',
            pivot: 'Kapsamı daraltıp yalnızca en kârlı tek ürün/hizmete odaklan.',
          },
        ]
      : [
          {
            risk: 'Insufficient demand',
            mitigation: 'Run a 4-week pre-demand test and real customer interviews.',
            pivot: 'Start with an online or pop-up pilot instead of a physical location.',
          },
          {
            risk: 'Customer acquisition cost exceeds revenue',
            mitigation: 'Test one channel with a small budget and measure CAC regularly.',
            pivot: 'Move to a B2B bulk service or subscription model.',
          },
          {
            risk: 'Operational and fixed costs grow unexpectedly',
            mitigation: 'Lock rent, supply and staffing assumptions with contracts.',
            pivot: 'Narrow scope to the single most profitable product or service.',
          },
        ],
  };
}

function buildStubActionPlan(input: StructuredPromptInput): ActionPlan {
  const isTr = input.locale === 'tr';
  const context = input.actionPlan;
  const title = context?.title?.trim().slice(0, 120) || (isTr ? 'Bu fikir' : 'This idea');
  const rawCurrency = context?.currencyCode?.trim().toUpperCase() ?? '';
  const currency = rawCurrency.length === 3 ? rawCurrency : isTr ? 'TRY' : 'USD';
  const large = currency === 'TRY' ? [150_000, 250_000, 100_000] : [10_000, 15_000, 5_000];

  const validationTasks = isTr
    ? [
        { day: 1, title: 'Problem ve hedef müşteri görüşmeleri', description: 'En az 5 hedef müşteriyle problemin sıklığını ve mevcut çözümünü sor.', priority: 1, estimatedCostAmount: 0 },
        { day: 2, title: 'Değer önerisi taslağı', description: 'Tek cümlelik değer önerisini görüşme notlarına göre netleştir.', priority: 1, estimatedCostAmount: null },
        { day: 3, title: 'MVP kapsamını kilitle', description: 'Çekirdek özellikleri ve kapsam dışı maddeleri yazılı hale getir.', priority: 1, estimatedCostAmount: null },
        { day: 4, title: 'Elle yapılan pilot', description: 'Tek bir müşteriye manuel pilot sunup sonucu ölç.', priority: 2, estimatedCostAmount: Math.round(large[0] * 0.05) },
        { day: 5, title: 'Fiyat ve ödeme testi', description: '3 fiyat seviyesini görüşmelerde test et ve ödeme isteğini gözle.', priority: 2, estimatedCostAmount: 0 },
        { day: 6, title: 'Talep kanalı denemesi', description: 'Tek kanalda küçük bir tanıtım denemesi başlat ve dönüşümü ölç.', priority: 2, estimatedCostAmount: Math.round(large[2] * 0.2) },
        { day: 7, title: 'Doğrulama kararı ve sonraki adım', description: 'Toplanan kanıtlara göre devam, düzelt veya pivot kararını yaz.', priority: 1, estimatedCostAmount: null },
      ]
    : [
        { day: 1, title: 'Problem and customer interviews', description: 'Ask at least 5 target customers about the frequency of the problem and current alternatives.', priority: 1, estimatedCostAmount: 0 },
        { day: 2, title: 'Draft value proposition', description: 'Refine a one-sentence value proposition using interview notes.', priority: 1, estimatedCostAmount: null },
        { day: 3, title: 'Lock MVP scope', description: 'Document must-have features and explicitly out-of-scope items.', priority: 1, estimatedCostAmount: null },
        { day: 4, title: 'Manual pilot', description: 'Deliver a manual pilot to one customer and measure the result.', priority: 2, estimatedCostAmount: Math.round(large[0] * 0.05) },
        { day: 5, title: 'Pricing and willingness-to-pay test', description: 'Test 3 price points in interviews and observe willingness to pay.', priority: 2, estimatedCostAmount: 0 },
        { day: 6, title: 'Demand channel test', description: 'Run a small promotion in one channel and measure conversion.', priority: 2, estimatedCostAmount: Math.round(large[2] * 0.2) },
        { day: 7, title: 'Validation decision and next step', description: 'Decide go, adjust or pivot based on collected evidence.', priority: 1, estimatedCostAmount: null },
      ];

  return {
    summary: isTr
      ? `${title} fikri için 7 günlük doğrulama planı: önce gerçek müşteri problemi, fiyat ve tek kanal talebi test edilir; MVP kapsamı dar tutulur.`
      : `Seven-day validation plan for ${title}: first test the real customer problem, pricing and demand in one channel while keeping MVP scope narrow.`,
    currency,
    mvpScope: {
      valueProposition: isTr
        ? 'Hedef müşterinin sorununu tek adımda hızlı ve şeffaf biçimde çözmek.'
        : 'Solve the target customer problem in one fast and transparent step.',
      targetCustomer: isTr
        ? 'Sorunu sık yaşayan ve mevcut çözümden memnun olmayan ilk benimseyici müşteriler.'
        : 'Early adopters who face the problem often and are unhappy with current alternatives.',
      coreFeatures: isTr
        ? ['Tek adımda temel hizmet akışı', 'Şeffaf fiyat ve paket bilgisi', 'Talep toplama ve geri bildirim formu']
        : ['Single-step core service flow', 'Transparent price and package information', 'Demand capture and feedback form'],
      outOfScope: isTr
        ? ['Otomasyon ve gelişmiş entegrasyonlar', 'İkinci kanal ve ikinci şehir', 'Geniş özellik seti']
        : ['Automation and advanced integrations', 'Second channel and second city', 'Broad feature set'],
    },
    validationTasks,
    milestones: isTr
      ? [
          { title: 'Problem doğrulandı', successCriteria: 'En az 10 görüşmeden 6’sı problemi önemli buluyor.', targetDay: 7 },
          { title: 'İlk ödeme sinyali', successCriteria: 'En az 2 müşteri pilot veya ön ödeme için evet diyor.', targetDay: 30 },
          { title: 'Tekrarlanabilir kanal', successCriteria: 'Tek kanalda ölçülebilir müşteri kazanımı ve dönüşüm oranı elde edildi.', targetDay: 60 },
        ]
      : [
          { title: 'Problem validated', successCriteria: 'At least 6 of 10 interviews rate the problem as important.', targetDay: 7 },
          { title: 'First payment signal', successCriteria: 'At least 2 customers say yes to a pilot or prepayment.', targetDay: 30 },
          { title: 'Repeatable channel', successCriteria: 'Measurable acquisition and conversion are achieved in one channel.', targetDay: 60 },
        ],
    budgetItems: isTr
      ? [
          { category: 'Pilot ve kurulum', amount: large[0], note: 'MVP pilotu için temel kurulum ve malzeme.' },
          { category: 'Pazarlama ve müşteri kazanımı', amount: large[1], note: 'İlk kanal denemeleri ve içerik üretimi.' },
          { category: 'Operasyon ve yedek bütçe', amount: large[2], note: 'Sözleşme, izin ve beklenmeyen giderler.' },
        ]
      : [
          { category: 'Pilot and setup', amount: large[0], note: 'Basic setup and materials for the MVP pilot.' },
          { category: 'Marketing and acquisition', amount: large[1], note: 'First channel experiments and content.' },
          { category: 'Operations and contingency', amount: large[2], note: 'Contracts, permits and unexpected costs.' },
        ],
  };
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
          : input.kind === 'market_research'
            ? buildStubMarketResearch(input)
            : input.kind === 'advisory_board'
              ? buildStubAdvisoryBoard(input)
              : input.kind === 'action_plan'
                ? buildStubActionPlan(input)
                : buildStubCoach(input);
      const promptTokens = estimateTokens(`${input.system}\n${input.user}`);
      const completionText =
        input.kind === 'document_synthesis'
          ? `${(raw as DocumentSynthesis).changeSummary}\n${(raw as DocumentSynthesis).synthesizedContent}`
          : input.kind === 'market_research' ||
              input.kind === 'advisory_board' ||
              input.kind === 'action_plan'
            ? JSON.stringify(raw)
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
