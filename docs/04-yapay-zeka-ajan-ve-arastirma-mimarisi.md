# 04 — Yapay Zeka Ajan ve Araştırma Orkestrasyon Mimarisi

Bu doküman, **MindLoom (ZihinOS)** içindeki `packages/ai` paketinin ve arka plan işçilerinin nasıl çalışacağını; **İki Katmanlı Maliyet/Hız Orkestrasyonunu**, **Mahremiyet Güvenlik Duvarını**, **BYOK (Kendi API Anahtarını Getir) Yönlendiricisini** ve **6 Uzman Yapay Zeka Ajanının** sistem promptları ile `Zod` veri şemalarını tanımlar.

---

## 1. İki Katmanlı YZ Orkestrasyon Akışı

Her nota ağır araştırma modelleri çalıştırmak hem kullanıcıyı yavaşlatır hem de API maliyetini 20 katına çıkarır. MindLoom bu sorunu **İki Katmanlı Akıllı Orkestrasyon** ile çözer:

```mermaid
flowchart TB
    Entry["Yeni Düğüm veya Timeline Eklemesi\n(Ses / Metin / Görsel / Link)"] --> Guard{"Mahremiyet Kapısı:\nallow_ai_processing == true\nve is_vault == false?"}
    Guard -- "Hayır" --> Stop["🚫 Harici YZ API Çağrısı Yapılmaz\n(Sadece Yerel/Veritabanı Kaydı)"]
    Guard -- "Evet" --> KeyRes["Anahtar Çözümleyici:\nKullanıcı BYOK var mı?\nYoksa Sistem OpenRouter Anahtarı"]

    subgraph Tier1["KATMAN 1: Otomatik & Ekonomik (< 3 sn, ~$0.001)"]
        KeyRes --> MediaCheck{"Ek Türü Nedir?"}
        MediaCheck -- "Ses" --> STT["Groq Whisper / Deepgram STT"]
        MediaCheck -- "Görsel" --> OCR["Gemini Flash Vision OCR"]
        MediaCheck -- "URL" --> Scrape["Readability / TMDB / Books Çekici"]
        STT & OCR & Scrape & MediaCheck --> T1_Classifier["Ajan 1: Sınıflandırıcı & İlk Soru Üretici"]
        T1_Classifier --> Embed["Çok Dilli Embedding (1536d)\n+ Otomatik Zihin Ağı Bağlantısı"]
        T1_Classifier --> AutoRem["Doğal Dil Hatırlatıcı Varsa\nreminders Tablosuna Yaz"]
    end

    Embed --> UserAction{"Kullanıcı Fikir Atölyesinde\nDerin Araç Seçti mi?"}

    subgraph Tier2["KATMAN 2: İstek Üzerine Derin Ajanlar (Kullanıcı Onaylı)"]
        UserAction -- "5N1K Röportajı" --> A2["Ajan 2: Sokratik Fikir Koçu"]
        UserAction -- "Bölge / Pazar Araştır" --> A3["Ajan 3: Web & Harita Araştırmacısı\n(Tavily + Google Places API)"]
        UserAction -- "Sanal Kurula Sok" --> A4["Ajan 4: Sanal Danışma Kurulu &\nŞeytanın Avukatı (SWOT / Lean Canvas)"]
        UserAction -- "Versiyon Sentezle" --> A5["Ajan 5: Canlı Doküman Sentezleyici\n(Timeline -> vNext + Diff Özeti)"]
        UserAction -- "Projeye Dönüştür" --> A6["Ajan 6: MVP Görev & Bütçe Çıkarıcı"]
    end
```

---

## 2. Merkezi AI Gateway, BYOK ve Mahremiyet Duvarı (`packages/ai`)

Kodlama aşamasında tüm LLM çağrıları tek bir sarmalayıcı (`executeAiTask`) üzerinden geçmek zorundadır:

```typescript
// packages/ai/src/gateway.ts — Referans Mimari Sözleşmesi
import { createOpenRouter } from '@openrouter/ai-sdk-provider';

export interface AiExecutionContext {
  workspaceId: string;
  userId: string;
  nodeId?: string;
  allowAiProcessing: boolean;
  isVault: boolean;
  locale: 'tr' | 'en';
  currencyCode: string; // Örn: 'TRY', 'USD', 'EUR'
}

export async function resolveModelProvider(ctx: AiExecutionContext, tier: 'tier1_fast' | 'tier2_deep') {
  // 1. Zorunlu Mahremiyet Duvarı (FR-SEC-03)
  if (!ctx.allowAiProcessing) {
    throw new Error('AI_PROCESSING_BLOCKED_BY_USER_PRIVACY_FLAG');
  }

  // 2. BYOK Anahtar Çözümleme (Supabase Vault üzerinden yalnızca sunucuda çözülür)
  const userSecretKey = await getDecryptedWorkspaceApiKey(ctx.workspaceId, 'openrouter');
  const apiKey = userSecretKey ?? process.env.OPENROUTER_SYSTEM_API_KEY!;
  const billingSource = userSecretKey ? 'user_byok' : 'platform_credit';

  const openrouter = createOpenRouter({ apiKey });

  // 3. Katmana göre en uygun fiyat/performans model seçimi
  const modelId =
    tier === 'tier1_fast'
      ? 'google/gemini-2.5-flash'          // Çok hızlı, Türkçe güçlü, düşük maliyetli
      : 'anthropic/claude-sonnet-4';       // Derin iş analizi, eleştirel düşünce ve araç kullanımı

  return { model: openrouter(modelId), modelId, billingSource };
}
```

---

## 3. Altı Uzman Yapay Zeka Ajanının Tasarımı ve Şemaları

### Ajan 1: Gelen Kutusu Hızlı Sınıflandırıcı ve Zenginleştirici (*Tier-1*)

- **Tetiklenme:** Yeni bir `mind_node` veya `timeline_entry` kaydedildiğinde arka planda otomatik çalışır.
- **Görevi:** Ham ses transkriptinden, OCR metninden veya hızlı nottan anlamlı bir başlık üretir, 4 akıllı kart türünden birini seçer, varsa doğal dildeki hatırlatma isteğini (*"yarın akşam hatırlat"*) ISO tarihine çevirir ve eğer bu bir iş/uygulama fikriyse kullanıcıyı bunaltmayacak **en kritik 3 başlangıç sorusunu** hazırlar.

```typescript
// packages/shared/src/schemas/ai-tier1.ts
import { z } from 'zod';

export const Tier1EnrichmentSchema = z.object({
  suggestedTitle: z.string().max(90).describe('Notun özünü yansıtan net ve kısa başlık'),
  nodeType: z.enum(['business_idea', 'app_idea', 'media_item', 'person_note', 'quick_thought']),
  oneLineSummary: z.string().max(240),
  tags: z.array(z.string()).max(6),
  detectedReminder: z.object({
    shouldRemind: z.boolean(),
    remindAtIso: z.string().nullable().describe('Kullanıcının yerel saat dilimine göre ISO-8601 zamanı'),
    reason: z.string().nullable(),
  }),
  extractedMetadata: z.object({
    targetLocationText: z.string().nullable().describe('İş fikrinde geçen semt/şehir/ülke'),
    personNames: z.array(z.string()).describe('Notta adı geçen kişiler'),
    mediaTitleQuery: z.string().nullable().describe('Film, dizi veya kitap adı'),
    mediaSubtype: z.enum(['movie', 'series', 'book', 'article', 'podcast', 'video', 'music']).nullable(),
  }),
  initialSocraticQuestions: z.array(z.string()).max(3).describe(
    'Yalnızca business_idea veya app_idea ise fikri açacak en kritik 3 kısa soru; diğer türlerde boş dizi'
  ),
});
```

---

### Ajan 2: Sokratik 5N1K Fikir Koçu (*Interactive Interviewer*)

- **Tetiklenme:** Kullanıcı bir fikrin içinde *"Fikri Birlikte Olgunlaştır (5N1K Koçu)"* modunu açtığında devreye girer.
- **Tasarım İlkesi:** Kullanıcıya aynı anda 15 soruluk sıkıcı bir form dayatmaz! Mevcut dokümanı ve geçmiş zaman çizelgesini okur; **8 temel boyuttan** (*1. Problem/Amaç, 2. Hedef Kitle/Kim, 3. Lokasyon/Kanal/Nerede, 4. Çözüm/Nasıl, 5. Ekip/Kiminle, 6. Sermaye & Maliyet, 7. Gelir Modeli, 8. Neden Şimdi / Farklılık*) hangilerinin eksik olduğunu hesaplar (`completenessScore: 0-100`) ve her adımda **tek bir odaklı soru + hızlı tıklanabilir 3 olası yanıt önerisi** sunar (kullanıcı isterse tıklayarak, isterse sesli konuşarak yanıtlar).

**Sistem Prompt Özeti:**
> *"Sen deneyimli, cesaretlendirici ama gerçekçi bir Girişim ve Ürün Baş Koçusun. Kullanıcının ham fikrini sorgularken asla soyut ders anlatma. Her seferinde fikrin en karanlıkta kalan TEK BİR boyutunu aydınlatacak somut bir soru sor ve kullanıcının düşünmesini hızlandırmak için 3 gerçekçi seçenek öner. Yanıt dili: `{locale}`, para birimi: `{currencyCode}`."*

---

### Ajan 3: Otonom Web ve Bölge/Lokasyon Pazar Araştırmacısı (*Deep Research Agent*)

Kullanıcının verdiği *"Şurada şu iş yerini açmak istiyorum"* veya *"Şöyle bir uygulama yapmak istiyorum"* senaryosunun kalbidir.

- **Sahip Olduğu Araçlar (Tool Calling):**
  1. `searchWeb(query, recency)`: Tavily / Perplexity üzerinden sektörel trendleri, yasal/ruhsat gereksinimlerini, benzer girişimleri ve tedarik/ekipman maliyetlerini araştırır.
  2. `searchLocalPlaces(locationQuery, businessCategory, radiusMeters)`: Google Places API üzerinden hedef semtteki rakip işletmeleri, toplam sayıyı, ortalama puanları ve fiyat seviyelerini getirir.
  3. `analyzePlaceReviews(placeIds)`: Bölgedeki en popüler ve en düşük puanlı rakiplerin son müşteri yorumlarını çekerek **"Müşteriler bölgede neyden şikayet ediyor? Hangi boşluk doldurulabilir?"** analizini yapar.

```mermaid
sequenceDiagram
    participant U as Kullanıcı
    participant A3 as Ajan 3 (Pazar & Bölge Araştırmacısı)
    participant Maps as Google Places API
    participant Web as Tavily Web Search API
    participant DB as PostgreSQL (ai_analyses)

    U->>A3: "Bölge ve Pazar Araştırmasını Başlat"
    A3->>Maps: Hedef semtteki benzer işletmeleri ve puanlarını tara
    Maps-->>A3: 14 rakip işletme, çalışma saatleri ve müşteri yorum örnekleri
    A3->>Web: Sektörel talep trendleri, ekipman/kurulum maliyetleri ve ruhsat şartlarını ara
    Web-->>A3: Güncel yerel piyasa verileri ve kaynak URL'ler
    A3->>DB: Kanıtlı Fizibilite Raporu + Kaynak Linkleri + Fırsat Boşluklarını kaydet
    DB-->>U: Zenginleştirilmiş Araştırma Kartı (Harita Özeti + Rakip Tablosu + Öneriler)
```

**Yapılandırılmış Çıktı Şeması (`MarketResearchSchema`):**
- `executiveVerdict`: Bölge/pazar talebi özeti ve rağbet skoru (`1-10`)
- `localCompetitionSummary`: Rakip yoğunluğu (`Düşük / Orta / Doygun`), öne çıkan rakipler ve müşteri yorumlarından yakalanan **3 Somut Fırsat Boşluğu**
- `estimatedCapitalBreakdown`: `{ minAmount, maxAmount, currency, items: [{ category, range, note }] }`
- `regulatoryAndOperationalNotes`: Ruhsat, tedarik veya teknik altyapı uyarıları
- `citations`: Doğrulanabilir kaynak başlıkları ve URL listesi.

---

### Ajan 4: Sanal Danışma Kurulu ve Şeytanın Avukatı (*Multi-Persona Board*)

Kullanıcı fikrine tek bir açıdan bakıp aşık olma (*confirmation bias*) tuzağına düşmesin diye fikri 4 farklı uzman karakter aynı anda inceler:

1. **💰 Finans ve Birim Ekonomisi Uzmanı:** Başabaş noktası (*break-even*), kira/maliyet oranı, nakit akışı ve kârlılık marjını sorgular.
2. **🎯 Büyüme ve Pazarlama Stratejisti:** İlk 100 müşterinin nereden geleceğini, ağızdan ağıza yayılma kancasını ve konumlandırmayı inceler.
3. **😈 Şeytanın Avukatı (Risk ve Başarısızlık Analisti):** *"Bu iş 12 ay sonra kapanırsa en muhtemel 3 sebebi ne olur?"* sorusuna acımasızca dürüst yanıt verir ve her risk için bir **Önlem / Pivot Önerisi** sunar.
4. **🧑 Hedef Müşteri Temsilcisi:** Bölgedeki gerçek bir müşterinin gözünden *"Mevcut alışkanlığımı bırakıp neden sana geleyim?"* sorusunu yanıtlar.

Çıktı olarak ayrıca tek ekranda okunabilir **SWOT Matrisi** ve **9 Kutulu Yalın Kanvas (Lean Canvas)** JSON verisi üretilip `ai_analyses` tablosuna yazılır; kullanıcı isterse Şeytanın Avukatı'nın önerdiği pivotu tek tıkla **yeni bir Senaryo Dalına (`node_branches`)** dönüştürebilir!

---

### Ajan 5: Canlı Doküman Sentezleyici (*Living Document Merger*)

- **Problemi:** Kullanıcı 2 hafta boyunca fikrin zaman çizelgesine (`timeline_entries`) 4 yeni ses kaydı, 2 fotoğraf ve 1 bölge araştırması ekledi. En üstteki ana doküman (`v2`) eski kaldı.
- **Çözümü:** Ajan 5; mevcut `v2` ana dokümanını ve `v2`'den sonra eklenen tüm `timeline_entries` kayıtlarını okur, hiçbir önemli detayı kaybetmeden en üstteki **Canlı Ana Dokümanın yeni `v3` metnini** yazar ve `change_summary` alanına *"Yeldeğirmeni saha gözlemi fotoğrafları, 900.000 TL bütçe sınırı ve paket servis stratejisi ana dokümana işlendi"* şeklinde net bir versiyon notu düşer.

---

### Ajan 6: Haftalık Zihin Özeti ve Boş Zaman Eşleştiricisi (*Serendipity & Mood*)

- **Haftalık Özet:** Son 30 günde `seed` aşamasında unutulmuş düğümleri `node_links` bağlantı sayısına ve içerik özgünlüğüne göre puanlar; aralarında beklenmedik birleşimler varsa (*"Geçen ay aldığın 'evcil hayvan bakımı' notu ile geçen hafta kaydettiğin 'abonelik kutusu' makalesi birleştirilip yeni bir mikro-iş fikri olabilir!"*) kullanıcıya yaratıcı sentez önerisi sunar.
- **Boş Zaman Asistanı:** Önce SQL filtresiyle (`status = 'queued'`, `estimated_duration_minutes <= userAvailableMinutes`) aday havuzunu daraltır, ardından kullanıcının o anki enerjisine en uygun 3 içeriği tek cümlelik gerekçesiyle sıralar.
