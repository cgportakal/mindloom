# 12 — Mobil AI Panelleri Native UI Planı (M-AI-1..5)

> **Durum (2026-12-26):** M-AI-1 Sokratik koç, M-AI-2 belge sentezi, M-AI-3 pazar araştırması, M-AI-4 danışma kurulu ve M-AI-5 aksiyon planı native UI tamamlandı ve cihazda PASSED (PR #215/#217/#219/#221/#223; SM-A276B Android 17, `R5GLB04QKFP`). Kullanıcı kararıyla, P1-5'te web-only kabul edilen beş AI paneli için mobil native UI planlanır. P1-5 kapsam kararı bu beş panel için geri alınmıştır; native smoke kanıtı (SM-A276B Android 17, `R5GLB04QKFP`) korunur. FR-REM-03 boş zaman/mod asistanı bu planın dışındadır (web-only kalır; ayrı kullanıcı kararı gerekir).

## 1. Amaç ve kapsam

Mobil uygulamada fikir detayında web ile eşdeğer beş AI aksiyonu için native ekran/akış sağlanır. Mobil, Next.js server action'larını çağırmaz; aynı iş mantığını paylaşan kimlik doğrulamalı HTTP API uçları ve native React Native bileşenleri kullanılır.

| Dilim | Gereksinim | Web paneli | Mobil native kapsam |
| --- | --- | --- | --- |
| **M-AI-1** | FR-AI-02 | Sokratik 5N1K koçu | Oturum başlat, ilerleme/soru/öneri, cevap gönder, dokümana uygula, timeline/sürüm yenile |
| **M-AI-2** | FR-VER-04 | Canlı doküman sentezi | Önizleme (özet/kaynak sayısı), uygula, yeni `ai_synthesis` sürümünü gör |
| **M-AI-3** | FR-AI-03 | Bölge ve pazar araştırması | Konum/kategori/yarıçap formu, rapor bölümleri, kaynaklar |
| **M-AI-4** | FR-AI-04 | Sanal danışma kurulu | Rapor (SWOT/kurul/pivot), pivot dalı oluşturma |
| **M-AI-5** | FR-AI-05 | Aksiyon planı (MVP) | Plan gösterimi, görevleri içe aktar, aşama güncellemesini gör |

Kapsam dışı: yeni AI özelliği, iOS/Siri (Park, `BLOCKED_DEVICE_REQUIRED`), FR-REM-03, P2/P3 refaktörü, production DB'de test.

## 2. Mevcut durum ve kanıtlar

- Web panelleri:
  - `apps/web/src/app/ideas/[id]/socratic-actions.ts`
  - `apps/web/src/app/ideas/[id]/synthesis-actions.ts`
  - `apps/web/src/app/ideas/[id]/market-research-actions.ts`
  - `apps/web/src/app/ideas/[id]/advisory-board-actions.ts`
  - `apps/web/src/app/ideas/[id]/action-plan-actions.ts`
  - Sonuç tipleri `apps/web/src/lib/*-action-types.ts` ve iş mantığı `apps/web/src/lib/{socratic,synthesis,market-research,advisory-board,action-plan}.ts` içinde.
- Mobil fikir detayı `apps/mobile/app/ideas/[id].tsx`: Supabase ile fikir, sürüm ve timeline okur; `socratic_qa` sorusunu ve `ai_synthesis` sürüm etiketini zaten gösterir. Web AI panelleri için native form/aksiyon yoktur.
- Altın kural: mobil istemci `SUPABASE_SERVICE_ROLE_KEY`, `AI_WORKER_SECRET`, sağlayıcı API anahtarları veya `SUPABASE_DB_URL` almaz; yalnız publishable key + kullanıcı access token kullanır.
- P1-5 native smoke (2026-12-24, SM-A276B Android 17 `R5GLB04QKFP`): `Sokratik soru` + sorusu/cevabı ve `v2 YZ sentezi Güncel` + değişiklik özeti native ekranda görüntülendi.

## 3. Mimari kararlar

### 3.1 Ortak sunucu servis katmanı

- Her panelin iş mantığı `apps/web/src/lib/ai-actions/` altında (veya mevcut lib modüllerinde) kullanıcıya bağlı, test edilebilir bir sunucu fonksiyonuna ayrılır; web server action ve yeni mobil API route aynı çekirdeği çağırır. Davranış ve `*-action-types.ts` hata kodları korunur.
- Yeni Next Route Handlers:
  - `POST /api/mobile/ai/socratic/start`
  - `POST /api/mobile/ai/socratic/answer`
  - `POST /api/mobile/ai/synthesis/preview`
  - `POST /api/mobile/ai/synthesis/apply`
  - `POST /api/mobile/ai/market-research`
  - `POST /api/mobile/ai/advisory-board`
  - `POST /api/mobile/ai/advisory-board/pivot`
  - `POST /api/mobile/ai/action-plan`
  - `POST /api/mobile/ai/action-plan/import`
- İstek gövdeleri Zod şemalarıyla doğrulanır; yanıtlar mevcut başarı/`{status:'error', code}` sözleşmesini kullanır. HTTP eşlemesi: `UNAUTHENTICATED` 401, `NOT_FOUND`/`AI_BLOCKED` 403/404, `INVALID_REQUEST`/`INVALID_INPUT`/doğrulama 400, `QUOTA_EXCEEDED` 429, sağlayıcı/araç/save hataları 502/500.
- Kimlik doğrulama: mobil `Authorization: Bearer <supabase access_token>` gönderir; sunucu `supabase.auth.getUser(token)` ile doğrular. Kullanıcı kapsamlı istemci RLS'e tabidir; ledger/yazma için gereken service-role istemci yalnız sunucuda kalır. Cookie/session'a güvenilmez; mobil native isteklerde CORS engeli yoktur, yine de route'lar yalnız JSON kabul eder ve gövde boyutu sınırlıdır.
- Güvenlik/mahremiyet sırası her aksiyonda aynıdır:
  1. Zod + locale + UUID doğrulama.
  2. Bearer token doğrulama; fikir sahipliği/RLS kontrolü.
  3. `is_vault` / `allow_ai_processing` kontrolü (`AI_BLOCKED`).
  4. `getAiQuotaError(user.id)` kotası (`QUOTA_EXCEEDED`).
  5. Sağlayıcı/araç çağrısı ve mevcut ledger/timeline/sürüm yazımı.
- Hata mesajlarına kullanıcı içeriği, token veya sağlayıcı anahtarı yazılmaz; P1-3 observability JSON log/redaksiyonu ve Sentry PII ayarlarıyla uyumludur.

### 3.2 Mobil istemci

- `apps/mobile/src/api/mobile-ai.ts`: `getSupabaseClient().auth.getSession()` access token'ı ile `fetch` sarmalayıcısı; 401'de oturum yenileme/uyarı, ağ hatasında kullanıcıya güvenli hata; `EXPO_PUBLIC_WEB_URL` taban adresi.
- Yeni env değişkeni: `EXPO_PUBLIC_WEB_URL` (production `https://mindloom-sable.vercel.app`; yerel cihaz testi `http://127.0.0.1:3000` + `adb reverse tcp:3000 tcp:3000`). Supabase URL/anahtarı mevcut env'de kalır; secret eklenmez. `.env.example` ve `docs/09` güncellenir.
- Native bileşenler `apps/mobile/src/components/ai/` altında; `apps/mobile/app/ideas/[id].tsx` içinde mevcut ScrollView içine sığdırılır (nested FlatList yok). Tüm metinler `packages/shared/src/i18n/messages/{tr,en}.json` üzerinden gelir; loading/empty/error/disabled ve erişilebilirlik etiketleri vardır. Aksiyon sonrası ilgili Supabase okuması (`load`/refetch) yenilenir.
- Mobil API sarmalayıcısı ve saf yardımcılar Vitest ile test edilir; ekran smoke'u gerçek Android development build'de yapılır.

## 4. Atomik dilimler

Her dilim ayrı feature branch + kısa ömürlü PR, yeşil CI, Android cihaz smoke, `PROJECT_STATE.md`/`docs/10` güncellemesi ve `handoff/...` etiketiyle kapanır.

### M-AI-1 — Sokratik koç (FR-AI-02) — ilk dilim
- **API:** `socratic/start` (`{ideaId, locale}`), `socratic/answer` (`{ideaId, sessionId, answer, applyToDocument, locale}`).
- **Mobil:** native panel; başlat, ilerleme yüzdesi, bekleyen soru, öneri çipleri, cevap `TextInput`, dokümana uygula seçeneği, gönder; başarıda mesaj + timeline/sürüm yenileme.
- **Test:** route servis testleri (auth, quota, vault/AI kilidi, doğrulama, sağlayıcı stub), mobil API client testi, cihaz smoke'ta gerçek `socratic_qa` kaydı ve `v2 YZ sentezi` görünümü.
- **Uygulama sonucu (2026-12-26, PR #215):** PASSED — `socratic-service.ts` + `/api/mobile/ai/socratic/{start,answer}` Bearer API'leri, native `SocraticCoachPanel`, `EXPO_PUBLIC_WEB_URL`; SM-A276B Android 17 `R5GLB04QKFP` cihazda stub AI ile start→%75 soru, cevap→%88 + timeline `socratic_qa` + `v3 Kullanıcı` + doküman 5N1K güncellemesi doğrulandı. Testler: 592 Vitest + 61 node:test.

### M-AI-2 — Belge sentezi (FR-VER-04)
- **API:** `synthesis/preview`, `synthesis/apply`.
- **Mobil:** önizleme kartı (özet, kaynak sayısı, mevcut sürüm), uygula; yeni `ai_synthesis` sürümü ve doküman güncellemesi.
- **Test:** no-new-entries/save hataları, quota/privacy, apply sonrası sürüm; cihazda `ai_synthesis` sürüm etiketi.
- **Uygulama sonucu (2026-12-26, PR #217):** PASSED — `synthesis-service.ts` + `/api/mobile/ai/synthesis/{preview,apply}` Bearer API'leri, native `DocumentSynthesisPanel`; SM-A276B Android 17 `R5GLB04QKFP` cihazda stub AI ile `v2 → v3` önizlemesi (`1` yeni timeline kaydı, değişiklik özeti) ve uygulama sonrası `v3 YZ sentezi` + timeline `Sürüm` + `document_synthesis` ledger kaydı doğrulandı. Testler: 592 Vitest + 61 node:test.

### M-AI-3 — Pazar araştırması (FR-AI-03)
- **API:** `market-research`; mevcut araç sağlayıcı `auto|stub|live`, hata kodları korunur.
- **Mobil:** konum/kategori/yarıçap formu; rapor özeti, rakipler, boşluklar, trendler, sermaye, mevzuat, kaynaklar.
- **Test:** araç hata eşlemeleri, `NO_EVIDENCE`, `TOOL_NOT_CONFIGURED`, kota/privacy; cihazda stub ve yerel canlı anahtar varsa canlı araştırma smoke'u.
- **Uygulama sonucu (2026-12-26, PR #219):** PASSED — `market-research-service.ts` + `/api/mobile/ai/market-research` Bearer API'si, native `MarketResearchPanel`; SM-A276B Android 17 `R5GLB04QKFP` cihazda stub araçlarla `Kadikoy / kahve dukkani / 1500 m` formu gönderildi; rapor özeti, skor 6/10, 3 rakip, 3 fırsat boşluğu, 3 trend, `₺150.000 – ₺500.000` sermaye dökümü, 2 mevzuat notu ve 3 kaynak görüntülendi; `location_market_research` ledger (`stub-deterministic`, 982/644 token, $0, 3 citation) doğrulandı. Testler: 593 Vitest + 61 node:test.

### M-AI-4 — Danışma kurulu (FR-AI-04)
- **API:** `advisory-board`, `advisory-board/pivot`.
- **Mobil:** raporun SWOT/kurul/Lean Canvas/pivot özeti; pivot dalı oluşturma ve dal listesini yenileme.
- **Test:** rapor/şema hataları, quota/privacy, pivot geçersiz/oluşturma hataları; cihazda rapor ve pivot dalı.
- **Uygulama sonucu (2026-12-26, PR #221):** PASSED — `advisory-board-service.ts` + Bearer `/api/mobile/ai/advisory-board` ve `/advisory-board/pivot` API'leri, native `AdvisoryBoardPanel`; SM-A276B Android 17 `R5GLB04QKFP` cihazda stub kurulla rapor özeti, 4 persona, SWOT, 9 kutulu Lean Canvas ve 3 risk/pivot kartı görüntülendi; `Pivotu senaryo dalına dönüştür` sonrası `node_branches` `pivot-605f88c9` dalı, timeline `Senaryo dalı` ve `advisory_board_swot` ledger (`stub-deterministic`, 767/944 token, $0) doğrulandı. Testler: 594 Vitest + 61 node:test.

### M-AI-5 — Aksiyon planı (FR-AI-05)
- **API:** `action-plan`, `action-plan/import`.
- **Mobil:** plan özeti/görev listesi; içe aktar ve aşama güncellemesi; yeniden içe aktarma idempotency.
- **Test:** import hataları, kota/privacy, şema doğrulama; cihazda görev sayısı/aşama güncellemesi.
- **Uygulama sonucu (2026-12-26, PR #223):** PASSED — `action-plan-service.ts` + Bearer `/api/mobile/ai/action-plan` ve `/action-plan/import` API'leri, native `ActionPlanPanel`; SM-A276B Android 17 `R5GLB04QKFP` cihazda stub plan ile özet, MVP kapsamı, 7 doğrulama görevi, kilometre taşları ve `₺500.000` toplam bütçe görüntülendi; `Görevlere aktar` sonrası 13 `project_tasks` (`[plan:...]` işaretli), `mind_nodes.stage='project'`, timeline `Aşama değişimi` ve `action_plan_mvp` ledger (`stub-deterministic`, 627/623 token, $0) doğrulandı. Testler: 595 Vitest + 61 node:test.

## 5. Her dilim için kabul kapıları

1. `pnpm lint`, `pnpm typecheck`, `pnpm test` (Vitest + node:test), `pnpm build`, `pnpm verify:sql`, `pnpm verify:production` (13/13), `markdownlint`, `git diff --check`.
2. Mobil `pnpm --filter @mindloom/mobile export:android`.
3. Birim/route testleri: yetkisiz/kötü token, RLS dışı erişim, `is_vault`/`allow_ai_processing=false`, `QUOTA_EXCEEDED`, doğrulama hataları ve başarı yanıtı; en az bir cihaz smoke'u gerçek dev build + SM-A276B Android 17 (`R5GLB04QKFP`) ile; cihaz/OS/sonuç `PROJECT_STATE.md` §4'e.
4. Gizlilik: mobil bundle'da service-role/worker/provider secret yok; log/Sentry PII yok; production DB'de test yok.
5. Doküman/state: ilgili FR matrisi, `PROJECT_STATE.md`, `README.md`, `docs/09` ve `mindloom-roadmap` skill güncellenir; PR squash merge, branch sil, `handoff/m-ai-...` etiketi.

## 6. Riskler ve açık noktalar

- Uzun AI çağrıları (pazar araştırması, kurul, plan) mobil ağda zaman aşımına uğrayabilir; API'de makul sunucu timeout'u ve ağ hatasında tekrar denenebilir kullanıcı mesajı gerekir. Mevcut sunucu sağlayıcı timeout'ları korunur.
- Yerel cihaz testinde web API'ye erişim için `EXPO_PUBLIC_WEB_URL` ve `adb reverse tcp:3000 tcp:3000` gerekir; production'da HTTPS Vercel URL'i kullanılır.
- `apps/mobile/.env*` dosyaları güvenlik ağıyla korunur; testlerde değerler okunmaz, açık env override kullanılır.
- iOS/Siri ve fiziksel iPhone kabulü Park'ta (`BLOCKED_DEVICE_REQUIRED`); Android kapsamı tamamlanınca değerlendirilir.
- P1-6 NFR ölçüm dilimi bu kapsam kayması nedeniyle M-AI-1..5 sonrasına ertelenir; kullanıcı isterse öne alınabilir.
