# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `M04_IMPLEMENTED_AWAITING_DEVICE_TEST`
- Aktif milestone: `M04`
- Aktif branch: `feat/m04-mobile-offline-capture`
- Aktif issue: [#19 — M04: Mobile offline capture and sync foundation](https://github.com/cgportakal/mindloom/issues/19)
- Aktif PR: [#26 — M04: Mobile offline capture and idempotent sync](https://github.com/cgportakal/mindloom/pull/26)
- Son tamamlanan: **M03 + M03 audit hardening**
- Son doğrulanmış kod commit’i: `a6e149c`
- `main` CI: `PASSED`
- Handoff etiketleri:
  - `handoff/m04-ready` → `36ab135` (M03 kapanışı)
  - `handoff/m04-ready-final` → `3599d61` (M04 başlangıç noktası)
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
- Idempotent sync motoru: `mind_nodes` ve `timeline_entries` yazımı, `client_mutation_id` çakışma koruması.
- Üstel geri çekilme (exponential backoff) ve geçici/kalıcı hata sınıflandırması.
- Mobil sihirli bağlantı (magic link) kimlik doğrulaması, PKCE kod değişimi ve `mindloom://auth/callback` derin bağlantısı.
- Android bundle export’u CI kalite kapısına eklendi.

## 3. Mevcut çalışma durumu

- `main` temiz ve tüm M03 değişikliklerini içeriyor.
- M04 değişiklikleri `feat/m04-mobile-offline-capture` branch’inde; PR açılacak.
- Uzak depoda `main` dışında kalıcı dal yok; M04 dalı PR sonrası temizlenecek.
- Açık Issue yalnızca M04 (#19).
- Yerel Docker Desktop kurulu değil; yerel Supabase e2e testi yapılmadı.
- Mobil cihaz/emülatör uçtan uca testi henüz çalıştırılmadı.
- Sesli asistan adaptörleri henüz yok; M04 kapsamı dışında.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI | `PASSED` | Son `main` push çalışması başarılı |
| Frontend CI | `PASSED` | lint + typecheck + build + production smoke |
| Web route smoke | `PASSED` | `/login` 200, `/` 200, invalid JSON 400 |
| Supabase pgTAP runtime | `PASSED` | M02 matrisi ve smoke test CI’da geçti |
| `pnpm lint/typecheck/test/build` | `PASSED` | M04 branch’inde yerel doğrulama |
| `pnpm --filter @mindloom/mobile export:android` | `PASSED` | Metro Android bundle üretildi |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint, timeline idempotency |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |
| Mobil cihaz offline→online sync e2e | `NOT_RUN` | Fiziksel cihaz/emülatör testi bekliyor |

## 5. Sıradaki atomik adımlar

1. M04 PR’ını CI yeşil olduktan sonra `main` dalına merge et ve feature branch’i temizle.
2. Cihaz veya emülatörde mobil sihirli bağlantı + çevrimdışı yakalama + otomatik sync kabul testini çalıştır.
3. Sonucu `PROJECT_STATE.md` doğrulama tablosuna işle; cihaz testi yapılmadıysa `NOT_RUN` olarak bırak.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu Windows oturumunda kurulu değil; yerel Supabase e2e testi için gerekir.
- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- Fiziksel Android cihaz/emülatör ve Supabase redirect URL ayarı mobil e2e için gerekir.
- iPhone/Apple Developer hesabı yok; Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; Android asistan uçtan uca testi sonraki milestone.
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
5. `AGENTS.md`, `README.md`, bu dosya, Issue #19 ve docs/09 rehberini oku.
6. Mobil cihaz kabul testi için docs/09 bölüm 6’daki adımları uygula.
7. Oturum sonunda commit + push yap, `scripts/verify-handoff.ps1` çalıştır ve bu dosyayı güncelle.
