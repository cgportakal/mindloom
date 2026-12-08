# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_NEXT_SESSION`
- Aktif milestone: `M04`
- Aktif branch: `main`
- Aktif issue: [#19 — M04: Mobile offline capture and sync foundation](https://github.com/cgportakal/mindloom/issues/19)
- M03 kapanışı:
  - PR [#18](https://github.com/cgportakal/mindloom/pull/18) — `MERGED`
  - Issue [#17](https://github.com/cgportakal/mindloom/issues/17) — `CLOSED`
  - `main` merge commit'i: `dd1de6f`
- Son güncelleme: `2026-12-08 20:51 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`

## 2. Tamamlanan milestone’lar

### M00 — GitHub baseline

- Private repo, baseline tag ve iki bilgisayarlı Git akışı kuruldu.

### M01 — SDLC ve ajan devri

- OpenCode V2 config, `/session-start`, `/handoff`, Windows doğrulama betikleri ve ilk CI kuruldu.

### M02 — Veritabanı güvenliği

- Vault alt tablo RLS, Storage, entitlement, AI ledger, append-only tarihçe, cross-reference bütünlüğü ve external identity challenge akışı düzeltildi.
- 53 assertion’lık M02 pgTAP matrisi gerçek Supabase/Docker ortamında geçti.
- Issue #6 kapandı.

### M03 — Monorepo ve ilk web capture kesiti

- pnpm + Turborepo workspace kuruldu.
- `apps/web`, `apps/mobile`, `packages/shared`, `packages/db`, `packages/ai`, `packages/ui-tokens` iskeletleri eklendi.
- Next.js 16.5.1 web uygulaması, Supabase Auth magic link, workspace bootstrap ve `Ctrl/Cmd+K` metin yakalama eklendi.
- `/api/capture`, `mind_nodes` ve `timeline_entries` kayıtlarını idempotent olarak oluşturuyor.
- TR/EN mesaj dosyaları ve UI metinleri shared pakete taşındı.
- Frontend lint/typecheck/build CI kapısı eklendi.
- PR #18 üzerindeki altı CI kapının tamamı geçti.
- Issue #17 kapandı.

## 3. Mevcut çalışma durumu

- `main` temiz ve uygulama iskeletini içeriyor.
- Yerel Docker Desktop hâlâ kurulu değil; yerel Supabase e2e testi yapılmadı.
- CI, Supabase runtime testlerini GitHub Actions Docker runner’ında doğruluyor.
- Mobil uygulama yalnızca ekran iskeleti; offline SQLite kuyruğu ve sync motoru yok.
- Sesli asistan adaptörleri henüz yok.
- Risk: Web capture e2e testi için yerel `.env.local` ve çalışan Supabase gerekir.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI (M03 merge sonrası) | `PENDING_CHECK` | Son push CI’ı kontrol edilmeli |
| PR #18 CI | `PASSED` | Frontend, markdown, SQL/RLS, secret scan, whitespace ve Supabase pgTAP geçti |
| `pnpm lint/typecheck/test/build` | `PASSED` | M03 üzerinde doğrulandı |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 4 storage policy, 32 constraint |
| Supabase pgTAP runtime | `PASSED` | M02 matrisi ve smoke test CI’da geçti |
| Web e2e login/capture | `NOT_RUN` | Yerel Supabase/Docker yok |
| TypeScript typecheck | `PASSED` | 6/6 workspace paketi |
| Native mobile test | `NOT_APPLICABLE` | Mobil sadece iskelet |

## 5. Sıradaki atomik adımlar

1. Bu state PR’ı merge edildikten sonra `main` CI sonucunu doğrula.
2. M04 için `feat/m04-mobile-offline-capture` branch’i aç.
3. Shared capture sözleşmesini mobil kuyrukla aynı hâle getir; Expo SQLite kuyruğu ve idempotent sync motorunu uygula.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu Windows oturumunda kurulu değil.
- Yerel Supabase e2e testi için Docker gereklidir; CI bu boşluğu kapatır.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- iPhone/Apple Developer hesabı yok; Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; Android asistan uçtan uca testi sonraki milestone.
- Production veritabanı kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- `corepack prepare pnpm@12.26.0 --activate` veya `npm install -g pnpm@12.26.0`.
- `pnpm install --frozen-lockfile`.
- `.env.local` dosyasını `.env.example` üzerinden oluştur.
- Supabase URL/publishable key yalnızca yerel ortamda.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `main` branch’ine geç ve `git pull --ff-only` uygula.
3. `AGENTS.md`, `README.md`, bu dosya ve Issue #19’u oku.
4. M04 için kısa ömürlü feature branch aç.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
