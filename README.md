# MindLoom (ZihinOS) 🧠✨

> **"Dağınık düşünceleri 1 saniyede yakalayan, versiyonlayarak büyüten, yapay zeka ajanlarıyla araştırıp somut projelere dönüştüren ve zihin dünyasındaki tüm medya içeriklerini anlamlandıran Yaşayan İkinci Beyin Sistemi."**

**MindLoom** (Türkçe arayüz kimliğiyle **ZihinOS**), klasik not alma uygulamalarının yarattığı *"klasör seçme, başlık bulma ve unutulmuş not mezarlığı"* sorununu ortadan kaldırmak üzere tasarlanmış; **Web (Next.js)** ve **Mobil (Expo React Native)** tabanlı, ilk günden canlıya (online) ve **çok kullanıcılı SaaS (Multi-Tenant)** ölçeğine hazır bir **Fikir Kuluçkası & Kişisel Bilgi/Medya İşletim Sistemidir**.

---

## 🚦 Güncel Proje Durumu

Bu depo **public** ve kaynak-görünür (source-available) durumdadır; açık kaynak lisansı verilmemiştir. Tüm haklar saklıdır; ayrıntı [`LICENSE`](./LICENSE) dosyasındadır.

- GitHub deposu: [`cgportakal/mindloom`](https://github.com/cgportakal/mindloom) — **public**
- Özgün Antigravity başlangıcı: `baseline/antigravity`
- Proje sürümü: `v0.2.0` (2026-12-17; çalışma alanı, web, mobil ve ortak paketler, `apps/mobile/app.json` dahil).
- Uygulama simgesi: Zihinos neon beyin simgesi; mobil Expo `icon`/`adaptiveIcon` (`apps/mobile/assets`), web favicon/PWA/apple-touch-icon ve manifest (`apps/web/public`, `manifest.webmanifest`).
- Güncel ajan devir kaydı: [`PROJECT_STATE.md`](./PROJECT_STATE.md)
- Güncel durum (2026-12-29): FAZ 1–5 ürün dilimleri tamamlandı (F5e WhatsApp hesap bekliyor); production canlıda — Vercel `https://mindloom-sable.vercel.app`, Supabase Cloud 39 migration, GitHub Actions `production-workers` cron'u ve sunucu medya runtime'ı (`ubuntu-latest` runner'da FFmpeg + LibreOffice, PR #176). P0-5 uzak `backup:db` + `verify:backup` + Scratch restore, P1-1 güvenlik paketi, P1-2 canlı YZ/katalog kabul turları, P1-3 gözlemlenebilirlik + maliyet alarmı, P1-4 özel SMTP, Sentry Next.js SDK tamamlandı; P1-7 M-AI-1 Sokratik koç, M-AI-2 belge sentezi, M-AI-3 pazar araştırması, M-AI-4 danışma kurulu ve M-AI-5 aksiyon planı native UI tamamlandı (PR #215/#217/#219/#221/#223); derin denetim A1 (SEC-1/PKG-01) xlsx güvenlik düzeltmesi tamamlandı (PR #225, 2026-12-27; SheetJS 0.20.3 tarball, CI audit adımı); P1-6 nicel NFR ölçümleri tamamlandı (PR #227, `docs/13-nfr-olcum-raporu.md`: text P95 2.05 ms, vector P95 247.06 ms @100k; birleşik hybrid yok → NFR-PERF-02 FAILED, AUD-PERF açık; NFR-COST-01 $0.000111 PASSED; 597 Vitest + 68 node:test); derin denetim AUD-PKG-02 (SEC-2) stub fail-open kapatma tamamlandı (PR #229, 2026-12-28; 602 Vitest + 69 node:test); derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu tamamlandı (PR #231, 2026-12-28; 608 Vitest + 69 node:test); derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı tamamlandı (PR #233, 2026-12-28; 614 Vitest + 69 node:test); derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı tamamlandı (PR #235, 2026-12-28; 618 Vitest + 69 node:test); derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü tamamlandı (PR #237, 2026-12-28; 633 Vitest + 69 node:test; web error/global-error/loading + skeleton, server query error helper, mobil ErrorBoundary + lazy bridge guard, proxy pre-streaming 404 guard); derin denetim AUD-PKG-07 (UI-1) mobil editör state desync tamamlandı (PR #240, 2026-12-28; 639 Vitest + 69 node:test; latest-wins load guard, dirty/editing belge koruması, AI panel ilgili dilim yenileme); derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi tamamlandı (PR #242, 2026-12-28; 660 Vitest + 69 node:test; auth hata kodu→tr/en i18n eşlemesi, login/callback catch+retry, `void` `.catch`/mounted guard, `SyncResult` workspaceError, full-jitter backoff + max 10 deneme/manuel retry, planlı poll); derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği tamamlandı (PR #244, 2026-12-28; 667 Vitest + 69 node:test; 314 pgTAP assertion / 26 dosya; person-scoped BYOK RLS + güvenli kolon grant'leri + workspace kapsamlı RPC'ler, export workspace filtresi, documents/videos `created_by` + atomik `create_attachment_capture` RPC, `applyIdeaEnrichment` `AI_BLOCKED` + locale duyarlı özet, default privileges authenticated DML kaldırıldı); derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı tamamlandı (PR #246, 2026-12-28; 675 Vitest + 69 node:test; ana sayfa reminders UPDATE GET render'dan `markDueReminders` + `ReminderAutoSync`'e taşındı, `Promise.all` + `Suspense` skeleton streaming, `serendipity-data` bounded SQL, AI panelleri + `ArticleReader`/`TtsProvider` lazy chunk split + `PanelSkeleton`, export `generateNodeStream` streaming + 3/10 dk rate limit + 200 MB ek sınırı; build chunk split doğrulandı; export ölçümü `NOT_RUN`, cihaz smoke `NOT_RUN`); derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik tamamlandı (PR #249, 2026-12-28; `expo-localization` + `LocaleProvider`/`useMessages`, hardcoded tr sözlük/tarih temizliği, 9 yeni tr/en anahtar, fikir/vault FlatList sayfalama+arama, lazy/collapsible AI panelleri, a11y rolleri/liveRegion; 133 mobile test, 686 Vitest + 69 node:test); derin denetim AUD-PKG-12 (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8) web sertleştirme ve UX ince ayar tamamlandı (PR #251, 2026-12-28; CSP explicit host allowlist + iframe sandbox/referrerPolicy + embed whitelist, capture/upload guard/abort/timeout, reader rAF+memo, proxy claims/session gating, server-only admin; 6 yeni web test, 692 Vitest + 69 node:test); derin denetim AUD-PKG-13 (RES-5 + RES-8 + PERF-3 + PERF-5 + PERF-6 + RES-9) medya dayanıklılığı ve fan-out tamamlandı (PR #256, 2026-12-28; native streaming upload + boyut/timeout, web ham stream upload, yerel dosya temizliği + orphan sweep, signed URL batch + sınırlı eşzamanlılık, mobil FlatList/RefreshControl + memo + player mount-on-play; 27 yeni Vitest, 719 Vitest + 69 node:test; cihaz smoke `NOT_RUN`); kalite skill'leri proje düzeyinde aktif (25 skill); derin denetim AUD-PKG-14 (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7) tip güvenliği ve mimari parçalama tamamlandı (PR #264, 2026-12-29; 725 Vitest + 69 node:test; 24 tablolu Database tipleri + typed SupabaseClient, cast 46→41, shared formatMoney/entryTypeLabel, ui-tokens CSS köprüsü, AI gateway/prompts/stub modül ayrımı, google.ts mojibake normalize); derin denetim AUD-PKG-15 (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7) navigasyon ve UX tutarlılığı tamamlandı (PR #272, 2026-12-29; 731 Vitest + 69 node:test; mobil AppHeader/replace, ListSkeleton, capture severity+retry; web topbar wrap, tek sütun ana sayfa, segment loading skeleton, LiveStatus aria-live; görsel taşma/CLS `NOT_RUN`); derin denetim AUD-PKG-16 (SEC-7+SEC-8+SEC-9+SEC-10+SEC-13+SEC-14+SEC-15) API ve platform güvenlik sertleştirmesi tamamlandı (PR #274, 2027-01-01; 745 Vitest + 69 node:test; explicit cookie/Origin, auth-önce 64 KiB body, worker secret, web storage fail-closed, URL safety + DB constraint; 317 pgTAP / 27 dosya; yerel pgTAP `NOT_RUN`, CI PASSED); AUD-PERF performans remediasyonu tamamlandı (PR #276, 2027-01-02; 747 Vitest + 70 node:test; hibrit `hybrid_search_nodes` RPC + web arama entegrasyonu + nfr-measure hibrit ölçümü; 323 pgTAP / 28 dosya; yerel P95 ölçümü `NOT_RUN`, CI pgTAP PASSED); P2-1 F4d Plan/ödeme akışı tamamlandı (PR #278, 2027-01-03; 765 Vitest + 70 node:test; plan kataloğu, Stripe checkout/webhook, billing RLS/RPC, `/settings/plan`, plan-aware kota; 330 pgTAP / 29 dosya; canlı Stripe sandbox `NOT_RUN`, CI pgTAP PASSED); sıradaki dilim P2-2 Görsel Zihin Ağı (React Flow) UI. Kalan manuel işler: opsiyonel `EXPO_ACCESS_TOKEN`.
- Veri katmanı paketi (`@mindloom/db`): `PUBLIC_TABLES` ve `MindNodeSummary` sözleşmeleri; Supabase migration tanımlarıyla çapraz kontrol yapan 5 Vitest testi.
- Gizli Kasa (FR-SEC-02): web'de Kasa PIN'i, mobilde biyometrik/cihaz doğrulaması veya PIN; Vault notları varsayılan liste/aramada gizlenir ve AI işlemesine kapalıdır.
- Medya katalog kartları (FR-MED-06): film/dizi için TMDB (anahtar varsa), kitaplar için Google Books → OpenLibrary canlı arama ve stub; medya odasında afiş/kapak, yönetmen/yazar, yıl, özet ve puanlı kartlar.
- Boş zaman ve mod asistanı (FR-REM-03): ana sayfada 10/30/45+ dk ve mod (Odaklanma, Okuma, Dinlenme/İzleme) veya Akşam Film Modu seçimiyle süreye/türe uygun 3 gerekçeli öneri.
- Ana ekran widget'ı (FR-CAP-06): Android'de `MindLoomCaptureWidget` (Sesli Not / Hızlı Metin) tek dokunuşla uygulamayı `mindloom://capture` ile açıp ses kaydını başlatır veya metin girişine odaklanır; Expo Go'da çalışmaz, development build gerektirir. iOS widget layout'u hazırdır; iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.
- Video yükleme ve transkript (F5f): fikir detayında 50 MB'a kadar MP4/WebM/MOV/M4V video yükleme (web + mobil); `media_processing` worker'ı `ffmpeg` ile sesi ayırır, STT sağlayıcısıyla transkript üretir ve zaman tünelinde gösterir.
- Aktif geliştirme modeli: iki Windows makinesi, kısa ömürlü branch + PR + CI
- Ajan kuralları: [`AGENTS.md`](./AGENTS.md)
- OpenCode oturum komutları: `/session-start` ve `/handoff`
- Mevcut CI: path filtreli **quality**, **web**, **mobile** ve **database** iş akışları; secret taraması gitleaks ile
- Sesli asistan hedefi: Siri (iOS App Intents) ve Gemini (Android 16+ AppFunctions)
- Güvenlik açığı bildirimi: [`SECURITY.md`](./SECURITY.md)
- Bilinen sınırlar:
  - Public repo olduğu için standart GitHub-hosted runner dakikaları ücretsizdir; self-hosted runner gerekmez.
  - Production canlıda: Vercel `https://mindloom-sable.vercel.app` (`GET /api/health` 200), Supabase Cloud şeması/yetkileri (39 migration), GitHub Actions `production-workers` cron'u ve server media worker (`ubuntu-latest` üzerinde apt `ffmpeg` + LibreOffice) çalışıyor; ayrıntı [`docs/11`](./docs/11-production-deploy-runbook.md). Bulut yedek/PITR Free plan riski yazılı kabul edildi (`ACCEPTED_RISK`); P0-5 uzak haftalık `backup:db` + `verify:backup` + Scratch restore tatbikatı PASSED; P1-4 özel SMTP Supabase Dashboard'da etkin ve `/otp`→magiclink girişi PASSED; manuel kalan iş yalnızca opsiyonel `EXPO_ACCESS_TOKEN`.
  - Fiziksel iPhone ve Apple Developer Program hesabı henüz yok; Siri ve iOS widget cihaz kabulü `BLOCKED_DEVICE_REQUIRED`. iOS SwiftUI widget layout'u hazırdır.
  - Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektirir; WhatsApp Cloud API hesabı henüz yoktur.
  - Expo Go özel `mindloom://` şemasını ve widget/Share Sheet gibi native modülleri desteklemez; development build gerekir. Development build JS paketini Metro'dan alır; bağımsız preview/production APK için EAS ortam değişkenleri ve bulut Supabase gerekir.
  - `TMDB_API_KEY` yoksa film/dizi kartları stub üretir; Google Books hata/limit durumunda OpenLibrary yedeği kullanılır.
  - Eski `.doc`/`.xls` belge dönüştürme yerelde LibreOffice gerektirir (Windows/macOS standart kurulum otomatik algılanır, `LIBREOFFICE_PATH` ile geçersiz kılınabilir); kurulu değilse `CONVERTER_MISSING` döner. Production medya worker'ı GitHub Actions `ubuntu-latest` runner'ında `libreoffice-writer libreoffice-calc` kurarak çalışır (PR #176; `.doc`/`.xls` smoke PASSED); Vercel `/api/media/worker` serverless'ta LibreOffice yoktur; ayrıntı `docs/11` §5.3.
  - Video transkripti `ffmpeg` gerektirir (`PATH` veya `FFMPEG_PATH`; Windows'ta yaygın kullanıcı kurulumları otomatik algılanır); yoksa video işleri `FFMPEG_MISSING` ile başarısız arşivlenir. Production'da medya kuyruğu GitHub Actions `ubuntu-latest` runner'ında `ffmpeg` kurularak `media-worker-once.ts` ile işlenir (PR #176; video transkript smoke PASSED); Vercel serverless'ta ffmpeg yoktur; ayrıntı `docs/11` §5.4.

---

## 🎯 Temel Değer Önerisi

1. **Sıfır Sürtünmeli Yakalama (Zero-Friction Capture):** Hareket halindeyken sesli not, tek tıkla metin, fotoğraf/ekran görüntüsü (OCR), video (transkript), PDF/DOCX/XLSX belge, iOS/Android *Paylaş (Share Sheet)* menüsü, Ana Ekran Widget'ı veya Telegram botu (WhatsApp hesabı açılınca planlı) üzerinden saniyeler içinde yakalama. Başlık veya kategori seçmeye zorlamaz; çevrimdışı (Offline-First) çalışır.
2. **Evrimsel Yaşam Döngüsü ve Zaman Makinesi (Git-DAG Versiyonlama):** Notlar statik metinler değildir. `Tohum (Seed)` → `Filiz (Sprout)` → `Aktif Proje (Project)` → `Arşiv` evrelerinden geçer. Eklenen her ses, görsel ve metin kronolojik **Gelişim Akışı (Timeline)** içinde tutulur; yapay zeka bunları en üstteki **Canlı Ana Dokümana** sentezleyerek `v1, v2, v3...` versiyonları üretir. Ayrıca fikirler **A Planı / B Planı** şeklinde dallanabilir (*Branching / Pivot*).
3. **İki Katmanlı Yapay Zeka Fikir Laboratuvarı:**
   - **Katman 1 (Otomatik & Hızlı):** Not kaydedildiği anda sesi yazıya döker, görseli okur, akıllı kart şablonunu seçer, `pgvector` ile 6 ay önceki ilgili düşüncelerle otomatik bağ kurar ve ilk Sokratik soruları üretir.
   - **Katman 2 (İstek Üzerine Derin Ajanlar):** **5N1K Sokratik Fikir Koçu**, gerçek zamanlı web ve harita verileriyle çalışan **Bölge/Pazar Araştırma Ajanı** (*örn. belirli bir semtte dükkan açma fizibilitesi, rakip yoğunluğu ve müşteri şikayet analizi*) ve **Sanal Danışma Kurulu / Şeytanın Avukatı** (SWOT & Lean Canvas).
4. **Uygulama İçi Medya Okuma, Dinleme ve Zaman Damgalı Fikir Bağlama:** Film/dizi (TMDB) ve kitap (Google Books/OpenLibrary) zengin kartları; web makaleleri için reklamsız **Temiz Okuma Modu (Reader View)**, satır altı çizme (*Highlight*) ve **Sesli Okuma (TTS)**; YouTube, Spotify ve Podcast'ler için gömülü oynatıcı ve *"14:20 dakikasında aklıma şu iş fikri geldi"* diyerek saniye bazlı fikir çapalama.
5. **Akıllı Hatırlatma ve Zihin Canlandırma (Smart Resurfacing):** Doğal dilli hatırlatıcılar (*"Cumartesi sabah 10'da hatırlat"*), unutulmaya yüz tutmuş yüksek potansiyelli fikirleri haftalık yüzeye çıkaran *Serendipity Motoru* ve *"Şu an 15 dk boşum / Akşam dinleniyorum"* mod asistanı.
6. **Gizli Kasa (Vault) ve Tam Veri Özgürlüğü:** Biyometrik kilitli (FaceID/PIN) mahrem notlar, harici YZ API'lerine veri çıkışını veritabanı seviyesinde engelleyen `allow_ai_processing = false` anahtarı ve tek tıkla tam `Markdown + JSON` dışa aktarım.

---

## 🏗️ Üst Düzey Sistem Mimarisi

```mermaid
flowchart LR
    subgraph Giris["Yakalama Kanalları"]
        Mob["📱 Mobil Hızlı Yakala & Widget"]
        Shr["🔗 Mobil Share Sheet"]
        Bot["🤖 Telegram / WhatsApp Bot"]
        Web["💻 Web Atölyesi (Ctrl+K)"]
    end

    subgraph Uygulama["Turborepo Uygulama Katmanı"]
        Expo["Expo React Native\n(Offline SQLite + Medya Oynatıcı)"]
        Next["Next.js 15+ App Router\n(3 Panelli Fikir Atölyesi & Graph)"]
        Shared["packages/shared + db + ai\n(Zod, Tipler, Orkestrasyon)"]
    end

    subgraph VeriVeIs["Supabase & Asenkron Motor"]
        SB_Auth["Supabase Auth & Vault"]
        SB_PG[("PostgreSQL 15+\npgvector + JSONB + RLS")]
        SB_St["Supabase Storage\n(Ses, Görsel, Reader)"]
        Queue["Edge Functions & İş Kuyruğu\n(Trigger.dev / pgmq)"]
    end

    subgraph Zeka["YZ & Zenginleştirme"]
        AI_Gw["AI Gateway (OpenRouter + BYOK)"]
        Search["Web & Harita Araştırma\n(Tavily + Google Places)"]
        Media["TMDB + Books + Readability + TTS"]
    end

    Giris --> Uygulama
    Bot --> Queue
    Expo <--> SB_PG
    Next <--> SB_PG
    Queue <--> SB_PG
    Queue <--> SB_St
    Queue --> AI_Gw
    AI_Gw --> Search
    Queue --> Media
```

---

## 📚 Baş Mimar Dokümantasyon Haritası

Projenin tüm mühendislik, ürün, veritabanı ve geliştirme yaşam döngüsü dokümanları aşağıdaki sırayla okunacak şekilde yapılandırılmıştır:

| Sıra | Doküman / Dizin | Açıklama |
| :--- | :--- | :--- |
| **00** | [`AGENTS.md`](./AGENTS.md) | Antigravity, OpenCode ve Claude Code ajanları için bağlayıcı mimari, kodlama ve güvenlik kuralları. |
| **01** | [`docs/01-urun-vizyonu-ve-fikir-taslagi.md`](./docs/01-urun-vizyonu-ve-fikir-taslagi.md) | Ürün vizyonu, kullanıcı yolculukları, iş yeri açma senaryosu, polimorfik kartlar ve SaaS modeli. |
| **02** | [`docs/02-sistem-mimarisi-ve-katmanlar.md`](./docs/02-sistem-mimarisi-ve-katmanlar.md) | 7 katmanlı altyapı mimarisi, Turborepo yapısı, Offline-First senkronizasyon ve medya oynatıcı tasarımı. |
| **03** | [`docs/03-fonksiyonel-ve-teknik-gereksinimler.md`](./docs/03-fonksiyonel-ve-teknik-gereksinimler.md) | Modül bazlı fonksiyonel gereksinimler (`FR-*`), performans/güvenlik kriterleri (`NFR-*`) ve API matrisi. |
| **04** | [`docs/04-yapay-zeka-ajan-ve-arastirma-mimarisi.md`](./docs/04-yapay-zeka-ajan-ve-arastirma-mimarisi.md) | İki katmanlı YZ orkestrasyonu, 6 uzman ajan kurgusu, sistem promptları, Zod şemaları ve BYOK. |
| **05** | [`docs/05-veritabani-ve-versiyonlama-mimarisi.md`](./docs/05-veritabani-ve-versiyonlama-mimarisi.md) | Git-DAG versiyonlama ve senaryo dallanması (branching), ER diyagramı, `pgvector` ve RLS tasarımı. |
| **SQL** | [`supabase/migrations/`](./supabase/migrations/) | Sıralı PostgreSQL migration dosyaları; pgTAP matrisi [`m02_rls_role_matrix_test.sql`](./supabase/tests/m02_rls_role_matrix_test.sql), smoke doğrulaması [`rls_and_schema_smoke_test.sql`](./supabase/checks/rls_and_schema_smoke_test.sql) içinde tutulur. |
| **06** | [`docs/06-hizli-prototipleme-sureci.md`](./docs/06-hizli-prototipleme-sureci.md) | İlk günden online çalışacak 14 günlük / 4 fazlı Hızlı Prototipleme uygulama planı. |
| **07** | [`docs/07-yazilim-gelistirme-yasam-dongusu-sdlc.md`](./docs/07-yazilim-gelistirme-yasam-dongusu-sdlc.md) | Uzman SDLC süreçleri, CI/CD, YZ Eval testleri ve **Antigravity / OpenCode Sprint Prompt Rehberi**. |
| **08** | [`docs/08-mobil-asistan-yakalama-mimarisi.md`](./docs/08-mobil-asistan-yakalama-mimarisi.md) | Siri/App Intents ve Gemini/AppFunctions ile offline-first, idempotent sesli asistan yakalama mimarisi. |
| **09** | [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md) | Yeni bilgisayarda kurulum, Supabase, cihaz testi, doğrulama ve sorun giderme rehberi. |
| **10** | [`docs/10-master-yol-haritasi.md`](./docs/10-master-yol-haritasi.md) | Master yol haritası: MVP konumu, 7 katmanlı durum haritası, FR matrisi, fazlar ve sıradaki atomik adımlar. |
| **11** | [`docs/11-production-deploy-runbook.md`](./docs/11-production-deploy-runbook.md) | Production deploy, Supabase Cloud migration/RLS, yedekleme/geri yükleme, Vercel ve worker cron runbook'u. |
| **HANDOFF** | [`HANDOFF.md`](./HANDOFF.md) | Ajanın tek açma/kapama playbook’u: otomasyon betikleri, cihaz akışı, karar matrisi ve yasaklar. |
| **State** | [`PROJECT_STATE.md`](./PROJECT_STATE.md) | İki bilgisayar ve ajanlar arasındaki canlı devir kaydı. |

---

## 🛠️ Teknoloji Yığını Özeti

- **Monorepo & Paket Yönetimi:** `pnpm` + `Turborepo` + `TypeScript 5.x (strict)`
- **Web Uygulaması (`apps/web`):** `Next.js 16 (App Router)`, `React 19`, `@supabase/ssr`, `JSZip`, `pdf-parse` / `mammoth` / `xlsx`, `Vitest`
- **Mobil Uygulama (`apps/mobile`):** `Expo SDK 58 (React Native)`, `Expo Router`, `expo-sqlite` (Offline-First kuyruk), `expo-audio`, `expo-share-intent`, `expo-local-authentication` (biyometrik Gizli Kasa), `expo-notifications`, `expo-widgets` + `@expo/ui` (ana ekran widget'ı), `Vitest`; Siri/App Intents ve Gemini/AppFunctions hedefleri `docs/08` sözleşmesine bağlıdır
- **Veritabanı & Backend:** `Supabase` (`PostgreSQL 15+`, `pgvector`, `Auth`, `Storage`, `RLS`, `pgmq`) + periyodik Node CLI worker'ları (`ai:worker`, `media:worker`, `embed:worker`, `reminders`) ve `production-workers` cron workflow'u
- **Yapay Zeka & Veri Zenginleştirme:** Sağlayıcı soyutlamalı AI gateway (canlı Google Gemini, OpenRouter/BYOK, stub), Gemini tabanlı STT/OCR/embedding + yerel hash embedding, `Tavily` + `Google Places` araştırma istemcileri (anahtar yoksa stub), `TMDB` & `Google Books`/`OpenLibrary`, kendi temiz makale çıkarıcısı
- **Uluslararasılaştırma (i18n):** `@mindloom/shared` içindeki `tr`/`en` sözlükleri (web + mobil ortak); Türkçe varsayılan, İngilizce anahtarları eşlenik.

---

## 🚀 Yeni Bir Bilgisayarda Nasıl Devam Edilir?

Bu proje iki Windows makinesi arasında yalnızca **GitHub üzerinden** taşınır. Yerel dosya kopyalama, USB bellek veya özel state dosyası kullanılmaz.

### 1. Temel araçlar

Zorunlu araçlar:

- Git (Windows için [Git for Windows](https://git-scm.com/download/win))
- GitHub CLI (`gh`) ve `cgportakal` hesabına giriş:
  ```powershell
  gh auth login
  ```
- Node.js 22 LTS veya üzeri
- **pnpm 12.26.0** — `package.json` içindeki `packageManager` alanıyla sabitlenmiştir:
  ```powershell
  corepack enable
  corepack prepare pnpm@12.26.0 --activate
  pnpm --version
  ```
  Corepack yoksa:
  ```powershell
  npm install --global pnpm@12.26.0
  ```
- **Supabase CLI 3.5.0** — pnpm dev dependency olarak sabitlenmiştir:
  ```powershell
  pnpm exec supabase --version
  ```
- Gerçek pgTAP testleri için **Docker Desktop** veya Docker uyumlu bir container runtime.
  - Windows’ta Docker Desktop kurulumu yönetici onayı ister.
  - CI, GitHub Actions’ın hazır Docker runner’ında bağımsız olarak çalışır; yerel Docker kurulu olmasa da PR’lar test edilir.

Sonraki milestone’larda eklenecek yerel mobil altyapı için ayrıca gerekecek:

- Android Studio/SDK
- EAS CLI (iOS bulut build’leri için)

> 💡 **Windows notu:** pnpm global npm dizinine kurulduysa ve `pnpm` komutu bulunamıyorsa oturum `PATH`’ine şunu ekleyin:
> `C:\Users\<kullanıcı>\AppData\Roaming\npm`

### 2. Depoyu indir ve devri doğrula

```powershell
git clone https://github.com/cgportakal/mindloom.git
cd mindloom
pnpm install --frozen-lockfile
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1
```

OpenCode kullanıyorsanız aynı akışı `/session-start` komutu ile çalıştırabilirsiniz.

### 3. Aktif durumu oku

Aşağıdaki dosyalar her oturumda sırayla okunmalıdır:

1. [`AGENTS.md`](./AGENTS.md) — bağlayıcı mühendislik ve güvenlik kuralları
2. [`PROJECT_STATE.md`](./PROJECT_STATE.md) — aktif milestone, Issue, PR ve sıradaki iş
3. `PROJECT_STATE.md` içinde bağlantısı verilen GitHub Issue ve PR
4. [`docs/07-yazilim-gelistirme-yasam-dongusu-sdlc.md`](./docs/07-yazilim-gelistirme-yasam-dongusu-sdlc.md) — devir protokolü ve CI kapıları

### 4. Kodlamaya başlamadan önce doğrulama

```powershell
pnpm verify:sql
pnpm lint
pnpm typecheck
pnpm test
npx --yes markdownlint-cli@0.50.1 --config .markdownlint.json README.md AGENTS.md CLAUDE.md PROJECT_STATE.md docs/*.md .opencode/commands/*.md
```

Production veritabanına yalnızca [`docs/11-production-deploy-runbook.md`](./docs/11-production-deploy-runbook.md) adımları ve onaylı erişimlerle `supabase db push` uygulanır; geliştirme ve test doğrulaması yerel Supabase üzerinde yapılır.

### 5. Supabase pgTAP testlerini çalıştırma

Docker çalışır durumdaysa:

```powershell
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql
pnpm supabase:stop
```

Bu komutlar:

1. 🟢 Yerel Supabase Postgres’i başlatır,
2. 🔄 Tüm migration’ları temiz veritabanına uygular,
3. 🧪 `supabase/tests` altındaki **pgTAP** testlerini çalıştırır,
4. 🧭 `supabase/checks` altındaki smoke doğrulamalarını ayrıca çalıştırır,
5. 🧹 Test sonrası yerel stack’i temizler.

CI aynı akışı **GitHub Actions’ın Docker runner’ında** otomatik çalıştırır. Yerel Docker henüz kurulu değilse PR açıldığında CI sonucu runtime kabulünü sağlar.

### 6. Oturum sonu / bilgisayar değişimi

1. Gerekli testleri çalıştır ve sonuçları `PROJECT_STATE.md` içine doğru biçimde yaz.
2. Feature branch’ini commit’le ve push’la.
3. Aşağıdaki doğrulamayı çalıştır:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1
   ```
4. `git status --porcelain` boş değilse bilgisayar değiştirme.
5. Diğer makinede `git pull --ff-only` ile aynı branch’ten devam et.

OpenCode kullanıyorsanız oturum sonunda `/handoff` komutunu çalıştırın.
