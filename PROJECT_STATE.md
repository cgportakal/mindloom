# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `M04_HARDENING_IN_REVIEW`
- Aktif milestone: `M04 sertleştirme` — M05 Gemini harici erişim bekliyor
- Aktif branch: `feat/m04-hardening`
- Aktif issue: Yok
- Aktif PR: [#29 — M04 hardening: secure session storage and real mobile tests](https://github.com/cgportakal/mindloom/pull/29)
- Son tamamlanan: **M04 çekirdek + otomatik retry** (`9868469`)
- `main` CI: `PASSED`
- Handoff etiketleri:
  - `handoff/m04-ready` → `36ab135` (M03 kapanışı)
  - `handoff/m04-ready-final` → `3599d61` (M04 başlangıç noktası)
  - `handoff/m04-complete` → `4f2f6a1` (M04 devir kapanışı)
- Devir rehberi: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)
- Son güncelleme: `2026-12-09`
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
- Mobil sihirli bağlantı (magic link) kimlik doğrulaması, PKCE kod değişimi ve `mindloom://auth/callback` derin bağlantısı.
- Android bundle export’u CI kalite kapısına eklendi.
- PR #26, #27 ve #28 merge edildi; Issue #19 kapandı.
- Cihaz/emülatör uçtan uca testi henüz `NOT_RUN`.

## 3. Mevcut çalışma durumu

- `main` temiz; son doğrulanmış kod commit’i `9868469`.
- M04 sertleştirme çalışması `feat/m04-hardening` branch’inde; PR açılacak.
- Kapsam: Vitest ile gerçek birim testleri, `expo-secure-store` tabanlı parçalı oturum saklama, kuyrukta yeniden deneme/temizleme aksiyonları, backoff üst sınır düzeltmesi.
- `pnpm test` artık mobilde Vitest çalıştırıyor (27 test); diğer paketlerde yer tutucu betikler duruyor.
- Açık Issue yok; M04 Issue #19 kapandı.
- Yerel Docker Desktop kurulu değil; yerel Supabase e2e testi yapılmadı.
- Mobil cihaz/emülatör uçtan uca testi henüz çalıştırılmadı.
- Sesli asistan adaptörleri (M05/M06) harici erişim ve cihaz gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI (M04 merge) | `PASSED` | Frontend, Markdown, SQL/RLS, pgTAP, secret, whitespace |
| `pnpm lint/typecheck` | `PASSED` | Sertleştirme branch’inde yerel doğrulama |
| `pnpm test` | `PASSED` | Mobilde 27 Vitest birim testi |
| `pnpm build` | `PASSED` | Next.js production build |
| `pnpm --filter @mindloom/mobile export:android` | `PASSED` | Metro Android bundle üretildi |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |
| Mobil cihaz offline→online sync e2e | `NOT_RUN` | Fiziksel cihaz/emülatör testi bekliyor |

## 5. Sıradaki atomik adımlar

1. M04 sertleştirme PR’ını CI yeşil olduktan sonra `main` dalına merge et ve branch’i temizle.
2. Cihaz veya emülatörde mobil sihirli bağlantı + çevrimdışı yakalama + otomatik sync kabul testini çalıştır (`docs/09` bölüm 6).
3. M05 (Gemini Connected Apps) için harici erişim hazır olduğunda asistan yakalama yolunu mevcut kuyruğa bağla; erişim yoksa `BLOCKED_EXTERNAL_ACCESS` olarak raporla.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu Windows oturumunda kurulu değil; yerel Supabase e2e testi için gerekir.
- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- Fiziksel Android cihaz/emülatör ve Supabase redirect URL ayarı mobil e2e için gerekir.
- iPhone/Apple Developer hesabı yok; M06 Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; M05 uçtan uca testi blokeli.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- pnpm 12.26.0 (`corepack prepare pnpm@12.26.0 --activate` veya global npm).
- `pnpm install --frozen-lockfile`.
- `.env.local` dosyasını `.env.example` üzerinden oluştur; `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` alanlarını doldur.
- Supabase Authentication → URL Configuration içine `mindloom://auth/callback` ve `http://localhost:3000/auth/callback` ekle.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.
- Ayrıntılı adımlar: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)

## 8. Devam talimatı

1. `git fetch origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1`
5. `AGENTS.md`, `README.md`, bu dosya ve docs/09 rehberini oku.
6. M04 cihaz kabul testi için docs/09 bölüm 6’daki adımları uygula.
7. M05 için harici erişim durumunu kontrol et; erişim yoksa blokajı raporla.
8. Oturum sonunda commit + push yap, `scripts/verify-handoff.ps1` çalıştır ve bu dosyayı güncelle.
