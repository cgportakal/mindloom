# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M02`
- Aktif branch: `chore/m02-supabase-runtime-tooling`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: [#16 — ci: run Supabase pgTAP runtime tests](https://github.com/cgportakal/mindloom/pull/16)
- M02 kod/test PR’ları: #9, #10, #11, #12, #13, #14 — `MERGED`
- Son güncelleme: `2026-12-08 19:55 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M02 test matrisi merge commit'i: `08c3558`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: M02 başlangıcında `main`/`origin/main` eşitti ve açık PR yoktu.
- M02 Adım 1–5 tamamlandı ve PR #9–#13 merge edildi.
- 53 assertion’lık M02 pgTAP rol/Storage matrisi PR #14 ile merge edildi.
- Kullanıcı, iki bilgisayara da Supabase runtime araçlarını kurma ve gerektiğinde Supabase Cloud/CI kullanma kararını onayladı.
- Bu Windows oturumunda yönetici izni olmadığı için Docker Desktop sessiz kurulumu yapılamadı.
- Supabase CLI güncel sürümü doğrulandı: `3.5.0`.
- Supabase CLI proje bağımlılığı olarak `package.json` içine sabitlendi.
- `package-lock.json` oluşturuldu ve `npm audit` 0 güvenlik açığı bildirdi.
- `npm run verify:sql`, `npm run supabase:start/reset/test/stop` yardımcı scriptleri eklendi.
- README içine iki bilgisayar için Supabase CLI/Docker kurulum ve pgTAP çalıştırma talimatları ekleniyor.
- CI’a GitHub Actions Docker runner’ında `supabase db start`, `db reset` ve `test db` çalıştıran yeni job eklendi.
- PR #16 açıldı; ilk runtime denemesi gerçek Supabase Postgres’inde pgvector operatörü hatası yakaladı.
- `match_related_nodes` içindeki `<=>` operatörü `OPERATOR(public.<=>)` olarak şema niteleyicili hâle getirildi.
- `scripts/verify_sql_policy.mjs` artık nitelenmemiş pgvector operatörlerini engelliyor.
- İkinci runtime denemesinde `m02_rls_role_matrix_test.sql` **53/53 pgTAP assertion** ile geçti.
- Eski smoke testi pgTAP olmayan bir ad-hoc SQL olduğu için `supabase/checks/` dizinine taşındı.
- `supabase/tests/` artık yalnızca gerçek pgTAP dosyalarını içeriyor.
- CI hem pgTAP matrisini hem `supabase db query --file` ile smoke doğrulamasını çalıştıracak.
- `supabase db query --file` çok komutlu smoke dosyasını prepared statement olarak gönderdiği için üçüncü denemede başarısız oldu.
- Smoke doğrulaması pgTAP uyumlu hâle getirildi; artık `npx supabase test db supabase/checks/rls_and_schema_smoke_test.sql` ile çalışacak.
- Statik denetleyici smoke dosyasının `plan(1)`, `ok(...)`, `finish()` ve `ROLLBACK` yapılarını doğruluyor.
- PR #16 üzerinde `Supabase pgTAP runtime tests` job’ı geçti; M02 matrisi ve smoke pgTAP gerçek Docker/Supabase ortamında doğrulandı.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 yalnızca veritabanı güvenliği ve test altyapısıdır.
- M02 kod düzeltmeleri ve test matrisi `main` üzerinde.
- Bu branch, Supabase CLI sabitleme ve gerçek runtime CI kapısı eklemektedir.
- Bu makinede Docker Desktop kurulu değil ve yönetici izni olmadığından yerel runtime testi yapılamıyor.
- PR #16 açık; M02 pgTAP matrisi gerçek Supabase Postgres’inde 53/53 geçti.
- PR #16 açık ve tüm CI işleri geçti; runtime kabulü tamamlandı.
- Supabase Cloud/CLI alternatifi gerekirse sonraki ortam kurulumunda değerlendirilebilir.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| PR #9–#14 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI | `PASSED` | M02 test matrisi sonrası dört iş başarılı |
| Supabase CLI sürümü | `PASSED` | `npx supabase --version` → `3.5.0` |
| npm install | `PASSED` | 9 paket kuruldu, `npm audit` 0 vulnerability |
| SQL/RLS policy script | `PASSED` | 20 tablo, 69 policy, 4 storage policy, 32 constraint ve pgvector operatör denetimi |
| CI YAML parse | `PASSED` | js-yaml ile doğrulandı |
| Markdown lint | `PASSED` | README, AGENTS, state, docs ve OpenCode komutları |
| `verify-handoff.ps1` | `PASSED` | İlk tooling push’u sonrası doğrulandı |
| PR #16 runtime denemesi | `PASSED` | M02 pgTAP 53/53 ve smoke pgTAP gerçek Supabase ortamında geçti |
| Schema smoke classification | `PASSED` | Smoke test pgTAP uyumlu ve CI’da geçti |
| Supabase pgTAP runtime | `PASSED` | GitHub Actions Docker runner’ında doğrulandı |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Bu state güncellemesinden sonra PR #16’nın son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı squash merge et; Issue #6 otomatik kapanmalı ve M02 kabulü tamamlanmalı.
3. `main` branch’ine geçip `git pull --ff-only` uygula; ardından sıradaki M03 uygulama iskeleti için yeni Issue/plan oluştur.

## 6. Blokajlar ve dış bağımlılıklar

- Yerel Docker Desktop kurulumu yönetici onayı gerektiriyor; bu oturumda kurulmadı.
- GitHub Actions Docker runner’ı bu blokajı CI tarafında çözer.
- İki bilgisayarda da Docker Desktop kurulduğunda aynı pgTAP testleri yerel olarak da çalıştırılmalıdır.
- GitHub Free private depoda branch protection/ruleset kullanılamıyor; CI + PR disiplini geçerli.
- iPhone ve Apple Developer Program hesabı bulunmadığından Siri fiziksel cihaz kabul testi sonraki milestone'da blokeli olacaktır.
- Gemini AppFunctions uçtan uca testi için Google Play ve Connected Apps developer preview erişimi gerekecektir.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile aynı hesaba giriş yapılmalıdır.
- Node.js 22 LTS veya üzeri gereklidir.
- `npm ci` çalıştırılmalıdır; Supabase CLI `package-lock.json` ile sabitlenmiştir.
- Gerçek pgTAP testleri için Docker Desktop veya Docker uyumlu runtime gereklidir.
- Yeni secret gereksinimi yok.
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `chore/m02-supabase-runtime-tooling` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #6 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
