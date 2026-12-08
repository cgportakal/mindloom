# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_NEXT_SESSION`
- Aktif milestone: `M04`
- Aktif branch: `main`
- Aktif issue: [#19 — M04: Mobile offline capture and sync foundation](https://github.com/cgportakal/mindloom/issues/19)
- Son tamamlanan: **M03 + M03 audit hardening**
- Son doğrulanmış kod commit'i: `36ab135`
- `main` CI: `PASSED`
- Handoff etiketleri:
  - `handoff/m04-ready` → `36ab135` (M03 kapanışı)
  - `handoff/m04-ready-final` → bu state güncellemesini de içeren son commit
- Devir rehberi: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)
- Son güncelleme: `2026-12-08 21:38 UTC`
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

## 3. Mevcut çalışma durumu

- `main` temiz ve tüm M03 değişikliklerini içeriyor.
- Bu dosyanın son güncellemesi yalnızca devir state’i içindir; son doğrulanmış kod commit’i `36ab135`’tir.
- Uzak depoda (remote) yalnızca `main` dalı var; açık PR yok.
- Açık Issue yalnızca M04 (#19).
- Yerel Docker Desktop kurulu değil; yerel Supabase e2e testi yapılmadı.
- GitHub Actions CI; frontend smoke, SQL/RLS, secret scan ve Supabase pgTAP testlerini çalıştırıyor.
- M04 başlangıcı için hazır: mobile offline queue ve sync foundation.
- Sesli asistan adaptörleri henüz yok.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI | `PASSED` | Son `main` push çalışması başarılı |
| Frontend CI | `PASSED` | lint + typecheck + build + production smoke |
| Web route smoke | `PASSED` | `/login` 200, `/` 200, invalid JSON 400 |
| Supabase pgTAP runtime | `PASSED` | M02 matrisi ve smoke test CI’da geçti |
| `pnpm lint/typecheck/test/build` | `PASSED` | M03 audit branch’inde doğrulandı |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint, timeline idempotency |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |

## 5. Sıradaki atomik adımlar

1. Yeni bilgisayarda `docs/09-yeni-bilgisayar-devir-rehberi.md` adımlarını uygula.
2. `main` branch’ini çek ve `scripts/session-start.ps1` çalıştır.
3. `feat/m04-mobile-offline-capture` branch’i aç; shared capture contract, Expo SQLite queue ve idempotent sync’i uygula.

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
- Ayrıntılı adımlar: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)

## 8. Devam talimatı

1. `git fetch origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1`
5. `AGENTS.md`, `README.md`, bu dosya, Issue #19 ve docs/09 rehberini oku.
6. M04 için kısa ömürlü feature branch aç.
7. Oturum sonunda commit + push yap, `scripts/verify-handoff.ps1` çalıştır ve bu dosyayı güncelle.
