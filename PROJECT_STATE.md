# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M03 audit hardening`
- Aktif branch: `fix/m03-audit-hardening`
- Aktif issue: [#21 — M03 audit: session refresh and capture idempotency hardening](https://github.com/cgportakal/mindloom/issues/21)
- Aktif PR: [#22 — fix: harden M03 session refresh and capture idempotency](https://github.com/cgportakal/mindloom/pull/22)
- M03 ana PR: [#18](https://github.com/cgportakal/mindloom/pull/18) — `MERGED`
- M03 issue: [#17](https://github.com/cgportakal/mindloom/issues/17) — `CLOSED`
- M04 handoff issue: [#19](https://github.com/cgportakal/mindloom/issues/19) — `OPEN`
- Son güncelleme: `2026-12-08 21:13 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M03 merge commit'i: `dd1de6f`

## 2. Bu oturumda tamamlananlar

- M03 kodu ve dokümantasyonu baştan aşağı denetlendi.
- Gerçek hata bulundu: Next.js 16 için Supabase SSR `proxy.ts` eksikti.
- `apps/web/src/proxy.ts` eklendi; `getClaims()` ile session yenileme, cookie ve cache header taşıma uygulandı.
- `/api/capture` geçersiz JSON gövdesinde 400 dönecek şekilde düzeltildi.
- Workspace sorgusu birden fazla workspace durumunda deterministik ilk kaydı seçecek şekilde düzeltildi.
- Timeline idempotency için `client_mutation_id` kolonu ve `(node_id, client_mutation_id)` unique constraint’i eklendi.
- Capture timeline yazımı `upsert ... ignoreDuplicates` kullanacak şekilde düzeltildi.
- SQL policy denetleyicisi timeline idempotency kolonunu ve constraint’ini doğruluyor.
- CI frontend job’ına production server smoke testi eklendi:
  - `/login` HTTP 200
  - `/` HTTP 200
  - Geçersiz JSON `/api/capture` HTTP 400
- `docs/05` capture idempotency davranışıyla güncellendi.

## 3. Mevcut çalışma durumu

- Audit düzeltmeleri üç commit ile pushlandı ve PR #22 açıldı.
- Feature branch local/remote eşit, çalışma ağacı temiz.
- PR #22’de altı CI kapısı geçti: frontend smoke, markdown, SQL/RLS, secret scan, whitespace ve Supabase pgTAP.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` başarılı.
- Production server smoke testi yerelde manuel olarak geçti.
- Yerel Supabase/Docker yok; gerçek magic-link + DB capture e2e testi hâlâ yapılmadı.
- M04 offline capture başlangıcı, bu audit PR’ı merge edilene kadar bekliyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `pnpm lint` | `PASSED` | 6/6 workspace |
| `pnpm typecheck` | `PASSED` | 6/6 workspace |
| `pnpm test` | `PASSED` | 6/6 workspace |
| `pnpm build` | `PASSED` | Next.js build + Proxy route |
| `pnpm verify:sql` | `PASSED` | Timeline idempotency kolonu/constraint denetlendi |
| Production server smoke testi | `PASSED` | `/login` 200, `/` 200, invalid JSON 400 |
| Markdown lint | `PASSED` | README/AGENTS/state/docs |
| CI YAML parse | `PASSED` | js-yaml |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #22 CI | `PASSED` | Frontend smoke, markdown, SQL/RLS, secret scan, whitespace ve Supabase pgTAP geçti |
| Supabase pgTAP runtime | `PASSED` | Yeni timeline migration’ı CI’da doğrulandı |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #22’nin son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı squash merge et; Issue #21 kapanmalı.
3. `main` branch’ine geçip `git pull --ff-only` uygula; ardından M04 Issue #19’a devam et.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu makinede kurulu değil; yerel Supabase e2e testi yapılamıyor.
- GitHub Actions Docker runner’ı migration ve pgTAP doğrulamasını sağlıyor.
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
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `fix/m03-audit-hardening` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #21 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
