# 07 — Yazılım Geliştirme Yaşam Döngüsü (SDLC) ve Antigravity / OpenCode Geliştirme Rehberi

Bu doküman, **MindLoom (ZihinOS)** projesinin prototip aşamasından binlerce kullanıcılı ticari bir SaaS ürününe büyürken izleyeceği **Uzman Yazılım Geliştirme Yaşam Döngüsünü (SDLC)**, **CI/CD & Dağıtım Mimarisini**, **Yapay Zeka Kalite Kapılarını (AI Evals)** ve **Antigravity / OpenCode için Adım Adım Kodlama Komut Kitapçığını** tanımlar.

---

## 1. MindLoom Modern AI-Native SDLC Döngüsü

Geleneksel SDLC süreçleri yapay zeka ajanları barındıran ve hem Web hem Mobil istemcisi olan sistemler için yetersiz kalır. MindLoom için **7 Aşamalı Kapalı Çevrim SDLC** uygulanır:

```mermaid
flowchart TB
    S1["1. Gereksinim & Şema-Öncelikli Tasarım\n(docs/03 + Zod & SQL Tasarımı)"] --> S2["2. Veritabanı Evrimi & Tip Üretimi\n(Supabase Migration -> RLS Testi -> gen types)"]
    S2 --> S3["3. Ajan Destekli Paralel Geliştirme\n(Antigravity / OpenCode + AGENTS.md)"]
    S3 --> S4["4. Otomatik Kalite Kapıları & YZ Evals\n(Typecheck, Birim Test, RLS Smoke, Prompt Eval)"]
    S4 --> S5["5. İzole Önizleme Ortamı (Preview)\n(Vercel PR Preview + Supabase Branch + EAS Preview)"]
    S5 --> S6["6. Canlıya Kesintisiz Dağıtım (CD)\n(DB Push -> Vercel Prod -> Expo EAS OTA Update)"]
    S6 --> S7["7. Gözlemlenebilirlik & Maliyet Telemetrisi\n(Sentry, Token/Maliyet Analizi, Kullanıcı Geri Bildirimi)"]
    S7 -.->|"Yeni İyileştirme Döngüsü"| S1
```

---

## 2. Ortam Yönetimi ve Dağıtım (Deployment) Mimarisi

İlk günden online çalışan bir uygulamada canlı veriyi bozmadan yeni özellik geliştirmek için **3 Ortam Kuralı** uygulanır:

| Ortam | Web (`apps/web`) | Mobil (`apps/mobile`) | Veritabanı (`supabase/`) | Kullanım Amacı |
| :--- | :--- | :--- | :--- | :--- |
| **Local (Yerel)** | `localhost:3000` | Expo Dev Client (LAN) | `supabase start` (Yerel Docker) | Günlük geliştirme, yeni şema denemeleri ve çevrimdışı testler. |
| **Staging / Preview** | Vercel PR Preview URL | EAS Preview Kanalı | Supabase Branch / Staging Projesi | Her yeni özellik dalının (`feat/*`) canlıya alınmadan önce gerçek bulutta doğrulanması. |
| **Production (Canlı)** | Ana Domain (Vercel) | App Store / Google Play + **EAS Update (OTA)** | Supabase Production (Günlük yedekli + PITR) | Sizin ve gelecekteki SaaS kullanıcılarının gerçek zihin veritabanı. |

### Mobil Güncelleme Hızı Sırrı: `Expo EAS Update (OTA)`
Normalde mobil uygulamada bir butonu veya YZ ekranını değiştirdiğinizde Apple/Google mağaza onayı 1–3 gün sürer. MindLoom'da **yerel (native) modüller değişmediği sürece** tüm TypeScript/React arayüz ve iş mantığı güncellemeleri `eas update --branch production` komutuyla **30 saniye içinde** doğrudan telefonunuza havadan (*Over-The-Air*) iner!

---

## 3. Kalite Güvencesi, Güvenlik ve Yapay Zeka Test Stratejisi

Her `main` dalı birleştirmesinde (GitHub Actions CI) aşağıdaki **4 Kalite Kapısı** otomatik çalışmalıdır:

1. **Statik Analiz ve Tip Kapısı:** `pnpm turbo run lint typecheck` — Veritabanından üretilen tiplerle Web ve Mobil kodunun %100 uyumlu olduğunu doğrular.
2. **Veritabanı ve RLS İzolasyon Kapısı:** Geçici yerel Supabase konteynerinde tüm migrationlar koşturulur ve [`supabase/tests/rls_and_schema_smoke_test.sql`](../supabase/tests/rls_and_schema_smoke_test.sql) çalıştırılarak hiçbir tabloda RLS açığı veya indekssiz Foreign Key olmadığı kanıtlanır.
3. **Mahremiyet Duvarı Birim Testleri (`packages/ai`):** `allow_ai_processing = false` veya `is_vault = true` olan düğümlerle AI Gateway çağrıldığında sahte (mock) HTTP istemcisine **sıfır istek** çıktığını doğrulayan zorunlu birim testi.
4. **Yapay Zeka Çıktı Kalite Testleri (*AI Evals*):**
   - 20 gerçekçi Türkçe ve İngilizce test girdisi (*"Kadıköy'de makarnacı açmak"*, *"Inception izle"*, *"Yarın sabah 9'da Selim'le konuşacağımız konuyu hatırlat"*, *"Spotify podcast linki"*) ile **Ajan 1** ve **Ajan 3** şema doğruluğu test edilir; model güncellemelerinde kalite düşüşü (*regression*) anında yakalanır.

---

## 4. Gözlemlenebilirlik, Yedekleme ve Maliyet Kontrolü

- **Hata İzleme:** Hem `apps/web` hem `apps/mobile` hem de arka plan işçilerinde **Sentry** entegrasyonu (hassas not içerikleri `beforeSend` kancasında maskelenerek — PII scrubbing!).
- **YZ Bütçe Sigortası:** `workspaces.monthly_ai_credit_limit_usd` alanı her Katman-2 çağrısı öncesi kontrol edilir; olağandışı bir döngü veya hata durumunda API faturasının kontrolden çıkması engellenir.
- **Veri Kaybı Koruması:** Canlı Supabase projesinde günlük otomatik yedekleme + **Point-in-Time Recovery (PITR)** ve kullanıcının kendi isteğiyle tetikleyebildiği tam `Markdown + JSON` dışa aktarım.

---

## 5. Antigravity & OpenCode İçin Adım Adım Geliştirme Komut Kitapçığı (Sprint Prompt Playbook)

Projeyi kodlamaya başlarken Antigravity veya OpenCode'a *"Bütün uygulamayı tek seferde yaz"* demek yerine aşağıdaki **8 sıralı mühendislik komutunu** adım adım verin. Her adım [`AGENTS.md`](../AGENTS.md) ve `docs/` altındaki mimari dokümanlara referans verir ve bir önceki adımın sağlam temeli üzerine oturur:

---

### 🔹 Adım 1: Turborepo İskeleti ve Veritabanı Paketi Kurulumu
```text
AGENTS.md ve docs/02-sistem-mimarisi-ve-katmanlar.md kurallarına uyarak çalışma alanında pnpm + Turborepo monorepo iskeletini kur:
1. apps/web (Next.js 15 App Router, TypeScript strict, Tailwind v4, next-intl tr/en altyapısı),
2. apps/mobile (Expo Router, TypeScript strict, NativeWind, i18next tr/en altyapısı),
3. packages/shared (Zod şemaları, kart türleri, evrim aşamaları, UUIDv7 üretici ve ortak i18n anahtarları),
4. packages/db (Supabase SSR ve mobil istemci fabrikaları + supabase/migrations şemasına birebir karşılık gelen TypeScript veritabanı tipleri).
Tüm paketlerde `pnpm turbo run typecheck` hatasız geçene kadar doğrula.
```

### 🔹 Adım 2: Kimlik Doğrulama, Çok Kiracılı Çalışma Alanı ve Web 3-Sütunlu Atölye
```text
AGENTS.md ve docs/05-veritabani-ve-versiyonlama-mimarisi.md'yi baz alarak:
1. Supabase Auth (E-posta + OAuth) akışını apps/web ve apps/mobile üzerinde kur; oturum açan kullanıcının varsayılan Workspace bilgisini yükle.
2. apps/web içinde 3 sütunlu Fikir Atölyesi yerleşimini (Sol: Gelen Kutusu ve Tohum/Filiz/Proje aşamaları, Orta: Canlı Ana Doküman ve Timeline listesi, Sağ: YZ/Bağlantı paneli) ve küresel Ctrl+K hızlı yakalama modalını kodla.
3. İlk metin yakalama ve aşama değiştirme işlemlerini gerçek Supabase mind_nodes ve timeline_entries tablolarına bağla.
```

### 🔹 Adım 3: Mobil Sıfır Sürtünmeli Yakalama ve Offline-First Senkronizasyon
```text
docs/02-sistem-mimarisi-ve-katmanlar.md (Katman 1 & 2) ve FR-CAP-01..04 gereksinimlerine göre apps/mobile içinde:
1. Uygulama açılır açılmaz <500ms'de hazır olan Hızlı Yakala (Bas-Konuş Ses Kaydı, Hızlı Metin ve Kamera/Görsel seçici) + Bugünün Akışı ekranını geliştir.
2. expo-sqlite üzerinde çevrimdışı yakalama kuyruğunu (UUIDv7 ve client_mutation_id ile idempotent sync) kur; internet yokken kaydedilen ses ve notların bağlantı geldiğinde Supabase Storage ve mind_nodes tablosuna otomatik senkronize olmasını sağla.
```

### 🔹 Adım 4: Merkezi AI Gateway, BYOK ve Katman-1 Otomatik Zenginleştirici
```text
docs/04-yapay-zeka-ajan-ve-arastirma-mimarisi.md kurallarına göre packages/ai paketini ve arka plan işleyici uç noktalarını oluştur:
1. allow_ai_processing = false ve is_vault kurallarını zorunlu denetleyen Privacy Guard ile OpenRouter + kullanıcı BYOK anahtar çözümleyicisini yaz (birim testleriyle doğrula).
2. Ses kayıtları için STT (Groq Whisper / Deepgram), görseller için Vision OCR ve yeni düğümler için Ajan 1 (Tier1EnrichmentSchema: otomatik başlık, kart türü, etiketler, doğal dil hatırlatıcı çıkarımı ve ilk 3 Sokratik soru) boru hattını kur.
3. Embedding üretimi ve match_related_nodes RPC ile otomatik Zihin Ağı (node_links) bağlama akışını devreye al.
```

### 🔹 Adım 5: Canlı Doküman Sentezleyici, Zaman Makinesi (Diff/Rollback) ve A/B Senaryo Dallanması
```text
docs/05-veritabani-ve-versiyonlama-mimarisi.md ve FR-VER-03..06 gereksinimlerine göre:
1. Ajan 5 (Canlı Doküman Sentezleyici) ile yeni timeline_entries eklemelerini ana dokümana birleştirip yeni node_versions (v2, v3...) üreten akışı kur.
2. İki versiyon arasındaki metin farkını gösteren Diff View ve eski versiyona veri silmeden geri dönen Rollback özelliğini ekle.
3. Bir fikirden alternatif senaryo dalı (node_branches — A Planı vs B Planı) oluşturma ve dalları yan yana kıyaslama ekranını kodla.
```

### 🔹 Adım 6: YZ Fikir Laboratuvarı (5N1K Koçu, Bölge/Pazar Araştırmacısı ve Sanal Kurul)
```text
docs/04-yapay-zeka-ajan-ve-arastirma-mimarisi.md içindeki Katman-2 ajanlarını hayata geçir:
1. Ajan 2: İnteraktif Sokratik 5N1K Fikir Koçu (olgunluk skoru + tıklamalı/sesli soru-cevap).
2. Ajan 3: Tavily Web Search ve Google Places API araçlarını kullanan Otonom Bölge & Pazar Araştırma Ajanı (rakip yoğunluğu, müşteri yorumlarındaki fırsat boşlukları, tahmini sermaye tablosu ve kaynak linkleri).
3. Ajan 4 & 6: Sanal Danışma Kurulu / Şeytanın Avukatı (SWOT + Lean Canvas) ve olgunlaşan fikri tek tıkla project_tasks görev listesine dönüştüren MVP çıkarıcı.
```

### 🔹 Adım 7: Medya Okuma/Dinleme Odası ve Zaman Damgalı Fikir Çapası
```text
docs/02-sistem-mimarisi-ve-katmanlar.md (Katman 6) ve FR-MED-01..06 gereksinimlerine göre Kütüphane modülünü inşa et:
1. Film/dizi (TMDB) ve kitap (Google Books/OpenLibrary) otomatik zengin kart çekicisini bağla.
2. Web makaleleri için Readability tabanlı Temiz Okuma Modu (Reader View), cümle altını çizme (media_highlights) ve TTS sesli okuma özelliğini ekle.
3. YouTube, Spotify ve Podcast RSS içerikleri için uygulama içi Gömülü Oynatıcı + Mini-Player ve o anki saniyeyi (timestamp_seconds) yeni bir fikir düğümüne çift yönlü bağlayan "Bu Saniyeye Fikir Bağla" özelliğini kodla.
```

### 🔹 Adım 8: Akıllı Hatırlatıcılar, Share Sheet, Telegram Botu, Gizli Kasa ve Veri Dışa Aktarma
```text
FR-CAP-05..07, FR-REM-01..03 ve FR-SEC-02..04 gereksinimlerini tamamla:
1. Vadesi gelen reminders kayıtları için Expo Push + Web Push + Telegram bildirim işçisini, Haftalık Serendipity özetini ve "Şu an X dk boşum" Mod Asistanını kur.
2. Mobil Share Sheet (expo-share-intent) entegrasyonunu ve Telegram Bot yakalama Edge Function webhook'unu bağla.
3. Biyometrik kilitli (expo-local-authentication / PIN) Gizli Kasa görünümünü ve tüm zihin dünyasını Markdown + JSON ZIP olarak dışa aktaran Export servisini tamamla.
```

---

## 6. Çok Makineli Ajan Devir Protokolü (GitHub + `PROJECT_STATE.md`)

MindLoom iki Windows geliştirme makinesi ve birden fazla kodlama ajanı ile geliştirilir. Bu süreçte tek doğruluk kaynağı **GitHub**; güncel devir kaydı **`PROJECT_STATE.md`** dosyasıdır.

### 6.1. Session başlangıç protokolü

OpenCode kullanıcısı `/session-start` komutunu, diğer ajanlar ise aşağıdaki adımları uygular:

1. `git status --short --branch` ile bilinmeyen değişiklikleri kontrol et; kullanıcıya ait olabilecek dosyaları silme veya üzerine yazma.
2. `git fetch origin` çalıştır.
3. `AGENTS.md`, `README.md` ve `PROJECT_STATE.md` dosyalarını oku.
4. `PROJECT_STATE.md` içindeki aktif Issue ve PR bağlantılarını aç.
5. Yerel branch, uzak branch ve state dosyası arasında tutarsızlık varsa dur ve rapor ver.
6. Çalışma ağacı temizse ve branch upstream’e bağlıysa `git pull --ff-only` uygula.
7. State dosyasındaki doğrulama sonuçlarını körü körüne kabul etme; Git geçmişi ve değişen dosyalarla karşılaştır.
8. Kullanıcıya güncel milestone, aktif Issue/PR, doğrulama durumu ve sıradaki ilk atomik adımı raporla.

Windows makinelerde aynı kontroller şu betikle çalıştırılabilir:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1
```

### 6.2. Handoff protokolü

Oturum sonunda `/handoff` komutu şu akışı uygular:

1. Tüm diff’leri gözden geçir.
2. Değişen dosyalara göre zorunlu kontrolleri çalıştır.
3. Çalıştırılmayan testi asla `PASSED` yazma; `NOT_RUN` ve gerekçesini belirt.
4. GitHub Issue ve PR açıklamalarını güncelle.
5. `PROJECT_STATE.md` dosyasını güncelle:
   - aktif durum, milestone, branch, Issue ve PR,
   - tamamlanan işler,
   - doğrulama tablosu,
   - sıradaki en fazla 3 atomik adım,
   - blokajlar ve yeni makine gereksinimleri.
6. Secret, kişisel not içeriği veya makineye özel mutlak yol yazma.
7. Değişiklikleri commit et ve feature branch’i push’la.
8. Aşağıdaki doğrulamayı çalıştır ve tüm hataları düzelt:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1
   ```

9. `git status --porcelain` boş değilse handoff hazır değildir.
10. Kullanıcıya branch, commit, PR URL ve kalan blokajları raporla.

### 6.3. GitHub Free güvenlik disiplini

GitHub Free üzerindeki private depoda branch protection/ruleset özelliği kullanılamaz. Bu nedenle M01’de şu kurallar geçerlidir:

- `main` dalına doğrudan push yapılmaz; her iş kısa ömürlü bir branch ve PR ile taşınır.
- PR, CI kontrolleri geçmeden merge edilmez.
- Force push, `git reset --hard`, `git clean -fd`, `git branch -D` gibi yıkıcı işlemler agent izniyle engellenir veya kullanıcı onayı ister.
- Production deploy veya gerçek kullanıcı verisi kabulünden önce GitHub planı yeniden değerlendirilir.
- CI'da gitleaks secret taraması zorunludur; `.env` ve credential dosyaları Git'e alınmaz.

### 6.4. Mevcut CI kapıları

M01 sonrası her PR ve `main` push’unda şu kontroller çalışır:

| Kapı | Amaç |
| :--- | :--- |
| **Markdown quality** | README, AGENTS, state ve docs dosyalarında tutarlı biçim |
| **SQL and RLS policy** | RLS kapsamı, UPDATE politikaları, view güvenliği ve `SECURITY DEFINER` kuralları |
| **Whitespace check** | Satır sonu bozuklukları ve çakışma işaretleri |
| **Secret scan** | Git geçmişinde credential sızıntısı taraması |

Uygulama kodu eklendiğinde bu kapılara `typecheck`, `lint`, `unit test`, Supabase migration testleri, AI privacy testleri ve native build kontrolleri eklenir.

### 6.5. Sesli asistan iş paketleri

Sesli asistan gereksinimleri `docs/08-mobil-asistan-yakalama-mimarisi.md` ile yönetilir. Bu iş paketleri çekirdek capture omurgası hazır olmadan önce uygulama koduna alınmaz. iOS cihaz bulunana kadar Siri kabul testi kod düzeyinde tamamlansa bile `BLOCKED_DEVICE_REQUIRED` olarak izlenir.
