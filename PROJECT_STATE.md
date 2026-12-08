# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_NEXT_SESSION`
- Aktif milestone: `M04`
- Aktif branch: `main`
- Aktif issue: [#19 — M04: Mobile offline capture and sync foundation](https://github.com/cgportakal/mindloom/issues/19)
- Son tamamlanan: M03 + M03 audit hardening
- M03 ana PR: [#18](https://github.com/cgportakal/mindloom/pull/18) — `MERGED`
- M03 audit PR: [#22](https://github.com/cgportakal/mindloom/pull/22) — `MERGED`
- Son güncelleme: `2026-12-08 21:16 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- Son `main` merge commit'i: `d30e56d`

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
- AI privacy/cookie/cache header taşıma doğrulandı.
- Geçersiz JSON 400, deterministik workspace seçimi ve timeline `client_mutation_id` unique constraint’i eklendi.
- M03 audit PR #22 geçti ve Issue #21 kapandı.

## 3. Mevcut çalışma durumu

- `main` temiz ve tüm M03 değişikliklerini içeriyor.
- `main` üzerindeki son CI PR #22 merge’u ile tetiklendi; durum ayrıca doğrulanmalı.
- Yerel Docker Desktop kurulu değil; yerel Supabase e2e testi yapılmadı.
- CI, Supabase pgTAP ve frontend smoke testlerini GitHub Actions’ta çalıştırıyor.
- M04 başlangıcı için hazır: mobile offline queue ve sync foundation.
- Sesli asistan adaptörleri henüz yok.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| PR #22 CI | `PASSED` | Frontend smoke, markdown, SQL/RLS, secret scan, whitespace ve Supabase pgTAP geçti |
| `pnpm lint/typecheck/test/build` | `PASSED` | M03 audit branch’inde doğrulandı |
| Web route smoke | `PASSED` | `/login` 200, `/` 200, invalid JSON 400 |
| Proxy build | `PASSED` | Next build `ƒ Proxy (Middleware)` gösterdi |
| Supabase pgTAP runtime | `PASSED` | M02 matrisi ve smoke test CI’da geçti |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint, timeline idempotency |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |
| `main` son CI | `PENDING_CHECK` | PR #22 merge push’u kontrol edilmeli |

## 5. Sıradaki atomik adımlar

1. PR #22 sonrası `main` CI sonucunu doğrula.
2. M04 için `feat/m04-mobile-offline-capture` branch’i aç.
3. Shared capture sözleşmesini mobilize et; Expo SQLite kuyruğu ve idempotent sync motorunu uygula.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu Windows oturumunda kurulu değil; yerel Supabase e2e testi için gerekir.
- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- iPhone/Apple Developer hesabı yok; Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; Android asistan uçtan uca testi sonraki milestone.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- pnpm 12.26.0 (`corepack prepare pnpm@12.26.0 --activate` veya global npm).
- `pnpm install --frozen-lockfile`.
- `.env.local` dosyasını `.env.example` üzerinden oluştur.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `main` branch’ine geç ve `git pull --ff-only` uygula.
3. `AGENTS.md`, `README.md`, bu dosya ve Issue #19’u oku.
4. M04 için kısa ömürlü feature branch aç.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
