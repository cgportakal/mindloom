# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Sürüm: `v0.2.0` (kök + web + mobil + 4 paket `package.json` ve `apps/mobile/app.json`)
- Durum: `READY_FOR_NEXT_SESSION` (FAZ 4a/4b production deploy tamamlandı: Supabase Cloud şeması + yetki migration'ı, Vercel production canlı + health 200, GitHub Actions cron yeşil, canlı Gemini enrichment/embedding + PDF/belge/video smoke PASSED; server medya işleri GitHub Actions `ubuntu-latest` runner'da kurulu FFmpeg + LibreOffice ile çalışıyor; bulut yedek/PITR riski yazılı kabul edildi [Free plan]; P0-5 uzak yedek/restore ve P1-4 özel SMTP tamamlandı; kalan manuel kısıtlar yalnızca opsiyonel `EXPO_ACCESS_TOKEN` ve Free plan otomatik yedek/PITR riski)
- Aktif milestone: **FAZ 4 tamamlandı (canlı deploy + server media runtime; P0-5 uzak yedek/restore tamamlandı; otomatik yedek/PITR riski kabul); FAZ 5 - yalnızca F5e WhatsApp (hesap yok) kaldı; v0.2.0 release/handoff; P0-1 (PR #184), P0-2 repo (PR #186) + canlı harici zamanlayıcı, P0-4 doküman senkronizasyonu (PR #188), web build uyarı temizliği (PR #190), P1-1 güvenlik/sağlamlık paketi (P1-1a–d, PR #192–#198), P1-2 canlı YZ/katalog kabul turları (PR #199–#200), P0-5 uzak yedek/restore (PR #201–#202), P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203–#205), P1-4 özel SMTP (PR #206–#207, 2026-12-23), resmi Sentry Next.js SDK entegrasyonu (PR #208 + org slug PR #210, 2026-12-24) ve P1-5 kapsam kararı + native smoke (PR #211–#212, 2026-12-24) tamamlandı; P1-7 M-AI-1 Sokratik koç, M-AI-2 belge sentezi, M-AI-3 pazar araştırması, M-AI-4 danışma kurulu ve M-AI-5 aksiyon planı native UI tamamlandı (PR #215/#217/#219/#221/#223, 2026-12-26); P1-7 kapandı; derin denetim A1 (SEC-1/PKG-01) xlsx güvenlik düzeltmesi tamamlandı (PR #225, 2026-12-27); P1-6 nicel NFR ölçümleri tamamlandı (PR #227, 2026-12-27; `docs/13-nfr-olcum-raporu.md`; NFR-PERF-02 FAILED → AUD-PERF açık, NFR-COST-01 PASSED); derin denetim AUD-PKG-02 (SEC-2) stub fail-open kapatma tamamlandı (PR #229, 2026-12-28; 602 Vitest + 69 node:test); derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu tamamlandı (PR #231, 2026-12-28; 608 Vitest + 69 node:test); derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı tamamlandı (PR #233, 2026-12-28; 614 Vitest + 69 node:test); derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı tamamlandı (PR #235, 2026-12-28; 618 Vitest + 69 node:test); derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü tamamlandı (PR #237, 2026-12-28; 633 Vitest + 69 node:test); derin denetim AUD-PKG-07 (UI-1) mobil editör state desync tamamlandı (PR #240, 2026-12-28; 639 Vitest + 69 node:test); derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi tamamlandı (PR #242, 2026-12-28; 660 Vitest + 69 node:test); derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği tamamlandı (PR #244, 2026-12-28; 667 Vitest + 69 node:test; 314 pgTAP assertion / 26 dosya); derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı tamamlandı (PR #246, 2026-12-28; 675 Vitest + 69 node:test; streaming dashboard + lazy chunk split + export rate limit/stream); derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik tamamlandı (PR #249, 2026-12-28; 686 Vitest + 69 node:test; 22 mobile test dosyası); derin denetim AUD-PKG-12 (SEC-6 + UI-7 + UI-9 + PERF-4 + PERF-9 + ARC-8) web sertleştirme ve UX ince ayar tamamlandı (PR #251, 2026-12-28; 692 Vitest + 69 node:test); derin denetim AUD-PKG-13 (RES-5 + RES-8 + PERF-3 + PERF-5 + PERF-6 + RES-9) medya dayanıklılığı ve fan-out tamamlandı (PR #256, 2026-12-28; 719 Vitest + 69 node:test; 27 yeni Vitest, cihaz smoke `NOT_RUN`); kalite skill'leri proje düzeyinde aktif (25 skill); derin denetim AUD-PKG-14 (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7) tip güvenliği ve mimari parçalama tamamlandı (PR #264, 2026-12-29; 725 Vitest + 69 node:test; Database tipleri + typed clients, cast 46→41, shared format/labels, ui-tokens CSS köprüsü, AI split, google mojibake); derin denetim AUD-PKG-15 (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7) navigasyon ve UX tutarlılığı tamamlandı (PR #272, 2026-12-29; 731 Vitest + 69 node:test; AppHeader/replace, topbar wrap + tek sütun, skeleton/loading, capture severity+retry, LiveStatus/aria-live); sıradaki dilim AUD-PKG-16 (SEC-7 + SEC-8 + SEC-9 + SEC-10 + SEC-13 + SEC-14 + SEC-15) API ve platform güvenlik sertleştirmesi; AUD-PERF kuyrukta**
- Aktif branch: `main` (PR #272 merge `26c1926`; yeni dilim feature branch ile açılır)
- Aktif issue: Yok
- Aktif PR: Yok
- Son tamamlanan: **Derin denetim AUD-PKG-15 (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7) navigasyon ve UX tutarlılığı (2026-12-29, PR #272): mobil ortak AppHeader + replace navigasyon, liste/ekran iskeletleri, capture severity + retry bildirimleri; web topbar wrap + tek sütun ana sayfa, segment loading skeleton'ları, ortak LiveStatus aria-live bileşeni (login/capture/upload); RefreshControl mevcut kullanımları doğrulandı; 731 Vitest + 69 node:test (web 425, mobile 150, shared 33, ai 114, db 5, ui 4); lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check PASSED; [piksel taşması/CLS görsel kontrolü NOT_RUN]**
- Önceki tamamlanan: **Sentry P1-7 canlı doğrulama + org/redaksiyon düzeltmesi (2026-12-29, `ffde690`):** `SENTRY_ORG` `skymen-iu` → `skymen` (DSN projesi `4512657855152208` bu org'da; canlı event + son release'ler `skymen/mindloom`'da); `scrubSentryEvent` `extra` alanında yalnız izinli telemetri anahtarlarını tutar, serbest metin düşer; kontrollü SDK event'i `MINDLOOM-1` (`environment=verification`) ve production `/login` istemci hatası `MINDLOOM-2` (`environment=production`, `release=02d935f…`, SDK 11.29.0) redakte olarak Sentry'ye ulaştı (`user: null`, `[redacted-email]`, `token=[redacted]`); test issue'ları resolve edildi; `vitest` 4/4, `pnpm lint`, `pnpm typecheck`, `pnpm test` (69 node:test + Vitest), `pnpm build`, `pnpm verify:production` 13/13 PASSED. `SENTRY_AUTH_TOKEN` tanımlı değilse source map yüklemesi yok (release dosyaları boş, stack minified); Vercel env listesi bu makineden doğrulanamaz.
- Önceki tamamlanan: **Derin denetim AUD-PKG-14 (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7) tip güvenliği ve mimari parçalama (2026-12-29, PR #264): Supabase MCP şemasından 24 tablolu `Database` tipleri + ilişkiler + typed SupabaseClient; cast 46→41; shared `formatMoney`/`entryTypeLabel`; ui-tokens `buildTokenCss` köprüsü ve `globals.css` kök token bloğu kaldırıldı; AI gateway/prompts/stub modül ayrımı; google.ts mojibake normalize; 725 Vitest + 69 node:test; lint/typecheck/test/build/verify:sql/verify:production 13/13/diff-check PASSED; cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **OpenCode ortam ve QA skill'leri (2026-12-28, PR #261): `opencode.jsonc` güvenlik izinleri + `plan`/`build`/`reviewer` ajanları; `.opencode/scripts/maintain-stack.ps1`; 5 yeni proje skill'i (`cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`); `docs/ai/` proje hafızası (mutlak yollar temizlendi); `AGENTS.md` Beads bloğu geri alındı, `.bak` dosyaları ve `.beads` kaldırıldı; `docs/15`, `docs/14`, `HANDOFF`, `mindloom-roadmap` §8 güncellendi; `markdownlint` + `git diff --check` + `verify-handoff` PASSED; ağır kod kapıları `NOT_RUN`.**
- Önceki tamamlanan: **GLM skill/eklenti ortamı devir notu (2026-12-28): `docs/15-glm-ortami-devir-notu.md` oluşturuldu; `HANDOFF.md`, `docs/10` §6, `docs/14`, `mindloom-roadmap` §8 güncellendi; `markdownlint` + `git diff --check` PASSED; ağır kod kapıları `NOT_RUN`.**
- Önceki tamamlanan: **Kalite skill'leri proje düzeyinde aktifleştirildi ve AUD-PKG-14 devir kaydı oluşturuldu (2026-12-28, PR #258): 20 kalite skill'i (`.opencode/skills/` altında 14 DeepSeek/yardımcı + 6 GLM `glm-*`) eklendi; `docs/14-aud-pkg-14-devir-notu.md` ile PKG-14 diğer bilgisayar kontrol listesi/tablosu, `PROJECT_STATE.md` §5/§6, `docs/09`, `docs/10` §6/§8 ve `mindloom-roadmap` güncellendi; PKG-14 `BLOCKED_OTHER_MACHINE` (kaynak rapor diğer bilgisayarda), sıradaki açık dilim AUD-PERF; yalnız doküman/skill değişikliği (`markdownlint`, `git diff --check`, `verify-handoff.ps1` PASSED; ağır kod kapıları `NOT_RUN`, CI'da doğrulanır).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-13 (RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9) medya dayanıklılığı ve fan-out (2026-12-28, PR #256): mobil capture yüklemesi native streaming + imzalı upload URL + boyut ön kontrolü + 180 sn iptal edilebilir timeout; web `/api/documents` ve `/api/videos` ham istek gövdesini Storage'a stream eder, `Content-Length` ön kontrolü + gerçek bayt sayacı + 60 sn timeout; sync/discard/clear/replace sonrası yerel medya silme + açılışta orphan sweep; share-intent hata temizliği; mobil/web `createSignedUrls` bucket başına 100'lük batch ve 4 eşzamanlılık; mobil fikir detayı FlatList + RefreshControl, liste satırları/ekler memo, ses oynatıcı yalnız Oynat dokunuşunda mount; 27 yeni Vitest, 719 Vitest + 69 node:test; `lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check` PASSED; cihaz smoke `NOT_RUN` (bağlı cihaz yok).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-12 (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8) web sertleştirme ve UX ince ayar (2026-12-28, PR #251): CSP img/frame açık host allowlist'leri (çıplak https: kaldırıldı), iframe sandbox/referrerPolicy, clipboard-write kaldırıldı, url-safety embed host whitelist; capture panel input/textarea kısayol guard + modal focus trap/restore + fetch abort/timeout; upload fetch timeout/abort + iptal + unmount guard; article-reader rAF scroll throttle + memoized bloklar; proxy protected path/session cookie + getClaims ile /login redirect; `admin.ts` `server-only` + dependency; 6 yeni web test (csp/url 2+2, proxy-route 4), 692 Vitest + 69 node:test; lint/typecheck/test/build/verify:sql/verify:production 13/13/diff-check PASSED; cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik (2026-12-28, PR #249): `expo-localization ~58.0.5` + `LocaleProvider`/`useLocale`/`useLocaleSettings`/`useMessages`, `resolveMobileLocale`/`mobileLocaleTag`/`formatMobileDateTime`; modül seviyesi hardcoded `getMessages('tr')` ve `tr-TR` tarih kullanımları kaldırıldı (widget, reminder, share intent, capture, auth callback, fikir/vault ekranları); 9 yeni tr/en i18n anahtarı; fikir/vault listeleri `FlatList` + offset sayfalama + arama + `RefreshControl`; 5 AI paneli lazy/collapsible; `accessibilityRole`/`Label`/`LiveRegion` + 44pt hedefler; 11 yeni mobile test (locale 5 + ideas-query 5 + share flow locale 1), 133 mobile test, 686 Vitest + 69 node:test; lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check PASSED; cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı (2026-12-28, PR #246): ana sayfa reminders UPDATE GET render'dan çıkarıldı (`markDueReminders` server action + `ReminderAutoSync`); bağımsız sorgular `Promise.all` + `Suspense` skeleton streaming; `serendipity-data` current-week + active-snoozed bounded SQL; ağır AI panelleri `next/dynamic` (`lazy-ai-panels.tsx`) + `ReaderPanel`/`LazyArticleReader` ile `ArticleReader`/`TtsProvider` lazy chunk + `PanelSkeleton` (`TtsProvider` root layout'tan çıkarıldı); export `generateNodeStream` streaming + kullanıcı başına 3/10 dk rate limit + 200 MB ek sınırı; 8 yeni web test (rate-limit 5, reminder action 3), 675 Vitest + 69 node:test; lint/typecheck/test/build/verify:sql/verify:production 13/13/diff-check PASSED; build chunk split doğrulandı; export ölçümü `NOT_RUN`, cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği (2026-12-28, PR #244): person-scoped BYOK RLS (`created_by = (select auth.uid())`) + `created_by, provider` unique + güvenli kolon grant'leri (`vault_secret_id` gizli) + `p_workspace_id` üyelik doğrulamalı save/delete RPC; settings AI formu `workspaceId` gönderir; `applyIdeaEnrichment` `is_vault` ya da `allow_ai_processing=false -> AI_BLOCKED` + locale'e duyarlı `change_summary`; export workspace üyelik filtresi + vault kontrolü; documents/videos `created_by` filtresi + atomik `create_attachment_capture` RPC; default privileges authenticated DML kaldırıldı; `verify_sql_policy` BYOK/default privileges kontrolleri; 7 yeni web test; 314 pgTAP assertion / 26 dosya; 667 Vitest + 69 node:test; lint/typecheck/test/build/verify:sql/verify:production 13/13/diff-check PASSED; yerel Supabase pgTAP `NOT_RUN` (Docker yok), cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi (2026-12-28, PR #242): shared `auth-errors.ts` Supabase hata kodu → tr/en i18n; login/mobile-login/callback `catch` + i18n hata + callback retry; `useCaptureQueue` mounted guard + `.catch` + `lastResult` görünürlüğü; `SyncResult` `workspaceError`/`workspaceErrorCode`/`error`/`errorCode` + per-item try/catch; full-jitter backoff, `MAX_SYNC_ATTEMPTS=10` sonrası `failed`/manuel retry + `normalizeSyncError`; `getNextCaptureRetryAt` + `nextSyncPollDelayMs` planlı poll; 13 yeni i18n anahtarı tr+en; 21 yeni test; 660 Vitest + 69 node:test; lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check; cihaz smoke `NOT_RUN` (kabul birim testleriyle kanıtlı).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-07 (UI-1) mobil editör state desync (2026-12-28, PR #240): `apps/mobile/src/lib/idea-detail-sync.ts` `createLatestWinsGuard` (monotonik sıra + invalidate), `shouldApplyLoadedDocument`/`mergeLoadedDocument` (`editing`/`dirty` iken arka plan yanıtı başlık/içeriği ezmez), `refreshTargetsForPanel` (AI panel yalnız ilgili dilimleri yeniler); `apps/mobile/app/ideas/[id].tsx` load/refresh latest-wins + unmount/background invalidate, scoped AI `onChanged` (idea/timeline/versions), edit/change/cancel/save dirty ref senkronu; 6 yeni mobile test; 639 Vitest + 69 node:test; lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check; cihaz smoke `NOT_RUN` (kabul saf state guard birim testleriyle kanıtlı).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü (2026-12-28, PR #237): `error.tsx`/`global-error.tsx` i18n retry (`reset()`) + `loading.tsx` skeleton/sr-only, `useClientLocale`; server `lib/supabase/query.ts` `unwrapSupabaseResult`/`ensureSupabaseSuccess` tüm server sayfa/lib Supabase çağrılarında `{data,error}` ayrıştırma + `reportServerError` + throw, gerçek yoklukta `notFound()`; reminders UPDATE yerinde (PKG-10); proxy `lib/idea-route.ts` malformed fikir UUID yollarını streaming öncesi i18n 404 + CSP/güvenlik başlıklarıyla döndürür; mobil `_layout.tsx` expo-router `ErrorBoundary` + `BridgeErrorBoundary` lazy bridge sarmalama; tr/en `errorTitle`/`errorBody`/`errorRetry`/`loadingLabel`; 15 yeni web test, 633 Vitest + 69 node:test, `verify:production` 13/13; cihaz smoke `NOT_RUN`.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı (2026-12-28, PR #235): `capture-queue.ts` migration `withExclusiveTransactionAsync` + `PRAGMA table_info` + aynı transaction `user_version`, `databasePromise` reject → `null` reset; `loadSessionOnce` + `useSession` try/catch/finally `loading=false`, error/retry; capture ekranında oturum hatası + `mobileRetry`; tr/en `mobileSessionLoadFailed`; 4 yeni mobile test; 618 Vitest + 69 node:test, `verify:production` 13/13.**
- Önceki tamamlanan: **Derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı (2026-12-28, PR #233): saf `saveSharedCaptureFlow` (AUTH_REQUIRED/SHARE_CAPTURE_FAILED/başarı), hata durumunda `resetShareIntent` yok + i18n hata katmanı (yeniden dene/vazgeç), stable retry id, `.catch(() => undefined)` yutması kaldırıldı, `mobileShareIntentFailed`/`mobileShareIntentDiscard` tr+en, 6 yeni mobile test; 614 Vitest + 69 node:test; cihaz smoke `NOT_RUN` (kabul simülasyon testleriyle kanıtlı).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu (2026-12-28, PR #231): mobil kuyruk DB v4 `user_id`/`workspace_id`; tüm queue/sync/hook sorguları kullanıcı filtreli; capture screen ve share-intent oturum kullanıcısını yazar; signOut yalnız synced satırları temizler, bekleyenler kullanıcıya bağlı kalır; legacy satırlar `orphaned` işaretlenir; 6 yeni mobile test, 608 Vitest + 69 node:test, `export:android` PASSED; cihaz smoke `NOT_RUN` (PKG-03 kabulü birim testle kanıtlı).**
- Önceki tamamlanan: **Derin denetim AUD-PKG-02 (SEC-2) üretimde stub fail-open kapatma (2026-12-28, PR #229): `AI_PROVIDER`/`MEDIA_PROVIDER`/`MARKET_RESEARCH_PROVIDER`/`MEDIA_CATALOG_PROVIDER` production'da stub/eksik anahtarla açık hata (`AI_PROVIDER_NOT_CONFIGURED`/`MEDIA_PROVIDER_NOT_CONFIGURED`/`MARKET_RESEARCH_NOT_CONFIGURED`/`MediaCatalogError NOT_CONFIGURED`); `ai-provider-resolve` catch logları `reportServerError`; readiness `validateEnvExample` provider değer kontrolü; `.env.example` `AI_PROVIDER=google`/`MEDIA_PROVIDER=google`; 5 yeni Vitest + 1 node:test; 602 Vitest + 69 node:test, `verify:production` 13/13.**
- Önceki tamamlanan: **P1-6 nicel NFR ölçümleri (2026-12-27, PR #227): `scripts/nfr-measure.mjs` + `nfr-measure-lib.mjs` + 7 node:test + `docs/13-nfr-olcum-raporu.md`; 100,001 node_embedding ile text P95 2.05 ms, vector RPC P95 247.06 ms; birleşik hybrid yok → NFR-PERF-02 FAILED (`HYBRID_SEARCH_NOT_IMPLEMENTED`, AUD-PERF açıldı); NFR-COST-01 PASSED ($0.000111); NFR-PERF-01/03 `NOT_RUN`; 597 Vitest + 68 node:test, `verify:production` 13/13.**
- Önceki tamamlanan: **Derin denetim remediasyonu A1 (SEC-1/PKG-01) xlsx güvenlik düzeltmesi (2026-12-27, PR #225): `xlsx ^0.18.5` → SheetJS `0.20.3` tarball; `extractXlsx` zip-header guard; corrupt XLSX → `PARSE_FAILED`, oversize → `DOCUMENT_TOO_LARGE`, `__proto__` sheet güvenlik testi; PDF parse log redaksiyonu (SEC-15); CI web `pnpm audit --prod --audit-level=high`; audit exit 0 (2 moderate minimatch Expo transitive, HIGH yok); 597 Vitest (web 368) + 61 node:test, `verify:production` 13/13.**
- Önceki tamamlanan: **P1-7 M-AI-5 aksiyon planı native UI (2026-12-26, PR #223): shared `action-plan-service.ts` + Bearer `/api/mobile/ai/action-plan` ve `/action-plan/import` + native `ActionPlanPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) cihazda stub MVP planı (özet, MVP kapsamı, 7 doğrulama görevi, kilometre taşları, bütçe kalemleri + `₺500.000` toplam) görüntülendi; `Görevlere aktar` sonrası 13 `project_tasks` (`[plan:...]` işaretli), `mind_nodes.stage='project'`, timeline `Aşama değişimi` ve `action_plan_mvp` ledger (`stub-deterministic`, 627/623 token, $0) PASSED; 595 Vitest + 61 node:test.**
- Önceki tamamlanan: **P1-7 M-AI-4 danışma kurulu native UI (2026-12-26, PR #221): shared `advisory-board-service.ts` + Bearer `/api/mobile/ai/advisory-board` ve `/advisory-board/pivot` + native `AdvisoryBoardPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) cihazda stub kurulla rapor özeti, 4 persona, SWOT, 9 Lean Canvas kutusu ve 3 risk/pivot kartı görüntülendi; `Pivotu senaryo dalına dönüştür` sonrası `pivot-605f88c9` dalı, timeline `Senaryo dalı` ve `advisory_board_swot` ledger (`stub-deterministic`, 767/944 token, $0) PASSED; 594 Vitest + 61 node:test.**
- Önceki tamamlanan: **P1-7 M-AI-3 pazar araştırması native UI (2026-12-26, PR #219): shared `market-research-service.ts` + Bearer `/api/mobile/ai/market-research` + native `MarketResearchPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) cihazda stub araçlarla `Kadikoy / kahve dukkani / 1500 m` formu gönderildi, rapor (skor 6/10, 3 rakip, 3 fırsat boşluğu, 3 trend, `₺150.000 – ₺500.000`, 2 mevzuat notu, 3 kaynak) ve `location_market_research` ledger (`stub-deterministic`, 982/644 token, $0, 3 citation) PASSED; 593 Vitest + 61 node:test.**
- Önceki tamamlanan: **P1-7 M-AI-2 belge sentezi native UI (2026-12-26, PR #217): shared `synthesis-service.ts` + Bearer `/api/mobile/ai/synthesis/{preview,apply}` + native `DocumentSynthesisPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) cihazda stub AI ile önizleme v2→v3 (1 yeni timeline kaydı, değişiklik özeti) ve uygulama sonrası `v3 YZ sentezi` + timeline `Sürüm` + `document_synthesis` ledger PASSED; 592 Vitest + 61 node:test.**
- Önceki tamamlanan: **P1-7 M-AI-1 Sokratik koç native UI (2026-12-26, PR #215): shared `socratic-service.ts` + Bearer `/api/mobile/ai/socratic/{start,answer}` + native `SocraticCoachPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) cihazda stub AI ile start→%75 soru, cevap→%88 + timeline `socratic_qa` + `v3 Kullanıcı` + doküman 5N1K güncellemesi PASSED; 592 Vitest + 61 node:test.**
- Önceki tamamlanan: **P1-5 kapsam kararı + native smoke (2026-12-24, PR #211): web-only AI panelleri (FR-AI-02 Sokratik koç, FR-REM-03 boş zaman/mod asistanı, sentez, pazar araştırması, danışma kurulu, aksiyon planı) için ayrı native mobil UI yok; web kabulü yeterli (cihaz e2e zorunlu değil). Bağlı SM-A276B Android 17 (`R5GLB04QKFP`) cihazda native smoke: `MindLoom Native Smoke` fikri açıldı; `Sokratik soru` + `Hedef müşteri segmenti hangisi?` ve cevabı, `Sürümler` altında `v1 Kullanıcı` + `v2 YZ sentezi Güncel` + `Sokratik koç cevabı ana dokümana işlendi.` görüntülendi; PASSED. iOS/Siri Park'ta `BLOCKED_DEVICE_REQUIRED`.**
- Önceki tamamlanan: **Sentry Next.js SDK entegrasyonu (2026-12-24, PR #208, `737d6e6`): wizard hatalı kök dosyaları `apps/web` ve `src/` yapısına taşındı; `@sentry/nextjs` 11.29.0 app bağımlılığı; `sentry.server/edge.config.ts` + `instrumentation-client.ts` + `instrumentation.ts` `register`/`onRequestError` (`Sentry.captureRequestError` + `reportServerError`); `withSentryConfig` mevcut `next.config.ts` korunarak uygulandı; tam `dataCollection` PII kapatma + `scrubSentryEvent` + replay `maskAllText`/`blockAllMedia`; CSP Sentry ingest origin; `node:crypto` edge uyumu; root `.env.sentry-build-plugin` ignored kaldı, kök örnek `pages/` commit edilmedi; 582 Vitest + 61 node:test, build 0 uyarı, `verify:production` 13/13. Sentry dashboard canlı event `NOT_RUN` (token dosyası güvenlik ağıyla okunamadı).**
- Önceki tamamlanan: **P1-4 özel SMTP (2026-12-23, PR #206 `53c6855`): Supabase Cloud Authentication → SMTP Settings altında Gmail/Google Workspace SMTP (`smtp.gmail.com:587`, 16 karakterli Google uygulama şifresi, gönderici adı `MindLoom`) etkinleştirildi; parola yalnızca Supabase Dashboard'da, repoda/Vercel/GitHub'da değil. Canlı doğrulama: auth config reload `20:01:06Z` (e-posta rate limiti 2/1h→30), `/otp` `20:01:42Z` 200, kullanıcı gelen mailin göndericisinin girdiği adres olduğunu doğruladı, `/verify` 303 → `/token` 200 `magiclink` girişi, production health 200. Docs/11 §10.8 + env matrisi + README/docs/09/docs/10/skill güncellendi.**
- Önceki tamamlanan: **P1-3 gözlemlenebilirlik + maliyet alarmı (2026-12-22, PR #203): `apps/web/src/instrumentation.ts` `onRequestError` + `apps/web/src/lib/observability.ts` (e-posta/token/DB URL redakte eden JSON log; opsiyonel `SENTRY_DSN` Sentry uyumlu envelope transport, fetch hatası yutulur); `scripts/cost-alarm.mjs` + `scripts/cost-alarm-lib.mjs` son 24 saat `ai_analyses` maliyet/başarısızlık oranı eşiklerini Supabase REST service-role ile okur, aşımda dedupe `Production AI alarm` GitHub issue açar; `production-workers.yml` her turda `--github-alert` ile çalıştırır; worker failure issue mevcut; `verify:production` 13/13, 579 Vitest + 61 node:test; Sentry DSN canlı gönderim `NOT_RUN` (DSN yok, JSON log fallback aktif)**
- Önceki tamamlanan: **P0-5 uzak yedek + Scratch restore (2026-12-22, PR #201): `SUPABASE_DB_URL` Session pooler (`sslmode=require`) ile `backup:db` → git dışı `20261222T192146Z-weekly` (schema 234535 / data 9000 / roles 297 bayt + manifest; `verify:backup` 3 dosya/243832 bayt PASSED); Postgres 17.12.0.006 Scratch container'ında `supabase_admin` ile `schema→data→roles` restore exit 0; production ve Scratch: 24 public tablo, 0 RLS açığı, 0 security_invoker açığı, 83 politika, `workspaces/workspace_members/profiles=1`, kritik tablolar 0/0 eşit; `config.toml major_version=17`, `data.sql --schema public`, `backups-prod/` gitignore, birim test 9/9**
- Önceki tamamlanan: **P1-2 canlı YZ/katalog kabul turları (2026-12-22, PR #199): FR-VER-04 Gemini sentezi, FR-AI-04/05 Gemini raporları ve FR-AI-03 canlı Tavily + Google Places araştırması yerel Supabase'de PASSED; `location_market_research` ledger live tool provider, 4303/1530 token, $0.001042, 5 kaynak/5 rakip; TMDB canlı (`TMDB_API_KEY` yok) ve işitsel çıktı insan dinlemesi `NOT_RUN`; kullanıcı OpenLibrary/stub davranışını kabul etti.**
- Önceki tamamlanan: **P1-1d CSP (2026-12-22, PR #196, `handoff/p1-1d-csp`): `apps/web/src/lib/csp.ts` + `proxy.ts` nonce'lu `Content-Security-Policy` (`strict-dynamic`, style inline, Supabase connect, img/media/frame https + data/blob, `frame-ancestors 'none'`, prod `upgrade-insecure-requests`); `csp.test.ts` 4 test; `production-readiness` CSP validator (12/12); yerel tarayıcıda `/media` YouTube-nocookie/Spotify iframe + podcast audio ve `/reader` makalesi CSP ihlali olmadan yüklendi (573 Vitest + 50 node:test; lint/typecheck/test/build/verify:production/markdownlint PASSED); kapanış PR #198 (`688e0ca`, `handoff/p1-1d-closeout`)**
- Önceki tamamlanan: **P1-1c AI kullanıcı kotası (PR #194, `73a40ff`): `ai-quota.ts` 24 saatlik `ai_analyses.requested_by` sayımı, `AI_DAILY_USER_LIMIT` (varsayılan 50), altı kullanıcı tetiklemeli aksiyonda provider/araç öncesi `QUOTA_EXCEEDED`, UI + tr/en i18n, fail-closed `AI_FAILED`; 569 Vitest + 49 node:test, lint/typecheck/test/build/verify:sql/verify:production/markdownlint PASSED; production deploy success, health 200**
- Önceki tamamlanan: **P1-1b SQL güvenlik (PR #193, `a853ad9`): migration `20261221195947_p1_sql_security.sql` — `public.consume_link_challenge` service_role-only atomik RPC, `user_ai_credentials` doğrudan authenticated DML revoked, BYOK update sahiplik sınırı + workspace owner delete; pgTAP 291 assertion / 25 dosya + schema smoke PASSED; production migration uygulandı (38 satır), health 200**
- Önceki tamamlanan: **P1-1a güvenlik paketi (PR #192, `7452d51`): vault secret fallback kaldırma + `CONFIG_MISSING`, worker auth tekil `worker-auth.ts` timing-safe + prod sekret zorunlu, OpenRouter 60 sn timeout, BYOK model regex + Google `encodeURIComponent`, reminder-push `is_vault=false`, Telegram poll timeout + 25MB upload guard; 565 Vitest + 49 node:test PASSED; health 200**
- Önceki tamamlanan: **P0-4 roadmap sync (2026-12-21, PR #188, `00b8822`, `handoff/p0-4-roadmap-sync`): repo `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla senkronize edildi; köhnemiş 16 Aralık başlığı, `BURADAYIZ` ve §11/§13 kaldırıldı; `.opencode/skills/mindloom-roadmap/SKILL.md` P0→P3 sırasına çevrildi; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı; `docs/09` referansları güncellendi; `PROJECT_STATE.md` test tabanı tek satırda**
- Önceki tamamlanan: **P0-2 harici zamanlayıcı repo tarafı (2026-12-21, PR #186, f18663d): `production-workers.yml` artık `schedule` + `workflow_dispatch` + `repository_dispatch` (`worker-tick`) tetiklemeleriyle çalışır; başarısız koşuda tekilleştirilmiş `Production worker failure` GitHub issue açar (`issues: write`); `production-readiness` beklentisi yeni marker'ları doğrular (17 marker); `docs/11` §6.1'de cron-job.org + fine-grained PAT kurulumu, §7 alarm ve §8 go-live kontrolü belgelendi. Repo doğrulaması: post-merge `workflow_dispatch` koşusu `50679566631` **PASSED** (event workflow_dispatch); canlı 5 dk harici tetikleme cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success ile doğrulandı (`PASSED`)**
- Önceki tamamlanan: **P0-1 production hardening (2026-12-20, PR #184, `32a5d81`): 6 canlı P0 hatası kapatıldı — medya `source_url`/`playable_stream_url` XSS URL guard + `media_items_source_url_scheme` DB constraint ve pgTAP; `/api/export` 1000 satırlık sayfalama (`fetchAllExportRows`) + deterministik sıralama + `EXPORT_QUERY_FAILED`; TR `freeTimeReasonContinue` `{progress}` placeholder düzeltmesi; Telegram bağlama kodu `normalizeLinkCode` paylaşımı; BYOK kaydet/sil typed hata sonucu + i18n inline mesajlar; mobil `console.log/warn` temizliği. Production migration Supabase Cloud'a uygulandı (37 migration satırı, `20261220201250_media_source_url_scheme`); testler 560 Vitest + 45 node:test, pgTAP 270 assertion / 24 dosya + schema smoke, lint/typecheck/build/mobil Android export/verify:sql PASSED; local Supabase `--no-backup` durduruldu, health 200**
- Önceki tamamlanan: **Server medya runtime (2026-12-17, PR #176, `c77226c`): medya kuyruğu GitHub Actions `ubuntu-latest` runner'da apt `ffmpeg 8.0.1` + `LibreOffice 26.2.7.3` ile `media-worker-once.ts` üzerinden çalışıyor; production smoke run `50143975052` `claimed=3, completed=3` — `.doc` 36 karakter, `.xls` 54 karakter, video transkripti `gemini-3.5-flash-lite` + `media_transcription` ledgersi PASSED; smoke verileri silindi (DB 0 satır)**
- Son tamamlanan (sürüm): **v0.2.0 sürüm güncellemesi + sürüm dosya denetimi (2026-12-17): 7 `package.json` (kök, web, mobil, ai, db, shared, ui-tokens) ve `apps/mobile/app.json` `version` 0.1.0 → 0.2.0; README, docs/09, docs/10, docs/11 ve PROJECT_STATE sürüm/devir kaydı güncellendi; EAS `appVersionSource: remote` notu belgelendi; ignored `apps/mobile/android` üretilmiş değerleri (`versionName 0.1.0`, `versionCode 1`) commit edilmedi**
- Son tamamlanan (cihaz): **FAZ 1/2 cihaz kabulü (2026-12-20, SM-A276B Android 17, `R5GLB04QKFP`): F1a detay, F1b düzenleme + v2 + web yansıması, F2 OCR timeline revizyonu (orijinal korunur + revizyon satırı + kalıcılık), F1c `Kuyruktan kaldır` yerel-only ve `Fikri sil` onaylı silme PASSED; `Fikri sil` 3-button nav bar altında kalıyordu, `paddingBottom: 160` (PR #182 `b579cee`) ile düzeltildi; smoke verileri silindi (DB 0 satır)**
- Son doğrulanmış kod commit'i: `26c1926` (Derin denetim AUD-PKG-15 merge PR #272; kod `b4b5d14`; audit override `90184d0`; önceki `6b9c845` kapanış state sync PR #270; önceki `a8cb71a` PR #268; önceki kod `14ff642` Sentry org/redaksiyon PR #269; önceki `3a9ecb7` Derin denetim AUD-PKG-14 PR #264); `main` HEAD `26c1926` (health 200; 2027-01-01 kapanış kapıları PASSED)
- Test tabanı (tek kaynak): **731 Vitest + 69 node:test** (web 425, mobile 150, shared 33, ai 114, db 5, ui 4); 314 pgTAP assertion / 26 dosya + schema smoke (PR #184/P1-1a–P1-5 + Sentry SDK + M-AI-1..5 + A1 + P1-6 + AUD-PKG-02/03/04/05/06/07/08/09/10/11/12/13/14/15).
- `main` CI: son kod PR'larında `Quality, policy and secret scan`, `Web lint, test and build`, `Supabase migrations and pgTAP`, `Mobile checks and Android bundle` **PASSED** (docs PR'larında quality PASSED)
- Handoff etiketleri (history rewrite sonrası güncel hash'ler):
  - `handoff/documents-intake-v1` → `4f6e8d1`
  - `handoff/documents-acceptance-v1` → `1d005b4`
  - `handoff/mobile-documents-acceptance-v1` → `c802b29`
  - `handoff/dev-build-document-acceptance-v1` → `798a5e0`
  - `handoff/final-2026-12-14` → `ab6095b` (public handoff merge)
  - `handoff/public-ci-closeout` → `a951bad` (public CI/security closeout)
  - `handoff/public-ci-final-state` → `71a878c` (final state)
  - `handoff/public-ci-final` → `21294fd` (branch protection + final main)
  - `handoff/faz1-mobile-idea-detail` → `bf2c64e` (FAZ 1 kod teslimi)
  - `handoff/dev-auto-login` → `8aeda97` (yerel geliştirme otomatik girişi)
  - `handoff/faz2-timeline-revisions` → `87c614a` (FAZ 2 kod teslimi)
  - `handoff/faz3a-socratic-coach` → `0fd73a9` (FAZ 3a kod teslimi)
  - `handoff/faz3b-living-document-synthesis` → `0a4f99f` (FAZ 3b kod teslimi)
  - `handoff/idea-detail-media-viewer` → `b8f3bd4` (fikir detayı medya ekleri görüntüleme)
  - `handoff/faz3c-market-research` → `b3fe392` (FAZ 3c pazar araştırmacısı)
  - `handoff/faz3d-advisory-board` → `e57d8dc` (FAZ 3d danışma kurulu/SWOT/Lean Canvas)
  - `handoff/faz3e-action-plan` → `2f869ae` (FAZ 3e MVP çıkarıcı / proje görevleri)
  - `handoff/faz4a-production-readiness` → `69cfdfe` (FAZ 4a/4b production readiness, yedekleme, health, worker cron)
  - `handoff/libreoffice-legacy-documents` → `b649a49` (LibreOffice `.doc`/`.xls` otomatik algılama ve doğrulama)
  - `handoff/fr-sec-02-vault-lock` → `b0e76fe` (FR-SEC-02 Gizli Kasa biyometrik/PIN kilidi)
  - `handoff/fr-med-06-media-catalog` → `12a986e` (FR-MED-06 film/dizi/kitap katalog kartları)
  - `handoff/fr-rem-03-mood-assistant` → `8384f8c` (FR-REM-03 boş zaman / mod asistanı)
  - `handoff/fr-cap-06-home-widget` → `56539f5` (FR-CAP-06 ana ekran mobil widget'ı)
  - `handoff/fr-cap-06-device-fixes` → `d2349e4` (FR-CAP-06 widget / development build cihaz düzeltmeleri)
  - `handoff/f5h-housekeeping` → `98ccab9` (F5h ev süpürgesi: README + `@mindloom/db` testleri)
  - `handoff/f5f-video-transcription` → `80f084f` (F5f video yükleme + ffmpeg transkript)
  - `handoff/production-schema-catchup` → `93ab6e4` (production Supabase Cloud şema yakalama kaydı)
  - `handoff/production-schema-closeout` → `1a95141` (production şema kaydı kapanışı)
  - `handoff/faz4-production-deploy` → `6a0ae1f` (FAZ 4 canlı deploy + smoke kaydı)
  - `handoff/server-media-runtime` → `59ec7ee` (server medya runtime kaydı)
  - `handoff/server-media-runtime-closeout` → `3cc7f20` (server medya runtime kapanışı)
  - `v0.2.0` → `20ca58a` (MindLoom v0.2.0 release)
  - `handoff/release-0.2.0` → `139665c` (Zihinos simgesi + v0.2.0 release)
  - `handoff/faz1-2-device-acceptance` → `b579cee` (FAZ 1/2 cihaz kabulü + mobil safe-area düzeltmesi)
  - `handoff/p0-1-production-hardening` → `32a5d81` (P0-1 production hardening, PR #184)
  - `handoff/p0-2-external-scheduler` → `6d900ee` (P0-2 harici zamanlayıcı repo tarafı, PR #186)
  - `handoff/p0-4-roadmap-sync` → `00b8822` (P0-4 doküman senkronizasyonu, PR #188)
  - `handoff/web-build-warnings` → `ee0f469` (web build uyarı temizliği, PR #190)
  - `handoff/p1-1a-security-hardening` → `7452d51` (P1-1a güvenlik paketi, PR #192)
  - `handoff/p1-1b-sql-security` → `a853ad9` (P1-1b SQL güvenlik, PR #193)
  - `handoff/p1-1c-ai-quota` → `73a40ff` (P1-1c AI kullanıcı kotası, PR #194)
  - `handoff/p1-1d-csp` → `7ee34bd` (P1-1d nonce'lu CSP, PR #196)
  - Daha eski etiketler `git tag` ile listelenebilir; history rewrite nedeniyle eski hash'ler değişti.
- Devir rehberi: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)
- Yol haritası: [`docs/10-master-yol-haritasi.md`](./docs/10-master-yol-haritasi.md)
- Son güncelleme: `2026-12-28`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`

## 2. Tamamlanan milestone’lar

### M00 — GitHub baseline

- Private repo, baseline tag, iki bilgisayarlı Git akışı.

### M01 — SDLC ve ajan devri

- OpenCode V2 config, `/session-start`, `/handoff`, Windows doğrulama betikleri, ilk CI.

### M02 — Veritabanı güvenliği

- Vault alt tablo RLS, Storage, entitlement, AI ledger, append-only tarihçe, cross-reference bütünlüğü ve external identity challenge akışı.
- 53 assertion’lık M02 pgTAP matrisi gerçek Supabase/Docker ortamında geçti.
- Issue #6 kapandı.

### M03 — Monorepo + web capture

- pnpm + Turborepo workspace, Next.js 16, Expo iskeleti, shared/db/ai/ui-tokens paketleri.
- Supabase Auth magic link, workspace bootstrap ve `Ctrl/Cmd+K` metin yakalama.
- `/api/capture` idempotent `mind_nodes` + `timeline_entries` yazımı.
- Frontend lint/typecheck/build CI ve production route smoke testi.
- Issue #17 kapandı.

### M03 audit hardening

- Next.js 16 `proxy.ts` ile Supabase SSR session refresh eklendi.
- Geçersiz JSON 400, deterministik workspace seçimi ve timeline `client_mutation_id` unique constraint’i eklendi.
- CI production server smoke testi eklendi.
- M03 audit PR #22 geçti ve Issue #21 kapandı.

### M04 — Mobile offline capture and sync foundation

- Ortak capture sözleşmesi `captureSource` ve `capturedAt` alanlarıyla genişletildi; web ve mobil aynı Zod şemasını kullanıyor.
- Expo SQLite üzerinde `capture_queue` tablosu: durum, deneme sayısı, yeniden deneme zamanı, hata kodu ve mutasyon kimliği.
- Hızlı yakalama ekranı: yerel kayıt tamamlanmadan başarı gösterilmiyor; çevrimdışı/çevrimiçi durumu ve kuyruk özeti görünür.
- Idempotent sync motoru: `mind_nodes` ve `timeline_entries` yazımı, `client_mutation_id` çakışma koruması ve yakalama zamanının `structured_payload` içinde korunması.
- Üstel geri çekilme (exponential backoff) ve geçici/kalıcı hata sınıflandırması.
- Zamanı gelen yeniden denemeler, uygulama açıkken 30 saniyelik yerel kuyruk kontrolüyle otomatik tetiklenir.
- Mobil sihirli bağlantı (magic link) kimlik doğrulaması, PKCE kod değişimi ve derin bağlantı geri dönüşü.
- Android bundle export’u CI kalite kapısına eklendi.
- PR #26, #27 ve #28 merge edildi; Issue #19 kapandı.

### M04 hardening — Güvenli oturum, testler ve kuyruk kurtarma

- `expo-secure-store` tabanlı parçalı oturum saklama; cihaz kilidiyle korunuyor ve çıkışta temizleniyor.
- 2 KB boyut sınırı için parçalama/birleştirme; yarım yazma oturumu bozuk sayıp yeniden giriş istiyor.
- Vitest ile 27 birim testi: backoff, hata sınıflandırma, parçalı depolama, satır üretimi.
- CI frontend işi artık `pnpm test` çalıştırıyor; test kapısı gerçek assertion’lara dayanıyor.
- Backoff üst sınırı düzeltildi; gecikme 5 dakikaya kadar çıkıyor.
- Kuyrukta başarısız kayıt için “Yeniden dene”, eşitlenen kayıtlar için temizleme ve satır silme eklendi.
- PR #29 merge edildi.

### Test kapsamı genişletme — shared, ai, ui-tokens

- `@mindloom/shared` için 16 test: capture sözleşmesi doğrulama ve `tr`/`en` anahtar eşitliği.
- `@mindloom/ai` için 4 test: `assertAiAllowed` gizlilik kilidi (opt-out ve Vault senaryoları).
- `@mindloom/ui-tokens` için 3 test: React Native uyumlu sayısal boşluklar ve hex renkler.
- Yer tutucu `test` betikleri gerçek `vitest run` ile değiştirildi.
- Toplam çalışma alanı testi 89 (mobil 27, shared 16, ai 4, web 39, ui-tokens 3); CI hepsini çalıştırıyor.
- PR #31 merge edildi.

### P1 — Web fikir atölyesi

- İki panelli atölye: arama, aşama filtresi ve fikir listesi.
- Aşama filtreleri: `seed` (Tohum), `sprout` (Filiz), `project` (Proje), `archived` (Arşiv).
- `mind_nodes.search_vector` üzerinde Postgres `websearch` sözdizimiyle tam metin arama.
- `/ideas/[id]` üç panelli detay: fikir listesi, ana doküman ve kronolojik akış.
- RLS kapsamlı okuma; geçersiz veya erişilemeyen fikir için çevrilmiş 404 sayfası.
- Web paketinde 39 Vitest testi (UUID, aşama/akış etiketleri, başlık/özet, arama, filtre URL’si, aşama/not/doküman doğrulaması).
- CI smoke testi `/ideas/not-a-uuid` için 404 doğruluyor.
- Detay sayfasında aşama geçişi; her değişiklik `stage_change` zaman çizelgesi kaydı üretiyor.
- Detaydan mevcut fikre not ekleme; `text_note` kaydı (20.000 karakter sınırı).
- Başlık ve ana doküman düzenleme; başlık 200, doküman 50.000 karakter sınırıyla.
- PR #33, #35, #37 ve #39 merge edildi.

### Cihaz kabul testi — Samsung Galaxy S21 (2026-12-10)

- Cihaz: **SM-G991B**, Android **15 (SDK 35)**, arm64-v8a; USB hata ayıklama açık.
- Android platform-tools (adb 37.0.3) kuruldu; cihaz RSA onayıyla yetkilendirildi.
- Expo Go **58.0.6** resmî APK ile kuruldu; proje USB + `adb reverse` üzerinden açıldı.
- Sihirli bağlantı ile giriş başarılı; oturum `expo-secure-store`’da korundu.
- **Online yakalama:** DB’ye `mobile_quick` / `seed` olarak yazıldı.
- **Offline yakalama:** uçak modu + Supabase portu kesildi; kayıt yalnızca yerel kuyruğa yazıldı, DB’de görünmedi.
- **Kalıcılık:** uygulama zorla kapatılıp açıldı; oturum ve bekleyen kayıt korundu.
- **Otomatik sync:** ağ geri açıldıktan ~12 saniye sonra kayıt DB’ye düştü.
- **Web e2e:** aynı kullanıcıyla web sihirli bağlantı girişi yapıldı; iki fikir de canlı listede göründü.
- **Supabase yerel:** pgTAP 53/53 + schema smoke 1/1 geçti.
- Test sırasında bulunan ve düzeltilen sorunlar:
  - Expo Go’da `mindloom://` yerine `exp://<host>/--/auth/callback` üretilmesi.
  - `ui-tokens` boşluklarının `'24px'` string olmasından kaynaklanan mobil yatay taşma; sayısal değerlere çevrildi.
  - Next.js 16’nın `apps/web/AGENTS.md` üretmesi; `agentRules` kapatıldı.
  - Supabase yerel redirect listesine `exp://**` eklendi.

### HANDOFF otomasyonu — Açma/kapama playbook’u

- `HANDOFF.md`: ajan için tek açma/kapama/cihaz prosedürü, karar matrisi ve yasaklar.
- `scripts/handoff-open.ps1`: ön koşullar, fetch/pull, `pnpm install`, Supabase start, env otomatik doldurma, pgTAP; `-Device` ile adb reverse.
- `scripts/handoff-close.ps1`: lint/typecheck/test/build/export/verify:sql/markdown, `verify-handoff`, Supabase stop.
- `/session-start` ve `/handoff` komutları yeni akışa bağlandı.
- `README.md` ve `AGENTS.md` referansları güncellendi.
- Betiklerin uçtan uca doğrulaması bu PR’da yapılıyor.

### P2 — Katman-1 YZ ağ geçidi iskeleti

- `packages/ai` içinde sağlayıcıdan bağımsız `enrichCapture` ağ geçidi.
- Çağrıdan önce `assertAiAllowed` gizlilik kilidi (Vault ve opt-out engellenir).
- `Layer1EnrichmentSchema`: başlık, özet, kart türü, etiketler ve sorular.
- Deterministik **stub** sağlayıcı: internet/anahtar olmadan çalışır; kart türü sezgisi ve TR/EN sorular.
- **OpenRouter** sağlayıcısı: `response_format=json_object`, sunucu tarafı anahtar, BYOK maliyet kaynağı.
- `estimateCostUsd`: model başına token fiyatı ve not başına maliyet tahmini.
- `.env.example`: `AI_PROVIDER`, `AI_MODEL`, `OPENROUTER_API_KEY` (yalnızca sunucu).
- 27 yeni birim testi; `@mindloom/ai` toplam 31 test.
- Henüz web’e bağlanmadı, `ai_analyses` tablosuna yazmıyor; sonraki dilim.

### P2 — Kalıcılık ve web önizlemesi

- Fikir detayında **“YZ ile zenginleştir”** paneli: başlık, özet, kart türü, etiketler ve keşif soruları önizlemesi.
- Önizleme, `assertAiAllowed` ve düğüm bayraklarıyla korunuyor; Vault/opt-out için panel kapalı.
- `ai_analyses` kaydı **yalnızca sunucuda** service-role istemcisiyle yazılıyor; istemci bu anahtarı görmez.
- Satır: `tier1_enrichment`, model, tokenlar, tahmini maliyet, `result_structured`, `result_markdown`.
- “Başlığı ve etiketleri uygula” aksiyonu `mind_nodes.title` ve `tags` alanlarını günceller.
- Sağlayıcı seçimi: `AI_PROVIDER=stub` (varsayılan) veya `openrouter` + `OPENROUTER_API_KEY`.
- `.env.example` ve `handoff-open.ps1` web env’ine `SUPABASE_SERVICE_ROLE_KEY` ekliyor.
- 11 yeni web testi; toplam 127 test.

### P2 — FR-AI-01 otomatik zenginleştirme kuyruğu (dilim 1)

- `pgmq` eklentisi ve `ai_enrichment` kuyruğu migration ile kuruldu; `pgmq` şeması PostgREST'e kapalı.
- `mind_nodes` insert tetikleyicisi (`after_mind_node_insert_enqueue_ai_enrichment`) yalnızca kullanıcı oturumlu, `allow_ai_processing = true` ve `is_vault = false` yakalamaları kuyruğa alır.
- Kuyruk okuma/arşivleme sarmalayıcıları (`read_ai_enrichment_jobs`, `archive_ai_enrichment_job`) yalnızca `service_role` için açık; `authenticated`/`anon` EXECUTE yetkisi geri alındı.
- `/api/capture` yanıtı bloklanmadan `after()` ile worker tetiklenir; `/api/ai/worker` uç noktası oturum veya `AI_WORKER_SECRET` ile manuel/cron tüketimi sağlar.
- Worker: pgmq mesajını okur (90 sn görünürlük, 3 deneme), gizlilik kapısını yeniden doğrular, `enrichCapture` stub/openrouter sağlayıcısıyla çalışır ve sonucu `ai_analyses` ledger'ına yazar.
- Idempotency: düğüm için tamamlanmış `tier1_enrichment` varsa mesaj arşivlenir; kalıcı hatalar `status='failed'` ledger satırı ve `error_message` ile kaydedilir.
- `ai-enrichment.ts` saf yardımcıları: payload doğrulama, Vault/opt-out/boş içerik kapısı, terminal hata sınıflandırması, deneme sınırı.
- Testler: 13 yeni web birimi (toplam web 153) + 15 pgTAP assertion (`p4_ai_enrichment_queue_test.sql`).
- Uçtan uca doğrulandı: authenticated `/api/capture` → kuyruk → `after()` worker → `ai_analyses` `completed` (stub), kuyruk 0 / arşiv 2.
- Sınır: kuyruk şu an web yakalaması veya manuel worker çağrısıyla boşalır; yalnızca mobil yakalamalarda periyodik tetikleyici (cron/Edge) henüz yok (dilim 2).

### P2 — FR-AI-01 periyodik YZ işçisi (dilim 2a)

- `scripts/ai-worker.mjs` + `scripts/ai-worker-lib.mjs`: `--once` (cron/Task Scheduler) ve `--interval=<sn>` döngü modu.
- `/api/ai/worker` çağrısı `x-mindloom-worker-secret` (web ile aynı `AI_WORKER_SECRET`) kullanır; 401/403’te durur, 429/5xx’te üstel geri çekilme (maks. 5 dk) uygular.
- Loglar yalnızca sayaç/JSON özeti içerir; not içeriği yazılmaz.
- Kök komutlar: `pnpm ai:worker`, `pnpm ai:worker:once`; kurulum/zamanlayıcı notları `docs/09` §6.1.
- 5 node:test birimi (argüman ayrıştırma, backoff, durum sınıflandırma); `pnpm test` artık bunları da çalıştırır.
- Uçtan uca: authenticated REST insert (mobil benzeri) → `pgmq` mesajı → `node scripts/ai-worker.mjs --once` → `claimed 1, completed 1`, kuyruk 0, `ai_analyses` stub `completed`; yanlış sır 401 ile exit 1.
- Kalan (dilim 2b, blokeli): OpenRouter canlı çağrı + BYOK şifreli anahtar saklama; sunucu anahtarı gelince.

### P1 — FR-MED-04 gömülü medya oynatıcı

- `/media` üstünde “Video/müzik bağlantısı” formu: YouTube, Spotify ve doğrudan ses dosyası (MP3/M4A/OGG/WAV/FLAC) eklenir.
- `lib/media-embed.ts`: YouTube (watch/shorts/embed/youtu.be), Spotify (track/album/playlist/artist/episode/show) ve ses uzantısı tanıma; yalnızca izinli host + doğrulanmış kimlik, kimlik bilgili URL reddi.
- Embed URL'leri sabit sağlayıcı hostlarından üretilir (`youtube-nocookie`, `open.spotify.com/embed`); ham kullanıcı URL'si iframe'e konmaz.
- `media_items` (`media_subtype` video/music/podcast, `external_catalog_source`, `external_catalog_id`, `playable_stream_url`) + `media_item` düğümü; ek migration gerekmedi.
- Oynatıcı kartları: 16:9 iframe, doğrudan ses için HTML5 `<audio>`, “Kaynağı aç” bağlantısı.
- 6 birim testi; TR/EN metinleri; medya odası öğe sayacı bağlantıları da kapsıyor.
- Tarayıcı e2e: YouTube, Spotify episode ve MP3 bağlantıları eklendi; iframe src/audio src doğru, DB satırları video/podcast/web; desteklenmeyen link hatası gösterildi.

### FR-REM-01 — Uygulama içi hatırlatıcılar (MVP)

- `lib/reminder-nlp.ts`: Türkçe/İngilizce deterministik ifadeler — yarın/bugün, sabah/akşam/öğlen/gece, “N saat/gün/hafta sonra”, “in N days”, hafta günleri, `HH:MM`/“saat 8”; geçmiş ifade reddi.
- Fikir detayında `ReminderPanel`: doğal dil alanı veya `datetime-local`; liste, durum rozeti, 1 saat/yarın erteleme, tamamla, kapat.
- Ana sayfada `DueReminders`: zamanı gelenler `pending → sent` olarak işaretlenir ve “Şimdi hatırlatmalar” bandında gösterilir; buradan snooze/kapat.
- `reminders` tablosunun mevcut kullanıcı-bazlı RLS politikaları kullanılır; ek migration yok.
- `lib/reminder-action.ts`: snooze süresi 15 dk–7 gün aralığında doğrulanır.
- 8 birim testi (NLP + snooze sınırları); TR/EN metinleri.
- Tarayıcı e2e: “2 saat sonra” hatırlatıcı oluşturuldu; DB’de ileri tarihli `pending`; zamanı geçmişe çekilince ana sayfa bandında göründü, `sent` oldu; snooze → `pending` + `snooze_count=1`; kapat → `dismissed`.
- **Sınır:** Yerel bildirimler uygulama açılışında/öne gelişte planlanır; uzak push ayrı bölümde ele alınır.

### FR-REM-01 — Cihaz bildirimleri (yerel)

- `expo-notifications` eklendi; kök layout’ta `ReminderNotificationsBridge` uygulama açılışında ve öne gelişte (`AppState active`) yaklaşan hatırlatıcıları senkronlar.
- RLS kapsamlı `reminders` (pending, gelecek, en fazla 50) + fikir başlığı çekilir; `reminder:{id}` kimliğiyle yerel bildirim planlanır.
- Planlayıcı saf yardımcıları: geçmiş/geçersiz/limit dışı filtre, sıralama, eski bildirim temizliği (4 test).
- Android’de özel kanal yalnızca development build’de oluşturulur; Expo Go’nun kanal proxy’si hata verdiği için varsayılan kanal kullanılır.
- Bildirime dokununca `nodeId` ile ilgili fikir ekranına yönlendirme dinleyicisi eklendi.
- Cihaz e2e (SM-A276B / Android 17, Expo Go 58): bildirim izni verildi, +70 sn’lik hatırlatıcı planlandı (`scheduled 1`), bildirim panelinde “Bildirim testi — Fikrini geliştirme zamanı.” görüldü.
- **Sınır:** Expo Go’da uzak push yok (SDK 53+); uzak teslim development build ile doğrulandı (aşağıdaki bölüm).

### FR-REM-01 — Uzak push altyapısı

- EAS projesi bağlandı: `@cgportakal/mindloom`, `extra.eas.projectId` (`a60ab3a3-…`); `eas.json` development (APK) profili eklendi.
- `push_tokens` tablosu: kullanıcıya ait Expo token’ı, platform, cihaz adı, `last_seen_at`; RLS yalnızca sahibine açık; 4 pgTAP assertion.
- Mobil `registerPushToken`: development build’de izin + `getExpoPushTokenAsync({ projectId })` + `push_tokens` upsert; Expo Go’da `expo-go`, proje yoksa `no-project` döner (yerel bildirimler çalışmaya devam eder).
- Gönderici: `pnpm reminder:push` / `pnpm reminder:push:once` (`node --env-file=apps/web/.env.local`); zamanı gelen `pending` hatırlatıcıları token’lara Expo Push API ile yollar, başarılıysa `sent` işaretler.
- Gönderici birimleri: mesaj üretimi, token’sız kullanıcı, 100’lük parti, ticket sayımı (4 node:test).
- Mock Expo uç noktasıyla e2e: 1 due → 1 mesaj → 1 ok ticket; `reminders.status='sent'`, `last_sent_at` dolu.

### FR-REM-01 — Uzak push teslimi (development build)

- Paket kimliği `com.mindloomzihinos.app` (Android + iOS), Firebase projesi `mindloomzihin`; `apps/mobile/google-services.json` ve `android.googleServicesFile` bağlı.
- FCM V1 servis hesabı anahtarı EAS’e yüklendi (`Google Service Account`); keystore mevcut EAS kimliğinden kullanıldı.
- `eas build -p android --profile development` → APK cihaza kuruldu (`com.mindloomzihinos.app`), dev client Metro’ya bağlandı.
- Expo Go tespiti düzeltildi: `executionEnvironment` development build’de de `storeClient` döndüğü için `isRunningInExpoGo()` (Expo Go native modülü) kullanılıyor; ortak yardımcı `src/lib/runtime.ts`.
- `mobile-login` yönlendirmesi aynı yardımcıyla `mindloom://auth/callback` üretiyor; magic-link PKCE akışı cihazda tamamlandı.
- Cihaz token kaydı: `[push] registration registered`; `push_tokens` satırı (`android`, `SM-A276B`, `[push-token]`).
- Uzak teslim e2e: `pnpm reminder:push:once` → `due 1 / messages 1 / ok 1`; bildirim panelinde “Uzak push testi — Fikrini geliştirme zamanı.” (`channel=reminders`), bildirime dokununca fikir ekranı açıldı.
- Android kanalında `sound: 'default'` kaldırıldı: expo-notifications “Custom sound 'default' not found” hatası veriyordu; kanal artık sistem varsayılan sesini kullanıyor.
- Fikir detay ekranına eksik `backgroundColor` eklendi (derin bağlantıda beyaz zemin görünüyordu).

### FR-CAP-02/03 — STT ve OCR hattı

- Yeni `media_processing` pgmq kuyruğu; `attachments` insert tetikleyicisi ses/görsel eki için iş üretir.
- Gizlilik: Vault ve `allow_ai_processing = false` düğümler enqueue ve worker aşamasında atlanır.
- `packages/ai`: `MediaProvider` sözleşmesi, MIME/boyut doğrulayan `processMedia` ağ geçidi ve anahtar gerektirmeyen `StubMediaProvider`.
- Web worker: dosyayı storage’dan indirir, `timeline_entries.transcript_text` / `ocr_text` alanlarını doldurur, `ai_analyses` defterine `media_transcription` / `media_ocr` kaydı yazar.
- `POST /api/media/worker`, `pnpm media:worker` / `pnpm media:worker:once`.
- Fikir detayında transkript ve OCR metni zaman akışında gösterilir (tr/en).
- Yerel e2e: ses eki → `completed 1` → transkript; görsel eki → `completed 1` → OCR metni.
- Medya metni yazıldıktan sonra `enqueue_node_processing` ile düğümün YZ ve embedding işleri yenilenir; `current_content_md` boş olan ses/görsel yakalamaları da AI başlık/etiket ve vektör kazanır.

### FR-VER-07 — Embedding ve anlamsal bağlar

- Yeni `node_embeddings` pgmq kuyruğu; düğüm oluşturma ve başlık/içerik güncellemesinde iş üretir (ilgisiz güncellemeler iş üretmez).
- `packages/ai`: `EmbeddingProvider`, 1536 boyutlu deterministik yerel embedding (hashing trick), OpenAI `text-embedding-3-small` istemcisi ve `toPgVector`.
- Worker içerik hash’i değişmediyse atlar; `node_embeddings` upsert eder, eşik (0.65) üstü eşleşmeleri `node_links` (`semantic_auto`) olarak yazar; `ai_analyses` defterine `semantic_embedding` kaydı ekler.
- `POST /api/embed/worker`, `pnpm embed:worker` / `pnpm embed:worker:once`.
- Fikir detayında “İlgili fikirler” paneli (gelen + giden bağlar, benzerlik yüzdesi; tr/en).
- Yerel e2e: 2 benzer fikir → 2 embedding + 1 `semantic_auto` bağ (benzerlik 1.0).

### Gerçek sağlayıcı — Google Gemini

- `packages/ai`: `createGoogleEnrichmentProvider`, `createGoogleMediaProvider` (STT+OCR, inline base64) ve `createGoogleEmbeddingProvider` (1536 boyut, `gemini-embedding-001`).
- Sağlayıcı seçimi env ile: `AI_PROVIDER=google`, `MEDIA_PROVIDER=google`, `EMBEDDING_PROVIDER=google`; model varsayılanı `gemini-3.5-flash-lite` (2.5-flash yeni anahtarlara kapalı).
- Anahtar yalnızca `apps/web/.env.local` içinde (`GOOGLE_AI_API_KEY`); Git’e girmez, stub fallback korunur.
- Otomatik kategorileştirme: başarılı zenginleştirme sonunda `node_type` yalnızca `quick_thought` ise yükseltilir, başlık yalnızca boşsa AI başlığıyla doldurulur; özet/etiket/sorular `metadata.ai` içine yazılır. Kullanıcı başlığı ve elle seçilen tür ezilmez.
- Maliyet defteri: `gemini-3.5-flash-lite` ve `gemini-embedding-001` fiyatları eklendi; embedding kayıtlarına tahmini token/maliyet yazılıyor.
- STT dili: transkript artık çeviri yapmadan özgün dilde alınır.
- Canlı e2e (yerel): cihazdan yakalama → gerçek başlık/etiket/tür/sorular; ses kaydı → transkript; görsel → OCR; 2 benzer fikir → 0.946 benzerlikle bağ.

### Arka plan işçileri — zamanlayıcı

- `pnpm workers` / `pnpm workers:once`: AI, medya, embedding uçlarını sırayla çağırır ve hatırlatıcı göndericisini çalıştırır; tek JSON satırı loglar.
- `WORKERS=ai,media,embed,reminders` ile alt küme seçilir; `WORKER_URL_BASE` ve `WORKER_ENV_FILE` yapılandırılabilir; hatalarda backoff uygulanır.
- `scripts/install-worker-task.ps1`: Windows Task Scheduler’a “MindLoom Workers” görevi kaydeder (varsayılan her 1 dakika, `--once`); `-Remove` ile kaldırır.
- Görev kaydedildi ve elle tetiklendi: `LastTaskResult = 0`; `pnpm workers:once` 4/4 başarılı (ai/media/embed/reminders).

### FR-AI-01 dilim 2b — BYOK (kendi anahtarın)

- `user_ai_credentials` tablosuna `model` sütunu eklendi; anahtar **Supabase Vault** içinde şifreli, tabloda yalnızca `****abcd` maskeli ipucu ve Vault referansı tutulur.
- `private.write_user_ai_credential` / `delete_user_ai_credential` definer fonksiyonları sahiplik ve çalışma alanı üyeliğini doğrular; `public.save_ai_credential` / `delete_ai_credential` ince köprüler yalnızca `authenticated` rolüne açıktır.
- Worker okuması `public.read_user_ai_credential` ile yalnızca `service_role`’e açıktır; kullanıcı oturumu varsa yalnızca kendi anahtarını okuyabilir.
- `/settings/ai` sayfası: sağlayıcı (gemini/openai/openrouter), anahtar, model ve etiket; liste maskeli ipucu + model + güncelleme zamanı gösterir, “Kaldır” anahtarı Vault’tan siler.
- Sağlayıcı çözümleme: BYOK anahtarı varsa `billing_source = user_byok` ile kullanılır; yoksa platform anahtarına düşer. Embedding çözümlemede sohbet modeli yerine yalnızca `*embedding*` modelleri dikkate alınır.
- Canlı doğrulama: anahtar kaydedildi → tabloda `****nJEQ`; yeni fikir zenginleştirme ve embedding kayıtları `user_byok`; anahtar tarayıcıya dönmedi.

### Yakalama kanalı — Telegram (MVP)

- `/settings/channels`: tek kullanımlık bağlama kodu (8 karakter, 15 dk); kod veritabanında yalnızca HMAC-SHA256 olarak saklanır, düz metin yok.
- Bot: `/start KOD` ile kimlik doğrular (`external_identities.is_verified` yalnızca server-side yazılır), ardından metin, ses kaydı ve fotoğraf yakalar.
- `capture_source = telegram_bot`, `client_mutation_id = tg:<chat>:<update_id>` ile idempotent; node + timeline + attachment satırları oluşur.
- Servis tarafı ek yüklemeleri `public.enqueue_media_processing` (yalnızca `service_role`) ile kuyruğa alınır.
- `pnpm telegram:bot` / `pnpm telegram:bot:once`; `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `CHANNEL_LINK_SECRET` env ile.
- Mock Telegram API ile uçtan uca doğrulandı: bağlama → metin yakalama → fotoğraf yükleme → OCR; AI başlık/etiket + embedding üretildi.
- **Canlı test (13.12.2026):** `@MindLoomZihinOS_bot` ile `/start KOD` bağlandı (`[telegram-user]`); metin “Karşılama”, ses kaydı transkripti, kat planı fotoğrafı OCR’ı (“Konut Kat Planı ve Ölçüleri”, 5 etiket) ve `user_byok` AI/embedding kayıtları doğrulandı.
- Kısa/selamlama içeriklerinde model şemayı tutturamazsa `AI_OUTPUT_INVALID` yerine bir kez onarım denemesi yapılır; “Merhabalar” bu sayede “Karşılama” olarak zenginleşti.

### FR-SEC-04 — Tam veri dışa aktarımı (ZIP)

- `GET /api/export` (oturum çerezi veya `Authorization: Bearer <access_token>`) tüm zihin verisini ZIP olarak indirir.
- İçerik: `export.json`, `workspaces.json`, `ideas.json`, `links.json`, `attachments.json`, düğüm başına `idea.json` + `content.md` + `versions/` + `timeline/` (transkript/OCR dahil) ve `files/<bucket>/...` medya kopyaları.
- RLS kullanıcı istemcisiyle çalışır; yalnızca erişilebilen çalışma alanları dışa aktarılır. Medya toplamı 200 MB ile sınırlı, aşanlar `SIZE_LIMIT` olarak işaretlenir.
- Ana sayfada “Dışa aktar” bağlantısı.
- Canlı doğrulama: 43 girişli ZIP (5 fikir, 5 versiyon, 4 bağ, 1 medya); `files/visual-captures/...` dahil.

### FR-REM-02 — Haftalık zihin özeti (Serendipity)

- Yeni `serendipity_offers` tablosu: kullanıcı/düğüm/hafta bazında teklif, `pending|promoted|snoozed|archived`, `snooze_until`; RLS yalnızca sahibine açık, FK indeksleri eklendi.
- Seçim: `seed` aşamasında, 14+ gündür dokunulmamış, içeriği olan fikirler; bu hafta sunulanlar ve süresi dolmamış ertelenenler hariç; en eski önce, haftada en fazla 3.
- Hızlı kararlar: “Şimdi geliştir” → `sprout` + zaman akışına aşama değişimi; “Sonraya ertele” → 7 gün; “Arşivle” → `archived`.
- Ana sayfada “Haftanın tohumları” paneli; karar verilen hafta yeniden üretilmez.
- Tarayıcı e2e: magic-link girişi → panel göründü → “Şimdi geliştir” → panel kayboldu, fikir `Filiz` aşamasına geçti.

### P1 — Mobil ses, kamera ve medya kuyruğu

- `capture_queue` v2: `capture_kind`, medya URI/MIME/boyut/süre ve boyut sütunları; mevcut kurulumlar için otomatik migration.
- Ses kaydı `expo-audio` (`HIGH_QUALITY`, m4a); kamera/galeri `expo-image-picker`.
- Seçilen medya uygulama belgeler dizinine kopyalanıyor; uygulama kapanıp açılsa da kuyrukta kalıyor.
- Sync: `audio-notes` / `visual-captures` bucket’larına yükleme, `voice_memo` / `image_capture` timeline kaydı ve `attachments` upsert’i.
- Depolama yolu `{workspace_id}/{node_id}/{clientMutationId}.{ext}` biçiminde.
- Yerel dosya kaybolursa `MEDIA_FILE_MISSING` kalıcı hata sayılıyor; sonsuz yeniden deneme yok.
- UI: kayıt göstergesi/süresi, ses etiketi, görsel önizleme ve kuyrukta tür etiketi.
- Kuyruk başlığı artık durumdan bağımsız “Bekleyen kayıt” demiyor; metin yoksa tür ve ses süresi gösteriliyor.
- 7 yeni mobil testi (medya yardımcıları, satır eşlemesi, hata sınıfları); dilim sonunda toplam 134 test.
- Share Sheet, Expo Go’da native modül gerektirdiği için dev build dilimine bırakıldı.

### P1 — Share Sheet (development build)

- `expo-share-intent@9.0.0` + `expo-dev-client` eklendi; `app.json` içinde `text/*` ve `image/*` (tekli + çoklu) paylaşım filtreleri tanımlı.
- Android paket kimliği `com.mindloom.app`; `apps/mobile/android` ve `ios` üretilen klasörler `.gitignore` içinde.
- `ShareIntentBridge` yalnızca dev build’de tembel yükleniyor (`React.lazy`); Expo Go’da native modül hiç değerlendirilmiyor.
- Paylaşılan metin/URL tek `quick_thought` kaydı; en fazla 4 görsel ayrı `image_capture` kaydı olarak kuyruğa düşer (ilk görselin açıklaması paylaşılan metin).
- Kuyruk olayları (`capture-events`) ile ana ekran paylaşım sonrası anında yenileniyor ve senkronizasyon tetikleniyor.
- 2 yeni olay testi; dilim sonunda toplam 136 test.
- Yerel dev build ortamı: JDK 17, Android platform 37, build-tools 37.0.0, NDK 27.1.12297006, CMake 3.22.1.
- Dev build’de oturum yönlendirmesi `mindloom://auth/callback` olarak düzeltildi; Expo Go’da `exp://` korunuyor.
- `expo-share-intent` boş içerik sorgusunda native çökmeyi önleyen `patches/expo-share-intent@9.0.0.patch` eklendi (pnpm `patchedDependencies`).
- Windows dev build tarifi: kısa ASCII kök + `--node-linker hoisted`, `scripts/android/gradle-cmake-workaround.gradle` ve ninja 1.12 notu `docs/09` içinde.
- `share-plan.ts`: paylaşım girdisini saf fonksiyonla yerel yakalamalara çevirir; metin/URL, görsel filtresi, ilk görsel açıklaması ve **4 görsel üst sınırı** burada uygulanır.
- Cihazda 3 görsel paylaşımı 3 ayrı `image_capture` üretti; 5 görsel paylaşımı **4** kayıtla sınırlandı.
- Vault varsayılanları doğrulandı: paylaşım kayıtları `is_vault=false`, `allow_ai_processing=true`; mobil yakalama hiçbir YZ çağrısı yapmıyor.
- 8 yeni paylaşım planı testi; mobil toplam 44, çalışma alanı toplam **144** test.

### P3 — Git-DAG versiyonlama ve senaryo dallanması

- `commit_node_version`: doküman kaydetme + versiyon + kafa + timeline tek atomik RPC'de; aynı içerik no-op. Böylece `mind_nodes` ile `head_version_id` arasındaki drift kapandı.
- `rollback_node_version`: eski snapshot'ın kopyasıyla yeni versiyon (non-destructive; `author_kind='rollback'`).
- `fork_node_branch` / `switch_node_branch`: kaynak sürümden kopya v1 ile yeni dal, aktif dal geçişi ve canlı doküman eşitleme.
- `complete_branch_merge`: hedef dala birleşik versiyon, kaynak dal `merged`, tekrar merge engeli.
- Web: sürüm paneli + rollback, satır bazlı diff (`/versions/[versionId]`), dal paneli (fork/switch), **üç yönlü merge** ve çakışma çözüm ekranı (`/merge?source=`), YZ sentezi `ai_synthesis` versiyonu.
- Mobil: fikir listesi, sürüm listesi ve **rollback** ekranı; yakalama/kuyruk akışı değişmedi.
- Timeline türleri `version_snapshot`, `branch_fork`, `branch_merge` ile genişletildi; TR/EN etiketleri eklendi.
- Testler: pgTAP **94** assertion (3 dosya), web **84**, mobil **51**; toplam **185**.
- S21 cihaz e2e: mobilde v1 → v2 → v1'e dönüş; DB'de v3 `rollback`, başlık/içerik v1 ile eşleşti.

### P1 — Medya odası (web)

- `/media`: kullanıcının ses (`audio-notes`) ve görsellerini (`visual-captures`) tek yerde toplar; RLS kapsamlı `attachments` sorgusu.
- Her öğe için 1 saatlik imzalı Storage URL'i üretilir; ses HTML5 oynatıcıda çalınır, görsel önizlenir, indirme bağlantısı verilir.
- Ana sayfa ve fikir detayında “Medya odası” bağlantısı.
- `lib/media.ts`: bucket türü, dosya boyutu ve süre biçimlendirme; 11 yeni test.
- Tarayıcı e2e: sihirli bağlantı ile giriş, 2 attachment (1 sn WAV + PNG) oynatıldı/görüntülendi, indirme bağlantıları doğrulandı.
- Yeni test cihazı **SM-A276B / Android 17** üzerinde Expo Go 58.0.6 kuruldu; sihirli bağlantı `exp://` yönlendirmesi ile doğrulandı.
- Cihazda metin yakalama yerel kuyruğa yazıldı ve eşitlendi; 68 sn ses kaydı (`audio/mp4`, 1.1 MB) Storage + `attachments` ile yüklendi ve web medya odasında oynatıldı.
- Expo Go 58.0.6 artık `executionEnvironment=bare` bildirdiği için `mobile-login` yönlendirmesi `expoGoConfig.debuggerHost` üzerinden üretiliyor.

### P1 — FR-MED-05 zaman damgalı fikir çapaları

- Yeni `attachment_highlights` tablosu: ses/görsel eki + saniye + fikir düğümü arasında çift yönlü bağ; FK indeksleri ve Vault-güvenli RLS.
- RLS yardımcıları: `private.can_read_attachment_in_workspace`, `can_write_attachment_in_workspace`, `can_read/write_attachment_highlight_in_workspace`; `search_path=''`, `(select auth.uid())` ve execute kısıtları.
- `/media` oynatıcısında **“Bu saniyeye fikir bağla”**: o anki saniye yakalanır, not yazılır, hedef olarak yeni fikir veya mevcut fikir seçilir.
- Yeni fikir `capture_source='media_timestamp'` ile oluşturulur; başlık notun ilk satırından türetilir.
- Bağlanan fikir detayında **Medya çapaları** bölümü; “Oynatıcıda aç” bağlantısı `/media?attachment=…&t=…` ile doğru saniyeye atlar.
- `lib/media-anchor.ts`: girdi doğrulama, başlık türetme (10 test).
- pgTAP: public çapa görünür, Vault çapası viewer’a görünmez (96 assertion).
- Tarayıcı e2e: 4 sn WAV üzerinde 0:02 (yeni fikir) ve 0:03 (mevcut fikir) çapaları oluşturuldu; DB satırları, fikir detayı ve oynatıcı atlaması doğrulandı.

### P1 — FR-MED-01 Reader View

- `/reader`: makale bağlantısı yapıştırılır, sunucu sayfayı indirir, reklam/menü gürültüsünden arındırıp temiz markdown üretir.
- `media_items` kaydı (`media_subtype='article'`, `source_url`, `reader_clean_markdown`, `estimated_duration_minutes`) + `media_item` fikir düğümü; ek migration gerekmedi.
- SSRF koruması: yalnızca http/https, standart portlar; localhost/özel IP/`.local` engeli; DNS çözümlemesi ve her yönlendirme adımı doğrulanır; 12 sn zaman aşımı ve 2 MB üst sınır.
- `/reader/[id]`: tipografi odaklı okuma ekranı, ilerleme çubuğu, “Okundu işaretle”, kaynak bağlantısı.
- Okuma yüzdesi debounce ile `media_items.progress_percent` alanına yazılır; sayfa yeniden açıldığında kaldığı yere kaydırılır; %98+ okundu sayılır.
- `lib/reader.ts` + `lib/article-markdown.ts`: URL/IP doğrulama, HTML→markdown çıkarma, blok/inline ayrıştırma (24 test).
- Tarayıcı e2e: gnu.org makalesi (4454 kelime) çıkarıldı; %50'de kayıt, yenilemede aynı konum, "Okundu" 100% ve listede tamamlandı; `127.0.0.1` adresi güvenlik hatasıyla reddedildi.

### Güvenlik sertleştirmesi — Reader View

- **Parser sonsuz döngüsü (yüksek):** `----` / `---note` satırlarında ilerlememe hatası giderildi; paragraf toplayıcı her durumda en az bir satır tüketir.
- **DNS rebinding:** doğrulanan IP'ye sabitlenmiş undici `Agent` ile bağlantı kurulur; DNS doğrulaması ile bağlantı arasındaki TOCTOU kapatıldı.
- **Protokol-göreli bağlantılar:** `//evil.com` ve `/\evil.com` markdown bağlantılarında reddedilir.
- **HTML işleme maliyeti:** gövde sınırı 512 KB'a indirildi; toplam istek için tek 12 sn bütçe, yönlendirmeler arası paylaşılır.
- **Entity sağlamlığı:** geçersiz kod noktaları (`&#x110000;`, vekil aralığı) artık hata fırlatmaz.
- **IP kapsamı:** 192.0.0/24, 198.18/15, 192.88.99/24, multicast/rezerve IPv4, fec0::/10, ff00::/8, IPv4-uyumlu ve NAT64 IPv6 aralıkları engellendi.
- **Kimlik bilgili URL'ler** (`user:pass@`) reddedilir; yanıt gövdeleri erken dönüşlerde iptal edilir.
- **Workspace seçimi:** makale ekleme, kullanıcının yazma yetkili ilk workspace üyeliğini kullanır (salt sahip varsayımı kaldırıldı).

### P1 — FR-MED-02 metin alıntıları

- Reader View'de metin seçimi yakalanır; seçim kartında alıntı, yorum ve hedef fikir seçimi gösterilir.
- Yeni fikir: kısa başlık (yorumun ilk satırı veya alıntı), içerik `> alıntı` + yorum; `capture_source='web_studio'`.
- Mevcut fikir: yalnızca `media_highlights` satırı eklenir, yeni düğüm oluşmaz.
- `media_highlights`: `highlight_kind='text_quote'`, `quoted_text`, `user_annotation`, `char_range_start/end`; mevcut RLS kullanılır (ek migration yok).
- Fikir detayında **Metin alıntıları** bölümü; "Metne git" bağlantısı `/reader/{id}?highlight={id}` ile alıntıyı kaydırır ve seçer.
- Makale altında alıntı listesi; alıntıya tıklayınca metne atlama.
- Yerel testte makale kuyruğundaki dil seçici/copyright blokları da temizlendi.
- `lib/highlight.ts`: doğrulama, başlık türetme, offset toleransı (8 test).
- Tarayıcı e2e: "What is Free Software?" alıntısı yeni fikre, ikinci alıntı mevcut fikre bağlandı; fikir detayı, `?highlight=` atlaması ve düğüm sayısının artmaması doğrulandı.

### P1 — FR-MED-03 sesli okuma (TTS)

- Tarayıcının yerel `speechSynthesis` motoru kullanılır; harici API/anahtar veya sunucu maliyeti yok.
- Makale markdown'ı düz metne çevrilir, cümle sınırlarına göre ~220 karakterlik parçalara bölünür.
- `TtsProvider` kök layout'ta yaşar: sayfa içinde ve uygulama içi gezinmede okuma sürer (mini çalar).
- Kontroller: oynat/duraklat/devam/durdur, hız (0.8–1.5×), ses seçimi (TR/EN), cümle vurgusu ve otomatik kaydırma.
- Kaldığı parça `localStorage`'da tutulur; makale yeniden açıldığında kaldığı cümleden devam eder.
- Sesli okuma ilerlemesi her 5 parçada `media_items.progress_percent` alanına yazılır; bitince %100.
- `lib/tts.ts`: metin temizleme, cümle/parça bölme, ses seçimi, ilerleme (9 test).
- Tarayıcı e2e (Microsoft Tolga tr-TR): oynatma, 1→3. parça ilerleme, duraklat/devam, ayrı sayfaya geçişte mini çalar, durdurma ve 4/141'den devam.
- Not: işitsel çıktı programatik olarak doğrulanmadı (`NOT_RUN`); ses motoru işletim sistemi/tarayıcı seslerine bağlıdır.

### D1 — Belge alımı (PDF/DOCX/XLSX)

- Yeni `documents` bucket'ı private, 25 MB limitli; path sözleşmesi `{workspace_id}/{node_id}/{mutation}.{ext}`.
- `attachments.original_file_name` + `page_count`, `timeline_entries.extracted_text` ve `document_capture` zaman tüneli türü eklendi.
- Parser: `pdf-parse` (PDF), `mammoth` (DOCX), `xlsx` (XLSX); eski `.doc`/`.xls` LibreOffice (`LIBREOFFICE_PATH` veya standart kurulum yolları otomatik algılama; yoksa `CONVERTER_MISSING`) ile otomatik dönüştürülür.
- Metin 200.000 karakterde saklanır; YZ ağ geçidi ilk 50.000 karakteri kullanır. Boş/şifreli/çok büyük dosyalar terminal hata koduyla işaretlenir.
- `media_processing` işçisi belge dalını işler: indir → çıkar → `extracted_text` → `enqueue_node_processing` → `document_extraction` maliyet kaydı.
- Kuyruk mesajı `original_file_name` taşır (trigger + servis RPC); Telegram `document` mesajları `documents` bucket'ına yüklenir.
- Mobil: `expo-document-picker`, kuyruk v3 (`media_file_name`), belge yükleme/senkron ve “Belge” butonu.
- Web zaman tüneli belge metninin ilk 4.000 karakterini gösterir; tam metin veritabanında kalır.
- Testler: 8 çıkarım testi, worker belge e2e (yerel Supabase), `documents_intake_test.sql` (8 assertion).
- Sınırlar: mobil belge seçici Expo Go ve development build’de PASSED (SM-A276B, EAS rebuild). LibreOffice `.doc`/`.xls` dönüştürme sonradan tamamlandı (bkz. “Belge dönüştürme — LibreOffice”); web belge yükleme ve taranmış PDF OCR **D2**'de tamamlandı.

### D2 — Web belge yükleme + taranmış PDF OCR

- `POST /api/documents` multipart yükleme: oturum + düğüm erişimi doğrulanır, dosya `documents` bucket'ına `{workspace}/{node}/{mutation}.{ext}` yoluna yazılır.
- `timeline_entries` (`document_capture`) ve `attachments` (`original_file_name`, `file_size_bytes`) kayıtları kullanıcı oturumuyla oluşturulur; trigger `media_processing` işini kuyruğa alır.
- Fikir detayında “Belge yükle” düğmesi; 25 MB / MIME doğrulaması, hata mesajları `tr`/`en` i18n'den gelir.
- Taranmış PDF: normalizasyon sonrası anlamlı metin 10 karakterin altındaysa `needsOcr` işaretlenir; ilk **10 sayfa** 2× PNG'ye render edilip mevcut OCR sağlayıcısına gönderilir.
- OCR çıktısı 200.000 karakterde birleştirilir; maliyet defterine `document_ocr`, sayfa sayısı ve `ocr_pages` yazılır; düğüm işleri yeniden kuyruğa alınır.
- PDF worker'a verilen `ArrayBuffer` detach olduğu için OCR öncesi sağlam kopya tutulur.
- Testler: web yükleme doğrulama/path (4), PDF OCR bayrağı + PNG render (2), yerel worker OCR e2e (stub sağlayıcı: 1 sayfa → `document_ocr`), pgTAP 178 assertion.
- PR #118 ile `main`e alındı.
- Sınırlar: web yükleme ve cihaz belge seçici PASSED; gerçek Gemini OCR PASSED; LibreOffice `.doc`/`.xls` dönüştürme sonradan tamamlandı.

### FAZ 3a — Sokratik 5N1K koçu (FR-AI-02)

- `packages/ai`: `SocraticCoachSchema` (8 boyut: problem, audience, location, solution, team, capital, revenue, timing; olgunluk 0–100; tek odak sorusu + 3 öneri), `coachSocraticSession` gateway (gizlilik kapısı, girdi sınırı, tek onarımlı Zod doğrulama, maliyet hesabı); Google/OpenRouter `completeStructured`; stub deterministik simülasyon.
- DB `20261214001400_socratic_coach.sql`: `ai_analyses.analysis_type` listesine `socratic_coach`; `ai_sessions (node_id, session_mode, created_at desc)` indeksi. `socratic_coach_test.sql`: 9 pgTAP assertion.
- Web: fikir detayında `SocraticCoachPanel`; `startSocraticSession` / `submitSocraticAnswer` server action’ları oturumu `ai_sessions`’ta tutar, yanıtı `socratic_qa` timeline kaydına yazar, istenirse `commit_node_version` ile ana dokümana yeni sürüm ekler ve her çağrıyı `ai_analyses` maliyet defterine işler.
- Mobil: timeline `socratic_qa` kayıtlarında soru + yanıt görünür (koç başlatma web’de).
- i18n: tüm yeni metinler `tr` + `en`.
- Yerel web e2e (stub): başlatma → soru + 3 hızlı yanıt; yanıt → `socratic_qa` timeline kaydı + doküman v3 + `ai_analyses` `socratic_coach` satırı + `ai_sessions` güncellemesi PASSED. Canlı Google Gemini yapılandırılmış çıktı smoke PASSED. Cihaz e2e `NOT_RUN`.
- PR #133 ile `0fd73a9` olarak `main`e alındı.

### FAZ 3b — Canlı ana doküman sentezi (FR-VER-04)

- `packages/ai`: `DocumentSynthesisSchema` (tam doküman metni max 50.000 + tek cümlelik `changeSummary`), `synthesizeLivingDocument` gateway (gizlilik kapısı, girdi sınırı, tek onarımlı Zod doğrulama, maliyet hesabı), `DOCUMENT_SYNTHESIS_SYSTEM_PROMPT`; Google/OpenRouter mevcut yapılandırılmış çıktı yolu, stub deterministik sentez.
- DB `20261214001500_document_synthesis.sql`: `ai_analyses.analysis_type` listesine `document_synthesis`; yeni tablo/RLS gerekmedi (mevcut `ai_analyses` append-only + `commit_node_version` kullanılır). `document_synthesis_test.sql`: 8 pgTAP assertion.
- Web: fikir detayında `DocumentSynthesisPanel`; `previewDocumentSynthesis` son sürümden sonraki anlamlı timeline kayıtlarını ve sonradan eklenen transkript/OCR düzeltmelerini toplar, sürüm/olay kayıtlarını dışlar; önizlemeyi `ai_analyses` defterine yazar. `applyDocumentSynthesis` yalnızca defterdeki analiz satırını ve kaynak sürüm eşleşmesini doğrulayarak `commit_node_version(..., author_kind='ai_synthesis')` çağırır; istemci metnine güvenilmez, sürüm çakışması engellenir.
- UI: `vN → vN+1` etiketi, değişiklik özeti, satır bazlı diff (`+`/`−`/aynı), “Yeni sürümü oluştur” / “Vazgeç”; yeni kayıt yoksa `NO_NEW_ENTRIES`, değişiklik yoksa `NO_CHANGES`.
- i18n: tüm yeni metinler `tr` + `en`.
- Yerel web e2e (stub): yeni kayıt yokken `NO_NEW_ENTRIES` → not ekleme → önizleme (`v3 → v4` diff + özet) → onay → `v4` `YZ sentezi` sürümü + güncel doküman + `version_snapshot` + `ai_analyses` `document_synthesis` satırı PASSED. Canlı Google Gemini sentez smoke `NOT_RUN` (Google API iki denemede HTTP 503); cihaz e2e `NOT_RUN` (panel web’de).
- PR #135 ile `0a4f99f` olarak `main`e alındı.

### Fikir detayı medya ekleri görünümü (2026-12-15 kullanıcı geri bildirimi)

- Sorun: fikir detayı yalnızca metin/transkript/OCR ve timeline gösteriyor; kayda bağlı görsel, ses, video ve belgenin kendisi görünmüyordu.
- `packages/shared/src/media.ts`: MIME + bucket + uzantı tabanlı ek türü (`image/audio/video/document/other`), görünen ad ve uzantı etiketi; birim testleri.
- Web: `attachments` sorgusu + kullanıcı oturumuyla 1 saatlik signed URL; timeline kartında görsel önizleme, `<audio controls>`, `<video controls>`, PDF için gömülü `iframe`, diğer belgeler için aç/indir kartı; bağlı olmayan ekler için “Medya ekleri” bölümü.
- Mobil: `listIdeaAttachments` (RLS + signed URL); timeline kartında görsel ve `expo-audio` ses oynatıcı (oynat/duraklat + süre), belge/video kartında `Linking.openURL` ile açma; bağlı olmayan ekler bölümü.
- Yeni native bağımlılık yok; DB/RLS değişikliği yok.
- Web e2e: “Mflrlld” fikrinde görsel `3060×4080` yüklendi; geçici ses `readyState=4`, PDF kartı + `iframe` doğrulandı (geçici ekler/storage temizlendi). Mobil cihaz e2e (SM-A276B): görsel, ses `Oynat` → `0:01 / 0:01`, PDF `Aç` kartı doğrulandı.
- PR #137 ile `b8f3bd4` olarak `main`e alındı; kapsam kayması gerekçesi `docs/10` Bölüm 10’a işlendi.

### FAZ 3c — Web & bölge/pazar araştırmacısı (FR-AI-03)

- `packages/ai`: `MarketResearchReportSchema` (yönetici özeti + rekabet skoru 1–10, rakip yoğunluğu, rakipler, tam 3 fırsat boşluğu, talep trendleri, tahmini sermaye kalemleri, mevzuat/operasyon notları, doğrulanabilir URL'li kaynaklar); `runMarketResearch` gateway (gizlilik kapısı, girdi sınırı, tek onarımlı Zod doğrulama, token/maliyet, kaynak URL temizliği); `MARKET_RESEARCH_SYSTEM_PROMPT`; stub TR/EN rapor.
- Web araçları `market-research-tools.ts`: `MARKET_RESEARCH_PROVIDER=auto|stub|live`; Tavily Search API (`TAVILY_API_KEY`) ve Google Places API New (`GOOGLE_PLACES_API_KEY`) canlı istemcileri; `auto` iki anahtar yoksa stub demo verisi (UI'da "yerel stub — demo araştırma verisi" etiketi).
- Web action `runMarketResearchAction`: oturum/sahiplik + Vault/opt-out kapısı, workspace para birimi, kanıt toplama, LLM sentezi, `ai_analyses` `location_market_research` kaydı (`result_structured`, `citations`, token/maliyet, tool sağlayıcı); son rapor sayfa yenilemede geri yüklenir.
- Fikir detayında `MarketResearchPanel`: konum, iş kategorisi, yarıçap; rapor görünümünde rekabet skoru/yoğunluk, rakipler, fırsat boşlukları, trendler, sermaye aralığı, mevzuat notları ve tıklanabilir kaynaklar.
- DB: yeni migration gerekmedi (`location_market_research` analiz türü mevcut constraint'te); `supabase/tests/market_research_test.sql`: 5 pgTAP assertion (defter, citations, RLS izolasyonu).
- `.env.example`: araştırma sağlayıcı/anahtar değişkenleri eklendi. Yeni metinler `tr` + `en`.
- Yerel web e2e (stub araç + stub LLM): panel doldurma → rapor (skor 6/10, 3 rakip, 3 fırsat, sermaye aralığı, 3 kaynak) → sayfa yenilemede geri yükleme → `ai_analyses` `location_market_research` satırı (`citations=3`, token 959/681) PASSED. Tavily/Google Places canlı çağrı `NOT_RUN` (anahtarlar yok; istemciler mock testlerle doğrulandı); canlı Gemini araştırma sentezi `NOT_RUN`; cihaz e2e `NOT_RUN` (panel web'de).
- PR #140 ile `b3fe392` olarak `main`e alındı.

### FAZ 3d — Sanal danışma kurulu / SWOT + Lean Canvas (FR-AI-04)

- `packages/ai`: `AdvisoryBoardReportSchema` (yönetici özeti; 4 benzersiz persona — finans, pazarlama, şeytanın avukatı, hedef müşteri — için başlık/değerlendirme/sorular/öneriler; SWOT dört kadranı; 9 kutulu Lean Canvas; tam 3 risk/önlem/pivot); `runAdvisoryBoard` gateway (gizlilik kapısı, girdi sınırı, tek onarımlı Zod doğrulama, maliyet); `ADVISORY_BOARD_SYSTEM_PROMPT`; stub TR/EN rapor.
- Web: fikir detayında `AdvisoryBoardPanel` — “Kurulu topla” → persona kartları, SWOT kadranları, Yalın Kanvas ızgarası, risk/önlem/pivot kartları. `runAdvisoryBoardAction` son pazar araştırmasını bağlam olarak kullanır ve `ai_analyses` `advisory_board_swot` satırını markdown + structured olarak yazar; rapor sayfa yenilemede geri yüklenir.
- `createAdvisoryPivotBranchAction`: defterdeki son rapordan seçilen pivotu doğrulayıp `fork_node_branch` ile yeni senaryo dalına dönüştürür (`pivot-xxxxxxxx`, başlık = pivot, hipotez = risk → önlem → pivot).
- DB: yeni migration gerekmedi (`advisory_board_swot` / `lean_canvas` türleri mevcut); `advisory_board_test.sql`: 6 pgTAP assertion.
- Yerel web e2e (stub LLM): “Kurulu topla” → 4 persona + 4 SWOT + 9 kanvas + 3 pivot → ilk pivot senaryo dalı (`pivot-d9ff0a31`) oluştu ve aktif oldu → sayfa yenilemede rapor geri yüklendi; `ai_analyses` satırı `personaReviews=4`, `riskPivots=3`, `research_analysis_id` bağlı, token 1196/957 PASSED.
- Cihaz testi (SM-A276B, native EAS development build): otomatik giriş, fikir listesi, fikir detayı, pivot dalı sürümü ve timeline kaydı PASSED. Canlı Gemini danışma kurulu çağrısı `NOT_RUN`; panel web’de (native mobilde ayrı UI yok).
- PR #142 ile `e57d8dc` olarak `main`e alındı.

### FAZ 3e — Projeye dönüştürücü / MVP çıkarıcı (FR-AI-05)

- `packages/ai`: `ActionPlanSchema` (özet, para birimi, MVP kapsamı, gün 1–7 için tam 7 doğrulama görevi, 3–6 kilometre taşı, 1–10 bütçe kalemi); `runActionPlanMvp` gateway (gizlilik kapısı, girdi sınırı, tek onarımlı Zod doğrulama, maliyet); son pazar araştırması ve danışma kurulu bağlamını kullanır; stub TR/EN plan.
- Web: fikir detayında `ActionPlanPanel` — “MVP planı çıkar” → kapsam/görevler/kilometre taşları/bütçe toplamı; “Görevlere aktar” aksiyonu `[plan:<analysisId>]` marker'ıyla idempotent şekilde `project_tasks` oluşturur (7 doğrulama görevi + kilometre taşları + bütçe kalemleri), fikri `project` aşamasına alır ve `stage_change` timeline kaydı yazar.
- `ProjectTaskList`: proje görevleri bölümü (durum, öncelik, vade, tahmini maliyet); plan ve aktarım durumu sayfa yenilemede korunur.
- DB: yeni migration gerekmedi (`action_plan_mvp` türü ve `project_tasks` mevcut); `action_plan_test.sql`: 6 pgTAP assertion.
- Yerel web e2e (stub LLM): plan (7 görev / 3 milestone / 3 bütçe kalemi, toplam ₺500.000) → görevlere aktarım (13 `project_tasks`) → fikir `project` aşaması → yenilemede plan + “Görevlere aktarıldı” durumu; `ai_analyses` `action_plan_mvp` (market + advisory id bağlı; token 1923/622) PASSED.
- Cihaz testi (SM-A276B native EAS development build): otomatik giriş, fikir detayı ve `stage_change` timeline kaydı görüntülendi PASSED; proje görevleri paneli web'de (native mobilde ayrı UI yok). Canlı Gemini MVP planı çağrısı `NOT_RUN`.
- PR #144 ile `2f869ae` olarak `main`e alındı.

### FAZ 4a/4b — Production readiness: yedekleme, sağlık ucu ve worker cron

- `pnpm backup:db:local` / `pnpm backup:db`: `supabase db dump` ile `schema.sql`, `data.sql`, `roles.sql` + boyut/SHA-256 `manifest.json`; `pnpm verify:backup <klasör>` manifest ve içerik doğrulaması; çıktılar `backups/` altında gitignore kapsamında, secret/URL loglanmaz.
- `pnpm verify:production` (11 kontrol: env matrisi, tracked env yok, migration sırası, deploy asset'leri, güvenlik başlıkları, health proxy muafiyeti, worker workflow, runbook, package script'leri, CI kapısı); `ci-quality` ve `handoff-close.ps1` içine eklendi.
- `GET /api/health`: Supabase REST erişimini publishable anahtarla yoklar; `200 {"status":"ok"}` / `503 {"status":"degraded"}`, `cache-control: no-store`, auth proxy'sinden muaf.
- Güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, production'da `Strict-Transport-Security`, `poweredByHeader: false`).
- `.github/workflows/production-workers.yml`: 5 dakikada bir `/api/ai/worker`, `/api/media/worker`, `/api/embed/worker` (`x-mindloom-worker-secret`) + `scripts/reminder-push.mjs --once`; `MINDLOOM_WEB_URL` yoksa atlar, concurrency korumalı.
- `docs/11-production-deploy-runbook.md`: Supabase Cloud migration/RLS, auth/storage, yedek/PITR, restore tatbikatı, Vercel ayarları, GitHub değişken/secret'ları, izleme/maliyet, go-live ve rollback. `.env.example` production değişken matrisiyle genişletildi.
- Yerel doğrulama: backup + `verify:backup` (3 dosya, 284.963 bayt) ve scratch DB restore tatbikatı (schema + data + roles, satır sayıları eşit, RLS eksikliği 0); production sunucu `/api/health` 200 + güvenlik başlıkları; 495 Vitest + 44 node:test.
- Bulut adımları (Supabase Cloud migration/RLS + yedek/PITR, Vercel deploy, GitHub Actions ilk tetikleme) `BLOCKED_CREDENTIALS_REQUIRED` / `NOT_RUN`: Supabase/Vercel erişimi ve GitHub repo değişken/secret'ları yok.
- PR #146 ile `69cfdfe` olarak `main`e alındı.

### Belge dönüştürme — LibreOffice `.doc`/`.xls` (2026-12-15)

- `resolveSofficeBinary`: `LIBREOFFICE_PATH` override → Windows `%ProgramFiles%`, `%ProgramFiles(x86)%`, `%LOCALAPPDATA%\Programs` altında `LibreOffice\program\soffice.com/.exe` → macOS `/Applications/LibreOffice.app/Contents/MacOS/soffice` → PATH `soffice` fallback.
- Dönüştürme başına geçici `lo-profile` (`-env:UserInstallation=...`) ile izole LibreOffice profili; çıktı yoksa/okunamazsa `CONVERSION_FAILED`; timeout 120 sn.
- Yerel makinede resmi LibreOffice 26.8.3 Windows MSI indirildi, SHA-256 doğrulandı ve yönetici yetkisi olmadan kullanıcı kapsamına çıkarıldı (`soffice.com --version` → LibreOffice 26.8.3.1); mutlak yol repoya yazılmadı, otomatik algılama doğrulandı.
- Gerçek LibreOffice ile üretilmiş `legacy-sample.doc` ve `legacy-sample.xls` fixture'ları eklendi; `document-extraction.test.ts` 14 test (LibreOffice yoksa canlı test `skipped`; `LIBREOFFICE_PATH` geçersizken 13 passed + 1 skipped doğrulandı).
- Web → worker e2e: fikir detayında `.doc` ve `.xls` yüklendi → 2 `document_capture` → `pnpm media:worker:once` `claimed=2, completed=2, failed=0` → `extracted_text` 36/54 karakter (`.xls` `page_count=1`), `ai_analyses` `document_extraction`/`local-document-parser` (`legacy_doc`/`legacy_xls`); arayüzde Türkçe metin ve sayfa içeriği göründü.
- Docs: `README`, `docs/09` (kurulum + doğrulama), `docs/11` (production runtime'da LibreOffice gereksinimi; Vercel varsayılan serverless'ında yoksa `CONVERTER_MISSING`), `docs/10`, `.env.example` (`LIBREOFFICE_PATH`).
- PR #148 ile `b649a49` olarak `main`e alındı.

### FR-SEC-02 — Gizli Kasa biyometrik/PIN kilidi (2026-12-15)

- DB (`20261215000100_vault_pin_and_ai_lock.sql`): `profiles.vault_pin_hash` + `vault_pin_failed_attempts`/`vault_pin_locked_until`; gizli kolonlar `authenticated` kolon yetkilerinden çıkarıldı; bcrypt (cost 10) `set_vault_pin`/`verify_vault_pin`/`has_vault_pin` RPC'leri (5 hatalı denemede 5 dk kilit, mevcut PIN doğrulaması); `is_vault=true` iken `allow_ai_processing=false` zorlayan `mind_nodes` trigger'ı. `vault_pin_test.sql`: 14 pgTAP assertion.
- Web: `/vault` sayfası (PIN oluşturma/unlock/kilit, 15 dk imzalı HttpOnly çerez; `VAULT_UNLOCK_SECRET` zorunlu, service role fallback yok), fikir detayında “Gizli Kasa'ya taşı / Kasadan çıkar”, kilitli fikir/sürüm/merge/okuyucu ekranları (`VaultLockedView`), Vault notlarını ana liste/arama/son fikirler/ilişkili fikirler/Serendipity/medya-okuyucu listelerinden gizleme, hatırlatıcı başlığı maskeleme, `/api/export` PIN-korumalı yönlendirme/403.
- Mobil: `expo-local-authentication@~58.0.3` + Face ID izni; `/vault` ekranı; biyometrik/cihaz doğrulaması veya PIN oluşturma/açma; eski development build'de native modül yoksa çökmeden uyarı + PIN fallback; arka plana geçişte otomatik kilit (15 dk TTL); fikir detayında kilitli ekran + taşı/çıkar; fikirler listesinde Vault notları gizli.
- Web e2e: PIN oluşturma/kilit, taşıma, listede/aramada gizleme, kilitli sayfada başlık/içerik olmaması, yanlış/doğru PIN, kilitliyken `/api/export` → `/vault?next=/api/export`, açıkken ZIP 200, kasadan çıkarma; DB `is_vault=true, allow_ai_processing=false`.
- Cihaz e2e (SM-A276B): Expo Go + mevcut EAS dev build ile liste gizleme, `/vault` PIN açma, kilitli detay ve satır içi PIN açma, taşıma/çıkarma, arka plan kilidi PASSED. Gerçek biyometrik sensör prompt'u `NOT_RUN` (cihazda kayıtlı biyometrik yok); yeni EAS development build native modülü içerir.
- Docs: `README`, `docs/09`, `docs/10`, `docs/11`, `.env.example` (`VAULT_UNLOCK_SECRET`), `tr`/`en` i18n anahtarları.
- PR #150 ile `b0e76fe` olarak `main`e alındı.

### FR-MED-06 — Film/dizi/kitap katalog kartları (2026-12-15)

- DB (`20261215000200_media_catalog_cards.sql`): `media_items.summary text` + `(external_catalog_source, external_catalog_id)` arama indeksi; mevcut RLS korunur. `media_catalog_test.sql`: 5 pgTAP assertion (kolon/indeks, meta verili insert, özet okuma, RLS izolasyonu).
- Katalog motoru: `MEDIA_CATALOG_PROVIDER=auto|stub|live`; `auto` TMDB anahtarı varsa canlı film/dizi, yoksa stub; kitaplar Google Books (`GOOGLE_BOOKS_API_KEY` opsiyonel) → hata/boş sonuçta OpenLibrary yedeği; canlı hata auto modda stub'a düşer. TMDB `/search/multi` + detay (`credits`, `watch/providers`), puan 0–10 normalizasyonu, yönetmen/yaratıcı, TR platformları.
- `MediaCatalogSearch` + `searchMediaCatalogAction` / `addCatalogMediaAction`; medya odasında film/dizi/kitap kütüphane kartları (afiş/kapak, tür, yönetmen/yazar, yıl, puan, özet, platformlar); kart ekleme `mind_nodes` + `media_items` insert ve hata halinde node rollback.
- Testler: 10 birim test (`media-catalog.test.ts`: sorgu/URL/puan güvenliği, stub, Google Books, OpenLibrary yedeği, TMDB detay eşleme, hata durumları).
- Web e2e (stub): "Inception" → film + kitap stub sonuçları → ikisi eklendi → yenilemede 2 kart; DB `media_items`/`mind_nodes` alanları doğrulandı.
- Canlı OpenLibrary e2e (`auto`, anahtarsız): "Sefiller" → Google Books 429 → OpenLibrary yedeği (Victor Hugo, 2000, kapak URL) → kütüphaneye eklendi (`external_catalog_source=openlibrary`). TMDB canlı çağrı `NOT_RUN` (anahtar yok).
- Docs: `.env.example`, `docs/09`, `docs/10`, `docs/11`, `README`, `tr`/`en` i18n anahtarları.
- PR #152 ile `12a986e` olarak `main`e alındı.

### FR-REM-03 — Boş zaman / mod asistanı (2026-12-15)

- Ana sayfada `FreeTimePanel`: boş süre (10/30/45+ dk) ve mod (Odaklanma/Geliştirme, Okuma, Dinlenme/İzleme) veya Akşam Film Modu (film/dizi, süre sınırı yok).
- `free-time.ts` / `free-time-data.ts`: `v_free_time_candidates` (`security_invoker`; tamamlanmış/arşiv/Vault hariç) adaylarını tür ve süreye göre filtreler; yarım kalan içeriğe öncelik verir; en fazla 3 öneriyi TR/EN tek cümle gerekçeyle döner (devam / süreye uygun / akşam filmi); makale linki `/reader/:id`, diğerleri `/ideas/:id`.
- `loadFreeTimeRecommendations` oturum kontrollü server action; `FreeTimePanel` istemci bileşeni (çipler, yükleniyor/hata/boş durum, kapak/placeholder, tür/süre/gerekçe/Aç).
- Testler: 5 birim test (`free-time.test.ts`: mod/süre doğrulama, süre/tür filtresi, yarım önceliği + TR/EN gerekçe, Akşam Film Modu, 3 sonuç/boş havuz); 5 pgTAP assertion (`free_time_view_test.sql`: security_invoker, queued/in_progress filtresi, tamamlanmış/arşiv/Vault hariç, süre kolonu, RLS).
- Web e2e: varsayılan 10 dk Odaklanma (kitap/makale/video), 30 dk'da yarım makale ilk sırada `Devam et: %40 tamamlandı.`, Akşam Film Modu'nda film kartı, Dinlenme/İzleme'de video kartı; tamamlanmış/arşiv/Vault görünmedi PASSED.
- DB migration gerekmedi (mevcut view kullanıldı). Docs: `README`, `docs/09`, `docs/10`; `tr`/`en` i18n anahtarları.
- PR #154 ile `8384f8c` olarak `main`e alındı.

### FR-CAP-06 — Ana ekran mobil widget'ı (2026-12-15)

- `expo-widgets` (~58.0.33) + `@expo/ui` (~58.1.2) eklendi; `app.json` içinde `MindLoomCaptureWidget` Android (`enableAndroid`, 4x2) ve iOS SwiftUI widget konfigürasyonu tanımlandı.
- `capture-widget.tsx`: Jetpack Compose ile merkezlenmiş kart (`MindLoom`, **Sesli Not**, **Hızlı Metin**, `Tek dokunuşla yakala`); butonlar `openURL` modifier'ı ile `mindloom://capture?mode=voice` ve `mindloom://capture?mode=text` açar. `capture-widget.ios.tsx`: SwiftUI `Link` tabanlı layout; iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.
- `capture-widget-bridge.tsx` + `capture-widget-props.ts`: uygulama açılışında widget snapshot'ı `tr` i18n metinleri (`mobileWidget*`) ve tema renkleriyle güncellenir; `_layout.tsx` içinde Expo Go'da lazy bridge yüklenmez.
- `app/capture.tsx` (mode parametresi + yinelenen `Linking` URL olayları) ve paylaşılan `src/screens/capture-screen.tsx`: oturum hazır olunca `voice` niyeti ses kaydını otomatik başlatır; `text` niyeti metin alanına odaklanıp klavyeyi açar; `useFocusEffect` ile arka plandaki ekranın çift tetiklemesi önlenir.
- Testler: 4 birim test (`capture-intent.test.ts`: mod ayrıştırma, TR/EN widget props, deep link URL'leri). Android `expo prebuild` + Gradle `assembleDebug`, Android ve iOS layout registry JS çıkarımları PASSED.
- Android cihaz e2e (SM-A276B, Android 17): widget galeriden eklendi; **Sesli Not** tek dokunuşla uygulamayı açıp kaydı başlattı (`Kaydediliyor...`), durdurulup `Cihaza kaydet` ile `mobile_quick` kaydı olarak Supabase'e eşitlendi; **Hızlı Metin** tek dokunuşla `EditText` odaklandı (`focused=true`, `mInputShown=true`), yazılan not kaydedilip eşitlendi.
- DB migration gerekmedi. Docs: `README`, `docs/08`, `docs/09`, `docs/10`; `tr`/`en` i18n anahtarları.
- PR #156 ile `56539f5` olarak `main`e alındı.

### FR-CAP-06 takip düzeltmeleri — Cihaz hataları (2026-12-15)

- **Çift widget niyeti / `Medya eklenemedi.` hatası:** Tek widget dokunuşu Android'de `/capture` ekranına hem route `mode` parametresi hem `Linking` URL olayı ile ulaşabiliyordu; ses kaydı iki kez başlatılmaya çalışılıyor ve ikinci deneme hata üretiyordu. `isDuplicateWidgetIntent` (aynı mod için 1,5 sn tekilleştirme), `recordingStartRef` eşzamanlı başlatma kilidi ve unmount koruması eklendi.
- **Widget ses modunda klavye/metin odağı:** Hızlı Metin'den sonra Sesli Not'a basıldığında klavye kapanmıyordu; `Keyboard.dismiss()` + input blur eklendi, eski `Eşitlendi.` geri bildirimi temizlendi.
- **Share Sheet development build köprüsü:** `_layout.tsx` içindeki ShareIntentBridge daha önce `Constants.executionEnvironment` ile gizlenebiliyordu; widget köprüsüyle aynı güvenilir `isExpoGoClient()` kontrolüne geçirildi.
- **Cihaz doğrulaması:** EAS development APK (`777094e3-214c-44fd-adaa-6d197191a5fa`, `development` profili, uzak keystore) indirilip SM-A276B'ye kuruldu. Widget ses/metin, Hızlı Metin→Sesli Not geçişi, kayıt sırasında tekrar widget dokunuşu, Share Sheet metin paylaşımı (`PaylasimTesti` → Supabase), push token kaydı (`registered`), hatırlatıcı zamanlama (`scheduled 1`) ve fikir listesi/detayı (ses eki oynatma) PASSED; logcat'te uygulama hatası/çökme yok.
- Testler: 2 yeni birim test (toplam **531 Vitest + 44 node:test**); lint/typecheck/build/Android export/verify:sql/verify:production PASSED.
- PR #158 ile `d2349e4` olarak `main`e alındı.

### F5f — Video yükleme + FFmpeg ses çıkarma + STT transkripti (2026-12-16)

- DB (`20261216000100_video_captures.sql`): private `video-captures` bucket (50 MiB; `video/mp4`, `video/webm`, `video/quicktime`, `video/x-m4v`); `attachments.bucket_id` check'ine `video-captures`, `timeline_entries.entry_type` check'ine `video_capture` eklendi; 4 storage politikası `documents` + `video-captures` kapsayacak şekilde yeniden oluşturuldu. `video_captures_test.sql`: 11 pgTAP assertion (bucket private/boyut/MIME, timeline + attachment insert, kuyruk payload'ı `mime_type`/`original_file_name`, 4 storage politikası).
- Web: `apps/web/src/lib/video-upload.ts` (MIME/uzantı eşleme, 50 MB ve tür doğrulaması, storage yol sözleşmesi; 5 test) + `POST /api/videos` (oturum, düğüm erişimi, storage yükleme, `video_capture` timeline + attachment; hata halinde rollback) + fikir detayında `VideoUpload` bileşeni (`tr`/`en` `videoUpload*` metinleri, iletiler).
- Mobil: `CaptureKind`/`PendingMedia` `video` ile genişletildi; `sync/media.ts` `video-captures` bucket, `video_capture` timeline, video MIME→uzantı eşlemesi ve `MAX_VIDEO_BYTES` (50 MB); `capture-sync.ts` varsayılan `video/mp4`; `CaptureScreen` “Video” butonu (`expo-image-picker` `mediaTypes: ['videos']`), önizleme etiketi ve kuyruk tür/süre etiketi; mobil fikir detayında `video_capture` etiketi.
- AI/worker: `mediaKindForMimeType` `video/*` → `transcribe`; `apps/web/src/lib/video-transcription.ts` `FFMPEG_PATH` override + Windows/macOS/Linux otomatik algılama, `-vn -ac 1 -ar 16000 -c:a aac -b:a 64k` ile M4A çıkarma (geçici dizin temizliği, 120 sn zaman aşımı, `FFMPEG_MISSING`/`AUDIO_EXTRACTION_FAILED`/`EMPTY_VIDEO`/`AUDIO_TOO_LARGE` hata kodları; 6 test); `media-processing.ts` `MEDIA_BUCKETS` içine `video-captures`; `media-processing-worker.ts` video dalında ffmpeg çıkarımı + STT + ledger'a `source_mime_type`/`video_byte_length`/`audio_mime_type`; eksik ffmpeg terminal hata (`retry` yok).
- Paylaşılan: `attachmentKindFor` `video-captures` → `video`; `entryVideo`/`timelineTranscriptLabel` (“Transkript”/“Transcript”) ve mobil `mobileVideo*` metinleri `tr`/`en`; sentez kaynak türlerine `video_capture`.
- Ortam/docs: `.env.example` `FFMPEG_PATH`; `docs/11` §5.4 video transkripti runtime gereksinimi + 6 storage bucket kontrol listesi; `docs/09` §4.2 ffmpeg kurulum/doğrulama; README ve `docs/10` durum/FR matrisi güncellendi.
- Doğrulama: yerel Supabase reset + pgTAP **256 assertion / 22 dosya** + schema smoke 1/1 PASSED; `pnpm lint`, `typecheck`, `test` (**549 Vitest + 44 node:test**), `build`, mobil Android export, `verify:sql` (22 pgTAP dosyası, 35 SECURITY DEFINER), `verify:production` 11/11, markdownlint PASSED.
- E2E: `ffmpeg 9.1` gerçek olarak kuruldu (kullanıcı kapsamı) ve 2 sn'lik test MP4'ünden 14921 bayt ses çıkarıldı; web `/api/videos` yüklemesi → worker `claimed=1/completed=1` → fikir detayında video oynatıcı (`96.mp4`/`test-klip.mp4`), “Video” etiketi ve “TRANSKRİPT” metni; SM-A276B cihaz e2e: “Video” → picker (`Videos`) → `Video - 96.mp4` önizleme → `Cihaza kaydet` → `Video · 0:02` → `Eşitlendi.` → worker transkripti + `media_transcription` defteri PASSED.
- Canlı Gemini video STT smoke (PR #165): 12 sn konuşma içeren MP4 (`video/mp4`, 47.630 bayt, Zira TTS) fikir detayında `Video yükle` ile `/api/videos` üzerinden yüklendi; `MEDIA_PROVIDER=google` worker `claimed=1/completed=1` döndü; `transcript_text` = “Mindloom video transcription test. The quick brown fox jumps over the lazy dog.”; `ai_analyses` `media_transcription` / `gemini-3.5-flash-lite` / `platform_credit`, `audio_mime_type=audio/mp4`, `video_byte_length=47630`; sayfa yenilemede `TRANSKRİPT` görüldü. `FAZ 1/2 cihaz kabulü` `NOT_RUN` (`adb devices` boş, cihaz bağlı değil).
- Sınır: production runtime'da ffmpeg kurulu değilse `FFMPEG_MISSING` beklenir (`docs/11` §5.4); yerel stub e2e `MEDIA_PROVIDER=stub` ayrıca korunuyor.
- CI 4/4 (`ci-quality`, `ci-web`, `ci-mobile`, `ci-db`) PASSED; PR #162 ile `80f084f` olarak `main`e alındı (`handoff/f5f-video-transcription`).

### F5h — Ev süpürgesi: README + `@mindloom/db` testleri (2026-12-16)

- `@mindloom/db` test yer tutucusu (`node -e "process.exit(0)"`) kaldırıldı; pakete `vitest` ve `@types/node` devDependency eklendi, script `vitest run` yapıldı.
- `packages/db/src/index.test.ts` (5 test): `PUBLIC_TABLES` benzersiz/snake_case; çok kiracılı çekirdek tablolar mevcut; her tablo `supabase/migrations/*.sql` içindeki `create table public.<tablo>` tanımlarıyla çapraz doğrulanıyor (tarama en az 10 tablo bulur); `PublicTableName` tuple ile ve `MindNodeSummary` alanları web tüketicileriyle tip düzeyinde eşleşiyor.
- README tazelendi: 2026-12-16 durumu, `@mindloom/db` paketi, güncel bilinen sınırlar (bulut deploy credentials, iPhone/Siri+iOS widget, Gemini Connected Apps/WhatsApp/video, development build + Metro, TMDB stub/OpenLibrary, LibreOffice), gerçek bağımlılıklara göre teknoloji yığını ve `docs/11` production DB yönlendirmesi.
- `docs/10` F5h işareti ve ev süpürgesi notu güncellendi; DB migration değişikliği yok.
- Doğrulama: lint/typecheck/build/Android export/verify:sql/verify:production/markdownlint PASSED; **536 Vitest + 44 node:test** (db 5/5); CI 4/4 yeşil.
- PR #160 ile `98ccab9` olarak `main`e alındı.

## 3. Mevcut çalışma durumu

- `main` son doğrulanmış commit: `8a6979d` (P1-5 kapanış PR #211, `handoff/p1-5-device-scope`; production health 200); önceki `7fbbd36` (PR #210 Sentry org slug merge; önceki Sentry SDK `cd904d8` PR #208); önceki kod `737d6e6` (PR #208 Sentry SDK ilk commit); önceki kapanış `29ede4a` (PR #207 P1-4 kapanışı); önceki kod `53c6855` (PR #206 P1-4 custom SMTP kaydı); önceki kapanış `ea5df21` (PR #205 P1-3 closure protokolü); önceki kod commit'i `3997b11` (PR #203 P1-3 gözlemlenebilirlik + maliyet alarmı); önceki kapanış `146b626` (PR #204); önceki `e43b267` (PR #202 P0-5); önceki kod `3506841` (PR #201 P0-5); önceki kapanış `1424ef8` (PR #200 P1-2); önceki `8ad69a0` (PR #199 P1-2 canlı kabul); önceki kapanış `688e0ca` (PR #198 P1-1d); önceki kod `7ee34bd` (PR #196 P1-1d CSP); önceki `73a40ff` (PR #194, P1-1c AI kullanıcı kotası); önceki `a853ad9` (PR #193, P1-1b SQL güvenlik); önceki `7452d51` (PR #192, P1-1a güvenlik paketi); önceki `ee0f469` (PR #190, web build uyarı temizliği); önceki `f18663d` (PR #186, P0-2 external scheduler repo tarafı); önceki `32a5d81` (PR #184, P0-1 production hardening); önceki `b579cee` (PR #182, FAZ 1/2 mobile safe-area fix); F5h kodu `98ccab9` (PR #160); FR-CAP-06 cihaz düzeltmeleri `d2349e4` (PR #158); FR-CAP-06 `56539f5` (PR #156); FR-REM-03 `8384f8c` (PR #154); FR-MED-06 `12a986e` (PR #152); FR-SEC-02 `b0e76fe` (PR #150); LibreOffice `.doc`/`.xls` `b649a49` (PR #148); FAZ 4a/4b `69cfdfe` (PR #146); FAZ 3e `2f869ae` (PR #144); FAZ 3d `e57d8dc` (PR #142); FAZ 3c `b3fe392` (PR #140); medya görüntüleme `b8f3bd4` (PR #137); FAZ 3b `0a4f99f` (PR #135); FAZ 3a `0fd73a9` (PR #133); FAZ 2 `87c614a` (PR #131); FAZ 1 `bf2c64e` (PR #128); dev auto-login `8aeda97` (PR #130).
- PR #124, #125, #126, #128, #130, #131, #133, #135, #137, #140, #142, #144, #146, #148, #150, #152, #154, #156, #158, #160 ve #162 merge edildi; `handoff/final-2026-12-14` → `ab6095b`, `handoff/public-ci-closeout` → `a951bad`, `handoff/public-ci-final-state` → `71a878c`, `handoff/faz1-mobile-idea-detail` → `bf2c64e`, `handoff/dev-auto-login` → `8aeda97`, `handoff/faz2-timeline-revisions` → `87c614a`, `handoff/faz3a-socratic-coach` → `0fd73a9`, `handoff/faz3b-living-document-synthesis` → `0a4f99f`, `handoff/idea-detail-media-viewer` → `b8f3bd4`, `handoff/faz3c-market-research` → `b3fe392`, `handoff/faz3d-advisory-board` → `e57d8dc`, `handoff/faz3e-action-plan` → `2f869ae`, `handoff/faz4a-production-readiness` → `69cfdfe`, `handoff/libreoffice-legacy-documents` → `b649a49`, `handoff/fr-sec-02-vault-lock` → `b0e76fe`, `handoff/fr-med-06-media-catalog` → `12a986e`, `handoff/fr-rem-03-mood-assistant` → `8384f8c`, `handoff/fr-cap-06-home-widget` → `56539f5`, `handoff/fr-cap-06-device-fixes` → `d2349e4`, `handoff/f5h-housekeeping` → `98ccab9`.
- FAZ 1 kodlandı ve PR #128 ile merge edildi (`bf2c64e`): mobil fikir detayı, ana doküman/başlık düzenleme (`commit_node_version`), timeline/transkript/OCR/belge read-only görünümü, “Kuyruktan kaldır” ve onaylı “Fikri sil”; cihaz e2e `NOT_RUN`.
- Geliştirme otomatik girişi eklendi (`feat/dev-auto-login`, PR #130): `EXPO_PUBLIC_DEV_AUTH_*` / `NEXT_PUBLIC_DEV_AUTH_*` env varsa uygulama açılışta yerel test hesabıyla otomatik giriş yapar; production’da kapalıdır. Test hesabı yalnızca yerel Supabase’de oluşturuldu; parola repoda yok.
- FAZ 2 kodlandı ve PR #131 ile merge edildi (`87c614a`): `timeline_entry_revisions` tablosu + RLS + append-only trigger + pgTAP; mobil ve web transkript/OCR/belge metni düzeltme UI; AI/embedding worker en son revizyonu kullanır.
- FAZ 3a kodlandı ve PR #133 ile merge edildi (`0fd73a9`): Sokratik 5N1K koçu web’de etkileşimli oturum, `ai_sessions`, `socratic_qa` timeline, ana doküman sürümü ve `ai_analyses` maliyet kaydı; mobil timeline’da soru/yanıt görünümü.
- FAZ 3b kodlandı ve PR #135 ile merge edildi (`0a4f99f`): canlı ana doküman sentezi; timeline kaynak toplama, AI önizleme + satır bazlı diff + onay, defter doğrulamalı `ai_synthesis` sürüm commit’i.
- Fikir detayı medya ekleri görüntüleme PR #137 ile merge edildi (`b8f3bd4`): web + mobilde görsel, ses, video, belge önizleme/oynatma; kullanıcı geri bildirimi sonrası FAZ 3c öncesi tamamlayıcı UX dilimi.
- FAZ 3c kodlandı ve PR #140 ile merge edildi (`b3fe392`): bölge/pazar araştırma ajanı; Tavily + Google Places araç soyutlaması, stub demo modu, kaynak URL doğrulamalı rapor, fikir detayı paneli ve `location_market_research` defter kaydı.
- FAZ 3d kodlandı ve PR #142 ile merge edildi (`e57d8dc`): sanal danışma kurulu (4 persona), SWOT + Yalın Kanvas + risk/pivot raporu, `advisory_board_swot` defter kaydı ve pivotun tek tıkla senaryo dalına dönüştürülmesi.
- FAZ 3e kodlandı ve PR #144 ile merge edildi (`2f869ae`): MVP çıkarıcı; 7 günlük doğrulama görevleri, kilometre taşları, bütçe kalemleri, `action_plan_mvp` defter kaydı ve idempotent `project_tasks` aktarımı + Proje aşamasına geçiş.
- FAZ 4a/4b hazırlık PR #146 ile merge edildi (`69cfdfe`): yedekleme + SHA-256 manifest + restore tatbikatı, `verify:production` kapısı, `/api/health`, güvenlik başlıkları, 5 dakikalık production worker cron workflow'u ve `docs/11` runbook'u; bulut uygulaması `BLOCKED_CREDENTIALS_REQUIRED`.
- LibreOffice `.doc`/`.xls` dönüştürme PR #148 ile merge edildi (`b649a49`): otomatik `soffice` algılama (Windows/macOS/`LIBREOFFICE_PATH`), izole profil, gerçek fixture testi (14 test) ve web → media worker e2e (2 belge tamamlandı, `extracted_text` + `document_extraction` kayıtları).
- FR-SEC-02 Gizli Kasa PR #150 ile merge edildi (`b0e76fe`): Kasa PIN RPC'leri + 5 deneme kilidi, `is_vault` AI opt-out trigger'ı, web PIN kilidi/çerez/export koruması, mobil biyometrik/PIN kilidi ve arka plan kilidi; 14 pgTAP + 7 web + 4 mobil test; web ve SM-A276B cihaz PIN e2e PASSED. Kullanıcı parmak izi ekledikten sonra Expo Go biyometrik prompt kabulü tekrar test edildi: `Parmak izinizi tarayın.` prompt'u açıldı, fingerprint accept 1→2 ve vault açıldı (`PASSED`).
- FR-MED-06 medya katalog kartları PR #152 ile merge edildi (`12a986e`): TMDB (anahtar varsa canlı, yoksa stub) + Google Books→OpenLibrary kitap arama, medya odası kütüphane kartları, `media_items.summary` kolonu; 10 birim test + 5 pgTAP assertion; stub ve canlı OpenLibrary e2e PASSED, TMDB canlı çağrı `NOT_RUN` (`TMDB_API_KEY` yok).
- FR-REM-03 boş zaman / mod asistanı PR #154 ile merge edildi (`8384f8c`): ana sayfa paneli, 10/30/45+ dk ve modlar + Akşam Film Modu, `v_free_time_candidates` filtresi, 3 gerekçeli öneri; 5 birim test + 5 pgTAP assertion; web e2e PASSED.
- FR-CAP-06 ana ekran widget'ı PR #156 ile merge edildi (`56539f5`): Android `MindLoomCaptureWidget` (Sesli Not / Hızlı Metin) tek dokunuşla ses kaydını başlatır veya metin alanına odaklanır; 4 birim test; Android cihaz e2e PASSED, iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.
- FR-CAP-06 cihaz düzeltmeleri PR #158 ile merge edildi (`d2349e4`): çift widget niyeti tekilleştirildi, ses modunda klavye kapatıldı, eski geri bildirim temizlendi, Share Sheet bridge `isExpoGoClient()` ile düzeltildi; EAS development APK cihazda doğrulandı.
- F5h ev süpürgesi PR #160 ile merge edildi (`98ccab9`): README durum/teknoloji tazeleme, `@mindloom/db` testleri (5 Vitest, migration çapraz kontrolü); toplam 536 Vitest + 44 node:test.
- F5f video yükleme + transkript PR #162 ile merge edildi (`80f084f`): `video-captures` bucket + `video_capture` timeline + storage politikaları (11 pgTAP), web `/api/videos` + `VideoUpload`, mobil `Video` seçici/kuyruk/sync, `video-transcription.ts` ffmpeg ses çıkarma + worker STT/ledger entegrasyonu; 13 yeni Vitest (toplam 549 Vitest + 44 node:test), pgTAP 256 assertion / 22 dosya; web + SM-A276B cihaz e2e PASSED; canlı Gemini video STT smoke `NOT_RUN` (stub); CI 4/4.
- Production Supabase Cloud şema yakalama (2026-12-17): eksik 14 migration Supabase MCP ile uygulandı ve sürüm adları yerel migration dosyalarıyla eşitlendi (`20261216000100 video_captures` dahil 35 satır). Doğrulama: 6 private bucket (`video-captures` 50 MiB dahil), eksik RLS/security_invoker 0, 87 politika, `timeline_entry_revisions` + `user_ai_credentials` mevcut; veri tabloları 0 satır. Supabase Cloud Free planında otomatik yedek/PITR yok; kullanıcı 2026-12-17'de riski yazılı kabul etti (`ACCEPTED_RISK`).
- FAZ 4 production hotfix + son doğrulama (2026-12-17, PR #169–#173, kod HEAD `1cee3e7`): `20261217000100_production_table_grants.sql` ile `authenticated` yeni tablo DML'leri, `service_role` tüm public tablolar/sequence DML'i, default privileges ve `public.health_ping()` (security invoker, PUBLIC execute revoked, anon/authenticated/service_role grant) eklendi; Supabase Cloud'da 36 migration satırı (`20261217000100 production_table_grants`). Vercel project `mindloom` (`https://mindloom-sable.vercel.app`) production deploy edildi; `GET /api/health` 200 `status=ok` + güvenlik başlıkları (HSTS/nosniff/DENY/Referrer/Permissions-Policy, `x-powered-by` yok). Vercel env: Supabase integration (URL/publishable/service role vb.) + `AI_PROVIDER=google`, `MEDIA_PROVIDER=google`, `EMBEDDING_PROVIDER=google`, `MARKET_RESEARCH_PROVIDER=auto`, `MEDIA_CATALOG_PROVIDER=auto`, `GOOGLE_AI_API_KEY`, `AI_WORKER_SECRET`, `VAULT_UNLOCK_SECRET` (secret değerler repoda/dokümanda yok). GitHub repo değişkenleri `MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`; secret'lar `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (`EXPO_ACCESS_TOKEN` opsiyonel/boş); `production-workers.yml` workflow_dispatch koşusu `50128008200` PASSED (3 kuyruk + reminder push). `/api/ai/worker`, `/api/media/worker`, `/api/embed/worker` (worker secret) 200. Medya worker serverless için `@napi-rs/canvas@0.1.80` + `pdfjs-dist@5.4.296` doğrudan bağımlılık/statik preload ve `outputFileTracingIncludes` eklendi (önceki `ReferenceError: DOMMatrix is not defined` ve `Cannot find module pdf.worker.mjs` giderildi; hata logu `document_extraction` için korunur). Production smoke (geçici kullanıcı, sonra temizlendi): Ctrl+K yakalama → `mind_nodes`/`timeline_entries`; canlı Gemini `tier1_enrichment` (`gemini-3.5-flash-lite`, 232/220 token, ~$0.000111) + `semantic_embedding` (`gemini-embedding-001`, dim 1536) tamamlandı; `/api/documents` PDF yükleme → media worker `document_extraction` completed (`local-document-parser`, extracted “Production PDF smoke 42”, 23 karakter/1 sayfa); fikir detayında AI başlığı, belge eki ve `BELGE` metni görüntülendi. Supabase Auth: anonymous sign-in kapalı, email açık; kullanıcı Dashboard'da Site URL `https://mindloom-sable.vercel.app` + Redirect URL `https://mindloom-sable.vercel.app/**` ayarladı (MCP'den okunamaz; kullanıcı onayı). Kalan manuel kısıtlar: Vercel serverless'ta `ffmpeg`/LibreOffice yok → video transkripti `FFMPEG_MISSING`, `.doc`/`.xls` `CONVERTER_MISSING` (container/VM runtime gerekir; `docs/11` §5.3–5.4); özel SMTP yapılandırılmadı (`NOT_RUN`); `SUPABASE_DB_URL` yok → uzak `backup:db`/restore `NOT_RUN`; `EXPO_ACCESS_TOKEN` opsiyonel boş. Smoke verileri (auth user, workspace, nodes, analyses, storage nesneleri) silindi; DB tabloları 0 satır, yerel Supabase `--no-backup` durduruldu, geçici secret dosyaları silindi.
- P0-2 harici zamanlayıcı repo tarafı (2026-12-21, PR #186, `f18663d`): `.github/workflows/production-workers.yml` `schedule` + `workflow_dispatch` + `repository_dispatch` (`worker-tick`) ile tetiklenir; başarısızlıkta `Production worker failure` issue açar (açık issue varsa tekrar açmaz); `production-readiness-lib.mjs` yeni marker'ları doğrular ve testi 17 marker bekler; `docs/11` §6.1 cron-job.org + fine-grained PAT kurulumu, §7 alarm, §8 go-live ve §10.5 kaydı eklendi. Repo doğrulaması `pnpm verify:production` (11/11), lint/typecheck/test/build ve CI PASSED; post-merge `workflow_dispatch` koşusu `50679566631` **PASSED**. Canlı 5 dk harici tetikleme cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success ile doğrulandı (`PASSED`).
- P0-1 production hardening (2026-12-20, PR #184, `32a5d81`): medya odasında `source_url` için `isSafeHttpUrl` guard (kart bağlantısı, iframe, audio, anchor) + `media_items_source_url_scheme` constraint migration/pgTAP; `/api/export` tüm altı sorguyu `fetchAllExportRows` ile 1000'lik sayfalarda çeker ve hata durumunda 500 `EXPORT_QUERY_FAILED` döner; TR `freeTimeReasonContinue` placeholder düzeltildi; Telegram `normalizeLinkCode` web ve bot arasında paylaşıldı; BYOK kaydet/sil aksiyonları typed hata kodu döner, form i18n mesajları gösterir; mobil console logları temizlendi. Testler: 560 Vitest + 45 node:test, pgTAP 270 assertion / 24 dosya + schema smoke; production migration Supabase Cloud'da uygulandı (37 satır).
- P0-4 doküman senkronizasyonu (2026-12-21, PR #188, `00b8822`, `handoff/p0-4-roadmap-sync`): repo master yol haritası `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla yenilendi; köhnemiş 16 Aralık başlığı, `BURADAYIZ` ve §11/§13 kaldırıldı; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı; `docs/09` sıradaki iş satırı ve referansı güncellendi; `.opencode/skills/mindloom-roadmap/SKILL.md` dilim seçimini P0→P3 sırasına çevirdi; `PROJECT_STATE.md` test tabanı tek satırda. Doğrulama: markdownlint + git diff --check + lint/typecheck/test (560 Vitest + 45 node:test) + verify-handoff PASSED; CI Quality/Vercel PASSED; DB migration yok.
- Web build uyarı temizliği (2026-12-21, PR #190, `ee0f469`, `handoff/web-build-warnings`): `apps/web/src/app/layout.tsx` `themeColor` metadata'dan `viewport` export'una taşındı; `document-extraction.ts` ve `video-transcription.ts` dinamik fs/spawn çağrılarına `turbopackIgnore` eklendi; `turbo.json` build env listesi Vercel/Supabase/AI değişkenleriyle tamamlandı. Doğrulama: web build 0 Next/Turbopack warning; simüle Vercel env ile `turbo run build --filter=@mindloom/web --force` PASSED; `pnpm lint/typecheck/test/build`, `verify:sql`, `verify:production` 11/11, `git diff --check` PASSED; CI Quality/Web/Mobile PASSED; Vercel production deploy success; health 200.
- P1-1d CSP (2026-12-22, PR #196, `handoff/p1-1d-csp`): `apps/web/src/lib/csp.ts` (`createCspNonce`, `buildContentSecurityPolicy`) + `proxy.ts` her istekte nonce'lu `Content-Security-Policy` üretir (`script-src 'self' 'nonce-…' 'strict-dynamic'`, dev'de `'unsafe-eval'` + `ws:`; `style-src 'self' 'unsafe-inline'`; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`; `connect-src` self + Supabase origin; `img-src`/`media-src` self + https + data/blob + Supabase origin; `frame-src` https + Supabase origin; prod `upgrade-insecure-requests`). `csp.test.ts` 4 test; `production-readiness` `validateCspImplementation` + 12/12 (CSP asset'i `requiredFiles`'e eklendi, test 9/9). Yerel tarayıcı kabulü (geçici port eşlemeli Supabase 55321 + dev server): `/login` auto-login, `/media` YouTube-nocookie + Spotify iframe ve podcast audio, `/reader` + `/reader/[id]` CSP ihlali olmadan yüklendi; geçici `supabase/config.toml` değişikliği ve test verisi `supabase stop --no-backup` ile temizlendi. `pnpm lint/typecheck/test` (573 Vitest + 50 node:test), `pnpm build`, `verify:production` 12/12, `markdownlint`, `git diff --check` PASSED.
- Repo **public**; açık kaynak lisansı yok, tüm haklar saklı (`LICENSE`).
- Git geçmişi `filter-repo` ile yeniden yazıldı: commit yazar adı/e-postası `MindLoom <noreply@mindloom.local>`, Telegram kullanıcı adı ve kısmi push token temizlendi.
- CI path filtreli dört iş akışına bölündü: `ci-quality`, `ci-web`, `ci-mobile`, `ci-db`; docs-only PR’lar ağır job çalıştırmaz.
- YZ zenginleştirme/embedding/medya/BYOK/Telegram/ZIP dışa aktarım zincirleri canlı Gemini anahtarıyla çalışıyor.
- D1 belge alımı: `documents` bucket, PDF/DOCX/XLSX çıkarımı, worker belge dalı, Telegram belge mesajı ve mobil belge kuyruğu eklendi.
- D2 web belge yükleme: `/api/documents` + fikir detayında dosya seçici; D2 taranmış PDF OCR: ilk 10 sayfa render + `document_ocr` maliyet kaydı.
- D1 PR #117 ve D2 PR #118 squash merge edildi; `main` CI 6/6 yeşil.
- D2 web yükleme tarayıcı e2e geçti: oturumlu kullanıcı PDF seçti → `/api/documents` 200 → zaman tünelinde `Belge` → worker `extracted_text` (“MindLoom web yukleme testi”).
- Gerçek Gemini taranmış PDF OCR geçti: yalnızca görsel içeren PDF → `gemini-3.5-flash-lite` → “Kafe butcesi 120 TL” → `document_ocr`, `ocr_pages=1`.
- D1 cihaz kabulü geçti: SM-A276B / Expo Go 58’de PDF seçimi → `Belge · Eşitlendi` → worker `extracted_text="Mobil belge kabul testi"`; PR #121 copy düzeltmesi.
- Development build (EAS rebuild) kuruldu; aynı akış `Belge - mindloom-dev-belge.pdf` → `extracted_text="Dev build belge testi"` ile PASSED.
- Medya işçisi belge metnini `extracted_text` alanına yazar, düğüm işlerini yeniden kuyruğa alır ve `document_extraction` / `document_ocr` maliyet kaydı üretir.
- Belge metni UI'da ilk 4.000 karakterle sınırlı gösteriliyor; tam metin veritabanında ve YZ girdisinde (ilk 50.000) kullanılıyor.
- Cihaz medya e2e, Share Sheet, P3 versiyonlama ve medya odası önceki oturumlarda doğrulandı; belge seçici cihaz testi beklemede.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI (medya odası + auth fix merge) | `PASSED` | Frontend + test, Markdown, SQL/RLS, pgTAP, secret, whitespace |
| PR #74 CI (FR-MED-01) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #76 CI (güvenlik) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #80 CI (FR-MED-03) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #83 CI (FR-AI-01) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #86 CI (FR-AI-01 2a) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #88 CI (FR-MED-04) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #90 CI (FR-REM-01) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #92 CI (bildirimler) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #94 CI (uzak push) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #96 CI (zihinos paket) | `PASSED` | Secret scan allowlist dahil 6/6 |
| PR #98 CI (uzak push teslimi) | `PASSED` | Frontend + test, pgTAP, Markdown, SQL/RLS, secret, whitespace |
| PR #100 CI (STT/OCR) | `PASSED` | 6/6 |
| PR #101 CI (semantik bağlar) | `PASSED` | 6/6 |
| PR #102 CI (haftalık özet) | `PASSED` | 6/6 |
| PR #104 CI (Gemini sağlayıcıları) | `PASSED` | 6/6 |
| PR #106 CI (medya → YZ) | `PASSED` | 6/6 |
| PR #108 CI (işçi zamanlayıcısı) | `PASSED` | 6/6 |
| PR #110 CI (BYOK) | `PASSED` | 6/6 |
| PR #112 CI (Telegram) | `PASSED` | 6/6 |
| PR #114 CI (ZIP export) | `PASSED` | 6/6 |
| PR #116 CI (AI onarım) | `PASSED` | 6/6 |
| `pnpm lint/typecheck` | `PASSED` | P2 branch’inde yerel doğrulama |
| `pnpm test` | `PASSED` | Toplam 356 Vitest + 25 node:test (mobil 59, shared 16, ai 59, web 219, ui-tokens 3 + worker/push/scheduler/telegram CLI 25) |
| P1 medya birim testleri | `PASSED` | Bucket/yol/uzantı, ses/görsel timeline satırları, kalıcı medya hataları |
| P1 cihaz medya e2e | `PASSED` | S21: 33 sn ses → `voice_memo` + `audio-notes` (538 KB); galeri PNG (1080×2400); **kamera JPEG 3024×4032** |
| P1 kuyruk dayanıklılığı | `PASSED` | Oturum geçersizken biriken 2 görsel, yeniden giriş sonrası otomatik eşitlendi; mükerrer kayıt yok |
| P1 Share Sheet APK | `PASSED` | Yerel Gradle dev build (arm64, 100 MB) S21’e kuruldu |
| Paylaşılan metin e2e | `PASSED` | `SEND text/plain` → `mind_nodes` + `text_note`, kaynak `mobile_quick` |
| Paylaşılan görsel e2e | `PASSED` | Galeri → Paylaş → MindLoom: `image_capture`, `visual-captures`, PNG 1080×2400, 188 KB |
| Çoklu görsel (3) | `PASSED` | Galeri’de 3 görsel → 3 ayrı `image_capture`, 3 Storage nesnesi |
| Çoklu görsel üst sınırı (5 → 4) | `PASSED` | 5 görsel seçildi, yalnızca 4 kayıt oluştu; yinelenen dosya yok |
| Vault varsayılanları | `PASSED` | Paylaşım düğümleri `is_vault=false`, `allow_ai_processing=true`; mobil YZ çağrısı yapmıyor |
| `expo-share-intent` boş cursor | `PASSED` | Yama eklendi; boş içerik sorgusunda native çökme yok |
| P3 pgTAP (versiyon RPC) | `PASSED` | 94 assertion: commit/no-op, rollback, fork, switch, merge, RLS/anon |
| P3 doküman drift | `PASSED` | `document-actions` artık `commit_node_version` kullanıyor; head = canlı içerik |
| P3 web akışları | `PASSED` | Sürüm paneli, diff, fork/switch, üç yönlü merge, YZ sentez versiyonu |
| P3 PostgREST e2e | `PASSED` | v1→v2→v3 rollback; fork + merge (kaynak `merged`, hedef yeni sürüm) |
| P3 mobil rollback | `PASSED` | S21: v1 → v2 → v1'e dönüş; DB'de v3 `rollback` |
| Medya odası birim testleri | `PASSED` | Bucket türü, boyut/süre biçimlendirme (11 test) |
| Medya odası tarayıcı e2e | `PASSED` | Sihirli bağlantı; WAV oynatma (0:01), PNG önizleme, indirme bağlantıları |
| Expo Go 58.0.6 giriş | `PASSED` | SM-A276B: `exp://` yönlendirmesi ve sihirli bağlantı girişi |
| Yeni cihaz yakalama | `PASSED` | SM-A276B: metin → yerel kuyruk → eşitleme; DB'de `quick_thought` kaydı |
| Cihaz ses kaydı → medya odası | `PASSED` | SM-A276B: 68 sn m4a yüklendi; `/media` sayfasında 1:07 oynatıldı |
| FR-MED-05 birim testleri | `PASSED` | Girdi doğrulama, başlık türetme, sınırlar (10 test) |
| FR-MED-05 pgTAP | `PASSED` | 96 assertion; public çapa görünür, Vault çapası viewer’a kapalı |
| FR-MED-05 tarayıcı e2e | `PASSED` | WAV 0:02 yeni fikir + 0:03 mevcut fikir; fikir detayı ve `?t=` atlaması |
| FR-MED-01 birim testleri | `PASSED` | URL/IP doğrulama, HTML→markdown, blok/inline ayrıştırma (24 test) |
| FR-MED-01 tarayıcı e2e | `PASSED` | gnu.org 4454 kelime; %50 kayıt, yenilemede konum, Okundu, 127.0.0.1 reddi |
| Reader güvenlik testleri | `PASSED` | Parser ilerleme, `//`/`\` link reddi, özel IP aralıkları, geçersiz entity |
| FR-MED-02 birim testleri | `PASSED` | Alıntı doğrulama, offset toleransı, başlık türetme (8 test) |
| FR-MED-02 tarayıcı e2e | `PASSED` | Yeni + mevcut fikir hedefi, fikir detayı, `?highlight=` atlaması |
| FR-MED-03 birim testleri | `PASSED` | Metin temizleme, parça bölme, ses seçimi, ilerleme (9 test) |
| FR-MED-03 tarayıcı e2e | `PASSED` | Oynat/duraklat/devam/durdur, mini çalar, 4/141'den devam |
| FR-MED-03 işitsel çıktı | `NOT_RUN` | Ses kaydı alınmadı; OS/tarayıcı seslerine bağlı |
| FR-AI-01 birim testleri | `PASSED` | Payload doğrulama, Vault/opt-out/boş içerik kapısı, terminal hata, deneme sınırı (13 test) |
| FR-AI-01 pgTAP | `PASSED` | 15 assertion: kuyruk varlığı, payload, opt-out/Vault filtresi, service_role yetkisi, arşiv |
| FR-AI-01 API e2e | `PASSED` | Authenticated `/api/capture` → `after()` worker → `ai_analyses` `completed` (stub); kuyruk 0, arşiv 2 |
| FR-AI-01 PostgREST e2e | `PASSED` | Authenticated doğrudan `mind_nodes` insert → pgmq mesajı → `/api/ai/worker` → `completed` |
| FR-AI-01 dilim 2a birimleri | `PASSED` | 5 node:test: argüman, backoff, 401/429 sınıflandırma |
| FR-AI-01 dilim 2a e2e | `PASSED` | Mobil benzeri insert → `pnpm ai:worker:once` → claimed/completed 1; yanlış sır 401 |
| FR-MED-04 birim testleri | `PASSED` | YouTube/Spotify/ses tanıma, kimlik/host doğrulama (6 test) |
| FR-MED-04 tarayıcı e2e | `PASSED` | 3 bağlantı: nocookie iframe, Spotify embed, MP3 audio; DB satırları; desteklenmeyen link hatası |
| FR-REM-01 birim testleri | `PASSED` | NLP (TR/EN, göreli gün/hafta, hafta günü) + snooze sınırları (8 test) |
| FR-REM-01 tarayıcı e2e | `PASSED` | Oluştur → due bandı → snooze → kapat; DB durumları doğrulandı |
| FR-REM-01 push bildirimi | `PASSED` | Yerel cihaz bildirimi + uzak push development build ile teslim edildi |
| FR-REM-01 birim testleri (bildirim) | `PASSED` | Planlama/filtre/eski temizlik (4 test) |
| FR-REM-01 cihaz bildirimi | `PASSED` | SM-A276B: +70 sn hatırlatıcı planlandı; panelde “Bildirim testi” görüldü |
| FR-REM-01 uzak push | `PASSED` | Dev build + EAS/FCM: `push_tokens` kaydı, panelde “Uzak push testi”, dokunuşta fikir ekranı |
| Uzak push pgTAP | `PASSED` | `push_tokens` sahiplik/RLS (4 assertion; toplam 115) |
| Push token birimleri | `PASSED` | ProjectId, token formatı, satır üretimi (4 test) |
| Gönderici e2e (mock) | `PASSED` | 1 due → 1 mesaj → 1 ok; `reminders` `sent` + `last_sent_at` |
| Cihaz uzak push | `PASSED` | SM-A276B: `due 1 / messages 1 / ok 1`; bildirim `channel=reminders` |
| Medya kuyruğu pgTAP | `PASSED` | `media_processing` kuyruk/RLS/gizlilik (16 assertion) |
| STT e2e | `PASSED` | Ses eki → worker `completed 1` → `transcript_text` + `media_transcription` defteri |
| OCR e2e | `PASSED` | Görsel eki → worker `completed 1` → `ocr_text` |
| Embedding kuyruğu pgTAP | `PASSED` | `node_embeddings` kuyruk/RLS/analiz türü (14 assertion) |
| Embedding e2e | `PASSED` | 2 benzer fikir → 2 embedding + 1 `semantic_auto` bağ (1.0) |
| Serendipity pgTAP | `PASSED` | Sahiplik/izolasyon/unique/check (8 assertion) |
| Serendipity tarayıcı e2e | `PASSED` | Panel → “Şimdi geliştir” → fikir `Filiz` + `stage_change` |
| Gemini canlı zenginleştirme | `PASSED` | `gemini-3.5-flash-lite`: başlık/özet/etiket/sorular + `metadata.ai`, maliyet defteri |
| Gemini canlı STT | `PASSED` | Ses kaydı → özgün dilde transkript (`media_transcription`) |
| Gemini canlı OCR | `PASSED` | Görsel → “Kafe butcesi 120 TL” (`media_ocr`) |
| Gemini canlı embedding | `PASSED` | `gemini-embedding-001` 1536 boyut; benzerlik 0.946 ile bağ |
| Cihazdan yakalama → YZ | `PASSED` | SM-A276B: cihazda yazılan fikir → AI başlık/tür/etiket + embedding |
| Medya → YZ zinciri | `PASSED` | Galeri görseli → OCR metni → AI başlık/etiket + embedding (yeniden kuyruk) |
| Worker orkestratörü | `PASSED` | `pnpm workers:once`: ai/media/embed/reminders 4/4 başarılı |
| Task Scheduler | `PASSED` | “MindLoom Workers” her 1 dk; elle tetikleme `LastTaskResult = 0` |
| BYOK kayıt/maskeleme | `PASSED` | Vault’a yazıldı; tabloda yalnızca `****nJEQ`, düz anahtar yok |
| BYOK RLS | `PASSED` | pgTAP: sahibi görür, diğer kullanıcı göremez; service_role çözebilir |
| BYOK ile worker | `PASSED` | Zenginleştirme + embedding kayıtları `billing_source = user_byok` |
| BYOK silme | `PASSED` | Satır ve Vault kaydı birlikte silinir (pgTAP) |
| Kanal bağlama kodu | `PASSED` | Kod yalnızca HMAC olarak saklandı; hash eşleşti, düz metin yok |
| Telegram bot e2e (mock) | `PASSED` | Bağlama → metin → fotoğraf; `capture_source=telegram_bot`, attachment + OCR |
| Canlı Telegram testi | `PASSED` | `@MindLoomZihinOS_bot`: metin, ses transkripti, fotoğraf OCR, `user_byok` AI + embedding |
| AI şema onarımı | `PASSED` | Geçersiz JSON’da tek onarım denemesi; “Merhabalar” → “Karşılama” |
| Kanal pgTAP | `PASSED` | İstemci `is_verified` yazamaz; medya RPC yalnızca service_role |
| FR-SEC-04 ZIP | `PASSED` | 200 + `application/zip`; 43 giriş, `export.json` sayaçları, medya dosyası dahil |
| D1 belge çıkarımı | `PASSED` | PDF/DOCX/XLSX + `.doc`/`.xls` (14 test; LibreOffice yoksa canlı test skipped), 25 MB/200k limitleri |
| D1 worker belge e2e | `PASSED` | Yerel Supabase: PDF → `extracted_text` (38 karakter) + `document_extraction` defteri |
| D1 `documents` pgTAP | `PASSED` | Private bucket, 25 MB, MIME listesi, `document_capture`, kuyruk `original_file_name` (8 assertion) |
| D1 mobil belge seçici | `PASSED` | Expo Go 58 + development build (EAS rebuild): PDF seç → `Belge · Eşitlendi` → worker `extracted_text`; dev build native modülü doğrulandı |
| D1 `.doc`/`.xls` dönüştürme | `PASSED` | LibreOffice 26.8.3.1 otomatik algılama (Windows kullanıcı kapsamı), izole profil, `LIBREOFFICE_PATH` override; gerçek `.doc`/`.xls` fixture → metin; `CONVERTER_MISSING` yolu test edildi |
| D1 `.doc`/`.xls` web → worker e2e | `PASSED` | Fikir detayında 2 belge yüklendi; media worker `claimed=2, completed=2, failed=0`; `extracted_text` 36/54 karakter (`.xls` `page_count=1`); `document_extraction`/`local-document-parser` (`legacy_doc`/`legacy_xls`); arayüzde içerik göründü |
| D2 web belge API/UI | `PASSED` | `/api/documents`, 25 MB/MIME doğrulaması, “Belge yükle” düğmesi; lint/typecheck/build/test |
| D2 web yükleme tarayıcı e2e | `PASSED` | Oturumlu kullanıcı PDF seçti; `/api/documents` 200, zaman tünelinde `Belge`, worker metni çıkardı |
| D2 taranmış PDF OCR (stub) | `PASSED` | Yerel worker e2e: 1 sayfa PNG → `document_ocr`, `ocr_pages=1`, `extracted_text` |
| D2 taranmış PDF OCR (Gemini) | `PASSED` | Görsel-only PDF → `gemini-3.5-flash-lite` → “Kafe butcesi 120 TL”; `document_ocr`, `ocr_pages=1` |
| Final handoff lokal kapıları | `PASSED` | `handoff-close.ps1`: lint/typecheck/test/build, mobile export, verify:sql, markdownlint, verify-handoff |
| FAZ 1 mobil detay/düzenleme | `PASSED` | `apps/mobile/app/ideas/[id].tsx`: başlık, ana doküman düzenleme, timeline/transkript/OCR/belge read-only, onaylı silme; lint/typecheck/test/export + CI web/mobile/quality |
| FAZ 1 cihaz e2e | `NOT_RUN` | Cihazda açma/düzenleme/silme kabulü henüz yapılmadı (`Docker/Supabase` kapalı) |
| `mindloom-roadmap` skill | `PASSED` | Repo `.opencode/skills/mindloom-roadmap/SKILL.md` + kullanıcı-genel kopya; OpenCode skill olarak keşfedildi |
| Dev otomatik girişi | `PASSED` | Cihazda dev@mindloom.local ile otomatik giriş doğrulandı; env yoksa/production’da kapalı |
| FAZ 2 revizyon pgTAP | `PASSED` | `timeline_entry_revisions_test.sql`: 9 assertion; append-only, RLS, AI/embedding kuyruğu |
| FAZ 2 mobil/web UI | `PASSED` | CI web 238 test, mobil 62 test, Android export; cihaz e2e `NOT_RUN` |
| Master yol haritası | `PASSED` | `docs/10-master-yol-haritasi.md` + README harita satırı; markdownlint PASSED |
| Final handoff PR #124 CI | `PASSED` | `ci-quality` 21 sn; docs/workflow değişiminde ağır job çalışmadı |
| Public CI ağır iş akışları | `PASSED` | `ci-web`, `ci-mobile`, `ci-db` workflow_dispatch ile 3/3 success |
| `@mindloom/ai` gateway | `PASSED` | 113 test: gizlilik, şema, stub, OpenRouter, Google, maliyet, gateway, Sokratik koç, doküman sentezi, pazar araştırması, danışma kurulu, MVP planı |
| FAZ 3c pazar araştırmacısı | `PASSED` | Web e2e (stub araç + stub LLM): rapor üretimi, sayfa yenilemede geri yükleme, `ai_analyses` `location_market_research` (`citations=3`); araç istemcileri mock testlerle doğrulandı |
| FAZ 3c canlı araç çağrıları | `NOT_RUN` | `TAVILY_API_KEY` / `GOOGLE_PLACES_API_KEY` yok; stub varsayılan |
| FAZ 3c cihaz e2e | `NOT_RUN` | Panel web'de |
| FAZ 3d danışma kurulu | `PASSED` | Web e2e (stub LLM): 4 persona + SWOT + 9 kanvas + 3 pivot; pivot senaryo dalı oluşturma; yenilemede rapor geri yükleme; `ai_analyses` `advisory_board_swot` (4 persona, 3 pivot) |
| FAZ 3d canlı Gemini | `NOT_RUN` | Stub LLM ile e2e; canlı çağrı yapılmadı |
| FAZ 3d cihaz smoke | `PASSED` | SM-A276B native development build: otomatik giriş, fikir listesi/detayı, pivot dalı sürümü ve timeline kaydı görüntülendi |
| FAZ 3e MVP çıkarıcı | `PASSED` | Web e2e (stub LLM): 7 görev + 3 milestone + 3 bütçe kalemi → 13 `project_tasks` + `project` aşaması + `stage_change`; yenilemede plan/aktarım durumu; `ai_analyses` `action_plan_mvp` |
| FAZ 3e canlı Gemini | `NOT_RUN` | Stub LLM ile e2e; canlı çağrı yapılmadı |
| FAZ 3e cihaz smoke | `PASSED` | SM-A276B native build: otomatik giriş, fikir detayı, `stage_change` timeline kaydı görüntülendi |
| FAZ 4a/4b production hazırlığı | `PASSED` | `verify:production` 11/11; `backup:db:local` + `verify:backup` (3 dosya, 284.963 bayt, SHA-256) + scratch DB restore (satır sayıları eşit, RLS eksikliği 0); production sunucu `/api/health` 200 + güvenlik başlıkları, `x-powered-by` yok; 495 Vitest + 44 node:test |
| FAZ 4a Supabase Cloud schema apply | `PASSED` | Supabase MCP ile 14 eksik migration uygulandı; `20261217000100 production_table_grants` dahil `supabase_migrations.schema_migrations` 36 satır; 6 private bucket, eksik RLS/security_invoker 0, 87+ politika; `authenticated` yeni tablo DML'leri + `service_role` DML/sequence + `health_ping()` yetkileri doğrulandı |
| FAZ 4a Cloud backup/PITR | `ACCEPTED_RISK` | Supabase project FREE plan ve `LAST BACKUP: No backups`; PITR/günlük otomatik yedek yok. Kullanıcı 2026-12-17'de Free plan/otomatik yedeksiz devam riskini yazılı kabul etti; uzak `backup:db` ve restore tatbikatı `NOT_RUN` (`SUPABASE_DB_URL` yok) |
| FAZ 4b Vercel deploy + health | `PASSED` | `https://mindloom-sable.vercel.app` production; `GET /api/health` 200 `status=ok` + güvenlik başlıkları; `/`, `/login` 200; Vercel env'leri tanımlı; `outputFileTracingIncludes` + `@napi-rs/canvas@0.1.80`/`pdfjs-dist@5.4.296` preload ile `/api/media/worker` 200 |
| FAZ 4b GitHub Actions cron | `PASSED` | Repo değişkenleri `MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`, `MINDLOOM_SUPABASE_PUBLISHABLE_KEY`; secret'lar `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_AI_API_KEY`; `production-workers.yml` koşuları `50128008200` ve `50142783892` PASSED; `EXPO_ACCESS_TOKEN` opsiyonel boş |
| FAZ 4b Production AI + PDF smoke | `PASSED` | Geçici kullanıcı/workspace: Ctrl+K yakalama → `mind_nodes`/`timeline_entries`; live Gemini `tier1_enrichment` (`gemini-3.5-flash-lite`, 232/220 token, `$0.000111`, `platform_credit`) + `semantic_embedding` (`gemini-embedding-001`, 1536 dim); `/api/documents` → `/api/media/worker` PDF `document_extraction` completed (`extracted_text="Production PDF smoke 42"`); UI AI başlık + belge eki + metin; smoke verileri ve storage nesneleri silindi (0 satır) |
| FAZ 4b Server media runtime | `PASSED` | GitHub Actions `ubuntu-latest` runner: apt `ffmpeg 8.0.1-3ubuntu2` + `LibreOffice 26.2.7.3`; `apps/web/src/scripts/media-worker-once.ts` (`tsx`) ile medya kuyruğu; production smoke run `50143975052` `claimed=3, completed=3` — `.doc` `document_extraction` (`legacy_doc`, 36 karakter: “MindLoom eski belge dönüştürme testi”), `.xls` (`legacy_xls`, 54 karakter tablo metni), `server-ffmpeg-smoke.mp4` transkripti `gemini-3.5-flash-lite` + `media_transcription` (`source_mime_type=video/mp4`, `video_byte_length=33844`, `audio_mime_type=audio/mp4`); geçici kullanıcı/workspace/storage nesneleri silindi, DB 0 satır; `media-worker-cli.test.ts` 3 Vitest (toplam **552 Vitest + 44 node:test**) |
| FAZ 4b Kalan manuel kısıtlar (2026-12-17 ilk kayıt) | `NOT_RUN` → kapandı | O tarihte özel SMTP yoktu ve `SUPABASE_DB_URL` yoktu; P0-5 (2026-12-22) uzak yedek/restore ve P1-4 (2026-12-23) Gmail/Workspace SMTP ile kapatıldı. Kalan: opsiyonel `EXPO_ACCESS_TOKEN`; Vercel `/api/media/worker` serverless endpoint'inde native binary yok, production workflow medya için Actions runner CLI kullanır |
| FAZ 4b Auth URL yapılandırması | `PASSED` (kullanıcı onayı) | Supabase Auth `anonymous_users=false`, email açık; kullanıcı Dashboard'da Site URL `https://mindloom-sable.vercel.app`, Redirect URL `https://mindloom-sable.vercel.app/**` ayarladı; MCP API bu ayarı doğrudan doğrulayamaz |
| Sürüm 0.2.0 / sürüm dosya denetimi | `PASSED` | Kök, web, mobil ve 4 paket `package.json` + `apps/mobile/app.json` `version: 0.2.0` (önceki 0.1.0); `pnpm-lock.yaml` sürüm taşımaz; `eas.json` `appVersionSource: remote` / production `autoIncrement: true` notu belgelendi; ignored `apps/mobile/android/app/build.gradle` üretilmiş `versionName 0.1.0` / `versionCode 1` commit dışı; README/docs/09/docs/10/docs/11/PROJECT_STATE güncel; lint/typecheck/test/build/verify:sql/verify:production/markdownlint PASSED; `scripts/handoff-close.ps1` güvenlik korumasındaki Remove-Item kuralına takıldığı için çalıştırılamadı (`NOT_RUN`), tüm kapılar tek tek ve `verify-handoff.ps1` PASSED |
| Uygulama simgesi (Zihinos ikonu) | `PASSED` | Kaynak `zihinos-icon.jpeg` (2048²); `apps/mobile/assets/icon.png` 1024², `adaptive-icon.png` 1024² (#0E0F14 güvenli alan); `apps/web/public/{icon-192,icon-512,apple-touch-icon,maskable-512}.png` + `favicon.ico`; `manifest.webmanifest` + `layout.tsx` metadata; `expo config` ve web/mobil lint/typecheck/build/test PASSED |
| FR-SEC-02 Vault PIN/DB | `PASSED` | `vault_pin_test.sql` 14 assertion: kolon yetkileri, bcrypt PIN belirleme/doğrulama, mevcut PIN zorunluluğu, 5 hatalı denemede 5 dk kilit, Vault insert/update `allow_ai_processing=false` |
| FR-SEC-02 web e2e | `PASSED` | Web: PIN oluşturma/kilit, Vault taşıma, ana liste/aramada gizli, kilitli sayfada başlık/içerik yok, yanlış/doğru PIN, kilitliyken `/api/export` → `/vault?next=/api/export`, açıkken ZIP 200 (`application/zip`, 4241 bayt), kasadan çıkarma; DB `is_vault=true, allow_ai_processing=false` |
| FR-SEC-02 cihaz e2e | `PASSED` | SM-A276B: Expo Go + mevcut EAS dev build; listede Vault gizli, `/vault` PIN ile açıldı, kilitli detay + satır içi PIN, taşıma/çıkarma, arka plan kilidi; eski dev build biyometrik butonda LogBox açmadan PIN fallback |
| FR-SEC-02 biyometrik sensör | `PASSED` | Kullanıcı parmak izi ekledi (`dumpsys fingerprint` count=1); Expo Go'da `Parmak izinizi tarayın.` BiometricPrompt açıldı, parmak izi kabulü accept 1→2 ve Vault biyometrik olarak açıldı (`Biyometrik kasa testi` listesi göründü); mevcut EAS dev build eski native modül için yeniden build bekliyor, PIN fallback çalışıyor |
| FR-MED-06 katalog motoru | `PASSED` | 10 birim test: sorgu/URL/puan güvenliği, stub, TMDB detay eşleme (yönetmen/yaratıcı/platform), Google Books→OpenLibrary yedeği, hata durumları |
| FR-MED-06 web e2e (stub + canlı kitap) | `PASSED` | Stub: "Inception" film+kitap eklendi, yenilemede 2 kart; canlı auto: "Sefiller" Google Books 429 → OpenLibrary yedeği (Victor Hugo, 2000, kapak) eklendi; DB `media_items` alanları doğrulandı |
| FR-MED-06 TMDB canlı çağrı | `NOT_RUN` | `TMDB_API_KEY` tanımlı değil; film/dizi auto modda stub kart üretiyor |
| FR-MED-06 pgTAP | `PASSED` | `media_catalog_test.sql`: 5 assertion (summary kolonu, katalog indeksi, meta verili insert, özet okuma, RLS izolasyonu) |
| FR-REM-03 mod asistanı | `PASSED` | 5 birim test (`free-time.test.ts`) + 5 pgTAP (`free_time_view_test.sql`); web e2e: 10 dk varsayılan, 30 dk yarım makale önceliği + `Devam et: %40 tamamlandı.`, Akşam Film Modu film kartı, Dinlenme/İzleme video kartı; Vault/bitmiş/arşiv gizli |
| FR-REM-03 cihaz e2e | `NOT_RUN` | Panel web ana sayfasında; mobil UI yok |
| FR-CAP-06 widget birim testleri | `PASSED` | `capture-intent.test.ts`: 6 test (mod ayrıştırma, çift niyet tekilleştirme, TR/EN label/URL, deep link URL'leri) |
| FR-CAP-06 takip düzeltmeleri | `PASSED` | `d2349e4`: çift widget niyeti/`Medya eklenemedi.` engellendi, ses modunda klavye kapatıldı, ShareIntentBridge `isExpoGoClient()` ile düzeltildi; birim testler 6/6 |
| F5h `@mindloom/db` testleri | `PASSED` | 5 Vitest: `PUBLIC_TABLES` benzersiz/snake_case, çekirdek tablolar, migration `create table public.*` çapraz kontrolü (≥10 tablo), `PublicTableName` ve `MindNodeSummary` tip eşleşmesi |
| F5h README/ev süpürgesi | `PASSED` | README güncel durum + bilinen sınırlar + gerçek teknoloji yığını; docs/10 F5h ✅; lint/typecheck/test/build/export/verify:sql/verify:production/markdownlint PASSED; CI 4/4 |
| F5f video pgTAP | `PASSED` | `video_captures_test.sql`: 11 assertion — `video-captures` private/50 MiB/MIME, `video_capture` timeline + `video-captures` attachment insert, kuyruk payload `video/mp4` + `original_file_name`, 4 storage politikası (`documents` + `video-captures`); toplam 256 assertion / 22 dosya + schema smoke 1/1 |
| F5f video birim testleri | `PASSED` | `video-upload.test.ts` (5), `video-transcription.test.ts` (6: MIME, `FFMPEG_PATH`/otomatik algılama, ffmpeg args, `FFMPEG_MISSING`), `media-processing.test.ts` video job (+1), mobil `capture-rows.test.ts` video (+1); toplam **549 Vitest + 44 node:test** |
| F5f ffmpeg çıkarımı | `PASSED` | `ffmpeg 9.1` (kullanıcı kapsamı) 2 sn test MP4 → 14921 bayt 16 kHz mono AAC M4A; eksik binary `FFMPEG_MISSING` |
| F5f web e2e | `PASSED` | Fikir detayında `Video yükle` → `/api/videos` 200 → `video_capture` + `video-captures` attachment (21984 bayt); worker `claimed=1, completed=1` → `transcript_text` + `media_transcription` (`source_mime_type=video/mp4`, `video_byte_length=21984`, `audio_mime_type=audio/mp4`); tarayıcıda `<video>`, “Video” ve “TRANSKRİPT” görüldü |
| F5f mobil cihaz e2e | `PASSED` | SM-A276B (EAS development build + Metro): “Video” → Android picker `Videos` → `Video - 96.mp4` önizleme → `Cihaza kaydet` → kuyruk `Video · 0:02` → `online · 1 Bekleyen kayıt` → `Eşitlendi.`; DB `video_capture` + `video-captures` (21984 bayt, 2000 ms, 320×240); worker → `transcript_text` + ledger; web fikir detayında video ve transkript görüldü |
| F5f canlı Gemini video STT | `PASSED` | 12 sn Zira TTS konuşma videosu (`konusma-testi.mp4`, 47.630 bayt) `/api/videos` → `/api/media/worker` (`MEDIA_PROVIDER=google`): `claimed=1/completed=1`, `transcript_text` “Mindloom video transcription test. The quick brown fox jumps over the lazy dog.”, `ai_analyses` `media_transcription` / `gemini-3.5-flash-lite` / `platform_credit` (`source_mime_type=video/mp4`, `video_byte_length=47630`, `audio_mime_type=audio/mp4`, `byte_length=40847`); sayfa yenilemede `TRANSKRİPT` görüldü |
| FAZ 1/2 cihaz kabulü | `PASSED` | SM-A276B Android 17 (R5GLB04QKFP, 3-button nav): F1a fikir detayı/ana doküman/timeline/sürümler PASSED; F1b başlık+doküman düzenleme → v2 + `Doküman kaydedildi.` + web/localhost:3000 yansıması PASSED; F2 OCR timeline revizyonu → `Düzeltilmiş metin`/`OCR test text corrected`, orijinal `ocr_text` korundu, `timeline_entry_revisions` satırı ve yenileme kalıcılığı PASSED; F1c `Kuyruktan kaldır` yalnızca yerel kuyruk (sunucu verisi kaldı) PASSED; F1c `Fikri sil` → onay → `Evet, sil` PASSED. Bulunan hata: `Fikri sil` 3-button navigation bar altında kalıyordu (y 2222–2273); `apps/mobile/app/ideas/[id].tsx` `styles.container` `paddingBottom: 160` ile düzeltildi, buton y 1839–1890'a çıktı; DB silme sonrası tüm tablolar 0, UI `Henüz fikir yok.` |
| F5f kapanış protokolü | `PASSED` | `scripts/handoff-close.ps1` (lint/typecheck/test/build/mobil Android export/verify:sql/verify:production/markdownlint/whitespace + `verify-handoff.ps1`) PASSED; Supabase `--no-backup` durduruldu; Metro/web/`adb reverse` kapalı; açık PR/Issue yok |
| EAS development APK cihaz doğrulaması | `PASSED` | Build `777094e3-214c-44fd-adaa-6d197191a5fa` SM-A276B'ye kuruldu; widget ses/metin + tekrar dokunuş, Share Sheet (`PaylasimTesti` → Supabase), push token (`registered`), hatırlatıcı (`scheduled 1`), fikir detayı/ses oynatma PASSED; logcat hatasız |
| FR-CAP-06 Android cihaz e2e | `PASSED` | SM-A276B Android 17: widget galeriden eklendi; **Sesli Not** tek dokunuşla `Kaydediliyor...` başlattı, durdurma + `Cihaza kaydet` → `mobile_quick` Supabase kaydı; **Hızlı Metin** tek dokunuşla `EditText` `focused=true` + `mInputShown=true`, yazılan not kaydedilip eşitlendi |
| FR-CAP-06 iOS cihaz e2e | `BLOCKED_DEVICE_REQUIRED` | iPhone/Apple Developer yok; SwiftUI layout registry JS çıkarımı PASSED |
| Fikir detayı medya ekleri (web + mobil) | `PASSED` | Paylaşılan tür/ad/uzantı yardımcıları + web `attachments.test.ts` (2) + mobil `attachments.test.ts` (4); web ve SM-A276B cihaz e2e (görsel, ses oynatma, PDF kartı) |
| `ai_analyses` eşleme/tags | `PASSED` | 11 web testi: satır üretimi, etiket doğrulama, sağlayıcı seçimi |
| OpenRouter gerçek çağrı | `NOT_RUN` | Sunucu anahtarı yok; stub varsayılan |
| P2 web önizleme + DB e2e | `PASSED` | Stub önizleme, `ai_analyses` satırı ve başlık/etiket uygulaması yerel Supabase’de doğrulandı |
| `pnpm build` | `PASSED` | Next.js production build; `/ideas/[id]` rotası |
| Route smoke | `PASSED` | `/login` 200, `/` 200, geçersiz fikir 404, geçersiz capture JSON 400 |
| `pnpm --filter @mindloom/mobile export:android` | `PASSED` | Metro Android bundle üretildi |
| FR-CAP-06 Android debug build + layout registry | `PASSED` | `expo prebuild` + Gradle `assembleDebug` (ASCII kopya kök); Android ve iOS widget layout registry JS çıkarımı üretildi |
| `pnpm verify:sql` | `PASSED` | 21 pgTAP dosyası, 35 SECURITY DEFINER |
| Supabase yerel pgTAP | `PASSED` | 245 assertion (21 dosya) + 1/1 schema smoke |
| FAZ 3a Sokratik koç | `PASSED` | Yerel web e2e (stub): oturum + `socratic_qa` timeline + doküman v3 + `ai_analyses` ledger; canlı Google Gemini structured çıktı smoke PASSED |
| FAZ 3a cihaz e2e | `NOT_RUN` | Koç başlatma web’de; mobil timeline görünümü hazır |
| FAZ 3b doküman sentezi | `PASSED` | Yerel web e2e (stub): `NO_NEW_ENTRIES` → not → diff önizleme v3→v4 → onay → `v4` `ai_synthesis` + `version_snapshot` + `ai_analyses` `document_synthesis` |
| FAZ 3b canlı Gemini smoke | `NOT_RUN` | Google API iki denemede HTTP 503 (geçici upstream kesinti); stub e2e PASSED |
| FAZ 3b cihaz e2e | `NOT_RUN` | Sentez paneli web’de |
| **Web auth + DB e2e** | `PASSED` | S21 kullanıcısıyla sihirli bağlantı; iki fikir listede |
| **Mobil cihaz offline→online sync e2e** | `PASSED` | SM-G991B Android 15; uçak modu → yeniden başlatma → ~12 sn’de sync |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| `handoff-open.ps1` | `PASSED` | Fetch/pull, install, Supabase start, env korundu, pgTAP 53/53 + smoke 1/1 |
| `handoff-close.ps1` | `PASSED` | Tüm kapılar + verify-handoff; Supabase durduruldu (2026-12-11) |
| P0-1 production hardening (PR #184, `32a5d81`) | `PASSED` | `pnpm lint`, `pnpm typecheck`, `pnpm test` (560 Vitest + 45 node:test), `pnpm build`, mobil `export:android`, `node scripts/verify_sql_policy.mjs`; yerel Supabase reset + pgTAP 270 assertion / 24 dosya + schema smoke; CI 4/4 PASSED |
| Production migration `20261220201250_media_source_url_scheme` | `PASSED` | Supabase MCP ile uygulandı; `schema_migrations` 37 satır, constraint doğrulandı; canlı health 200 `status=ok` |
| `handoff-close.ps1` (P0-1) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kullanıldı |
| P0-2 harici zamanlayıcı repo tarafı (PR #186, `f18663d`) | `PASSED` | `node --test scripts/production-readiness-lib.test.mjs` (8/8), `pnpm verify:production` (11/11: 79 dosya, workflow 17 marker), `pnpm lint/typecheck/test` (560 Vitest + 45 node:test), `pnpm build`, `markdownlint`, CI Quality/Vercel PASSED; post-merge `workflow_dispatch` koşusu `50679566631` PASSED |
| P0-2 canlı 5 dk harici tetikleme (cron-job.org + fine-grained PAT) | `PASSED` | 21 Aralık 2026 18:00:09–18:35:22 UTC arasında 8 ardışık `workflow_dispatch` koşusu success (`50864107760`, `50865122860`, `50866098241`, `50867078563`, `50868021675`, `50868926597`, `50869937703`, `50870818652`); 15 dk penceresinde 4 koşu (≥3); `schedule` yedeği korunuyor |
| Web build uyarı temizliği (PR #190, `ee0f469`) | `PASSED` | `layout.tsx` viewport/themeColor; `document-extraction.ts` + `video-transcription.ts` `turbopackIgnore`; `turbo.json` build env listesi; web build 0 Next/Turbopack warning; simüle Vercel env ile `turbo run build --filter=@mindloom/web --force` PASSED; `pnpm lint/typecheck/test/build`, `verify:sql`, `verify:production` (11/11), `git diff --check` PASSED; CI Quality/Web/Mobile PASSED; Vercel production deploy success; health 200 |
| P1-1a güvenlik paketi (PR #192) | `PASSED` | Vault secret fallback kaldırıldı (`VAULT_UNLOCK_SECRET` zorunlu, `CONFIG_MISSING` UI/i18n); worker auth tek yardımcıda (timing-safe SHA-256, prod'da secret zorunlu, session fallback yalnız dev); OpenRouter `AbortSignal.timeout(60_000)` + `OPENROUTER_NETWORK_ERROR`; BYOK model regex + Google `encodeURIComponent`; reminder-push `is_vault=eq.false`; Telegram poll timeout guard + 25MB upload ön kontrolü; 565 Vitest + 49 node:test, `pnpm lint/typecheck/test/build`, `verify:sql`, `verify:production` (11/11), `markdownlint`, `git diff --check` PASSED; CI Quality/Web/Mobile PASSED (DB job path filtresiyle atlandı); health 200 |
| P1-1b SQL güvenlik (PR #193) | `PASSED` | Migration `20261221195947_p1_sql_security.sql`: `public.consume_link_challenge` service_role-only atomik UPDATE (ikinci tüketim 0 satır, expired reddi), `user_ai_credentials` doğrudan authenticated DML revoked; `write_user_ai_credential` yalnız kendi kaydını günceller (`CREDENTIAL_OWNED_BY_OTHER`), `delete_user_ai_credential` workspace sahibi kapsamında `(workspace_id, provider)`; Telegram bot RPC kullanır. `pnpm supabase:reset` + pgTAP 291 assertion / 25 dosya + schema smoke PASSED (port exclusion nedeniyle geçici port eşlemesi kullanıldı, `supabase/config.toml` geri yüklendi); `verify:sql`, `verify:production` (11/11), `pnpm lint/typecheck/test/build`, `git diff --check` PASSED; CI Quality + Supabase migrations/pgTAP + Vercel PASSED (Web/Mobile path filtresiyle atlandı); production migration Supabase MCP ile uygulandı (38 migration satırı); health 200 |
| P1-1c AI kullanıcı kotası (PR #194) | `PASSED` | `apps/web/src/lib/ai-quota.ts`: 24 saatlik `ai_analyses.requested_by` sayımı, `AI_DAILY_USER_LIMIT` (pozitif tam sayı; varsayılan 50), admin client yoksa/DB hatasında fail-closed `AI_FAILED`; kota dolunca `QUOTA_EXCEEDED`. Altı kullanıcı tetiklemeli aksiyon (enrichment, Socratic start/answer, synthesis, market research, advisory board, action plan) provider/araç çağrısından önce kontrol eder; UI panellerinde `QUOTA_EXCEEDED` mesajı + tr/en i18n; `.env.example`/`docs/09`/`turbo.json` güncellendi. 569 Vitest + 49 node:test, `pnpm lint/typecheck/test/build`, `verify:sql`, `verify:production` (11/11), `markdownlint`, `git diff --check` PASSED; health 200 |
| P1-1d CSP (PR #196) | `PASSED` | `apps/web/src/lib/csp.ts` + `proxy.ts` nonce'lu CSP; `csp.test.ts` 4 test; `production-readiness` CSP validator 12/12; `pnpm lint/typecheck/test` 573 Vitest + 50 node:test, `build`, `markdownlint`, `git diff --check` PASSED; yerel tarayıcıda `/media` (YouTube-nocookie + Spotify iframe + podcast audio) ve `/reader` CSP ihlali yok; geçici Supabase port eşlemesi geri yüklendi, Supabase durduruldu; production Vercel deploy success (`7ee34bd`), health 200, `/login` CSP nonce'lu 12 script / nonce'suz 0, tarayıcıda CSP ihlali yok |
| P1-2 canlı Gemini ajanları (2026-12-22) | `PASSED` | Yerel Supabase + Next dev + Google provider: FR-VER-04 `document_synthesis` (`gemini-3.5-flash-lite`, platform_credit, 850/650 token, $0.000345, v2 `ai_synthesis`, `sourceEntryCount=2`); FR-AI-04 `advisory_board_swot` (1354/2865 token, $0.001281, 4 persona, 4 SWOT strengths, 3 risk pivot); FR-AI-05 `action_plan_mvp` (2278/1400 token, $0.000788, 7 doğrulama görevi, 4 milestone, 2 bütçe kalemi, TRY) |
| P1-2 canlı pazar araştırması (2026-12-22) | `PASSED` | FR-AI-03 `resolveMarketResearchToolProvider` `auto` → live (`web=tavily`, `places=google_places`); `location_market_research` ledger completed, `gemini-3.5-flash-lite`, platform_credit, 4303/1530 token, $0.001042, 5 kaynak, 5 Google Places rakibi, skor 6/10, TRY; ilk istek geçici `AI_FAILED` döndü, hemen tekrar deneme PASSED; tarayıcı raporu görüntülendi |
| P1-2 `TMDB_API_KEY` canlı arama | `NOT_RUN` | Anahtar yok; kullanıcı 2026-12-22'de OpenLibrary/stub davranışını kabul etti |
| P1-2 FR-MED-03 işitsel çıktı | `NOT_RUN` | Tarayıcı TTS çalışıyor; insan dinlemesi gerektiren işitsel kabul yapılmadı |
| P1-2 production Vercel araştırma anahtarları | `NOT_RUN` | Kullanıcı anahtarları yerel `.env.local`'e ekledi; production Vercel env kurulumu doğrulanmadı; anahtar yoksa `auto` stub davranışı korunur |
| P1-2 kapanışı (PR #199, `8ad69a0`, `handoff/p1-2-live-acceptance`) | `PASSED` | `pnpm lint`, `typecheck`, `test` (573 Vitest + 50 node:test), `build`, `verify:sql` (25 pgTAP / 37 SECURITY DEFINER), `verify:production` (12/12), `markdownlint`, `git diff --check` PASSED; CI Quality + Vercel Preview PASSED; PR #199 squash merge `8ad69a0`; tag `handoff/p1-2-live-acceptance` push; health 200 |
| P0-5 uzak yedek (PR #201, 2026-12-22) | `PASSED` | Session pooler `SUPABASE_DB_URL` (git dışı env dosyası, `sslmode=require` eklendi) ile `backup:db --out-dir <git-dışı>/backups-prod --label weekly`; `20261222T192146Z-weekly` (`schema.sql` 234535 / `data.sql` 9000 / `roles.sql` 297 bayt + `manifest.json`); `verify:backup` 3 dosya / 243832 bayt SHA-256 PASSED; secret değerleri loglanmadı |
| P0-5 Scratch restore (2026-12-22) | `PASSED` | Ayrı `public.ecr.aws/supabase/postgres:17.12.0.006` container, `supabase_admin` ile `schema.sql → data.sql → roles.sql` (`ON_ERROR_STOP=1`) exit 0; production ve Scratch: `table_count=24`, `rls_disabled=0`, `views_without_security_invoker=0`, `policy_count=83`; `workspaces/workspace_members/profiles=1`, kritik tablolar `0/0` eşit; scratch container ve geçici tam dump temizlendi |
| P0-5 kod düzeltmeleri | `PASSED` | `supabase/config.toml major_version = 17` (production PG17 uyumu; eski `15` pg_dump "server version mismatch" veriyordu); `scripts/backup-db-lib.mjs` data dump `--schema public` (schema ile tutarlı restore); `scripts/backup-db-lib.test.mjs` 9/9 node:test; `backups-prod/` `.gitignore`; runbook §4/§10.6 güncellendi; yerel Supabase PG17 `db reset` + pgTAP 291 assertion / 25 dosya + schema smoke PASSED (geçici port eşlemesi geri yüklendi) |
| P0-5 kapanışı (PR #201, `3506841`, `handoff/p0-5-backup-restore`) | `PASSED` | `pnpm lint`, `typecheck`, `test` (573 Vitest + 50 node:test), `build`, `verify:sql` (25 pgTAP / 37 SECURITY DEFINER), `verify:production` (12/12), `markdownlint`, `git diff --check` PASSED; CI Quality + Supabase migrations/pgTAP + Vercel Preview PASSED; PR #201 squash merge `3506841`; tag `handoff/p0-5-backup-restore` push; health 200 |
| `handoff-close.ps1` (P0-2) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kullanıldı |
| P0-4 doküman senkronizasyonu (PR #188, `00b8822`, 2026-12-21) | `PASSED` | `docs/10-master-yol-haritasi.md`, `docs/09`, `PROJECT_STATE.md`, `.opencode/skills/mindloom-roadmap/SKILL.md` senkron; `markdownlint` + `git diff --check` + `pnpm lint/typecheck/test` (560 Vitest + 45 node:test) + `verify-handoff.ps1` PASSED; CI Quality/Vercel PASSED; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı |
| P0-4 kapanış kaydı (kapanış PR, 2026-12-21) | `PASSED` | `pnpm lint`, `pnpm typecheck`, `pnpm test` (560 Vitest + 45 node:test), `pnpm build`, mobil `export:android`, `verify:sql`, `verify:production` (11/11), `markdownlint`, `git diff --check`, `verify-handoff.ps1` PASSED; canlı health 200; Supabase durduruldu, portlar ve `adb reverse` boş |
| `handoff-close.ps1` (P0-4) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kullanıldı |
| Kapanış protokolü (2026-12-22, P1-1d sonrası) | `PASSED` | `main` (`4a552c0`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (573 Vitest + 50 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql` (25 pgTAP / 37 SECURITY DEFINER), `pnpm verify:production` (12/12), `markdownlint`, `git diff --check` tek tek PASSED; Supabase durdurulmuş, açık PR/Issue yok |
| `handoff-close.ps1` (2026-12-22) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kapanış branch'inde PASSED |
| P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203) | `PASSED` | `reportServerError` 6 Vitest (redaksiyon, Sentry DSN/envelope, fail-safe); `cost-alarm-lib.test.mjs` 10 node:test (arg/threshold, Range sayfalama, özet/alarm, GitHub issue dedupe); `pnpm lint`, `typecheck`, `test` (579 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; CI Quality/Web/Supabase pgTAP/Mobile/Vercel PASSED; production `workflow_dispatch` `51157892651` (`Check AI cost and failure thresholds` step success; `totalCalls=0, totalCostUsd=0`, thresholds 5/25/10, no alert issue); Vercel deploy success, health 200 |
| P1-3 Sentry DSN canlı gönderim | `PASSED` | Resmi `@sentry/nextjs` SDK public DSN ile etkinleştirildi (PR #208); 2026-12-29 kontrollü SDK event'i `skymen/mindloom`'da **MINDLOOM-1** (`environment=verification`) ve production `/login` istemci hatası **MINDLOOM-2** (`environment=production`, `release=02d935f2957fdb7305a0a4f35d808f259217d015`, `sentry.javascript.nextjs` 11.29.0) olarak alındı; `user: null`, e-posta/token redakte (`[redacted-email]`/`token=[redacted]`), sızıntı yok; iki test issue'su resolve edildi; JSON log fallback aktif |
| Sentry Next.js SDK entegrasyonu (PR #208, `cd904d8`) | `PASSED` | Wizard kök dosyaları `apps/web`/`src` yapısına taşındı ve kök örnekleri commit edilmedi; `@sentry/nextjs` 11.29.0 app bağımlılığı; server/edge/client init + `withSentryConfig` + `instrumentation` `captureRequestError`/`register`; tam `dataCollection` PII kapalı, `scrubSentryEvent`, replay `maskAllText`/`blockAllMedia`; CSP Sentry ingest origin; `node:crypto` edge uyumu; `lint`, `typecheck`, `test` (582 Vitest + 61 node:test), `build` (0 uyarı), `verify:sql`, `verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; CI Quality/Web/Supabase pgTAP/Mobile/Vercel Preview PASSED; Vercel production deploy success, health 200, `/login` CSP Sentry ingest origin ve HTML Sentry mevcut; `.env.sentry-build-plugin` güvenlik ağı engeli ve `.npmrc` engeli raporlandı, secret repoya yazılmadı; Sentry dashboard event `NOT_RUN` |
| P1-4 özel SMTP (Gmail / Google Workspace) | `PASSED` | Supabase Dashboard → Authentication → SMTP Settings: custom SMTP açık, `smtp.gmail.com:587`, Gmail/Workspace kullanıcı adı + 16 karakterli uygulama şifresi + gönderici adı `MindLoom`; parola yalnızca Supabase'de. Auth logs: config reload `2026-12-23T20:01:06Z` (e-posta limiti 2/1h→30), `/otp` `20:01:42Z` HTTP 200, kullanıcı gelen mailin göndericisinin girdiği adres olduğunu doğruladı, `/verify` 303 → `/token` 200 `magiclink` girişi; production health 200. Secret repoda/Vercel/GitHub'da yok |
| Kapanış protokolü (2026-12-22, P1-3 sonrası) | `PASSED` | `main` (`146b626`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (579 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql` (25 pgTAP / 37 SECURITY DEFINER), `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-22, P1-3) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kapanış branch'inde PASSED |
| P1-5 kapsam kararı + native smoke (PR #211) | `PASSED` | Kullanıcı kararı: web-only AI panelleri (FR-AI-02, FR-REM-03, sentez, pazar araştırması, danışma kurulu, aksiyon planı) için ayrı native UI yok; web kabulü yeterli. SM-A276B Android 17 (`R5GLB04QKFP`) cihazda native dev build smoke: `MindLoom Native Smoke` fikri açıldı; `Sokratik soru`/`Hedef müşteri segmenti hangisi?` + cevabı, `v1 Kullanıcı` ve `v2 YZ sentezi Güncel` + değişiklik özeti görüntülendi; Metro/API/adb reverse/Supabase temizlendi; Supabase config restore edildi |
| P1-5 Sentry org slug (PR #210) | `PASSED` | `SENTRY_ORG` `skymen` → `skymen-iu`; `SENTRY_PROJECT=mindloom`; `pnpm lint/typecheck/test` (582 Vitest + 61 node:test), `build`, `verify:production` 13/13, `git diff --check` PASSED; CI Quality/Web/Vercel Preview PASSED; health 200 |
| Sentry org hizalama + `extra` scrub (PR #269, `ffde690`, 2026-12-29) | `PASSED` | Canlı event `skymen/mindloom`'a düştüğü ve son release'ler bu org'da olduğu için `SENTRY_ORG` `skymen-iu` → `skymen`; `scrubSentryEvent` serbest metin `extra` alanlarını düşürür (izinli anahtarlar: `source/action/route/method/routeType/routerKind/renderSource/code/status`); `sentry-config.test.ts` 4/4; `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm verify:production` 13/13 PASSED; production event `MINDLOOM-2` redakte (`user: null`, `[redacted-email]`); kaynak haritası yüklemesi `NOT_RUN` (`SENTRY_AUTH_TOKEN` doğrulanamaz/muhtemelen yok, release dosyaları boş); `skymen-iu/mindloom` boş ikinci org |
| P1-7 M-AI-1 Sokratik koç native UI (PR #215) | `PASSED` | Shared `socratic-service.ts`; Bearer `/api/mobile/ai/socratic/{start,answer}` (RLS, vault/AI kilidi, kota); native `SocraticCoachPanel` + `EXPO_PUBLIC_WEB_URL`; SM-A276B Android 17 (`R5GLB04QKFP`) stub AI cihaz smoke: start→75% soru, cevap→88%, timeline 2. `socratic_qa`, doküman 5N1K, `v3 Kullanıcı`, 2 ledger satırı, 1 session 88 PASSED; `pnpm lint/typecheck/test` (592 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` 13/13, diff-check PASSED |
| P1-7 M-AI-2 belge sentezi native UI (PR #217) | `PASSED` | Shared `synthesis-service.ts`; Bearer `/api/mobile/ai/synthesis/{preview,apply}`; native `DocumentSynthesisPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) stub AI cihaz smoke: önizleme `v2 → v3` + 1 yeni timeline kaydı + değişiklik özeti, uygulama → `v3 YZ sentezi`, timeline `Sürüm` (`version_snapshot`), `document_synthesis` ledger (stub-deterministic, cost 0) PASSED; `pnpm lint/typecheck/test` (592 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` 13/13, diff-check PASSED |
| P1-7 M-AI-3 pazar araştırması native UI (PR #219) | `PASSED` | Shared `market-research-service.ts`; Bearer `/api/mobile/ai/market-research` (RLS, vault/AI kilidi, kota, `auto\|stub\|live`); native `MarketResearchPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) stub araç smoke: `Kadikoy` / `kahve dukkani` / `1500` m formu → `POST /api/mobile/ai/market-research` 200, rapor (skor 6/10, yoğunluk Orta, 3 rakip, 3 fırsat boşluğu, 3 trend, `₺150.000 – ₺500.000`, 2 mevzuat notu, 3 kaynak) ve `location_market_research` ledger (`stub-deterministic`, 982/644 token, $0, 3 citation) PASSED; `pnpm lint/typecheck/test` (593 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` 13/13, diff-check PASSED |
| P1-7 M-AI-4 danışma kurulu native UI (PR #221) | `PASSED` | Shared `advisory-board-service.ts`; Bearer `/api/mobile/ai/advisory-board` ve `/advisory-board/pivot` (RLS, vault/AI kilidi, kota); native `AdvisoryBoardPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) stub kurul smoke: rapor özeti, 4 persona, SWOT, 9 Lean Canvas kutusu, 3 risk/pivot kartı; pivot dalı `pivot-605f88c9` (`node_branches`), timeline `Senaryo dalı`, `advisory_board_swot` ledger (`stub-deterministic`, 767/944 token, $0) PASSED; `pnpm lint/typecheck/test` (594 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` 13/13, diff-check PASSED |
| P1-7 M-AI-5 aksiyon planı native UI (PR #223) | `PASSED` | Shared `action-plan-service.ts`; Bearer `/api/mobile/ai/action-plan` ve `/action-plan/import` (RLS, vault/AI kilidi, kota, idempotency); native `ActionPlanPanel`; SM-A276B Android 17 (`R5GLB04QKFP`) stub plan smoke: MVP özeti/kapsamı, 7 doğrulama görevi, kilometre taşları, bütçe + `₺500.000` toplam, `Görevlere aktar` → 13 `project_tasks` (`[plan:...]` işaretli), `mind_nodes.stage='project'`, timeline `Aşama değişimi`, `action_plan_mvp` ledger (`stub-deterministic`, 627/623 token, $0) PASSED; `pnpm lint/typecheck/test` (595 Vitest + 61 node:test), `build`, `verify:sql`, `verify:production` 13/13, diff-check PASSED |
| Tam proje testi + kapanış protokolü (2026-12-28, main `ccb6022`) | `PASSED` | `pnpm lint`, `pnpm typecheck`, `pnpm test` (719 Vitest + 69 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` 13/13, `markdownlint`, `git diff --check` PASSED; yerel Supabase `supabase:start/reset/test` (26 dosya / 314 pgTAP) + RLS/schema smoke PASSED + `supabase stop --no-backup`; Supabase/Metro/web portları kapalı, bağlı cihaz yok; `handoff-close.ps1` yerine kapılar tek tek çalıştırıldı (`handoff-close.ps1` `NOT_RUN`, `verify-handoff.ps1` kapanış branch'inde PASSED) |
| OpenCode ortam ve QA skill'leri (2026-12-28, PR #261) | `PASSED` | `opencode.jsonc` güvenlik izinleri + `plan`/`build`/`reviewer` ajanları; `.opencode/scripts/maintain-stack.ps1`; 5 yeni proje skill'i (`cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`); `docs/ai/` proje hafızası (mutlak yollar temizlendi); `AGENTS.md` Beads bloğu geri alındı, `.bak` dosyaları ve `.beads` kaldırıldı; `docs/15`, `docs/14`, `HANDOFF`, `mindloom-roadmap` §8 güncellendi; `markdownlint` + `git diff --check` + `verify-handoff` PASSED; `pnpm lint/typecheck/test/build/export:android/verify:sql` + `verify:production` `NOT_RUN` (kod/DB/migration yok) |
| GLM skill/eklenti ortamı devir notu (2026-12-28, doküman/skill PR'ı) | `PASSED` | `docs/15-glm-ortami-devir-notu.md` oluşturuldu; `HANDOFF.md`, `docs/10` §6, `docs/14-aud-pkg-14-devir-notu.md`, `.opencode/skills/mindloom-roadmap/SKILL.md` §8 güncellendi; `markdownlint` + `git diff --check` PASSED; `pnpm lint/typecheck/test/build/export:android/verify:sql` + `verify:production` `NOT_RUN` (kod/DB/migration yok) |
| Kalite skill'leri + AUD-PKG-14 devir kaydı (2026-12-28, PR #258) | `PASSED` | 20 kalite skill'i `.opencode/skills/` altına eklendi; `docs/14-aud-pkg-14-devir-notu.md`, `PROJECT_STATE.md`, `README.md`, `HANDOFF.md`, `docs/09`, `docs/10`, `mindloom-roadmap` güncellendi; `markdownlint`, `git diff --check`, `verify-handoff.ps1` PASSED; PR #258 CI Quality/Vercel/Vercel Preview PASSED (Web/Mobile path filtresiyle tetiklenmedi); kod/DB/migration değişmediği için `pnpm lint/typecheck/test/build/export:android/verify:sql` yerel olarak `NOT_RUN`; squash merge `ced572f`, etiket `handoff/quality-skills-pkg14` |
| Derin denetim A1 — PKG-01 xlsx HIGH (PR #225) | `PASSED` | `xlsx ^0.18.5` → SheetJS `0.20.3` tarball; `extractXlsx` zip-header guard; corrupt XLSX `PARSE_FAILED`, oversize `DOCUMENT_TOO_LARGE`, `__proto__` sheet safe extraction testleri; PDF parse log redaksiyonu (SEC-15); CI web `pnpm audit --prod --audit-level=high`; `pnpm audit --prod --audit-level=high` exit 0 (2 moderate minimatch Expo transitive, HIGH yok), 597 Vitest (web 368) + 61 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED |
| P1-6 nicel NFR ölçümleri (PR #227) | `PASSED` | `scripts/nfr-measure.mjs` + `nfr-measure-lib.mjs` + `nfr-measure-lib.test.mjs` (7 node:test) + `docs/13-nfr-olcum-raporu.md`; yerel 100,001 node_embedding ile text P95 2.05 ms, vector RPC P95 247.06 ms; birleşik hybrid yok → NFR-PERF-02 FAILED (`HYBRID_SEARCH_NOT_IMPLEMENTED`, AUD-PERF açıldı); NFR-COST-01 PASSED avg $0.000111; NFR-PERF-01/03 `NOT_RUN`; 597 Vitest + 68 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED |
| Derin denetim AUD-PKG-02 — SEC-2 stub fail-open (PR #229) | `PASSED` | `ai-provider.ts`/`media-provider.ts`/`market-research-tools.ts`/`media-catalog-tools.ts` production fail-closed (`AI_PROVIDER_NOT_CONFIGURED`/`MEDIA_PROVIDER_NOT_CONFIGURED`/`MARKET_RESEARCH_NOT_CONFIGURED`/`NOT_CONFIGURED`); `ai-provider-resolve.ts` catch logları `reportServerError`; `production-readiness-lib.mjs` `validateEnvExample` provider değer kontrolü; `.env.example` provider değerleri `google`; 5 yeni Vitest + 1 node:test, 602 Vitest + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED |
| Derin denetim AUD-PKG-03 — SEC-3 mobil kuyruk hesap izolasyonu (PR #231) | `PASSED` | `capture-queue.ts` DB v4 `user_id`/`workspace_id`, legacy `orphaned` migration; tüm okuma/yazma/sync/hook fonksiyonları kullanıcı filtreli; `capture-screen.tsx` + `share-intent-bridge.tsx` oturum kullanıcısını yazar; signOut synced satırları temizler, bekleyenler kullanıcıya bağlı kalır; 6 yeni mobile test (capture-queue 3 + sync-engine 3), 608 Vitest + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, `export:android`, diff-check PASSED; cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-04 — RES-1 share intent hata dayanıklılığı (PR #233) | `PASSED` | `saveSharedCaptureFlow` + `share-intent-bridge.tsx`: enqueue/persist hatasında `resetShareIntent` çağrılmaz, i18n hata katmanı (yeniden dene/vazgeç) gösterilir, stable retry id, `.catch(() => undefined)` kaldırıldı; tr/en `mobileShareIntentFailed`/`mobileShareIntentDiscard`; 6 yeni mobile test, 614 Vitest (web 373, mobile 98, shared 21, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-05 — RES-3+6 SQLite ve oturum dayanıklılığı (PR #235) | `PASSED` | `capture-queue.ts` migration `withExclusiveTransactionAsync` + `PRAGMA table_info` + aynı transaction `user_version`, `databasePromise` reject → `null` reset + ikinci açılış retry; `loadSessionOnce` + `useSession` try/catch/finally `loading=false`, error/retry; capture ekranı oturum hatası + `mobileRetry`; tr/en `mobileSessionLoadFailed`; 4 yeni mobile test (queue retry/migration + session loader), 618 Vitest (web 373, mobile 102, shared 21, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED |
| Derin denetim AUD-PKG-06 — RES-2+UX-1 hata sınırları ve Supabase hata görünürlüğü (PR #237) | `PASSED` | Web `error.tsx`/`global-error.tsx` i18n retry (`reset()`) + `loading.tsx` skeleton/sr-only, `client-locale.ts`; server `lib/supabase/query.ts` `unwrapSupabaseResult`/`ensureSupabaseSuccess` + `reportServerError` + throw, gerçek yoklukta `notFound()`, tüm server sayfa/lib Supabase sorguları, reminders UPDATE yerinde (PKG-10); proxy `lib/idea-route.ts` malformed fikir UUID yollarını streaming öncesi i18n 404 + CSP/güvenlik başlıklarıyla döndürür; mobil `_layout.tsx` expo-router `ErrorBoundary` + `BridgeErrorBoundary` lazy ShareIntent/CaptureWidget; tr/en `errorTitle`/`errorBody`/`errorRetry`/`loadingLabel`; 15 yeni web test (query 5, client-locale 3, DB error sayfa 2, error UI 2, route guard 3), 633 Vitest (web 388, mobile 102, shared 21, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` (web/server + statik mobil guard birim testle kanıtlı) |
| Derin denetim AUD-PKG-07 — UI-1 mobil editör state desync (PR #240) | `PASSED` | `apps/mobile/src/lib/idea-detail-sync.ts` `createLatestWinsGuard` (sıra numarası + invalidate), `shouldApplyLoadedDocument`/`mergeLoadedDocument` (`editing`/`dirty` iken `setTitle`/`setContent` uygulanmaz), `refreshTargetsForPanel` (socratic: idea+timeline+versions; synthesis: idea+versions; advisoryPivot: idea+timeline+versions; actionPlan: idea+timeline); `apps/mobile/app/ideas/[id].tsx` load/refresh latest-wins, unmount/background invalidate, scoped AI `onChanged`, edit/change/cancel/save dirty ref senkronu; 6 yeni mobile test (idea-detail-sync), 639 Vitest (web 388, mobile 108, shared 21, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/export:android/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` (kabul saf state guard testleriyle kanıtlı) |
| Derin denetim AUD-PKG-08 — UI-2+RES-4+RES-7+RES-10 küçük hata yönetimi paketi (PR #242) | `PASSED` | `auth-errors.ts` Supabase hata kodu → tr/en i18n (`classifyAuthError`/`authErrorMessage`); login-form/mobile-login/callback catch + i18n hata + callback pending/retry; `useCaptureQueue` mounted guard, `.catch`, `lastResult` görünürlüğü; `SyncResult` `workspaceError`/`workspaceErrorCode`/`error`/`errorCode`, per-item claim/sync try-catch, üst düzey catch; full-jitter `retryDelayMs`, `MAX_SYNC_ATTEMPTS=10` → `failed` + manuel retry, bilinmeyen hata 10. denemede permanent; `nextSyncPollDelayMs` + `getNextCaptureRetryAt` planlı poll; 13 yeni i18n anahtarı; 21 yeni test (shared auth 7, mobile 14), 660 Vitest (web 388, mobile 122, shared 28, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/export:android/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-09 — SEC-4+SEC-11+SEC-5+SEC-12 veritabanı ve API güvenliği (PR #244) | `PASSED` | Person-scoped BYOK RLS (`created_by = (select auth.uid())`) + `created_by, provider` unique + güvenli kolon grant'leri (`vault_secret_id` gizli) + `p_workspace_id` üyelik doğrulamalı `save_ai_credential`/`delete_ai_credential` RPC; settings AI formu `workspaceId` gönderir; `applyIdeaEnrichment` `is_vault` ya da `allow_ai_processing=false -> AI_BLOCKED` + locale'e duyarlı `change_summary`; export workspace üyelik filtresi + vault kontrolü; documents/videos `created_by` filtresi + atomik `create_attachment_capture` RPC; default privileges authenticated DML kaldırıldı; `verify_sql_policy` BYOK/default privileges kontrolleri; 7 yeni web test (ai-actions 4 + summary 3), pgTAP 314 assertion / 26 dosya (byok 20, p1 19, grants 12, yeni attachment RPC 12); 667 Vitest (web 395, mobile 122, shared 28, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED; yerel Supabase pgTAP `NOT_RUN` (Docker yok), cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-10 — PERF-1+PERF-2+PERF-7 web performansı (PR #246) | `PASSED` | Ana sayfa reminders UPDATE GET render'dan `markDueReminders` server action + `ReminderAutoSync` client effect'e taşındı; `HomeDashboard` `Promise.all` + `Suspense` skeleton streaming; `serendipity-data` current-week + active-snoozed bounded SQL sorguları; AI panelleri `next/dynamic` (`lazy-ai-panels.tsx`) + `ReaderPanel`/`LazyArticleReader` ile `ArticleReader`/`TtsProvider` lazy chunk + `PanelSkeleton`; export `generateNodeStream` streaming + kullanıcı başına 3/10 dk rate limit + 200 MB ek sınırı; 8 yeni web test (rate-limit 5, reminder action 3), 675 Vitest (web 403, mobile 122, shared 28, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED; build çıktısında dynamic chunk ayrımı doğrulandı; export ölçümü `NOT_RUN`, cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-11 — ARC-1+UI-3+UI-8 mobil i18n, liste ve erişilebilirlik (PR #249) | `PASSED` | `expo-localization` + `LocaleProvider`/`useLocale`/`useMessages`; hardcoded modül `getMessages('tr')` ve `tr-TR` tarih kullanımları kaldırıldı; widget/reminder/share/capture/ideas/vault/callback locale-aware; 9 yeni tr/en i18n anahtarı; fikir/vault `FlatList` + offset pagination + arama + RefreshControl; 5 AI paneli lazy/collapsible; a11y rolleri/etiketleri/liveRegion + 44pt; 11 yeni mobile test (locale 5, ideas-query 5, share-flow locale 1), 686 Vitest (web 403, mobile 133, shared 28, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/export:android/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` (birim testlerle kanıtlı) |
| Kapanış protokolü (2026-12-28, AUD-PKG-13 sonrası) | `PASSED` | `main` (`6782f24`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (719 Vitest + 69 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; PR #256 CI Quality/Web/Mobile/Vercel Preview PASSED; kapanış branch'inde `verify-handoff.ps1` PASSED; yerel Supabase durduruldu; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-28, AUD-PKG-13) | `NOT_RUN` | Kapanışta Supabase `--no-backup` ile durduruldu; ağır kapılar tek tek çalıştırıldı (yukarıdaki satır), `verify-handoff.ps1` kapanış branch'inde PASSED |
| Derin denetim AUD-PKG-13 — RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9 medya dayanıklılığı ve fan-out (PR #256) | `PASSED` | Mobil capture native streaming upload (imzalı upload URL, `MediaUpload` task + 180 sn cancel timeout, boyut ön kontrolü); web documents/videos ham istek gövdesi stream upload (`Content-Length` ön kontrolü + `createMeteredUploadStream` 60 sn timeout + gerçek bayt sayacı); sync/discard/clear/replace/paylaşım hata temizliği + açılışta orphan sweep; mobil/web `createSignedUrls` bucket başına 100 batch + 4 eşzamanlılık; mobil fikir detayı `FlatList` + `RefreshControl`, liste satırları/ekler memo, ses oynatıcı mount-on-play; 27 yeni Vitest (web 11, mobile 16), 719 Vitest (web 420, mobile 149, shared 28, ai 114, db 5, ui 3) + 69 node:test; `lint/typecheck/test/build/export:android/verify:sql/verify:production` 13/13/diff-check PASSED; pgTAP 314 assertion / 26 dosya + schema smoke PASSED; cihaz smoke `NOT_RUN` (bağlı cihaz yok) |
| Derin denetim AUD-PKG-14 — ARC-2+ARC-3+ARC-4+ARC-6+ARC-7 tip güvenliği ve mimari parçalama (PR #264) | `PASSED` | Supabase MCP şemasından `database.types.ts` (24 tablo, view, function, relationship + `JsonObject=object`), packages/db export, web/mobil `SupabaseClient<Database>`, mobile `@mindloom/db` bağımlılığı + tsconfig path, reminder-actions `Database` Update tipi; cast 46→41; shared `formatMoney` + `entryTypeLabel`, panel/mobil ekran kullanımları; ui-tokens `buildTokenCss` + layout style + globals kök token bloğu kaldırıldı; AI gateway/prompts/stub modül ayrımı; google.ts mojibake normalize; 725 Vitest + 69 node:test (web 420, mobile 149, shared 33, ai 114, db 5, ui 4), lint/typecheck/test/build/verify:sql/verify:production 13/13/diff-check PASSED; cihaz smoke `NOT_RUN` |
| Derin denetim AUD-PKG-15 — UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7 navigasyon ve UX tutarlılığı (PR #272) | `PASSED` | Mobil ortak `AppHeader` + root `router.replace`/`back` navigasyon, `ListSkeleton` yükleme iskeletleri, capture `StatusBanner` severity + retry; web `.topbar` `flex-wrap` + `.topbar-nav`, ana sayfa `workshop-single` tek sütun, segment `loading.tsx` iskeletleri, ortak `LiveStatus` aria-live + retry bileşeni (login/capture/document/video upload); UX-6 `RefreshControl` mevcut kullanımları doğrulandı; 731 Vitest + 69 node:test (web 425, mobile 150, shared 33, ai 114, db 5, ui 4); lint/typecheck/test/build/export:android/verify:sql/verify:production 13/13/diff-check PASSED; piksel taşması/CLS görsel kontrolü `NOT_RUN` (tarayıcı/cihaz yok) |
| Derin denetim AUD-PKG-12 — SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8 web sertleştirme ve UX ince ayar (PR #251) | `PASSED` | CSP img/frame explicit host allowlist + url-safety embed whitelist; iframe sandbox/referrerPolicy + clipboard-write kaldırıldı; capture panel editable-target guard + focus trap/restore + AbortController+20s timeout; document/video upload 60s timeout/abort/cancel/unmount guard; article-reader rAF scroll throttle + renderedBlocks useMemo; proxy protected path/session cookie/getClaims redirect preserving CSP/cookies; admin.ts server-only; 6 yeni web test (csp/url-safety/proxy-route), 692 Vitest (web 409, mobile 133, shared 28, ai 114, db 5, ui 3) + 69 node:test, `lint/typecheck/test/build/verify:sql/verify:production` 13/13, diff-check PASSED; cihaz smoke `NOT_RUN` |
| Kapanış protokolü (2026-12-28, AUD-PKG-12 sonrası) | `PASSED` | `main` (`72eb42d`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (692 Vitest + 69 node:test), `pnpm build`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; kapanış branch'inde `verify-handoff.ps1` PASSED; production worker run `52173095427` PASSED (PR #254 hotfix) ve Issue #253 kapandı; yerel Supabase durduruldu; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-28, AUD-PKG-12) | `NOT_RUN` | Güvenlik ağı (`Remove-Item` cwd dışı) komutu engelledi; tüm kapılar ayrı ayrı çalıştırıldı (yukarıdaki satır), `verify-handoff.ps1` kapanış branch'inde PASSED; Supabase durduruldu |
| Kapanış protokolü (2026-12-29, main `a8cb71a`) | `PASSED` | `main` (`a8cb71a`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (725 Vitest + 69 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; PR #268 (docs/ai private companion) ve PR #269 (Sentry org/redaksiyon) sonrası; açık PR/Issue yok; health 200; `handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN` (kapılar tek tek çalıştırıldı) |
| `handoff-close.ps1` (2026-12-29, main `a8cb71a`) | `NOT_RUN` | Güvenlik ağı (`Remove-Item -Recurse -Force` cwd dışı kuralı) komutu engelledi; tüm kapılar ayrı ayrı çalıştırıldı; yerel Supabase durdurma adımı bu nedenle çalıştırılmadı |
| Kapanış protokolü (2027-01-01, main `26c1926`) | `PASSED` | `main` (`26c1926`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (731 Vitest + 69 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `pnpm audit --prod --audit-level=high` (EXIT 0; yalnız 2 low + 7 moderate), `markdownlint`, `git diff --check` PASSED; PR #272 CI Quality/Web/Mobile/Supabase pgTAP/Vercel PASSED; bağımlılık override `ws`/`node-forge` audit için eklendi; Issue #271 worker hatası son 6 başarılı koşu kanıtıyla kapatıldı; açık PR/Issue yok; health 200; görsel piksel/CLS kontrolü `NOT_RUN` |
| Kapanış protokolü (2026-12-28, AUD-PKG-06 sonrası) | `PASSED` | `main` (`93b33e7`) üzerinde tüm kapılar: `pnpm lint`, `pnpm typecheck`, `pnpm test` (633 Vitest + 69 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; kapanış branch'inde `verify-handoff.ps1` PASSED; yerel Supabase durduruldu; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-28, AUD-PKG-06) | `NOT_RUN` | Güvenlik ağı (`Remove-Item` cwd dışı) komutu engelledi; tüm kapılar ayrı ayrı çalıştırıldı (yukarıdaki satır), `verify-handoff.ps1` kapanış branch'inde PASSED; Supabase durduruldu |
| Kapanış protokolü (2026-12-23, P1-4 sonrası) | `PASSED` | `main` (`53c6855`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (579 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql` (25 pgTAP / 37 SECURITY DEFINER), `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-23, P1-4) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kapanış branch'inde PASSED |
| Kapanış protokolü (2026-12-24, P1-7 planı sonrası) | `PASSED` | `main` (`7c78ad1`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (582 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; açık PR/Issue yok; health 200 |
| `handoff-close.ps1` (2026-12-24, P1-7) | `NOT_RUN` | Güvenlik ağı (`Remove-Item`) komutu engelledi; kapılar tek tek çalıştırıldı, `verify-handoff.ps1` kapanış branch'inde PASSED |

## 5. Sıradaki atomik adımlar

> Sıra ve sapma kontrolü: [`docs/10-master-yol-haritasi.md`](./docs/10-master-yol-haritasi.md).

1. Sıradaki dilim: **AUD-PKG-16 (SEC-7 + SEC-8 + SEC-9 + SEC-10 + SEC-13 + SEC-14 + SEC-15) API ve platform güvenlik sertleştirmesi** (`DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-16; explicit cookie options + Origin kontrolü, auth-önce body parse + boyut limiti, worker secret tüm ortamlarda zorunlu, mobil secure storage, proxy guard/redirect, URL render güvenliği, PDF log sınırı, CI audit). AUD-PKG-15 PR #272 ile kapandı (2026-12-29; 731 Vitest + 69 node:test); AUD-PERF (PKG-10/13) kuyrukta.
2. P1-4 özel SMTP tamamlandı (2026-12-23): Supabase Cloud Gmail/Google Workspace custom SMTP (`smtp.gmail.com:587`, uygulama şifresi yalnızca Supabase'de); config reload + `/otp` 200 + kullanıcı e-posta teslimi + `/verify`→`/token` magiclink girişi PASSED; `docs/11` §10.8.
3. P1-3 gözlemlenebilirlik + maliyet alarmı tamamlandı (PR #203, 2026-12-22): `onRequestError` + redakte JSON/opsiyonel Sentry DSN; `scripts/cost-alarm.mjs` 24h `ai_analyses` maliyet/başarısızlık eşiği ve `Production AI alarm` issue; production worker failure issue mevcut; `verify:production` 13/13; Sentry canlı gönderim `PASSED` (2026-12-29: MINDLOOM-1 verification + MINDLOOM-2 production `/login` event, redaksiyon doğrulandı; source map yüklemesi `NOT_RUN`).
4. P1-1 güvenlik/sağlamlık paketi tamamlandı: P1-1a (PR #192), P1-1b (PR #193), P1-1c AI kullanıcı kotası (PR #194), P1-1d nonce'lu CSP (PR #196) ve kapanış PR #198 (`688e0ca`); production deploy success (`7ee34bd`) + health 200 + canlı CSP doğrulandı.
5. P1-2 canlı YZ/katalog kabul turları tamamlandı (2026-12-22): FR-VER-04/AI-04/05 canlı Gemini ve FR-AI-03 canlı Tavily + Google Places yerel kabulü PASSED; TMDB canlı ve işitsel çıktı kullanıcı kararıyla `NOT_RUN` (OpenLibrary/stub kabul); production Vercel anahtarları doğrulanmadı.
6. P0-5 uzak yedek/restore tamamlandı (PR #201): Session pooler ile `backup:db` + `verify:backup` + Scratch restore PASSED; haftalık çevrimdışı kopya operasyonu manuel sürdürülür, Free plan otomatik yedek/PITR riski kabul edilmiş durumda.
7. Kalan manuel kısıtlar ve blokajlar: `EXPO_ACCESS_TOKEN` (opsiyonel); F5e WhatsApp Cloud API hesabı açılınca; fiziksel iPhone/Siri ve Gemini Connected Apps erişimi bekliyor; Gmail SMTP günlük limit/uygulama şifresi politikası. Canlı site: `https://mindloom-sable.vercel.app`; ayrıntı `docs/11` §10.2–10.8.

## 6. Blokajlar ve dış bağımlılıklar

- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor; yerel Docker kurulu.
- GitHub Actions public repolarda ücretsizdir; `ci-quality`, `ci-web`, `ci-mobile` ve `ci-db` başarıyla çalıştı. Ağır iş akışları path filtresiyle yalnızca ilgili değişimde tetiklenir.
- Public repo olduğu için branch protection/ruleset artık kullanılabilir; mevcut akış CI + PR disipliniyle devam ediyor.
- GitHub Free private depo sınırı geçersiz; depo public ve lisanssız (tüm haklar saklı).
- **AUD-PKG-14 tamamlandı (2026-12-29, PR #264):** tip güvenliği ve mimari parçalama (`Database` tipleri + typed clients, cast 46→41, shared format/labels, ui-tokens CSS köprüsü, AI modül ayrımı, google mojibake); 725 Vitest + 69 node:test; cihaz smoke `NOT_RUN`.
- **Sentry (2026-12-29):** canlı gönderim doğrulandı (`skymen/mindloom`; MINDLOOM-1 verification + MINDLOOM-2 production, redaksiyon PASSED). Kaynak haritası yüklemesi (`SENTRY_AUTH_TOKEN`) doğrulanamadı; release dosya listesi boş (stack trace'ler minified). `skymen-iu/mindloom` ikinci/boş org; kullanıcı silebilir veya birleştirebilir. Vercel env listesi Vercel CLI olmadan bu makineden okunamaz.
- **Development build:** `expo-document-picker` native modülü EAS development rebuild ile eklendi; API 37 cihazda belge akışı doğrulandı. FR-SEC-02 ile `expo-local-authentication` eklendi; mevcut EAS development build eski olduğu için PIN fallback çalışıyor. Biyometrik parmak izi kabulü Expo Go'da PASSED; development build'de biyometrik için `npx eas-cli build -p android --profile development` ile yeniden derleme gerekir.
- **FR-AI-01 dilim 1 sınırı:** kuyruk web yakalaması veya manuel `/api/ai/worker` çağrısıyla boşalır; yalnızca mobil yakalamalar biriktiğinde periyodik tetikleyici yok. Dilim 2'de cron/Edge scheduler eklenecek.
- OpenRouter canlı çağrı `NOT_RUN`; Gemini (`AI_PROVIDER=google`) canlı doğrulandı, `AI_PROVIDER=stub` varsayılan. BYOK şifreli anahtar saklama dilim 2b’de.
- S21 **Android 15**; yeni **SM-A276B Android 17** M05 cihaz testi için uygun, ancak Gemini/Connected Apps erişimi hâlâ yok.
- Share Sheet yalnızca development build’de çalışır; Expo Go’da köprü yüklenmez.
- Windows’ta yerel dev build kısa ASCII kök + hoisted bağımlılık ve ninja 1.12 gerektiriyor; ayrıntı `docs/09`. FR-CAP-06 yerel Android debug build doğrulaması ASCII kopya kökte (Türkçe `ı` içeren yol C++ prefab aşamasında başarısız olduğu için) Gradle `assembleDebug` ile başarıyla yapıldı; repodaki `apps/mobile/android` üretilmiş/ignored klasördür.
- FR-VER-07 tamamlandı; `EMBEDDING_PROVIDER=google` (`gemini-embedding-001`) canlı doğrulandı, yerel hash sağlayıcısı anahtarsız yedek.
- STT/OCR Gemini (`MEDIA_PROVIDER=google`) ile ses, görsel ve videoda canlı doğrulandı; anahtar yalnızca `apps/web/.env.local` içinde, stub yedek korunuyor. Video canlı smoke: 12 sn konuşma videosu → ffmpeg → `gemini-3.5-flash-lite` → `transcript_text` + `media_transcription` PASSED.
- Video transkripti (F5f) ve `.doc`/`.xls` dönüşümü: yerel Windows'ta `ffmpeg 9.1` + LibreOffice 26.8.3 otomatik algılanır; production'da `.github/workflows/production-workers.yml` `ubuntu-latest` runner üzerinde `ffmpeg 8.0.1` + `LibreOffice 26.2.7.3` apt ile kurulur ve medya kuyruğu `media-worker-once.ts` (`tsx`) ile işlenir (PR #176). Vercel `/api/media/worker` serverless endpoint'inde bu ikili dosyalar yoktur; workflow bu endpoint'i çağırmaz.
- F5f mobil video akışı yeni native modül gerektirmez (`expo-image-picker` mevcut EAS development build'de zaten var); JS değişiklikleri Metro üzerinden mevcut APK ile çalışır, yeniden EAS build gerekmez.
- İşçi zamanlaması: yerel CLI + Task Scheduler hazır; production `.github/workflows/production-workers.yml` (5 dk cron) `MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`, `MINDLOOM_SUPABASE_PUBLISHABLE_KEY` değişkenleri ve `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_AI_API_KEY` secret'ları ile aktif; manuel koşular `50128008200`, `50142783892` ve medya smoke koşusu `50143975052` PASSED. `EXPO_ACCESS_TOKEN` opsiyonel olarak boş bırakıldı. 2026-12-20 ölçümü: GitHub Actions `schedule` koşuları ~2.5–6 saat arayla geliyor (5 dk kadans değil); kullanıcı kararı **harici zamanlayıcı ile 5 dk hedef** (P0-2). Repo tarafı PR #186 `f18663d` ile tamamlandı: `workflow_dispatch` + `repository_dispatch` (`worker-tick`) tetiklemeleri, başarısızlıkta `Production worker failure` issue otomasyonu ve `docs/11` §6.1 cron-job.org/PAT runbook'u. Canlı 5 dk kadans cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success ile doğrulandı (15 dk'da 4 koşu ≥3, PASSED); `schedule` yedeği ~2.5–6 saat kadansla çalışmaya devam eder.
- Production Supabase Cloud projesi **FREE plan**: `LAST BACKUP: No backups`; otomatik günlük yedek/PITR yok ve hareketsizlikte duraklatma riski var. Kullanıcı 2026-12-17'de bu riski yazılı kabul etti (`ACCEPTED_RISK`); P0-5 ile 2026-12-22'de uzak `backup:db` + `verify:backup` + scratch restore başarılı çalıştırıldı (haftalık çevrimdışı kopya operasyonu manuel sürdürülür; otomatik yedek/PITR riski devam eder). Vercel production deploy canlı ve health 200; Supabase Cloud auth URL ayarı kullanıcı tarafından yapıldı; medya kuyruğu GitHub Actions `ubuntu-latest` runner'da apt `ffmpeg` + LibreOffice ile çalışır (PR #176, smoke PASSED); kalan manuel kısıt yalnızca `EXPO_ACCESS_TOKEN` (opsiyonel).
- FR-MED-03 sesli okuma tarayıcı/OS seslerine bağlı; sunucu tarafı ses dosyası ve işitsel otomatik test yok.
- FR-MED-06: `TMDB_API_KEY` yok → TMDB canlı film/dizi kartları `NOT_RUN`; kullanıcı 2026-12-22'de OpenLibrary/stub davranışını kabul etti (auto modda stub). Google Books canlı çağrısı bu ortamda 429, OpenLibrary yedeği canlı doğrulandı. Bazı OpenLibrary çalışmalarında açıklama/puan boş olabilir.
- FR-AI-03 pazar araştırması: `MARKET_RESEARCH_PROVIDER=auto` + yerel `TAVILY_API_KEY` ve `GOOGLE_PLACES_API_KEY` ile canlı `tavily` + `google_places` + `gemini-3.5-flash-lite` araştırması 2026-12-22'de PASSED (`location_market_research`, 4303/1530 token, $0.001042, 5 kaynak/5 rakip). Production Vercel ortamında bu anahtarlar doğrulanmadı; anahtar yoksa `auto` stub demo verisine düşer.
- P1-3 gözlemlenebilirlik: `apps/web/src/instrumentation.ts` `onRequestError` + `observability.ts` redakte JSON log / opsiyonel `SENTRY_DSN`; `production-workers.yml` 24h `ai_analyses` maliyet/başarısızlık alarmı `scripts/cost-alarm.mjs --github-alert` ile dedupe `Production AI alarm` issue açar; eşikler `AI_COST_ALERT_DAILY_USD`/`AI_FAILURE_RATE_ALERT_PERCENT`/`AI_ALARM_MIN_SAMPLES`. Sentry DSN yoksa dış Sentry gönderimi `NOT_RUN`, JSON log fallback aktif.
- P1-4 özel SMTP: Supabase Cloud Authentication → SMTP Settings altında Gmail/Google Workspace SMTP (`smtp.gmail.com:587`, 16 karakterli Google uygulama şifresi) etkin; gönderici adı `MindLoom`. Parola yalnızca Supabase Dashboard'da; `.env.local`/Vercel/GitHub'a eklenmez. Auth logları config reload + `/otp` 200 + `/verify`→`/token` magiclink girişi gösterdi; kullanıcı e-postayı aldı. Gmail günlük limiti vardır; ölçekte kendi alan adıyla Resend/Brevo/SES değerlendirilir.
- Uzak push: Firebase `mindloomzihin` + `com.mindloomzihinos.app` paketi, `google-services.json`, EAS FCM V1 servis hesabı anahtarı ve development build tamam; cihazda teslim doğrulandı. Production cron workflow'u (`production-workers.yml`) reminder adımını içerir ve tanımlı repo değişken/secret'larıyla yeşil çalışır (`50128008200`).
- FCM servis hesabı anahtarı Google Workspace org policy (`iam.disableServiceAccountKeyCreation`) nedeniyle kişisel Google hesabındaki ayrı Firebase projesinde üretildi; anahtar yalnızca EAS credentials’ta, repoda değil.
- Gemini/Connected Apps erişimi yok; M05 uçtan uca testi blokeli.
- iPhone/Apple Developer hesabı yok; M06 Siri fiziksel cihaz testi ve FR-CAP-06 iOS widget cihaz kabulü (`BLOCKED_DEVICE_REQUIRED`) blokeli. iOS SwiftUI widget layout registry JS çıkarımı PASSED; iOS native build/test `NOT_RUN`.
- Expo Go özel şemayı açamaz; yerel Supabase redirect listesinde `exp://**` bulunmalı.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- pnpm 12.26.0 (`corepack prepare pnpm@12.26.0 --activate` veya global npm).
- Docker Desktop (yerel Supabase için) ve Android platform-tools (`adb`).
- `pnpm install --frozen-lockfile`.
- `pnpm supabase:start` çıktısındaki URL/anahtarlarla **uygulama bazlı** env dosyaları:
  - `apps/web/.env.local` → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `apps/mobile/.env.local` → `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- Yerel Supabase redirect listesinde `http://localhost:3000/**`, `mindloom://**` ve `exp://**` bulunmalı.
- Canlı YZ/medya/Telegram testleri için `apps/web/.env.local` içine ayrıca `GOOGLE_AI_API_KEY`, `AI_PROVIDER`, `MEDIA_PROVIDER`, `EMBEDDING_PROVIDER`, `AI_WORKER_SECRET`, `CHANNEL_LINK_SECRET` ve gerekiyorsa `TELEGRAM_BOT_TOKEN` eklenir; hiçbiri repoya commit edilmez. Pazar araştırması canlı araçları için `MARKET_RESEARCH_PROVIDER=auto`, `TAVILY_API_KEY`, `GOOGLE_PLACES_API_KEY` (production'da Vercel env) eklenir. Yalnızca yedekleme için `SUPABASE_DB_URL` (Session pooler, `sslmode=require`) git dışı yerel/env ortamında tutulur; web uygulaması ve Vercel'e eklenmez. Gizli Kasa web kilidi için `VAULT_UNLOCK_SECRET` zorunludur (rastgele 32 bayt; service role key kullanılmaz; boşsa `/vault` `CONFIG_MISSING` gösterir). Katalog kartları için `MEDIA_CATALOG_PROVIDER`, `TMDB_API_KEY` ve `GOOGLE_BOOKS_API_KEY` opsiyoneldir (boşsa stub/OpenLibrary). Video transkripti için `FFMPEG_PATH` opsiyoneldir (boşsa `PATH`/yaygın yollar otomatik algılanır; ayrıntı `docs/09` §4.2).
- Telefon testi için: `adb reverse tcp:54321 tcp:54321`, `tcp:54324`, `tcp:8081`; Expo Go 58.x kurulu olmalı.
- **Share Sheet / native dev build** için ek araçlar (yalnızca native derleme yapacak makinede gerekir):
  - JDK 17 (`JAVA_HOME`), Android cmdline-tools.
  - `platforms;android-37.0`, `build-tools;37.0.0`, `ndk;27.1.12297006`, `cmake;3.22.1`.
  - CMake 3.22’nin ninja 1.10’u yerine **ninja 1.12+** (uzun yol desteği).
  - Depoyu kısa ASCII kökte klonla ve `pnpm install --frozen-lockfile --node-linker hoisted` kullan; adımlar `docs/09` §6’da.
- **EAS development build** alternatifi: yerel Android araç zinciri yoksa `npx eas-cli build -p android --profile development`; APK’yı `adb install -r` ile kur. `expo-document-picker` gibi native bağımlılık eklendiğinde dev build yeniden üretilmelidir.
- Cihazda `com.mindloomzihinos.app` EAS development build kurulu; APK depoya commit edilmez, diğer makinede EAS/yerel derleme ile yeniden üretilir.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.
- Ayrıntılı adımlar: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)

## 8. Devam talimatı

1. `git fetch --tags origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1` (cihaz varsa `-Device`)
5. `HANDOFF.md`, `AGENTS.md`, `README.md`, bu dosya ve docs/09 rehberini oku.
6. D1 (#117), D2 (#118), mobil düzeltme (#121) ve kabul kayıtları (#120/#122/#123) merge edildi; yeni iş için `main` üzerinden kısa ömürlü feature branch aç.
7. P0-1 production hardening (PR #184, `32a5d81`), P0-2 harici zamanlayıcı repo tarafı (PR #186, `f18663d`), P0-4 doküman senkronizasyonu (PR #188, `00b8822`), P0-5 uzak yedek/restore (PR #201, 2026-12-22), P1-1 güvenlik/sağlamlık paketi (PR #192–#196, kapanış PR #198), P1-2 canlı YZ/katalog kabul turları (PR #199–#200, 2026-12-22), P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203), P1-4 özel SMTP (2026-12-23), Sentry Next.js SDK + org slug (PR #208–#210, 2026-12-24) ve P1-5 kapsam kararı + native smoke (PR #211–#212, 2026-12-24) tamamlandı. P1-7 M-AI-1..5 native UI (Sokratik koç, belge sentezi, pazar araştırması, danışma kurulu, aksiyon planı) tamamlandı (PR #215/#217/#219/#221/#223); derin denetim A1 (SEC-1/PKG-01) xlsx güvenlik düzeltmesi PR #225 ile tamamlandı (597 Vitest + 61 node:test); P1-6 nicel NFR ölçümleri PR #227 ile tamamlandı (2026-12-27; `docs/13-nfr-olcum-raporu.md`; NFR-PERF-02 FAILED → AUD-PERF açık, NFR-COST-01 PASSED); derin denetim AUD-PKG-02 (SEC-2) üretimde stub fail-open kapatma PR #229 ile tamamlandı (2026-12-28; 602 Vitest + 69 node:test); derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu PR #231 ile tamamlandı (2026-12-28; 608 Vitest + 69 node:test); derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı PR #233 ile tamamlandı (2026-12-28; 614 Vitest + 69 node:test); derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı PR #235 ile tamamlandı (2026-12-28; 618 Vitest + 69 node:test); derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü PR #237 ile tamamlandı (2026-12-28; 633 Vitest + 69 node:test); derin denetim AUD-PKG-07 (UI-1) mobil editör state desync PR #240 ile tamamlandı (2026-12-28; 639 Vitest + 69 node:test); derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi PR #242 ile tamamlandı (2026-12-28; 660 Vitest + 69 node:test); derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği PR #244 ile tamamlandı (2026-12-28; 667 Vitest + 69 node:test; 314 pgTAP / 26 dosya); derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı PR #246 ile tamamlandı (2026-12-28; 675 Vitest + 69 node:test; streaming dashboard, lazy chunk split, export streaming/rate limit); derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik PR #249 ile tamamlandı (2026-12-28; 686 Vitest + 69 node:test); derin denetim AUD-PKG-12 (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8) web sertleştirme ve UX ince ayar PR #251 ile tamamlandı (2026-12-28; 692 Vitest + 69 node:test); derin denetim AUD-PKG-13 (RES-5 + RES-8 + PERF-3 + PERF-5 + PERF-6 + RES-9) medya dayanıklılığı ve fan-out PR #256 ile tamamlandı (2026-12-28; 719 Vitest + 69 node:test); derin denetim AUD-PKG-14 (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7) tip güvenliği ve mimari parçalama PR #264 ile tamamlandı (2026-12-29; 725 Vitest + 69 node:test); Sentry canlı doğrulama + org hizalama + `extra` scrub PR #269 ile tamamlandı (2026-12-29; MINDLOOM-1/MINDLOOM-2 redaksiyon PASSED); derin denetim AUD-PKG-15 (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7) navigasyon ve UX tutarlılığı PR #272 ile tamamlandı (2026-12-29; 731 Vitest + 69 node:test); sıradaki dilim AUD-PKG-16 (SEC-7 + SEC-8 + SEC-9 + SEC-10 + SEC-13 + SEC-14 + SEC-15) API ve platform güvenlik sertleştirmesi.
8. M05 için Android 16+ cihaz ve Gemini erişim durumunu kontrol et; yoksa blokajı raporla.
9. Oturum sonunda `HANDOFF.md` kapanış akışını uygula, `scripts/verify-handoff.ps1` çalıştır, bu dosyayı güncelle. `scripts/handoff-close.ps1` güvenlik ağı tarafından engellenirse kapıları tek tek çalıştır ve `NOT_RUN` olarak kaydet.

## 9. Makine devri ve kapama notu (2026-12-15)

Son devir kaydı güncellendi. Açma/kapama [`HANDOFF.md`](./HANDOFF.md) ve otomasyon betikleriyle yapılır.

- Kapanış (2026-12-15): `handoff-close.ps1` kapıları çalıştırıldı ve Supabase `--no-backup` ile durduruldu; Metro, web dev, `adb` ters portları ve arka plan süreçleri kapatıldı. Cihazdaki EAS development build (`com.mindloomzihinos.app`) SM-A276B üzerinde FAZ 1/2 detay, Sokratik koç, canlı doküman sentezi ve medya ekleri ekranlarıyla test edildi; cihaz bağlantısı kesilebilir.

- `main` son doğrulanmış kod commit: `80f084f` (PR #162, F5f video yükleme + transkript); F5h kodu `98ccab9` (PR #160) ve closeout `0399078` (PR #161); FR-CAP-06 cihaz düzeltmeleri `d2349e4` (PR #158); FR-CAP-06 `56539f5`; FR-REM-03 `8384f8c`; FR-MED-06 `12a986e`; FR-SEC-02 `b0e76fe`; LibreOffice `.doc`/`.xls` `b649a49`; FAZ 4a/4b `69cfdfe`; FAZ 3e `2f869ae`; FAZ 3d `e57d8dc`; FAZ 3c `b3fe392`; medya görüntüleme `b8f3bd4`; FAZ 3b `0a4f99f`; FAZ 3a `0fd73a9`; FAZ 2 `87c614a`; FAZ 1 `bf2c64e`; dev auto-login `8aeda97`; `main` son commit bu state PR’ının merge commit’i.
- `handoff/final-2026-12-14` → `ab6095b`; `handoff/public-ci-closeout` → `a951bad`; `handoff/public-ci-final-state` → `71a878c`; `handoff/faz1-mobile-idea-detail` → `bf2c64e`; `handoff/dev-auto-login` → `8aeda97`; `handoff/faz2-timeline-revisions` → `87c614a`; `handoff/faz3a-socratic-coach` → `0fd73a9`; `handoff/faz3b-living-document-synthesis` → `0a4f99f`; `handoff/idea-detail-media-viewer` → `b8f3bd4`; `handoff/faz3c-market-research` → `b3fe392`; `handoff/faz3d-advisory-board` → `e57d8dc`; `handoff/faz3e-action-plan` → `2f869ae`; `handoff/faz4a-production-readiness` → `69cfdfe`; `handoff/libreoffice-legacy-documents` → `b649a49`; `handoff/fr-sec-02-vault-lock` → `b0e76fe`; `handoff/fr-med-06-media-catalog` → `12a986e`; `handoff/fr-rem-03-mood-assistant` → `8384f8c`; `handoff/fr-cap-06-home-widget` → `56539f5`; `handoff/fr-cap-06-device-fixes` → `d2349e4`; `handoff/f5h-housekeeping` → `98ccab9`.
- D1 (#117), D2 (#118), mobil düzeltme (#121) ve kabul kayıtları (#120/#122/#123) merge edildi; history rewrite sonrası hash’ler değişti.
- Repo public; `filter-repo` ile yazar adı/e-posta, Telegram kullanıcı adı ve kısmi push token tüm geçmişten temizlendi. Eski Actions run/artifact/cache kayıtları silindi; eski GitHub PR sayfaları/cache kopyaları tamamen silinemez.
- `main` CI (F5f PR #162): `ci-quality`, `ci-web`, `ci-mobile`, `ci-db` **PASSED** (4/4). Toplam **549 Vitest + 44 node:test**, pgTAP **256 assertion** (22 dosya) + schema smoke.
- F5f video yükleme + transkript (PR #162, `80f084f`, `handoff/f5f-video-transcription`): `video-captures` bucket (50 MB, MP4/WebM/MOV/M4V) + `video_capture` timeline + storage politikaları; web `/api/videos` + `VideoUpload`, mobil `Video` seçici/kuyruk/sync, `video-transcription.ts` ffmpeg 16 kHz mono AAC çıkarma + `media-processing-worker` STT/ledger; web ve SM-A276B cihaz e2e PASSED, gerçek `ffmpeg 9.1` çıkarımı PASSED, canlı Gemini video STT smoke PASSED (PR #165), pgTAP 256 assertion / 22 dosya, **549 Vitest + 44 node:test**, CI 4/4.
- F5h ev süpürgesi (PR #160, `98ccab9`): README durum/bilinen sınırlar/teknoloji yığını güncellendi; `@mindloom/db` test yer tutucusu 5 Vitest testiyle değiştirildi (migration tablo çapraz kontrolü + tip sözleşmeleri); CI 4/4 yeşil.
- FR-CAP-06 cihaz düzeltmeleri (PR #158, `d2349e4`): çift widget niyeti/`Medya eklenemedi.` hatası, ses modunda klavye kapanması, eski geri bildirim ve development build Share Sheet köprüsü düzeltildi; EAS development APK'sı SM-A276B'de doğrulandı (widget ses/metin + tekrar dokunuş, Share Sheet, push `registered`, hatırlatıcı `scheduled 1`).
- FR-CAP-06 ana ekran widget'ı (PR #156, `56539f5`): Android `MindLoomCaptureWidget` (4x2, Sesli Not / Hızlı Metin), `mindloom://capture?mode=voice|text` deep link'i + `CaptureScreen` otomatik kayıt/metin odağı; 4 birim test; Android cihaz e2e PASSED, iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.
- FR-REM-03 boş zaman / mod asistanı (PR #154, `8384f8c`): ana sayfa paneli, 10/30/45+ dk ve modlar + Akşam Film Modu, `v_free_time_candidates` filtresi, 3 gerekçeli öneri; 5 birim test + 5 pgTAP; web e2e PASSED, cihaz e2e `NOT_RUN` (panel web'de).
- FR-MED-06 medya katalog kartları (PR #152, `12a986e`): `media_items.summary` + katalog arama indeksi (`media_catalog_test.sql`: 5 assertion), `MEDIA_CATALOG_PROVIDER=auto|stub|live`, TMDB detay + Google Books→OpenLibrary kitap arama, medya odası arama/kart ekleme ve kalıcı kütüphane kartları. Stub e2e (film+kitap) ve canlı OpenLibrary e2e (Google Books 429 → Victor Hugo kartı) PASSED; TMDB canlı çağrı `NOT_RUN` (`TMDB_API_KEY` yok).
- FR-SEC-02 biyometrik retest (2026-12-15): kullanıcı cihaza parmak izi ekledikten sonra Expo Go'da `Parmak izinizi tarayın.` prompt'u açıldı, fingerprint accept 1→2 ve Vault biyometrik olarak açıldı (`PASSED`).
- FR-SEC-02 Gizli Kasa (PR #150, `b0e76fe`): `profiles` PIN hash/deneme kolonları istemciye kapalı bcrypt RPC'ler (5 denemede 5 dk kilit), `is_vault` AI opt-out trigger'ı, web `/vault` PIN + imzalı HttpOnly çerez (15 dk) + kilitli fikir/sürüm/merge/okuyucu ekranları + liste/arama/serendipity/medya-okuyucu gizleme + export koruması, mobil `/vault` biyometrik/PIN + arka plan kilidi. Web e2e ve SM-A276B cihaz PIN e2e PASSED; cihazda kayıtlı biyometrik olmadığı için gerçek sensör prompt'u `NOT_RUN`, yeni EAS development build `expo-local-authentication` içerir.
- LibreOffice `.doc`/`.xls` (PR #148, `b649a49`): resmi LibreOffice 26.8.3 Windows MSI SHA-256 doğrulandı, yönetici yetkisi olmadan kullanıcı kapsamına çıkarıldı; otomatik algılama + izole profil + gerçek fixture testi; web → media worker e2e (2 belge, `claimed=2, completed=2`, `extracted_text` 36/54 karakter, `document_extraction` `legacy_doc`/`legacy_xls`) PASSED. Production runtime'da LibreOffice gereksinimi `docs/11`'de belgelendi.
- FAZ 4a/4b (PR #146, `69cfdfe`): production readiness dilimi — `backup:db`/`verify:backup` + restore tatbikatı, `verify:production` (11/11; CI quality + handoff-close kapısı), `/api/health`, güvenlik başlıkları, `production-workers` cron workflow'u ve `docs/11` runbook'u. Bulut adımları (`supabase db push`, Cloud yedek/PITR, Vercel deploy, Actions ilk tetikleme) `BLOCKED_CREDENTIALS_REQUIRED` / `NOT_RUN`.
- Yeni CI: `ci-quality` (Markdown, SQL policy, whitespace, gitleaks), `ci-web` (path filtreli), `ci-mobile` (path filtreli), `ci-db` (yalnızca Supabase/DB değişiminde pgTAP).
- Güvenlik: secret scanning + push protection açık; vulnerability alerts açık; dış fork PR’ları için onay politikası `all_external_contributors`; Dependabot otomatik PR’ları kapalı.
- Bu oturumda D1 (PDF/DOCX/XLSX + Telegram + mobil kuyruk) ve D2 (web yükleme + taranmış PDF OCR) tamamlandı.
- D2 kabulü: oturumlu tarayıcıdan PDF yükleme (`/api/documents` 200 → `Belge` → `extracted_text`) ve görsel-only PDF’nin gerçek Gemini OCR’ı (`Kafe butcesi 120 TL`, `document_ocr`) geçti.
- D1 mobil kabulü: SM-A276B / Expo Go 58’de PDF seçildi → `Belge · Eşitlendi` → worker `extracted_text="Mobil belge kabul testi"`; `copyToCacheDirectory:false` + legacy `copyAsync` düzeltmesi PR #121.
- Development build kabulü: EAS development rebuild (`expo-document-picker` dahil) kuruldu; PDF → `Belge · Eşitlendi` → `extracted_text="Dev build belge testi"` PASSED.
- Yol haritası: [`docs/10-master-yol-haritasi.md`](./docs/10-master-yol-haritasi.md); FR-SEC-02 Vault, LibreOffice `.doc`/`.xls`, F5a FR-MED-06, F5b FR-REM-03, F5d FR-CAP-06, F5f video yükleme + transkript ve F5h ev süpürgesi tamamlandı; sıradaki bağımsız dilim F5e WhatsApp (hesap açılınca); FAZ 4 bulut deploy'u erişim bekliyor.
- F5f video yükleme + transkript (PR #162, `80f084f`, `handoff/f5f-video-transcription`): `ffmpeg 9.1` kullanıcı kapsamına kuruldu (`%LOCALAPPDATA%\Programs\ffmpeg\bin\ffmpeg.exe`, otomatik algılama); web `/api/videos` + fikir detayı `VideoUpload` tarayıcı e2e; SM-A276B EAS development build + Metro cihaz e2e (video seç/kaydet/eşitle, worker transkripti); yerel Supabase reset + 22 dosya pgTAP 256 assertion + schema smoke; **549 Vitest + 44 node:test**; CI 4/4 PASSED; Metro/web dev/Supabase kapatıldı, `adb reverse` temizlendi, cihazdaki test videosu silindi.
- F5f kapanış protokolü (2026-12-16): tam kapı seti ve `verify-handoff.ps1` `scripts/handoff-close.ps1` ile PASSED; Supabase `--no-backup` durduruldu; Metro/web/`adb reverse` kapalı; açık PR/Issue yok; `main` temiz ve `origin/main` ile eşit.
- F5f canlı Gemini video STT smoke (2026-12-16, PR #165): `MEDIA_PROVIDER=google` ile 12 sn Zira TTS konuşma videosu fikir detayında `Video yükle` → `/api/videos` → `/api/media/worker` → `gemini-3.5-flash-lite` → `transcript_text` + `media_transcription` (`source_mime_type=video/mp4`, `video_byte_length=47630`, `audio_mime_type=audio/mp4`) PASSED; sayfa yenilemede `TRANSKRİPT` görüldü. FAZ 1/2 cihaz kabulü `NOT_RUN` (`adb devices` boş). Web dev durduruldu, Supabase `--no-backup` durduruldu, geçici `apps/web/public/speech-video.mp4` silindi, tarayıcı sekmesi kapatıldı.
- Production Supabase Cloud şema yakalama (2026-12-17): Supabase MCP ile 14 eksik migration uygulandı (`byok_credentials` … `video_captures`); otomatik UTC sürümleri yerel dosya sürümlerine güncellendi (`20261216000100` en son, toplam 35 satır). Doğrulama: 6 private bucket doğru boyut/MIME, eksik RLS/security_invoker 0, 87 politika, private fonksiyonlarda `search_path=''`, veri tabloları 0 satır. Repo değişikliği yapılmadı; bu kayıt PR #166 ile `93ab6e4` olarak `main`e alındı (`handoff/production-schema-catchup` etiketi), kapanış PR #167 ile `1a95141` (`handoff/production-schema-closeout` etiketi). Kullanıcı 2026-12-17'de Free plan/otomatik yedek/PITR olmadan devam riskini yazılı kabul etti (`ACCEPTED_RISK`; uzak `backup:db`/restore `NOT_RUN`). Kalan bloker: Vercel CLI oturumsuz, GitHub repo variable/secret'ları tanımlanmadı, production worker için ffmpeg'li runtime gerekli. Yerel web/Metro/Supabase kapalı, `adb reverse` boş, zamanlanmış görev `Disabled`.
- FAZ 4 production deploy kaydı PR #174 ile `6a0ae1f` olarak `main`e alındı (`handoff/faz4-production-deploy` etiketi); kod HEAD `1cee3e7` (PR #173).
- FAZ 4 canlı production deploy ve smoke (2026-12-17, PR #169–#173, kod HEAD `1cee3e7`): Supabase Cloud'a `20261217000100_production_table_grants.sql` uygulandı (36 migration satırı; `service_role` DML, yeni `authenticated` tablo yetkileri, `health_ping()`); Vercel project `mindloom` production `https://mindloom-sable.vercel.app` health 200 + güvenlik başlıkları; env'ler Supabase integration + Google AI/medya/embedding + `AI_WORKER_SECRET` + `VAULT_UNLOCK_SECRET`; GitHub repo vars/secrets tanımlandı, `production-workers.yml` koşusu `50128008200` PASSED. Medya worker serverless PDF/DOMMatrix düzeltmeleri: `@napi-rs/canvas@0.1.80`, `pdfjs-dist@5.4.296` doğrudan bağımlılık + statik preload, `outputFileTracingIncludes`, `pdf_parse_failed` logu. Production smoke (geçici kullanıcı): Ctrl+K yakalama → live Gemini `tier1_enrichment` + `semantic_embedding`; `/api/documents` → `/api/media/worker` PDF `document_extraction` completed; fikir detayında AI başlık/belge/metin; smoke verileri, storage nesneleri ve kullanıcı silindi (DB 0 satır). Supabase Auth anonymous kapalı; kullanıcı Dashboard'da Site URL/redirect URL ayarladı. Vercel serverless'ta ffmpeg/LibreOffice yok (video `.doc/.xls` dönüşümü `FFMPEG_MISSING`/`CONVERTER_MISSING`; container/VM gerekir), özel SMTP ve uzak `backup:db` `NOT_RUN`. Yerel Supabase `--no-backup` durduruldu, tarayıcı smoke sekmesi kapatıldı, geçici secret dosyaları silindi; uzak docs/fix branch'leri silme güvenlik korumasına takıldığı için GitHub'da kaldı.
- Server medya runtime (2026-12-17, PR #176, kod `c77226c`): `.github/workflows/production-workers.yml` medya kuyruğunu GitHub Actions `ubuntu-latest` runner üzerinde `ffmpeg 8.0.1` + `LibreOffice 26.2.7.3` (apt) kurarak `pnpm --filter @mindloom/web exec tsx src/scripts/media-worker-once.ts` ile işler; AI/embedding kuyrukları Vercel uçlarında kalır. Klavuz CLI `media-worker-cli.ts` + 3 Vitest (toplam **552 Vitest + 44 node:test**), Linux LibreOffice yolları (`/usr/bin/soffice`, `/usr/bin/libreoffice`, `/usr/lib/libreoffice/program/soffice`) ve readiness marker'ları güncellendi. GitHub repo değişkeni `MINDLOOM_SUPABASE_PUBLISHABLE_KEY`, secret'ı `GOOGLE_AI_API_KEY` eklendi. Production workflow koşuları `50142783892` ve `50143975052` PASSED; smoke (geçici kullanıcı, sonra silindi): `legacy-sample.doc` (9216 B → `extracted_text` 36 karakter), `legacy-sample.xls` (5632 B → 54 karakter), `server-ffmpeg-smoke.mp4` (33844 B → `transcript_text` + `media_transcription` `gemini-3.5-flash-lite`); runner medya sonucu `claimed=3, completed=3, failed=0`; tier1 enrichment + embedding de tamamlandı; storage nesneleri/workspace/auth user silindi, DB 0 satır. Kalan manuel kısıtlar: özel SMTP, `SUPABASE_DB_URL` ile uzak `backup:db`/restore, `EXPO_ACCESS_TOKEN` (opsiyonel). Dokümantasyon kaydı PR #177 ile `59ec7ee` olarak `main`e alındı (`handoff/server-media-runtime` etiketi).
- v0.2.0 sürüm ve devir kapanışı (2026-12-17): tüm workspace paketleri + `apps/mobile/app.json` `0.2.0`; README/docs/09/docs/10/docs/11/PROJECT_STATE ve `docs/09` handoff rehberi production canlı + server media runtime + sürüm 0.2.0 durumuna güncellendi. Server media runtime PR #177 kaydı ve kapanışı (`59ec7ee`, `3cc7f20`, `handoff/server-media-runtime` / `handoff/server-media-runtime-closeout`) teyit edildi. Kalan manuel işler: özel SMTP, `SUPABASE_DB_URL` ile uzak `backup:db`/restore, opsiyonel `EXPO_ACCESS_TOKEN`.
- FAZ 1/2 cihaz kabulü (2026-12-20, SM-A276B Android 17): F1a detay, F1b başlık/doküman düzenleme (v2 + web yansıması), F2 OCR timeline revizyonu (orijinal korunur + `timeline_entry_revisions` + kalıcılık), F1c `Kuyruktan kaldır` (yalnız yerel kuyruk) ve `Fikri sil` onaylı silme PASSED. 3-button navigation bar altında kalan `Fikri sil` butonu için `apps/mobile/app/ideas/[id].tsx` `paddingBottom: 160` düzeltmesi eklendi; tüm cihaz smoke verileri silindi (DB 0 satır), yerel web/Metro/Supabase kapatıldı.
- Kapatma: Metro ve web dev durduruldu; `adb` sunucusu kapatıldı ve ters port yönlendirmeleri temizlendi; "MindLoom Workers" görevi `Disabled` yapıldı; yerel Supabase `handoff-close.ps1` ile `--no-backup` durduruldu.
- FAZ 1/2 cihaz kabulü kapanışı (2026-12-20): PR #182 `b579cee` ile mobile safe-area düzeltmesi main'e alındı; `handoff/faz1-2-device-acceptance` etiketi `b579cee` üzerinde; production `/api/health` 200; Supabase/web/Metro durduruldu, portlar boş, tarayıcı sekmeleri kapalı. Kalan manuel işler: özel SMTP, `SUPABASE_DB_URL` ile uzak `backup:db`/restore, opsiyonel `EXPO_ACCESS_TOKEN`; F5e WhatsApp, fiziksel iPhone/Siri ve Gemini Connected Apps erişim bekliyor.
- Uygulama simgesi (2026-12-20): kullanıcının Zihinos neon beyin simgesi mobil (`apps/mobile/assets/icon.png`, `adaptive-icon.png`) ve web (`apps/web/public/*`, `manifest.webmanifest`, `layout.tsx`) varlıklarına eklendi; `expo config` doğrulandı, lint/typecheck/build/test PASSED; release `v0.2.0` etiketi `20ca58a`, Zihinos simgesi PR #180 merge `139665c` ve `handoff/release-0.2.0` etiketi `139665c` üzerinde.
- P0-1 production hardening (2026-12-20, PR #184, `32a5d81`, `handoff/p0-1-production-hardening`): altı canlı P0 düzeltmesi — medya URL XSS guard + `media_items_source_url_scheme` constraint/pgTAP; `/api/export` sayfalama + `EXPORT_QUERY_FAILED`; TR `{progress}` placeholder; Telegram `normalizeLinkCode`; BYOK typed hata + i18n form mesajları; mobil console temizliği. CI 4/4 PASSED; `pnpm lint`, `typecheck`, `test` (560 Vitest + 45 node:test), `build`, mobil `export:android`, `verify_sql_policy.mjs`, yerel Supabase reset + pgTAP (270 assertion / 24 dosya) + schema smoke PASSED. Production migration `20261220201250_media_source_url_scheme` Supabase MCP ile uygulandı (`schema_migrations` 37 satır, constraint doğrulandı); canlı health 200 `status=ok`. Kapanışta yerel Supabase `--no-backup` durduruldu, `adb reverse` temizlendi, portlar boş, geçici dosyalar silindi; `scripts/handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED. Kalan manuel işler: P0-2 harici zamanlayıcı, P0-4 doküman senkronizasyonu, özel SMTP, `SUPABASE_DB_URL` ile uzak `backup:db`/restore, opsiyonel `EXPO_ACCESS_TOKEN`.
- P0-2 harici zamanlayıcı repo tarafı (2026-12-21, PR #186, `f18663d`, `handoff/p0-2-external-scheduler`): `production-workers.yml` `schedule` + `workflow_dispatch` + `repository_dispatch` (`worker-tick`); başarısızlıkta tekilleştirilmiş GitHub issue (`issues: write`); readiness testi 17 marker; `docs/11` §6.1 cron-job.org + fine-grained PAT, §7 alarm, §8 go-live, §10.5 kayıt. Doğrulama: `node --test scripts/production-readiness-lib.test.mjs` 8/8, `pnpm verify:production` 11/11, `pnpm lint/typecheck/test` (560 Vitest + 45 node:test), `pnpm build`, `markdownlint`, CI Quality/Vercel PASSED; post-merge `workflow_dispatch` koşusu `50679566631` PASSED (`gh workflow run production-workers.yml --ref main`). Canlı 5 dk harici kadans cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success (15 dk'da 4 koşu ≥3) ile PASSED. Kapanışta `scripts/handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED.
- P0-4 doküman senkronizasyonu (2026-12-21, PR #188, `00b8822`, `handoff/p0-4-roadmap-sync`): repo master yol haritası `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla yenilendi; köhnemiş 16 Aralık başlığı, `BURADAYIZ` ve §11/§13 kaldırıldı; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı; `docs/09` sıradaki iş satırı ve referansı güncellendi; `.opencode/skills/mindloom-roadmap/SKILL.md` dilim seçimini P0→P3 sırasına çevirdi; `PROJECT_STATE.md` test tabanı tek satırda. Doğrulama: markdownlint + git diff --check + lint/typecheck/test (560 Vitest + 45 node:test) + verify-handoff PASSED; DB migration yok.
- P0-4 kapanışı (2026-12-21): P0-4 docs PR #188 (`00b8822`) sonrası kapanış kapıları tek tek çalıştırıldı (lint/typecheck/test/build, mobil Android export, verify:sql, verify:production, markdownlint, verify-handoff) PASSED; `handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`; Supabase durduruldu, portlar ve `adb reverse` boş, canlı health 200; açık PR/Issue yok; `handoff/p0-4-closeout` etiketi merge commit etiketine eklendi.
- P0-2 canlı doğrulama (2026-12-21): cron-job.org 5 dk harici job + fine-grained PAT; 18:00:09–18:35:22 UTC arasında 8 ardışık `workflow_dispatch` koşusu success (`50864107760`, `50865122860`, `50866098241`, `50867078563`, `50868021675`, `50868926597`, `50869937703`, `50870818652`); 15 dk penceresinde 4 koşu (≥3) PASSED; `schedule` yedeği korunuyor. Web build uyarı temizliği (PR #190, `ee0f469`, `handoff/web-build-warnings`): `themeColor` viewport export, Turbopack dinamik fs ignore, Turbo build env listesi; web build 0 warning, CI Quality/Web/Mobile PASSED, Vercel production deploy success, health 200. `handoff/p0-2-live-verification` etiketi merge commit'ine eklendi.
- Cihaz: SM-A276B üzerinde Expo Go 58.0.6 ve **EAS development APK** (`777094e3-214c-44fd-adaa-6d197191a5fa`, `com.mindloomzihinos.app`, `expo-widgets` dahil) kurulu. Development build JS paketini Metro'dan alır; cihazda kullanmak için `handoff-open.ps1 -Device` veya `expo start --dev-client` + `adb reverse tcp:8081 tcp:8081` gerekir. Widget galeriye eklendi ve cihazda bırakıldı; cihaz bağlantısı güvenle kesilebilir.
- PR #124, #125 ve #126 merge edildi; etiketler `ab6095b`, `a951bad`, `71a878c` üzerinde. Açık PR/Issue yok.
- Kapanış protokolü (2026-12-22): P1-1d sonrası tüm kapılar tek tek çalıştırıldı — `pnpm lint`, `pnpm typecheck`, `pnpm test` (573 Vitest + 50 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (12/12), `markdownlint`, `git diff --check` PASSED; Supabase durduruldu, açık PR/Issue yok. `scripts/handoff-close.ps1` güvenlik ağı (`Remove-Item`) nedeniyle `NOT_RUN`; `verify-handoff.ps1` bu kapanış branch'inde PASSED.
- Yerel Supabase test verisi bu makinede kaldı; diğer bilgisayarda `pnpm supabase:reset` ile temiz başlanmalı.
- P1-2 canlı kabul turları (2026-12-22, PR #199, `8ad69a0`, `handoff/p1-2-live-acceptance`): yerel Supabase (geçici port eşlemesi geri yüklendi) + Next dev + Google Gemini/Tavily/Google Places ile FR-VER-04, FR-AI-04, FR-AI-05 ve FR-AI-03 PASSED; ayrıntı ve `NOT_RUN` gerekçeleri §4'te. Test sonrası Supabase durduruldu, Next dev kapatıldı, `supabase/config.toml` ve `next-env.d.ts` HEAD'den geri yüklendi; PR #199 CI Quality + Vercel Preview PASSED, health 200.
- P0-5 uzak yedek/restore (2026-12-22, PR #201): git dışı `SUPABASE_DB_URL` (Session pooler, `sslmode=require`) ile uzak `backup:db` → `20261222T192146Z-weekly` (`schema.sql` 234535 / `data.sql` 9000 / `roles.sql` 297 bayt + `manifest.json`); `verify:backup` SHA-256 PASSED; ayrı `postgres:17.12.0.006` Scratch container'da `schema→data→roles` exit 0; production ve Scratch 24 public tablo, 0 RLS/security_invoker açığı, 83 politika, kritik satır sayıları eşit. `config.toml major_version=17`, `data.sql --schema public`, `backups-prod/` gitignore, `backup-db-lib.test.mjs` 9/9 PASSED; geçici scratch container ve eski tam dump temizlendi.
- Kapanış protokolü (2026-12-22, P1-3 sonrası): `main` (`146b626`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (579 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; `handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED; açık PR/Issue yok; health 200.
- P1-3 gözlemlenebilirlik + maliyet alarmı (2026-12-22, PR #203): `apps/web/src/instrumentation.ts` `onRequestError` + `apps/web/src/lib/observability.ts` redakte JSON log ve opsiyonel Sentry uyumlu DSN transport; `scripts/cost-alarm.mjs` son 24h `ai_analyses` maliyet/başarısızlık oranı alarmı, dedupe `Production AI alarm` GitHub issue; `.env.example`/`docs/11`/`docs/09` eşik dokümantasyonu; `verify:production` 13/13; 579 Vitest + 61 node:test. Production `workflow_dispatch` koşusu `51157892651` `Check AI cost and failure thresholds` adımı success (`totalCalls=0, totalCostUsd=0`, thresholds 5/25/10, no alert issue); Vercel deploy success, health 200. Production worker failure issue mevcut.
- P1-4 özel SMTP (2026-12-23, PR #206): Supabase Cloud Authentication → SMTP Settings altında Gmail/Google Workspace custom SMTP (`smtp.gmail.com`, port 587, Google uygulama şifresi, sender `MindLoom`) etkinleştirildi; parola yalnızca Supabase Dashboard'da. Auth logs: config reload `20:01:06Z` (e-posta rate limiti 2/1h→30), `/otp` `20:01:42Z` 200, kullanıcı gelen mailin göndericisinin girdiği adres olduğunu doğruladı, `/verify` 303→`/token` 200 `magiclink` girişi; production health 200. `docs/11` §10.8, env matrisi, README/docs/09/docs/10/skill güncellendi; secret değerleri repoda/Vercel/GitHub'da yok.
- Sentry Next.js SDK entegrasyonu (2026-12-24, PR #208, `cd904d8`): kök wizard çıktısı `apps/web/src` yapısına taşındı; `@sentry/nextjs` 11.29.0 app bağımlılığı; `withSentryConfig`, server/edge/client config, `onRequestError` `Sentry.captureRequestError` + JSON log; PII `dataCollection` kapalı, `scrubSentryEvent` beforeSend, replay mask; CSP `SENTRY_INGEST_ORIGIN`; 582 Vitest + 61 node:test; `build` 0 uyarı; `verify:production` 13/13. CI Quality/Web/Supabase pgTAP/Mobile/Vercel Preview PASSED; production deploy success, health 200, `/login` CSP Sentry ingest origin + HTML Sentry PRESENT. `.env.sentry-build-plugin` güvenlik ağıyla okunamadı; Sentry dashboard canlı event `NOT_RUN`.
- Sentry org slug (2026-12-24, PR #210, `7fbbd36`): `SENTRY_ORG` `skymen` → `skymen-iu` (proje `mindloom`); build/health 200.
- P1-5 kapsam kararı + native smoke (2026-12-24, PR #211, `8a6979d`, `handoff/p1-5-device-scope`): web-only AI panelleri (FR-AI-02, FR-REM-03, sentez, pazar araştırması, danışma kurulu, aksiyon planı) için ayrı native mobil UI yok; web kabulü yeterli. SM-A276B Android 17 (`R5GLB04QKFP`) native smoke: `MindLoom Native Smoke` fikrinde `Sokratik soru`/`Hedef müşteri segmenti hangisi?` + cevabı ve `v1 Kullanıcı` + `v2 YZ sentezi Güncel` + `Sokratik koç cevabı ana dokümana işlendi.` görüntülendi; Metro/adb reverse/Supabase kapatıldı, config restore edildi. iOS/Siri Park'ta `BLOCKED_DEVICE_REQUIRED`.
- Kapanış protokolü (2026-12-23, P1-4 sonrası): `main` (`53c6855`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (579 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; `handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED; açık PR/Issue yok; health 200. Kapanışta eski durum ifadeleri README/docs/09/docs/10/docs/11/state'te tarandı ve güncellendi.
- Kapanış protokolü (2026-12-24, P1-7 planı sonrası): `main` (`7c78ad1`) üzerinde `pnpm lint`, `pnpm typecheck`, `pnpm test` (582 Vitest + 61 node:test), `pnpm build`, mobil `export:android`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check` PASSED; Supabase reset/test SQL değişmediği ve yerel Supabase durdurulduğu için `NOT_RUN`; `handoff-close.ps1` güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED; açık PR/Issue yok; health 200.
- `.env.local` dosyaları Git’te yok; diğer bilgisayarda `handoff-open.ps1` yeniden oluşturur. Telegram/Gemini/EAS/FCM/Tavily/Google Places anahtarları yalnızca bu makinenin yerel env/EAS kimliklerinde; repoya eklenmedi.

### Diğer bilgisayarda ilk komutlar

```powershell
git fetch --tags origin
git switch main
git pull --ff-only
pnpm install --frozen-lockfile
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Ardından `apps/web/.env.local` ve `apps/mobile/.env.local` dosyalarını `docs/09` bölüm 4’e göre oluştur.

Native dev build gerekiyorsa (Share Sheet): depoyu kısa ASCII bir kökte ayrıca klonla, `pnpm install --frozen-lockfile --node-linker hoisted` çalıştır ve `docs/09` §6’daki JDK/SDK/ninja adımlarını uygula. APK’yı alma; kendi makinenizde derleyip cihaza kurun.

- P1-7 mobil AI panelleri native UI planı (2026-12-24, `docs/12-mobil-ai-panelleri-native-ui-plani.md`): kullanıcı kapsam kaymasıyla beş AI paneli için native UI istendi; M-AI-1 Sokratik koç, M-AI-2 belge sentezi, M-AI-3 pazar araştırması, M-AI-4 danışma kurulu, M-AI-5 aksiyon planı; her dilim API + native UI + cihaz smoke + PR. P1-6 NFR ölçümleri P1-7 sonrasına ertelendi.
- P1-7 M-AI-1 Sokratik koç native UI (2026-12-26, PR #215): `socratic-service.ts` + Bearer `/api/mobile/ai/socratic/{start,answer}` + native `SocraticCoachPanel`; SM-A276B Android 17 cihaz smoke PASSED; 592 Vitest + 61 node:test.
- P1-7 M-AI-2 belge sentezi native UI (2026-12-26, PR #217): `synthesis-service.ts` + Bearer `/api/mobile/ai/synthesis/{preview,apply}` + native `DocumentSynthesisPanel`; SM-A276B Android 17 cihaz smoke PASSED; 592 Vitest + 61 node:test.
- P1-7 M-AI-3 pazar araştırması native UI (2026-12-26, PR #219): `market-research-service.ts` + Bearer `/api/mobile/ai/market-research` + native `MarketResearchPanel`; SM-A276B Android 17 cihaz smoke PASSED; 593 Vitest + 61 node:test.
- P1-7 M-AI-4 danışma kurulu native UI (2026-12-26, PR #221): `advisory-board-service.ts` + Bearer `/api/mobile/ai/advisory-board` ve `/advisory-board/pivot` + native `AdvisoryBoardPanel`; SM-A276B Android 17 cihaz smoke PASSED (4 persona, SWOT, 9 Lean Canvas, 3 risk/pivot; `pivot-605f88c9` dalı, `advisory_board_swot` ledger); 594 Vitest + 61 node:test.
- P1-7 M-AI-5 aksiyon planı native UI (2026-12-26, PR #223): `action-plan-service.ts` + Bearer `/api/mobile/ai/action-plan` ve `/action-plan/import` + native `ActionPlanPanel`; SM-A276B Android 17 cihaz smoke PASSED (13 `project_tasks`, aşama `project`, timeline `Aşama değişimi`, `action_plan_mvp` ledger); 595 Vitest + 61 node:test.
- Derin denetim A1 xlsx güvenlik düzeltmesi (2026-12-27, PR #225): `xlsx ^0.18.5` → SheetJS `0.20.3` tarball, zip-header guard, corrupt/oversize/`__proto__` testleri, SEC-15 log redaksiyonu, CI audit adımı; audit exit 0 (2 moderate minimatch), 597 Vitest + 61 node:test.
- P1-6 nicel NFR ölçümleri (2026-12-27, PR #227): `scripts/nfr-measure.mjs` + lib + 7 node:test + `docs/13-nfr-olcum-raporu.md`; text P95 2.05 ms, vector P95 247.06 ms (100k); NFR-PERF-02 FAILED (birleşik hybrid yok, AUD-PERF açık); NFR-COST-01 PASSED $0.000111; NFR-PERF-01/03 `NOT_RUN`; 597 Vitest + 68 node:test.
- Derin denetim AUD-PKG-02 (SEC-2) üretimde stub fail-open kapatma (2026-12-28, PR #229): `ai-provider.ts`, `media-provider.ts`, `market-research-tools.ts`, `media-catalog-tools.ts` production fail-closed; `ai-provider-resolve.ts` catch logları `reportServerError`; `production-readiness-lib.mjs` provider değer kontrolü; `.env.example` provider değerleri google; 602 Vitest + 69 node:test.
- Derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu (2026-12-28, PR #231): DB v4 `user_id`/`workspace_id`, kullanıcı filtreli queue/sync/hook, share-intent/ekran oturum kullanıcısı, signOut policy, legacy `orphaned` migration; 6 yeni mobile test, 608 Vitest + 69 node:test.
- Derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı (2026-12-28, PR #233): `saveSharedCaptureFlow`, hata katmanı (yeniden dene/vazgeç), hata durumunda reset yok, stable retry id, tr/en i18n; 6 yeni mobile test, 614 Vitest + 69 node:test.
- Derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı (2026-12-28, PR #235): migration transaction + `PRAGMA table_info` + `user_version`, `databasePromise` reject reset, `loadSessionOnce`/`useSession` error/retry + capture retry UI; 4 yeni mobile test, 618 Vitest + 69 node:test.
- Derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü (2026-12-28, PR #237): web error/global-error/loading + client-locale, server `unwrapSupabaseResult`/`ensureSupabaseSuccess` + `reportServerError` + throw, gerçek yoklukta `notFound()`, reminders UPDATE yerinde (PKG-10); proxy `lib/idea-route.ts` malformed fikir UUID yollarını streaming öncesi i18n 404 + CSP/güvenlik başlıklarıyla döndürür; mobil ErrorBoundary + BridgeErrorBoundary; tr/en i18n; 15 yeni web test, 633 Vitest + 69 node:test.
- Kapanış protokolü (2026-12-28, AUD-PKG-06 sonrası): `main` (`93b33e7`) üzerinde tüm kapılar (633 Vitest + 69 node:test, production readiness 13/13), kapanış branch'inde `verify-handoff.ps1` PASSED; açık PR/Issue yok, health 200.
- Derin denetim AUD-PKG-07 (UI-1) mobil editör state desync (2026-12-28, PR #240): `createLatestWinsGuard`/`shouldApplyLoadedDocument`/`mergeLoadedDocument`/`refreshTargetsForPanel`; load/refresh latest-wins, dirty/editing guard, scoped AI onChanged; 6 yeni mobile test, 639 Vitest + 69 node:test.
- Derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi (2026-12-28, PR #242): shared auth hata kodu→i18n eşlemesi, login/mobile-login/callback catch+retry, `void` `.catch`/mounted guard, `SyncResult` workspaceError/error alanları, full-jitter backoff + max 10 deneme + manuel retry, bilinmeyen hata sınıflandırması, `next_retry_at` planlı poll; 21 yeni test, 660 Vitest + 69 node:test.
- Derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği (2026-12-28, PR #244): person-scoped BYOK RLS + güvenli kolon grant'leri + workspace kapsamlı RPC'ler, export workspace filtresi, documents/videos `created_by` + `create_attachment_capture` transaction RPC, `applyIdeaEnrichment` `AI_BLOCKED` + locale duyarlı özet, default privileges authenticated DML kaldırıldı; 7 yeni web test, 314 pgTAP / 26 dosya, 667 Vitest + 69 node:test.
- Derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı (2026-12-28, PR #246): ana sayfa reminders UPDATE GET render'dan `markDueReminders` server action + `ReminderAutoSync`'e taşındı; `Promise.all` + `Suspense` streaming dashboard skeleton; `serendipity-data` bounded SQL filtreleri; AI panelleri + ArticleReader/TTS `next/dynamic` lazy chunk + `PanelSkeleton`; export `generateNodeStream` streaming + 3/10 dk rate limit + 200 MB ek sınırı; 8 yeni web test, 675 Vitest + 69 node:test, build chunk split doğrulandı; export ölçümü ve cihaz smoke `NOT_RUN`.
- Derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik (2026-12-28, PR #249): locale context/provider + `expo-localization`, hardcoded tr sözlük/tarih temizliği, fikir/vault `FlatList` sayfalama+arama, lazy/collapsible AI panelleri, a11y rolleri/liveRegion; 9 tr/en anahtar, 133 mobile test, 686 Vitest + 69 node:test.
- Derin denetim AUD-PKG-12 (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8) web sertleştirme ve UX ince ayar (2026-12-28, PR #251): CSP host allowlist, iframe sandbox/referrerPolicy + embed whitelist, capture shortcut/focus trap + abort/timeout, upload abort/cancel/timeout, reader rAF+memo, proxy claims/session gating, server-only admin; 6 yeni web test, 692 Vitest + 69 node:test.
- Kapanış protokolü (2026-12-28, AUD-PKG-12 sonrası): worker `server-only`/`tsx` uyumu PR #254 (`72eb42d`, `NODE_OPTIONS=--conditions=react-server`) ile düzeltildi, production worker run `52173095427` PASSED, Issue #253 kapandı; `main` (`72eb42d`) üzerinde tüm kapılar (692 Vitest + 69 node:test, production readiness 13/13), kapanış branch'inde `verify-handoff.ps1` PASSED; açık PR/Issue yok, health 200.
- Derin denetim AUD-PKG-13 (RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9) medya dayanıklılığı ve fan-out (2026-12-28, PR #256): mobil capture native streaming signed-URL upload + boyut ön kontrolü + 180 sn cancel timeout; web documents/videos raw stream upload + 60 sn timeout + gerçek bayt sayacı; sync/discard/clear/replace sonrası yerel medya silme + açılışta orphan sweep; share-intent hata temizliği; mobil/web signed URL batch (100) + sınırlı eşzamanlılık (4); mobil fikir detayı FlatList + RefreshControl, memo satır/ekler, player mount-on-play; 27 yeni Vitest, 719 Vitest + 69 node:test.
- Derin denetim AUD-PKG-14 (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7) tip güvenliği ve mimari parçalama (2026-12-29, PR #264): Database tipleri + typed SupabaseClient + cast 46→41, shared formatMoney/entryTypeLabel, ui-tokens CSS köprüsü, AI gateway/prompts/stub modül ayrımı, google.ts mojibake normalize; 725 Vitest + 69 node:test.
- Derin denetim AUD-PKG-15 (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7) navigasyon ve UX tutarlılığı (2026-12-29, PR #272): mobil AppHeader + replace navigasyon, ListSkeleton, capture severity/retry, web topbar wrap + tek sütun, segment loading skeleton, LiveStatus aria-live; 731 Vitest + 69 node:test; görsel taşma/CLS kontrolü `NOT_RUN`.
- Kapanış protokolü (2026-12-28, AUD-PKG-13 sonrası): PR #256 squash merge `6782f24`; `handoff/aud-pkg-13` etiketi bu commit üzerinde; CI Quality/Web/Mobile/Vercel Preview PASSED; `main` üzerinde tüm kapılar (719 Vitest + 69 node:test, production readiness 13/13) PASSED; `handoff/aud-pkg-13-closeout` etiketi kapanış PR'ı merge commit'ine eklenecek; Supabase durduruldu, açık PR/Issue yok, health 200.
- Kalite skill'leri + AUD-PKG-14 devir kaydı (2026-12-28, PR #258): 20 kalite skill'i proje düzeyinde `.opencode/skills/` altına eklendi; `docs/14-aud-pkg-14-devir-notu.md` diğer bilgisayar kontrol listesi + PKG-14 tablosu oluşturuldu; PKG-14 `BLOCKED_OTHER_MACHINE` (rapor diğer bilgisayarda), sıradaki açık dilim AUD-PERF.
- Kapanış protokolü (2026-12-28, PR #258 sonrası): PR #258 squash merge `ced572f`; `handoff/quality-skills-pkg14` etiketi bu commit üzerinde; CI Quality/Vercel/Vercel Preview PASSED (Web/Mobile path filtresiyle tetiklenmedi); `markdownlint`, `git diff --check` ve kapanış branch'inde `verify-handoff.ps1` PASSED; yerel Supabase durduruldu, açık PR/Issue yok, health 200.
### Sıradaki iş

1. Sıradaki dilim: **AUD-PKG-16 (SEC-7 + SEC-8 + SEC-9 + SEC-10 + SEC-13 + SEC-14 + SEC-15) API ve platform güvenlik sertleştirmesi** (`DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-16; explicit cookie options + Origin kontrolü, auth-önce body parse + boyut limiti, worker secret tüm ortamlarda zorunlu, mobil secure storage, proxy guard/redirect, URL render güvenliği, PDF log sınırı, CI audit). AUD-PKG-15 PR #272 ile kapandı (2026-12-29; 731 Vitest + 69 node:test); AUD-PERF (PKG-10/13) kuyrukta.
2. P1-4 özel SMTP tamamlandı (2026-12-23): Gmail/Google Workspace SMTP Supabase Dashboard'da etkin; `/otp`→magiclink girişi ve kullanıcı e-posta teslimi PASSED; `docs/11` §10.8.
3. P1-3 gözlemlenebilirlik + maliyet alarmı tamamlandı (PR #203, 2026-12-22): `onRequestError` + redakte JSON/opsiyonel Sentry DSN; `cost-alarm.mjs` maliyet/başarısızlık eşiği + `Production AI alarm` issue; Sentry DSN canlı gönderim `NOT_RUN` (JSON log fallback aktif).
4. P1-2 canlı YZ/katalog kabul turları tamamlandı (2026-12-22): canlı Gemini sentezi/danışma kurulu/MVP planı ve canlı Tavily + Google Places pazar araştırması PASSED; TMDB canlı ve işitsel kabul `NOT_RUN` (kullanıcı OpenLibrary/stub kabul etti).
5. P0-5 uzak yedek/restore tamamlandı (PR #201): Session pooler `SUPABASE_DB_URL` ile haftalık `backup:db` + `verify:backup` + Scratch restore PASSED; Free plan otomatik yedek/PITR riski kabul edilmiş durumda, haftalık çevrimdışı kopya operasyonu manuel sürdürülür.
6. Blokajlar: F5e WhatsApp hesabı, fiziksel iPhone/Siri (`BLOCKED_DEVICE_REQUIRED`), Gemini Connected Apps, production Vercel'de TMDB/Tavily/Google Places anahtarları (doğrulanmadı; TMDB için OpenLibrary/stub kabul edildi); Sentry DSN opsiyonel (`NOT_RUN`). Canlı site: `https://mindloom-sable.vercel.app`; ayrıntı `docs/11` §10.2–10.8.
