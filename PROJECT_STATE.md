# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_REVIEW`
- Aktif milestone: `M03`
- Aktif branch: `feat/m03-monorepo-web-capture`
- Aktif issue: [#17 — M03: Monorepo scaffold and first web capture slice](https://github.com/cgportakal/mindloom/issues/17)
- Aktif PR: [#18 — feat: add M03 monorepo and web capture slice](https://github.com/cgportakal/mindloom/pull/18)
- M02 kapanışı:
  - PR [#16](https://github.com/cgportakal/mindloom/pull/16) — `MERGED`
  - Issue [#6](https://github.com/cgportakal/mindloom/issues/6) — `CLOSED`
  - `main` merge commit'i: `233c0e4`
- Son güncelleme: `2026-12-08 20:42 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`

## 2. Bu oturumda tamamlananlar

- M02 kapanışı doğrulandı: `main` ve `origin/main` eşit, son `main` CI başarılı.
- M03 Issue #17 açıldı ve `feat/m03-monorepo-web-capture` branch’i oluşturuldu.
- Kullanıcı kararı: M03 ilk dikey kesiti **Web + auth + metin yakalama** olacak.
- pnpm 12.26.0 ve Turborepo 2.11.14 tabanlı workspace kuruldu.
- `package-lock.json` kaldırıldı; `pnpm-lock.yaml` tek lockfile oldu.
- `apps/web`, `apps/mobile`, `packages/shared`, `packages/db`, `packages/ai` ve `packages/ui-tokens` iskeletleri eklendi.
- Ortak Zod capture şeması ve TR/EN mesaj dosyaları eklendi.
- Next.js 16.5.1 web uygulaması eklendi.
- Supabase Auth magic link akışı ve `/auth/callback` rotası eklendi.
- Kullanıcı girişi sonrası `workspaces` bootstrap doğrulaması eklendi.
- `Ctrl/Cmd+K` hızlı yakalama paneli eklendi.
- `/api/capture` endpoint’i `mind_nodes` ve `timeline_entries` yazıyor.
- Aynı `client_mutation_id` için idempotent node insert ve timeline tekrar kontrolü eklendi.
- Expo Router mobil iskeleti eklendi; offline capture sonraki PR’a bırakıldı.
- CI’ya pnpm tabanlı frontend lint/typecheck/build job’u eklendi.
- README, AGENTS ve CI komutları pnpm’e göre güncellendi.

## 3. Mevcut çalışma durumu

- M03 ilk kesiti dört commit ile pushlandı ve PR #18 açıldı.
- Feature branch local ve remote ile eşit, çalışma ağacı temiz.
- Yerel `pnpm lint`, `pnpm typecheck`, `pnpm test` ve `pnpm build` başarılı.
- `pnpm audit` / lockfile supply-chain kontrolü başarılı; ESLint 10 uyumu sağlandı.
- Bu Windows oturumunda pnpm global npm dizinine kurulu; `PATH` oturum içinde manuel ekleniyor.
- Docker Desktop hâlâ kurulu değil; yerel Supabase runtime testi yapılmadı.
- CI Supabase pgTAP job’ı Runnable ve M02’de geçmiş durumda.
- Geliştirme sunucusu henüz başlatılmadı; gerçek magic link e2e testi yapılmadı.
- Sesli asistan, STT/OCR ve AI orkestrasyonu bu milestone’ın dışında.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `pnpm install --frozen-lockfile` | `PASSED` | 627 paket, pnpm 12.26.0 |
| `pnpm lint` | `PASSED` | 6/6 workspace paketi |
| `pnpm typecheck` | `PASSED` | 6/6 workspace paketi |
| `pnpm test` | `PASSED` | 6/6 workspace paketi |
| `pnpm build` | `PASSED` | Next.js 16.5.1 production build |
| ESLint peer/deprecation | `FIXED` | eslint 10.0.1, @eslint/js 10.0.1 |
| npm audit / pnpm lock policy | `PASSED` | 0 vulnerability, lockfile policy passed |
| SQL/RLS policy script | `NOT_RUN_IN_THIS_STEP` | M03 kodu SQL değiştirmedi; commit öncesi tekrar çalıştırılacak |
| CI YAML parse | `PASSED` | js-yaml ile doğrulandı |
| Markdown lint | `PASSED` | README, AGENTS, state, docs ve OpenCode komutları |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #18 CI | `PENDING` | Frontend + mevcut SQL/Supabase job’ları bekleniyor |
| Supabase pgTAP runtime | `NOT_RUN` | Yerel Docker yok; CI’daki M02 job geçmiş durumda |
| E2E login/capture | `NOT_RUN` | Yerel Supabase stack başlatılmadı |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #18 CI’ını doğrula.
2. Frontend job’ı ve mevcut SQL/Supabase job’larını incele; hataları düzelt.
3. CI geçerse PR’ı merge et; Issue #17 kapanacak şekilde işaretle ve M04 Android AppFunctions/adapter planına geçiş için state güncelle.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu makinede kurulu değil; yerel Supabase e2e testi yapılamıyor.
- GitHub Actions Docker runner’ı pgTAP ve frontend doğrulamasını sağlıyor.
- iPhone/Apple Developer hesabı yok; Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; Android asistan uçtan uca testi sonraki milestone.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile aynı hesaba giriş yapılmalıdır.
- Node.js 22 LTS veya üzeri gereklidir.
- pnpm 12.26.0: `packageManager` alanıyla sabit, `corepack prepare pnpm@12.26.0 --activate` önerilir.
- `pnpm install --frozen-lockfile` çalıştırılmalıdır.
- `.env.local` dosyası `.env.example` üzerinden oluşturulmalı; Supabase URL/publishable key yalnızca yerel ortamda tutulur.
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `feat/m03-monorepo-web-capture` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #17 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
