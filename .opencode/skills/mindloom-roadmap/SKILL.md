---
name: mindloom-roadmap
description: MindLoom (ZihinOS) deposunda her türlü geliştirme, planlama veya devir işinde kullanılır — sıradaki dilimi seçmek, P0→P3 öncelik sırasına sadık kalmak, doğrulama kapılarını uygulamak ve plan/state/skill durumunu güncellemek için. MindLoom, ZihinOS, fikir yakalama, roadmap, dilim, slice, handoff anahtar kelimelerinde yüklenmelidir.
---

# MindLoom Roadmap - Oturum Protokolü

Bu skill, MindLoom'un **tek doğruluk kaynağı yol haritasına** sadık geliştirmeyi garanti eder.

## 1. Doğruluk kaynağı zinciri (bu sırayla oku)

1. **Master yol haritası:** `docs/10-master-yol-haritasi.md` (21 Aralık 2026 güncellemesi; P0–P3 öncelikli plan).
2. `AGENTS.md` - değiştirilemez mimari/güvenlik çerçevesi.
3. `PROJECT_STATE.md` - canlı devir: aktif milestone, branch, PR, doğrulama tablosu, test tabanı (tek kaynak).
4. `HANDOFF.md` + `scripts/handoff-open.ps1` / `handoff-close.ps1` / `verify-handoff.ps1` - açılış/kapanış prosedürü.

Çelişki görürsen (ör. harita P0-5 diyor, state başka söylüyor): **kodu yazmadan önce kullanıcıya rapor et**, hizala, sonra devam et.

## 2. Oturum açılışı

```powershell
git status --short --branch
git fetch --tags origin
git switch main
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1   # cihaz varsa -Device
```

- `main` CI `PASSED` değilse yeni dilim **başlanmaz**.
- Kirli çalışma ağacında sahibi bilinmeyen değişikliğe dokunma; raporla.

## 3. Dilim seçimi kuralı

1. Master haritadaki **P0 → P1 → P2 → P3** sırasının ilk işaretsiz (`⬜` / açık) maddesi seçilir. Park (B-1..B-4) maddeleri dış bağımlılık çözülmeden açılmaz.
2. 24 Aralık 2026 itibarıyla durum: **P0-1 ✅**, **P0-2 repo tarafı ✅** (canlı 5 dk harici kurulum kullanıcı cron-job.org + PAT hesabına bağlı → `BLOCKED_EXTERNAL_ACCOUNT`), **P0-3 ✅**, **P0-4 ✅**, **P0-5 ✅** (uzak `backup:db` + `verify:backup` + Scratch restore), **P1-1 ✅**, **P1-2 ✅**, **P1-3 ✅**, **P1-4 ✅** (Gmail/Workspace SMTP; Supabase auth email PASSED), **P1-5 ✅** (kapsam kararı + SM-A276B Android 17 native smoke PASSED). **P1-7 ✅** (mobil AI panelleri native UI; plan `docs/12`; M-AI-1..5 tamamlandı, PR #215/#217/#219/#221/#223). **AUD-A1 ✅** (derin denetim xlsx PKG-01 güvenlik düzeltmesi, PR #225, 2026-12-27). **P1-6 ✅** (nicel NFR ölçümleri, PR #227, 2026-12-27; NFR-PERF-02 FAILED → AUD-PERF açık, NFR-COST-01 PASSED). **AUD-PKG-03 ✅** (SEC-3 mobil kuyruk hesap izolasyonu, PR #231, 2026-12-28). **AUD-PKG-04 ✅** (RES-1 share intent hata dayanıklılığı, PR #233, 2026-12-28). **AUD-PKG-05 ✅** (RES-3+6 SQLite ve oturum dayanıklılığı, PR #235, 2026-12-28). **AUD-PKG-06 ✅** (RES-2+UX-1 hata sınırları ve Supabase hata görünürlüğü, PR #237, 2026-12-28). **AUD-PKG-07 ✅** (UI-1 mobil editör state desync, PR #240, 2026-12-28). **AUD-PKG-08 ✅** (UI-2+RES-4+RES-7+RES-10 küçük hata yönetimi paketi, PR #242, 2026-12-28). **AUD-PKG-09 ✅** (SEC-4+SEC-11+SEC-5+SEC-12 veritabanı ve API güvenliği, PR #244, 2026-12-28; 667 Vitest + 69 node:test; 314 pgTAP / 26 dosya). **AUD-PKG-10 ✅** (PERF-1+PERF-2+PERF-7 web performansı, PR #246, 2026-12-28; 675 Vitest + 69 node:test; streaming dashboard + lazy chunk split + export streaming/rate limit). Açık: **AUD-PERF** (performans remediasyonu, kuyrukta), **AUD-PKG-11..**, **P2-1..P2-6**, **P3-1/P3-2**, **Park B-1..B-4**. **AUD-PKG-11 ✅** (ARC-1+UI-3+UI-8 mobil i18n, liste ve erişilebilirlik, PR #249, 2026-12-28; 133 mobile test, 686 Vitest + 69 node:test; 9 yeni tr/en anahtar, FlatList sayfalama+arama, lazy/collapsible AI panelleri, a11y). Açık: **AUD-PERF** (performans remediasyonu, kuyrukta), **AUD-PKG-12..**, **P2-1..P2-6**, **P3-1/P3-2**, **Park B-1..B-4**. **AUD-PKG-12 ✅** (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8 web sertleştirme ve UX ince ayar, PR #251, 2026-12-28; 409 web test, 692 Vitest + 69 node:test). **AUD-PKG-13 ✅** (RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9 medya dayanıklılığı ve fan-out, PR #256, 2026-12-28; 27 yeni Vitest, 719 Vitest + 69 node:test; cihaz smoke `NOT_RUN`). Kalite skill'leri proje düzeyinde aktif (20 skill: DeepSeek/OpenCode `ds-mode`, `ds-principles`, `ds-plan-loop`, `ds-verify-loop`, `ds-tdd`, `ds-review-loop`, `ds-blast-radius`, `ds-v41-guardrails`, `ds-token-economy`, `ds-ledger`; yardımcı `codemap`, `verify-with-docs`, `ds-design-audit`, `ds-unslop`; GLM `glm-analyze`, `glm-debug`, `glm-plan`, `glm-quality`, `glm-report`, `glm-token`). **AUD-PKG-14 ✅** (ARC-2+ARC-3+ARC-4+ARC-6+ARC-7 tip güvenliği ve mimari parçalama, PR #264, 2026-12-29; 24 tablolu Database tipleri + typed SupabaseClient, cast 46→41, shared formatMoney/entryTypeLabel, ui-tokens CSS köprüsü, AI gateway/prompts/stub modül ayrımı, google.ts mojibake normalize; 725 Vitest + 69 node:test). **AUD-PKG-15 ✅** (UI-4+UI-5+UI-6+UX-2+UX-4+UX-6+UX-7 navigasyon ve UX tutarlılığı, PR #272, 2026-12-29; mobil AppHeader/replace, ListSkeleton, capture severity+retry; web topbar wrap, tek sütun ana sayfa, segment loading skeleton, LiveStatus aria-live; 731 Vitest + 69 node:test; görsel taşma/CLS `NOT_RUN`). **AUD-PKG-16 ✅** (SEC-7+SEC-8+SEC-9+SEC-10+SEC-13+SEC-14+SEC-15 API ve platform güvenlik sertleştirmesi, PR #274, 2027-01-01; explicit cookie/Origin, auth-önce 64 KiB body, worker secret, web storage fail-closed, URL safety + DB constraint; 745 Vitest + 69 node:test; 317 pgTAP / 27 dosya; yerel pgTAP `NOT_RUN`, CI PASSED). **AUD-PERF ✅** (performans remediasyonu, PR #276, 2027-01-02; `hybrid_search_nodes` metin GIN + HNSW vektör RRF RPC + web hibrit arama + nfr-measure hibrit ölçümü; 747 Vitest + 70 node:test; 323 pgTAP / 28 dosya; yerel P95 `NOT_RUN`, CI pgTAP PASSED). **P2-1 ✅** (F4d Plan/ödeme akışı, PR #278, 2027-01-03; Stripe checkout + imzalı webhook + billing RLS/RPC + `/settings/plan` + plan-aware kota; 765 Vitest + 70 node:test; 330 pgTAP / 29 dosya; canlı Stripe sandbox `NOT_RUN`, CI pgTAP PASSED). Açık: **P2-2..P2-6**, **P3-1/P3-2**, **Park B-1..B-4**. Sıradaki kod dilimi: **P2-2 Görsel Zihin Ağı (React Flow) UI**.
3. Sıradaki P0–P3 maddesiyle eşleşmeyen bir iş istenirse: master haritanın **"Kapsam Kayması Mekanizması"** bölümüne (a) gerekçe, (b) ertelenen maddenin hangi önceliğe/dilime kaydırıldığı yazılır — **yazılmadan PR merge edilmez**.
4. Kapsam büyüyorsa kır → mini dilim. Her dilim kısa ömürlü feature branch'te; `main`'e doğrudan push yok.

## 4. Dilim yaşam döngüsü (değişmez kapılar)

1. Uygulama: TypeScript `any` yok; i18n `tr`+`en` çift dil; DB değişikliğinde migration + RLS disiplini (UUIDv7 PK, her tabloda RLS, `(select auth.uid())` subquery, `USING`+`WITH CHECK`, FK indeksleri) + **pgTAP**.
2. Doğrulama - hepsi **PASSED** ya da açıkça **NOT_RUN** (asla varsayılan PASSED yazma):
   - `pnpm lint` → `pnpm typecheck` → `pnpm test` → `pnpm build`
   - `node scripts/verify_sql_policy.mjs` (SQL/RLS değişince zorunlu)
   - Docker varsa `pnpm supabase:reset` + `pnpm supabase:test` + `pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql`
   - `npx markdownlint-cli` (docs değişince)
   - `pnpm verify:production` (production/deploy dosyaları değişince)
   - Mobil değişikliklerde `pnpm --filter @mindloom/mobile export:android`
3. Kapanış:
   - `PROJECT_STATE.md` + repo master haritadaki Bölüm 1/3/4 ve FR matrisi işaretleri güncelle; test tabanını yalnız `PROJECT_STATE.md` §1'deki tek satırda tazele.
   - `scripts/verify-handoff.ps1` hatasız geçmeli; `git status --porcelain` boş olmalı. `scripts/handoff-close.ps1` güvenlik ağı tarafından engellenirse kapıları tek tek çalıştır, `verify-handoff.ps1` kullan ve `NOT_RUN` kaydet.
   - PR aç → **CI tamamen yeşil olmadan merge yok** → squash merge → branch sil → `main` çek → gerekirse `handoff/...` tag.
   - Oturum biterse Supabase/Metro/web süreçlerini kapat; portları ve `adb reverse` durumunu doğrula.

## 5. Yasaklar (özet - tam liste `AGENTS.md`)

- `main`'e doğrudan push; force push; `git reset --hard`; `git clean -fd`; onaysız `branch -D`.
- Secret / service key / env dosyası / not içeriği → Git, log veya devir dosyalarına yazmak. Repo **public**.
- Uydurma ilerleme yüzdesi veya doğrulanmamış `PASSED`.
- Production DB'yi herhangi bir geliştirme/test adımında kullanmak.
- Kullanıcıya sorulacak tasarım/öncelik kararlarını seçenekli soru olarak sunmamak; belirsiz işi varsayımla büyütmek.

## 6. Güncel durum ve sıradaki dilim kabul kriterleri

- **Kapandı:** FAZ 1–3, FAZ 4 canlı production (Vercel + Supabase Cloud 39 migration + server media runtime + worker'lar), v0.2.0 release/ikon, FAZ 1/2 cihaz kabulü (SM-A276B Android 17), P0-1 (PR #184, `32a5d81`), P0-2 repo tarafı (PR #186, `f18663d`; post-merge `workflow_dispatch` `50679566631` PASSED), P0-3, P0-4 (21 Aralık docs PR), P0-5 uzak yedek/restore (2026-12-22, PR #201; üç dosya manifest + Scratch restore PASSED), P1-1 güvenlik/sağlamlık paketi (P1-1a PR #192, P1-1b PR #193, P1-1c PR #194, P1-1d CSP PR #196, kapanış PR #198), P1-2 canlı YZ/katalog kabul turları (2026-12-22: canlı Gemini sentezi/danışma kurulu/MVP planı + canlı Tavily/Google Places araştırması PASSED; TMDB ve işitsel kabul kullanıcı kararıyla `NOT_RUN`), P1-3 gözlemlenebilirlik + maliyet alarmı (2026-12-22, PR #203: `onRequestError` redakte JSON/opsiyonel Sentry DSN, `cost-alarm.mjs` 24h maliyet/başarısızlık eşiği + `Production AI alarm` issue; Sentry DSN canlı gönderim `NOT_RUN`), P1-4 özel SMTP (2026-12-23: Gmail/Google Workspace SMTP, `smtp.gmail.com:587`, uygulama şifresi Supabase Dashboard'da; `/otp`→magiclink girişi ve e-posta teslimi PASSED; parola repoda yok), Sentry Next.js SDK + org slug (PR #208/#210) ve P1-5 kapsam kararı + native smoke (PR #211, 2026-12-24: web-only AI panelleri için ayrı native UI yok; SM-A276B Android 17 `R5GLB04QKFP` native smoke'ta `socratic_qa` + `v2 YZ sentezi` görüntülendi; iOS/Siri Park'ta).
- **Sıradaki dilim:** **P2-2 Görsel Zihin Ağı (React Flow) UI** — `docs/10` §4 P2-2, `docs/10` §8; RLS kapsamlı `node_links`/`mind_nodes` graf verisi, tıklanabilir düğüm/bağ, web/mobil erişilebilirlik, büyük veri sınırı. **P2-1** PR #278 ile kapandı (2027-01-03; 765 Vitest + 70 node:test; 330 pgTAP / 29 dosya; canlı Stripe sandbox `NOT_RUN`, CI pgTAP PASSED). Ayrıntı `docs/10` §4/§8.
- **Blokajlar:** P0-2 canlı 5 dk harici tetikleme `BLOCKED_EXTERNAL_ACCOUNT` (kullanıcı cron-job.org + fine-grained PAT); F5e WhatsApp hesabı; fiziksel iPhone/Siri/iOS widget `BLOCKED_DEVICE_REQUIRED`; Gemini Connected Apps erişimi; production Vercel'de Tavily/Google Places/TMDB anahtarları doğrulanmadı (TMDB için OpenLibrary/stub kabul edildi); Sentry DSN opsiyonel (`NOT_RUN`). Blokajlı işi kodla taklit etme; state'e `NOT_RUN`/`BLOCKED_*` yaz.
- **Cihaz kabulü:** Cihazda yapılan kabul testi adım + sonuç + cihaz/OS bilgisiyle `PROJECT_STATE.md`'ye işlenir; cihaz yoksa `NOT_RUN`.

## 7. Dilim kapanışında bu skill'in güncellenmesi

- Master haritada ilgili P maddesi kapandığında Bölüm 1, 3, 4, 6 ve 7 güncellenir.
- Bu `SKILL.md`'nin Bölüm 3 durum özeti ve Bölüm 6 sıradaki dilim satırı yeni duruma çekilir.
- Repo tek doğruluk kaynağıdır; değişiklikler feature branch + PR + yeşil CI ile gider.

## 8. Skill ve eklenti ortamı (2026-12-28)

- Proje skill seti: 25 kalite skill'i (`ds-*`, `codemap`, `verify-with-docs`, `glm-*`, `cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`) + `mindloom-roadmap` (+ pnpm ile gelen `expo-sqlite`). Bu skill'ler kod dilimi değildir; dilim seçimi Bölüm 3 kuralına göre yapılır.
- Global (repo dışı, makineye özel) eklentiler: `glm-assist` (GLM oturumlarında araç çağrısı kontrolü ve döngü uyarısı), `tool-repair` (bozuk araç çağrısı onarımı), `omni-resilience` (yalnız DeepSeek Super Free modeli). Bunlar repodan gelmez; yoklukları devri engellemez.
- Ortam ayrıntısı ve kullanım tablosu: `docs/15-glm-ortami-devir-notu.md`.
