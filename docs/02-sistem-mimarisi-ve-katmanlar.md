# 02 — Sistem Mimarisi ve Altyapı Katmanları

Bu doküman, **MindLoom (ZihinOS)** platformunun ilk günden canlı (online) çalışacak, hem Web hem Mobil (iOS/Android) istemcilere sıfır sürtünmeli deneyim sunacak ve kullanıcı sayısı arttığında yeniden yazılmadan ölçeklenebilecek **7 Katmanlı Baş Mimar Altyapısını** tanımlar.

---

## 1. Yedi Katmanlı Altyapı Görünümü

```mermaid
flowchart TB
    subgraph L1["Katman 1: Çok Kanallı Yakalama & Çevrimdışı Sınır Katmanı"]
        C_Voice["Sesli & Görsel Yakalayıcı"]
        C_Share["Mobil Share Sheet & Widget"]
        C_Bot["Telegram / WhatsApp Webhook"]
        C_Clip["Web Komut Çubuğu (Ctrl+K)"]
        C_Offline["Lokal Offline Kuyruk (Expo SQLite + MMKV)"]
    end

    subgraph L2["Katman 2: İstemci Deneyim Katmanı (Turborepo)"]
        W_App["Next.js 15+ Web Atölyesi\n(Sol: Aşamalar | Orta: Canlı Tuval & Timeline | Sağ: YZ & Zihin Ağı)"]
        M_App["Expo React Native Mobil\n(<500ms Hızlı Yakala | Bugün Akışı | Medya Oynatıcı)"]
        P_Shared["Paylaşımlı Çekirdek Paketler\n(packages/shared, packages/db, packages/ai, packages/ui-tokens)"]
    end

    subgraph L3["Katman 3: API, Gerçek Zamanlı Senkronizasyon & Kuyruk Katmanı"]
        Edge["Supabase Edge Functions (Hızlı Webhook, URL Kazıma, AI Proxy)"]
        Realtime["Supabase Realtime (Web <-> Mobil Anlık Kart Güncelleme)"]
        BgJobs["Asenkron İş Orkestratörü (Trigger.dev v3 / Supabase pgmq + pg_cron)"]
    end

    subgraph L4["Katman 4: Kalıcı Veri, Versiyonlama & Zihin Ağı Katmanı"]
        PG[("PostgreSQL 15+\n(UUIDv7, Git-DAG Dallanma, JSONB)")]
        Vec[("pgvector (HNSW İndeksli\nAnlamsal Bağlantı Motoru)")]
        Obj["Supabase Storage\n(Ses, Görsel, Reader HTML/MD, Export ZIP)"]
    end

    subgraph L5["Katman 5: İki Katmanlı Yapay Zeka Orkestrasyon Katmanı"]
        AIGateway["Merkezi AI Gateway (Vercel AI SDK + OpenRouter + Kullanıcı BYOK)"]
        T1["Katman-1 İşçileri: STT (Deepgram/Whisper), Vision OCR, Sınıflandırma, Embedding"]
        T2["Katman-2 Ajanları: 5N1K Koçu, Web/Bölge Araştırmacısı, Sanal Danışma Kurulu"]
    end

    subgraph L6["Katman 6: Medya Okuma/Dinleme & Akıllı Hatırlatma Katmanı"]
        Reader["Readability Makale Çekici + Highlight + TTS Ses Sentezleyici"]
        Player["Birleşik Medya Motoru (YouTube / Spotify Embed / Podcast RSS + Zaman Damgası)"]
        MetaAPI["Zengin Veri Bağdaştırıcıları (TMDB Film/Dizi + Google Books/OpenLibrary)"]
        Nudge["Doğal Dilli Zamanlayıcı + Haftalık Serendipity + Boş Zaman Eşleştiricisi"]
    end

    subgraph L7["Katman 7: Güvenlik, Gizli Kasa (Vault) & Taşınabilirlik Katmanı"]
        RLS["Çok Kiracılı RLS İzolasyonu + Supabase Vault (Şifreli API Anahtarları)"]
        BioLock["Biyometrik Kilit (FaceID/PIN) + allow_ai_processing=false Mahremiyet Duvarı"]
        Exporter["Sıfır Bağımlılık Dışa Aktarıcı (Tam Markdown + JSON + Medya Arşivi)"]
    end

    L1 --> L2
    C_Bot --> Edge
    L2 <--> L3
    L2 <--> PG
    L3 <--> L4
    BgJobs --> L5
    BgJobs --> L6
    L7 -.->|"Tüm Katmanları Denetler"| L4
    L7 -.->|"YZ Çıkışını Denetler"| L5
```

---

## 2. Katmanların Detaylı Mühendislik Tasarımı

### Katman 1: Çok Kanallı Sıfır Sürtünmeli Yakalama & Offline-First Sınır Katmanı

Kullanıcının aklına gelen fikri kaybetmemesi için uygulama **ağ bağlantısına bağımlı olmadan** yakalama yapmalıdır.

```mermaid
sequenceDiagram
    autonumber
    actor User as Kullanıcı (Sokakta / Metroda)
    participant LocalDB as Expo SQLite (Offline Queue)
    participant Sync as Sync Engine (Idempotent)
    participant Storage as Supabase Storage
    participant DB as PostgreSQL (mind_nodes)
    participant Worker as Katman-1 YZ İşçisi

    User->>LocalDB: Ses kaydı + Fotoğraf + Kısa not bırakır (0.3 sn)
    LocalDB-->>User: Anında "Kaydedildi ✓" geri bildirimi (UUIDv7 üretildi)
    Note over LocalDB,Sync: İnternet yokken yerel kuyrukta bekler; uygulama anında kullanılabilir
    Sync->>Storage: Bağlantı geldiğinde ses/fotoğraf dosyasını yükler
    Sync->>DB: client_Created UUIDv7 ile mind_node + timeline_entry yazar (Upsert)
    DB->>Worker: Database Webhook / pgmq ile Katman-1 zenginleştirmeyi tetikler
    Worker->>DB: Transkript, OCR, Başlık, Kart Türü, Embedding ve İlk Soruları günceller
    DB-->>User: Supabase Realtime ile kart kendi kendine canlanır ve zenginleşir
```

- **Sistem Sesli Asistanları (Siri / Gemini):** iOS tarafında App Intents, Android 16+ tarafında AppFunctions kullanılarak *"MindLoom'a şunu kaydet"* komutları aynı offline capture kuyruğuna girer. Asistan entegrasyonu başlık, klasör veya etiket istemez; yalnızca serbest metin alır ve offline/idempotent senkronizasyon kurallarına tabidir. Ayrıntılar için [`docs/08-mobil-asistan-yakalama-mimarisi.md`](./08-mobil-asistan-yakalama-mimarisi.md) esas alınır.
- **İstemci Tarafı `UUIDv7` Üretimi:** Not internet yokken oluşturulduğunda bile gerçek veritabanı birincil anahtarı (`id`) istemcide zaman sıralı `UUIDv7` olarak üretilir. Böylece kullanıcı çevrimdışıyken aynı nota ikinci bir ses eklese veya hatırlatıcı kursa bile sunucuya çıkarken ID eşleştirme karmaşası yaşanmaz ve tekrarlı gönderimlerde (*retry*) `ON CONFLICT (id) DO NOTHING` ile çifte kayıt (%100 idempotency) önlenir.
- **Mobil Share Sheet (`expo-share-intent`):** Kullanıcı YouTube, Safari/Chrome, X, Instagram veya Spotify'da *Paylaş -> MindLoom* seçtiğinde ana uygulamayı tam açmadan hafif bir alt çekmece (*Bottom Sheet*) açılır; isteğe bağlı 5 saniyelik sesli yorum eklenip tek dokunuşla gönderilir.
- **Telegram / WhatsApp Bot Köprüsü:** Kullanıcının hesabı tek kullanımlık bir eşleştirme koduyla (`/link 849201`) `external_identities` tablosuna bağlanır. Bota gönderilen her sesli mesaj, fotoğraf veya link `capture-webhook` Edge Function tarafından karşılanıp doğrudan kullanıcının varsayılan çalışma alanına (`workspace_id`) düşürülür.

---

### Katman 2: Bağlama Duyarlı Çift Deneyim İstemci Mimarisi (Turborepo)

Kullanıcının telefonda ve bilgisayarda zihinsel modu tamamen farklıdır; bu nedenle **tek veritabanı ve ortak iş mantığı üzerinde iki özelleşmiş arayüz** çalışır:

#### A. Mobil Uygulama (`apps/mobile` — Expo React Native)
- **Açılış Süresi Hedefi:** `< 500ms` soğuk/sıcak açılışta doğrudan **Yakalama ve Bugün Akışı** ekranı.
- **Alt Sekme Kurgusu (4 Odaklı Sekme):**
  1. **⚡ Yakala & Bugün:** Ortada dev bas-konuş mikrofonu + hızlı metin/kamera çubuğu, altında bugünün hatırlatmaları ve *"Boş Zaman / Mod Önerisi"* kartı.
  2. **🌱 Atölye (Fikirler):** `Tohum`, `Filiz`, `Proje` filtreli akıllı kart akışı; karta girildiğinde üstte *Güncel Sentez*, altta *Timeline* ve tek tıkla *5N1K Sesli Röportaj*.
  3. **🎧 Kütüphane (Medya Odası):** Okunacak makaleler (Reader View + TTS), izlenecek film/diziler, dinlenecek podcast/videolar ve ekranın altında gezinirken kapanmayan **Mini Oynatıcı + "Bu Saniyeye Fikir Bağla" butonu**.
  4. **🔒 Kasa & Ayarlar:** FaceID/Parmak İzi ile açılan *Gizli Kasa*, BYOK API anahtar yönetimi ve tam veri dışa aktarma.

#### B. Web Uygulaması (`apps/web` — Next.js 15+ App Router)
Geniş ekranın gücünü kullanan **3 Sütunlu Fikir Geliştirme Atölyesi**:
- **Sol Sütun (Navigasyon & Evrim Hunisi):** Hızlı Gelen Kutusu (`Inbox`), Evrim Aşamaları (`Tohum`, `Filiz`, `Aktif Projeler`), Senaryo Dalları (`A Planı / B Planı` seçici) ve Kütüphane Rafları.
- **Orta Sütun (Canlı Ana Doküman & Zaman Makinesi):** Üstte `TipTap` tabanlı zengin *Canlı Ana Doküman*, versiyon karşılaştırıcı (`v2 <-> v4 Diff`) ve altında kronolojik *Gelişim Akışı (Timeline — ses oynatıcılar, görseller, notlar)*.
- **Sağ Sütun (YZ Fikir Ortağı & Zihin Ağı):** Seçili fikir için **5N1K Koçu**, **Bölge/Pazar Araştırma Raporları**, **Sanal Danışma Kurulu** sekmeleri ve o fikirle anlamsal bağı olan eski notları/makaleleri gösteren interaktif **Mini Zihin Ağı (`React Flow`)**.
- **Küresel Komut Çubuğu (`Ctrl+K` / `Cmd+K`):** Uygulamanın neresinde olunursa olunsun saniyelik not alma, semantik arama ve mod değiştirme.

#### C. Paylaşımlı Paketler (`packages/*`)
- `packages/shared`: Kart türleri, evrim durum makineleri, Zod doğrulama şemaları, doğal dil tarih ayrıştırıcıları, `tr`/`en` dil sözlükleri.
- `packages/db`: Supabase istemci fabrikaları (`@supabase/ssr` Web için, `@supabase/supabase-js` + güvenli depolama Mobil için), otomatik üretilmiş veritabanı tipleri ve ortak sorgu kancaları (`TanStack Query`).
- `packages/ai`: Vercel AI SDK tabanlı model yönlendirici, mahremiyet güvenlik duvarı (`assertAiAllowed(node)`), ajan prompt şablonları ve yapılandırılmış çıktı şemaları.

---

### Katman 3: API, Gerçek Zamanlı Senkronizasyon ve Arka Plan İş Kuyruğu

Neden standart HTTP istekleri tek başına yetmez? Çünkü 3 dakikalık bir ses kaydını yazıya dökmek veya bir semtteki dükkanlar için web + harita araştırması yapmak **10 ila 45 saniye** sürebilir; mobil veya web istemcinin ekranı açık beklememelidir.

- **Hızlı İşlemler (< 2 sn):** Doğrudan Supabase PostgREST / RPC (RLS korumalı) ve hafif Supabase Edge Functions (`capture-webhook`, `article-reader-parse`, `media-metadata-lookup`).
- **Uzun Süren ve Dayanıklı İşler (2 - 90 sn):** **Trigger.dev v3** (veya tamamen Supabase içinde kalmak istenirse `pgmq` + `pg_cron` + Edge Function Worker). Otomatik yeniden deneme (*exponential backoff*), adım adım ilerleme durumu (`ai_analyses.status = 'running' | 'completed' | 'failed'`) ve Supabase Realtime üzerinden arayüze canlı akış (*streaming progress*) sağlar.

---

### Katman 4: Veri, Versiyonlama (Git-DAG) ve Anlamsal Zihin Ağı Katmanı

- **PostgreSQL 15+:** Hem sıkı ilişkisel bütünlüğü (versiyon ağaçları, dallar, görevler, hatırlatıcılar) hem de polimorfik kartların esnek alanlarını (`JSONB` + `GIN` indeks) tek motorda birleştirir.
- **`pgvector` (Anlamsal Hafıza):** Harici bir vektör veritabanı (Pinecone vb.) senkronizasyon yükü ve ek maliyeti yaratmadan, aynı işlem (*transaction*) ve aynı kiracı izolasyonu içinde vektör benzerlik araması (`cosine distance <=>`) yapar.
- **Supabase Storage:** Orijinal ses kayıtları (`.m4a`/`.webm`), sıkıştırılmış görseller (`.webp`), makalelerin çevrimdışı okunabilir temiz içerikleri ve dışa aktarılan arşiv paketleri kullanıcı/çalışma alanı bazlı özel klasörlerde (`{workspace_id}/{node_id}/{attachment_id}`) tutulur.

---

### Katman 5: İki Katmanlı Yapay Zeka Orkestrasyon Katmanı

Detayları [`docs/04-yapay-zeka-ajan-ve-arastirma-mimarisi.md`](./04-yapay-zeka-ajan-ve-arastirma-mimarisi.md) içinde açılan bu katman, **OpenRouter** veya doğrudan sağlayıcı API'leri üzerinden çalışır:
- Her çağrı önce **Mahremiyet Kapısından (`Privacy Guard`)** geçer: Eğer düğümde `is_vault = true` ve kullanıcı izni yoksa veya `allow_ai_processing = false` ise istek sunucu tarafında anında reddedilir.
- **Anahtar Çözümleyici (`Credential Resolver`):** Kullanıcının çalışma alanında tanımlı bir BYOK anahtarı varsa (`Supabase Vault` içinde şifreli saklanır) onu çözer; yoksa platformun sistem API anahtarını ve kullanıcının kota/kredi bakiyesini kullanır.

---

### Katman 6: Medya Okuma/Dinleme ve Akıllı Hatırlatma Mimarisi

1. **Temiz Makale Okuyucu (Reader View) & Highlight:**
   - Bir web URL'i kaydedildiğinde arka plan işçisi sayfayı çeker, `@mozilla/readability` + `Turndown` ile reklam ve menülerden arındırılmış temiz Markdown/HTML metnini, okuma süresini (örn. `6 dk`) ve kapak görselini `media_items` tablosuna yazar.
   - Kullanıcı okurken seçtiği cümleleri işaretlediğinde (`media_highlights`), bu alıntıyı tek tıkla yeni veya mevcut bir **İş/Uygulama Fikri** düğümüne kaynak (`node_links`) olarak bağlayabilir.
   - **Sesli Okuma (TTS):** Makale metni paragraf bazlı parçalanarak cihazın doğal ses motoru veya bulut TTS API'si (OpenAI TTS / ElevenLabs / Edge TTS) ile üretilip `Storage` önbelleğine kaydedilir; böylece tekrar dinlemede ek maliyet oluşmaz.
2. **Birleşik Medya Oynatıcı & Saniye Damgalı Fikir Çapası:**
   - Açık Podcast RSS ses akışları ve yüklenen ses dosyaları doğrudan uygulama içi yerel oynatıcıda (arka plan ve kilit ekranı kontrollü); YouTube videoları ve Spotify içerikleri ise resmi gömülü oynatıcı API'leriyle (`YouTube IFrame API` / `Spotify Embed Controller`) uygulama içinden çıkmadan oynatılır.
   - Oynatıcı aktifken **"⚡ Fikir Yakala (`mm:ss`)"** butonuna basıldığında oynatıcının o anki saniyesi (`currentTime`) okunur, `media_highlights.timestamp_seconds` alanına yazılır ve yeni oluşturulan fikir kartıyla ilişkilendirilir.
3. **Zengin Film/Dizi & Kitap Kütüphanesi:**
   - Film/dizi için **TMDB API**, kitaplar için **Google Books + OpenLibrary API** sorgulanarak afiş, özet, tür, çıkış yılı, yönetmen/yazar ve Türkiye/bölge bazlı dijital yayın platformu (`watch_providers`) otomatik doldurulur.
4. **Üç Boyutlu Hatırlatma & Zihin Canlandırma Motoru:**
   - *Kesin & Doğal Dilli Zamanlayıcı:* `pg_cron` her dakika vadesi gelen `reminders` kayıtlarını tarar; Expo Push Notification (Mobil), Web Push ve bağlıysa Telegram üzerinden bildirim gönderir. Bildirim üzerinde doğrudan **"1 Saat Ertele"**, **"Hafta Sonuna Bırak"** aksiyon butonları bulunur.
   - *Haftalık Zihin Özeti (Serendipity):* Haftada bir kez çalışan zamanlanmış görev, son 14-60 gün içinde `Tohum` aşamasında kalmış ama yüksek bağlantı/içerik yoğunluğuna sahip 3 fikri seçip kullanıcıya sunar.
   - *Mod & Boş Zaman Eşleştiricisi:* Kullanıcının seçtiği süre (`5 dk`, `15 dk`, `45+ dk`) ve moda (`Odaklanma / Geliştirme`, `Okuma`, `Dinlenme / İzleme`) göre `estimated_duration_minutes` filtresiyle en uygun 3 içeriği veya yarım kalmış fikri getirir.

---

### Katman 7: Güvenlik, Gizli Kasa (Vault) ve Sıfır Bağımlılık (Export) Katmanı

- **Gizli Kasa (`is_vault = true`):** Varsayılan listelerde ve genel aramalarda başlığı/içeriği gizlenir. Görüntülemek için mobilde `expo-local-authentication` (FaceID / TouchID / Cihaz PIN), web'de ise Kasa PIN doğrulaması gerekir. Varsayılan olarak `allow_ai_processing = false` atanır.
- **Tam Veri Taşınabilirliği (Zero Lock-in Export):** Kullanıcı istediği an tek tıkla tüm zihin dünyasını indirebilir. Arka plan işçisi her düğümü okunabilir YAML üst verili (frontmatter) `.md` dosyalarına (versiyon geçmişi ve bağlantılarıyla birlikte), ekli ses/görselleri `attachments/` klasörüne ve tam ilişkisel yedeği `mindloom-backup.json` dosyasına dönüştürüp imzalı URL ile teslim eder.
