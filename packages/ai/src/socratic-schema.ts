import { z } from 'zod';

export const SOCRATIC_DIMENSIONS = [
  'problem',
  'audience',
  'location',
  'solution',
  'team',
  'capital',
  'revenue',
  'timing',
] as const;

export type SocraticDimension = (typeof SOCRATIC_DIMENSIONS)[number];

export interface SocraticHistoryItem {
  question: string;
  answer: string;
}

export function isSocraticDimension(value: unknown): value is SocraticDimension {
  return (
    typeof value === 'string' &&
    (SOCRATIC_DIMENSIONS as readonly string[]).includes(value)
  );
}

export const SocraticCoachSchema = z
  .object({
    completenessScore: z.number().int().min(0).max(100),
    missingDimensions: z.array(z.enum(SOCRATIC_DIMENSIONS)).max(SOCRATIC_DIMENSIONS.length),
    focusDimension: z.enum(SOCRATIC_DIMENSIONS).nullable(),
    nextQuestion: z.string().trim().min(1).max(500).nullable(),
    suggestions: z.array(z.string().trim().min(1).max(200)).max(3),
    isComplete: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.isComplete) {
      if (value.missingDimensions.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['missingDimensions'],
          message: 'Complete sessions must not have missing dimensions.',
        });
      }
      if (value.nextQuestion !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['nextQuestion'],
          message: 'Complete sessions must not ask another question.',
        });
      }
      if (value.suggestions.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['suggestions'],
          message: 'Complete sessions must not include suggestions.',
        });
      }
      if (value.focusDimension !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['focusDimension'],
          message: 'Complete sessions must have a null focus dimension.',
        });
      }
      return;
    }

    if (value.missingDimensions.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['missingDimensions'],
        message: 'Active sessions must report at least one missing dimension.',
      });
    }
    if (value.focusDimension === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['focusDimension'],
        message: 'Active sessions must focus on one dimension.',
      });
    } else if (!value.missingDimensions.includes(value.focusDimension)) {
      ctx.addIssue({
        code: 'custom',
        path: ['focusDimension'],
        message: 'Focus dimension must be one of the missing dimensions.',
      });
    }
    if (value.nextQuestion === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['nextQuestion'],
        message: 'Active sessions must provide a next question.',
      });
    }
    if (value.suggestions.length !== 3) {
      ctx.addIssue({
        code: 'custom',
        path: ['suggestions'],
        message: 'Active sessions must provide exactly three suggestions.',
      });
    }
  });

export type SocraticCoach = z.infer<typeof SocraticCoachSchema>;

const DIMENSION_KEYWORDS: Record<SocraticDimension, RegExp> = {
  problem:
    /(problem|sorun|ac\u0131|aci|ihtiya\u00e7|ihtiyac|derd|\u015fikayet|sikayet|pain|need)/iu,
  audience:
    /(hedef kitle|m\u00fc\u015fteri|musteri|kullan\u0131c\u0131|kullanici|\u00f6\u011frenci|ogrenci|audience|customer|user|target)/iu,
  location:
    /(konum|lokasyon|semt|mahalle|\u015fehir|sehir|\u00f6l\u00e7e|olce|\u00e7evre|cevre|kad\u0131k\u00f6y|kadikoy|be\u015fikta\u015f|besiktas|kanal|online|ma\u011faza|magaza|d\u00fckkan|dukkan|location|city|district|where)/iu,
  solution:
    /(\u00e7\u00f6z\u00fcm|cozum|nas\u0131l|nasil|y\u00f6ntem|yontem|hizmet|\u00fcr\u00fcn|urun|uygulama|feature|solution|how|serve|product)/iu,
  team:
    /(ekip|ortak|\u00e7al\u0131\u015fan|calisan|usta|personel|kurucu|kiminle|team|partner|staff|hire|founder)/iu,
  capital:
    /(sermaye|b\u00fct\u00e7e|butce|maliyet|yat\u0131r\u0131m|yatirim|gider|kira|tl|usd|eur|\u20ba|capital|budget|cost|invest)/iu,
  revenue:
    /(gelir|fiyat|\u00fccret|ucret|abonelik|sat\u0131\u015f|satis|komisyon|k\u00e2r|kar|ciro|revenue|price|subscription|sale|profit|monetiz)/iu,
  timing:
    /(neden \u015fimdi|neden simdi|rakip|farkl\u0131|farkli|benzersiz|trend|zaman|\u015fimdi|simdi|avantaj|differenti|competitor|why now|timing|unique)/iu,
};

export interface SocraticCoverage {
  covered: SocraticDimension[];
  missing: SocraticDimension[];
  completenessScore: number;
}

/**
 * Yerel stub sağlayıcısı ve testler için anahtar kelime tabanlı kapsama
 * tahmini. Gerçek model kararını gateway doğrular; bu yardımcı yalnızca
 * çevrimdışı/yerel geliştirmede deterministik çıktı üretir.
 */
export function detectSocraticCoverage(
  content: string,
  answers: string[] = [],
): SocraticCoverage {
  const combined = [content, ...answers].join('\n').toLocaleLowerCase('tr-TR');
  const covered: SocraticDimension[] = [];
  const missing: SocraticDimension[] = [];

  for (const dimension of SOCRATIC_DIMENSIONS) {
    if (DIMENSION_KEYWORDS[dimension].test(combined)) {
      covered.push(dimension);
    } else {
      missing.push(dimension);
    }
  }

  return {
    covered,
    missing,
    completenessScore: Math.round((covered.length / SOCRATIC_DIMENSIONS.length) * 100),
  };
}
