# AGENTS.md — MindLoom (ZihinOS) Baş Mimar Kodlama ve Mimari Kuralları

Bu dosya; **Antigravity**, **OpenCode**, **Claude Code** ve projede görev alan tüm otonom yazılım geliştirme ajanları için **bağlayıcı mühendislik anayasasıdır**. Kod üretmeden, veritabanı değişikliği yapmadan veya yeni bir paket eklemeden önce bu kurallara eksiksiz uyulmalıdır.

---

## 1. Proje Bağlamı ve Temel Felsefe

- **Ürün:** MindLoom (ZihinOS) — Sıfır sürtünmeli fikir yakalama, Git-DAG versiyonlamalı fikir kuluçkası, iki katmanlı YZ araştırma laboratuvarı ve uygulama içi medya okuma/dinleme merkezi.
- **Birincil Kural (Zero-Friction UX):** Kullanıcıyı fikir yakalarken **asla** zorunlu başlık, klasör veya etiket seçmeye mecbur bırakma. Tek dokunuşla kaydet; sınıflandırma, başlıklandırma ve ilişkilendirmeyi arka planda asenkron olarak gerçekleştir.
- **Çok Kiracılı SaaS Hazırlığı (Day-1 Multi-Tenancy):** Sistem ilk gün tek kullanıcıyla başlasa bile her tablo, her API uç noktası ve her depolama yolu (`workspace_id` / `user_id`) çok kullanıcılı SaaS izolasyonuna göre yazılmalıdır. Sabit kodlanmış (hardcoded) tek kullanıcı varsayımı **kesinlikle yasaktır**.
- **Çok Dilli Yapı (i18n):** Arayüz metinlerini bileşen içine sabit Türkçe/İngilizce metin olarak gömme. Tüm kullanıcıya dönük metinler `tr` (varsayılan) ve `en` dil dosyalarından (`messages/tr.json`, `messages/en.json`) gelmelidir. Bölgesel iş araştırmalarında ülke, şehir ve para birimi (`TRY`, `USD`, `EUR` vb.) çalışma alanı/not bağlamından dinamik okunmalıdır.

---

## 2. Hedef Monorepo Dizin Yapısı (`pnpm` + `Turborepo`)

Kodlama aşamasında aşağıdaki çalışma alanı (workspace) sınırlarını koru:

```text
mindloom/
├── apps/
│   ├── web/                 # Next.js 15+ (App Router) — 3 Panelli Fikir Atölyesi, Zihin Ağı, Medya Odası
│   └── mobile/              # Expo React Native (Expo Router) — Hızlı Yakala, Offline Sync, Oynatıcı, Share Sheet
├── packages/
│   ├── shared/              # Ortak Zod şemaları, sabitler, i18n sözlükleri, yardımcı fonksiyonlar (UI bağımsız)
│   ├── db/                  # Supabase istemcileri, üretilmiş TypeScript tipleri, sorgu katmanı ve Offline kuyruk şeması
│   ├── ai/                  # Vercel AI SDK orkestratörü, OpenRouter/BYOK yönlendiricisi, ajan promptları ve araçları
│   └── ui-tokens/           # Ortak renk, tipografi ve tasarım jetonları (Web + Mobil tutarlılığı)
├── supabase/
│   ├── config.toml          # Supabase yerel ve üretim yapılandırması
│   ├── migrations/          # Sıralı PostgreSQL şema, indeks ve RLS migration dosyaları
│   ├── functions/           # Edge Functions (Telegram webhook, URL/Reader kazıyıcı, hızlı yakalama)
│   └── tests/               # RLS izolasyon ve şema doğrulama testleri
└── docs/                    # Baş Mimar tasarım, gereksinim, prototipleme ve SDLC dokümanları
```

- **Bağımlılık Yönü:** `apps/web` ve `apps/mobile` -> `packages/*` paketlerini içe aktarabilir. `packages/shared` hiçbir uygulama veya çerçeve (React/Next/Expo) bağımlılığı içeremez.

---

## 3. Veritabanı (PostgreSQL & Supabase) Zorunlu Güvenlik ve Performans Kuralları

`supabase/migrations/` altındaki tablolarda veya yeni eklenecek SQL kodlarında aşağıdaki kuralların ihlali **kritik hata** sayılır:

1. **Birincil Anahtarlar (`UUIDv7`):** Çevrimdışı (Offline-First) mobil istemcilerin çakışmasız ID üretebilmesi ve PostgreSQL B-tree indeks parçalanmasını (fragmentation) önlemek için tüm ana tablolarda varsayılan olarak `public.uuid_generate_v7()` kullanılmalıdır. Rastgele `gen_random_uuid()` (UUIDv4) büyük tablolarda birincil anahtar olarak tercih edilmemelidir.
2. **Her Tabloda RLS Zorunluluğu:** `public` şemasındaki **her tabloda** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` aktif olmalıdır.
3. **Performanslı RLS Politikaları:**
   - Politikada **asla** kullanımdan kaldırılmış `auth.role()` fonksiyonunu kullanma; doğrudan `TO authenticated` (veya gerekiyorsa `TO anon`) yan tümcesini kullan.
   - `auth.uid()` çağrılarını satır başına tekrar çalışmaması için **her zaman** alt sorguya al: `(select auth.uid()) = user_id` veya `(select private.is_workspace_member(workspace_id))`.
   - `UPDATE` politikalarında **hem** `USING` **hem de** `WITH CHECK` ifadelerini zorunlu olarak tanımla ve aynı tabloda mutlaka `SELECT` politikası bulunduğundan emin ol.
4. **Görünümler (`VIEW`) ve Fonksiyonlar (`SECURITY DEFINER`):**
   - Oluşturulan her `VIEW` tanımında `WITH (security_invoker = true)` kullanılmalıdır.
   - RLS'yi aşması gereken yardımcı fonksiyonlar yalnızca dışarıya kapalı `private` şemasında tanımlanmalı, `set search_path = ''` içermeli, içinde mutlaka `(select auth.uid())` doğrulaması yapmalı ve `PUBLIC, anon, authenticated` rollerinden doğrudan `EXECUTE` yetkisi geri alınmalıdır (`REVOKE EXECUTE`).
5. **Eksiksiz İndeksleme:** PostgreSQL yabancı anahtarları (Foreign Key) otomatik indekslemez. Her FK sütununa, RLS politikalarında geçen `workspace_id` / `user_id` sütunlarına, polimorfik `metadata jsonb` sütunlarına (`GIN jsonb_path_ops`) ve `pgvector` sütunlarına (`HNSW`) açıkça indeks eklenmelidir.
6. **Gizli Kasa (`is_vault`) ve YZ Mahremiyet Kilidi (`allow_ai_processing`):**
   - `mind_nodes.allow_ai_processing = false` olan hiçbir kayıt; Katman-1 sınıflandırıcıya, Katman-2 araştırma ajanlarına, harici STT/TTS/LLM API'lerine veya embedding üreticisine **kesinlikle gönderilemez**. `packages/ai` içindeki merkezi ağ geçidi (gateway) çağrı yapmadan önce bu bayrağı doğrulamak zorundadır.
7. **Gizli Anahtarlar:** `SUPABASE_SERVICE_ROLE_KEY`, OpenRouter sistem anahtarı veya kullanıcı BYOK anahtarları **asla** `NEXT_PUBLIC_*` veya `EXPO_PUBLIC_*` ortam değişkenlerine konulamaz ve istemci paketlerine sızdırılamaz.

---

## 4. Yapay Zeka Orkestrasyonu ve Maliyet Disiplini

- **Katman 1 (Otomatik Arka Plan):** Yalnızca düşük gecikmeli ve ekonomik modeller (örn. Gemini Flash / GPT-4o-mini / Groq Whisper) çalışır. Görevi: transkripsiyon, OCR, kart tipi tespiti, otomatik başlık/etiket, vektör embedding ve 2-3 başlangıç sorusu üretmektir.
- **Katman 2 (Kullanıcı Tetiklemeli Derin Ajanlar):** Web araması, Google Places lokasyon analizi ve çoklu persona ("Sanal Danışma Kurulu") yüksek token tüketir; **yalnızca kullanıcı açıkça tetiklediğinde** çalıştırılır.
- **Yapılandırılmış Çıktı:** Tüm ajan yanıtları `Zod` şemaları ile doğrulanmalı (`generateObject` / `streamObject`), ham metin ayrıştırma (regex ile JSON kesme) yapılmamalıdır.
- **Maliyet İzleme:** Her YZ çağrısı kullanılan model, girdi/çıktı token sayısı, kaynak (`platform_credit` vs `user_byok`) ve tahmini maliyet ile `ai_analyses` veya kullanım günlüğü tablosuna kaydedilmelidir.

---

## 5. Kodlama Standartları ve Doğrulama Adımları

- **Tip Güvenliği:** TypeScript `any` kullanımı yasaktır. Veritabanı şeması değiştiğinde `supabase gen types typescript` ile `packages/db` tipleri güncellenmelidir.
- **Hata Yönetimi:** Mobil yakalama akışında ağ hatası olursa veri asla kaybedilmemeli; önce yerel `expo-sqlite` kuyruğuna yazılıp bağlantı geldiğinde arka planda senkronize edilmelidir.
- **Değişiklik Sonrası Zorunlu Kontroller:**
  1. `pnpm lint`, `pnpm typecheck`, `pnpm test` ve varsa `pnpm build` hatasız geçmelidir.
  2. `node scripts/verify_sql_policy.mjs` her SQL/migration değişikliğinde hatasız geçmelidir.
  3. Docker/Supabase runtime mevcutsa `pnpm supabase:reset` ve `pnpm supabase:test` çalıştırılmalıdır. Runtime yoksa bu durum `PROJECT_STATE.md` içinde açıkça `NOT_RUN` olarak işaretlenmeli ve CI’daki Supabase pgTAP job’ı beklenmelidir.
  4. Veritabanı değişikliği yapıldıysa `pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql` senaryosu da doğrulanmalıdır.
  5. Markdown değişikliklerinde `npx markdownlint-cli` kontrolü hatasız geçmelidir.
  6. Detaylı mimari kararlar için her zaman `docs/01` - `docs/08` arasındaki ilgili dokümana başvur.

---

## 6. Çok Makineli Ajan Devir ve Git Protokolü

MindLoom iki Windows makinesi ve birden fazla kodlama ajanı ile geliştirilir. Tek doğruluk kaynağı **GitHub**, güncel devir kaydı **`PROJECT_STATE.md`**, açma/kapama prosedürü ise **`HANDOFF.md`** dosyasıdır.

### 6.1. Oturum Başlangıcı Zorunludur

Kod yazmaya başlamadan önce ajan şu adımları eksiksiz uygular:

1. `git status --short --branch` çalıştır ve mevcut değişiklikleri raporla. Sahibi bilinmeyen değişiklikleri silme, taşıma veya üzerine yazma.
2. `git fetch origin` çalıştır.
3. `AGENTS.md`, `HANDOFF.md`, `README.md` ve `PROJECT_STATE.md` dosyalarını oku.
4. `PROJECT_STATE.md` içindeki aktif GitHub Issue ve PR bağlantılarını oku.
5. Yerel branch, uzak branch ve state dosyası arasında tutarsızlık varsa kod yazma; kullanıcıya tutarsızlığı raporla.
6. Temiz çalışma ağacında ve upstream bağlı branch'te `git pull --ff-only` uygula. Çakışma varsa çözümü kullanıcıya sormadan zorla uygulama.
7. `PROJECT_STATE.md` içindeki doğrulama iddialarını Git geçmişi ve gerçek dosyalarla karşılaştır.
8. Kullanıcıya aktif milestone, Issue/PR, doğrulama durumu ve sıradaki ilk atomik adımı raporla.

OpenCode’ta `/session-start`, Windows’ta ise şu komut kullanılır:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1
```

`-Device` bayrağı adb/Expo Go hazırlığını, `-SkipSupabase` Docker olmayan ortamı kapsar.

### 6.2. Handoff Zorunludur

Oturum sonunda ajan:

0. `HANDOFF.md` kapanış akışını izler ve `handoff-close.ps1` çalıştırır.
1. Tüm diff’leri gözden geçirir.
2. Değişen dosyalara göre zorunlu kontrolleri çalıştırır. Çalıştırılmayan her kontrol için `NOT_RUN` yazar; asla `PASSED` deme.
3. GitHub Issue ve PR açıklamalarını günceller.
4. `PROJECT_STATE.md` içinde şu alanları günceller:
   - aktif durum, milestone, branch, Issue ve PR,
   - tamamlanan işler,
   - doğrulama tablosu,
   - sıradaki en fazla 3 atomik adım,
   - blokajlar ve yeni makine gereksinimleri.
5. Devir dosyasına **secret**, **kişisel not içeriği** veya **makineye özel mutlak yol** yazmaz.
6. Değişiklikleri mantıklı atomik commit’lere böler ve feature branch’ini push’lar.
7. Aşağıdaki doğrulamayı hatasız geçene kadar tekrar çalıştır ve `git status --porcelain` boş değilse handoff hazır değildir:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1
   ```

OpenCode’ta `/handoff` komutu bu akışı uygular.

### 6.3. Git Güvenlik Kuralları

- `main` dalına doğrudan push yapma; her iş için kısa ömürlü bir feature branch ve PR aç.
- GitHub Free private depoda branch protection desteklenmediği için bu kural teknik zorunluluk değil süreç zorunluluğudur; ihlal edilemez.
- Force push, `git reset --hard`, `git clean -fd`, `git clean -df` ve `git branch -D` gibi yıkıcı komutlar kullanıcı onayı olmadan çalıştırılmaz.
- PR merge işlemi yalnızca CI kontrolleri başarılı olduktan sonra yapılır.
- Geçici branch’ler merge sonrası yerelden ve uzaktan temizlenir.
- Git geçmişine `.env`, API anahtarı, service key, sertifika veya kullanıcı notu ekleme.
- Secret taraması (gitleaks) CI’de zorunludur.

### 6.4. Sesli Asistan (Siri/Gemini) Kuralı

- Sistem asistanı entegrasyonları yalnızca [`docs/08-mobil-asistan-yakalama-mimarisi.md`](./docs/08-mobil-asistan-yakalama-mimarisi.md) içindeki offline-first ve idempotent sözleşmeye göre geliştirilir.
- Asistan komutu, mevcut capture kuyruğunun dışında ikinci bir kayıt yolu açmaz.
- Asistan kaydı Vault moduna alınmaz.
- Not içeriği native log, analytics, crash report veya CI çıktısına yazılmaz.
- Native invocation acknowledge işlemi yalnızca yerel kalıcı yazım tamamlandıktan sonra yapılır.
- iOS cihaz testi yoksa kod tamamlandı denilir ama Siri kabul testi `BLOCKED_DEVICE_REQUIRED` olarak raporlanır.
