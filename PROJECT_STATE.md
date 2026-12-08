# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M02`
- Aktif branch: `test/m02-rls-role-matrix`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: [#14 — test(db): add M02 RLS role matrix](https://github.com/cgportakal/mindloom/pull/14)
- Tamamlanan M02 PR’ları:
  - [#9 — fix(db): enforce vault-safe child row policies](https://github.com/cgportakal/mindloom/pull/9) — `MERGED`
  - [#10 — fix(storage): enforce node and user aware access](https://github.com/cgportakal/mindloom/pull/10) — `MERGED`
  - [#11 — fix(db): protect entitlements and history](https://github.com/cgportakal/mindloom/pull/11) — `MERGED`
  - [#12 — fix(db): enforce cross reference integrity](https://github.com/cgportakal/mindloom/pull/12) — `MERGED`
  - [#13 — fix(db): require external identity challenges](https://github.com/cgportakal/mindloom/pull/13) — `MERGED`
- Son güncelleme: `2026-12-08 19:31 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M02 Adım 5 merge commit'i: `0740d24`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: M02 başlangıcında `main`/`origin/main` eşitti ve açık PR yoktu.
- M02 Adım 1 tamamlandı: Vault alt tablo RLS sızıntıları kapatıldı.
- M02 Adım 2 tamamlandı: Storage erişimi parent-node ve kullanıcı bazlı yetkilendirmeye taşındı.
- M02 Adım 3 tamamlandı: plan/kredi alanları, AI analiz kaydı ve append-only tarihçe korumaya alındı.
- M02 Adım 4 tamamlandı: workspace/node/branch/version referans bütünlüğü 32 composite FK ile zorunlu kılındı.
- M02 Adım 5 tamamlandı: harici kimlikler tek kullanımlık challenge akışına bağlandı.
- PR #9–#13 merge edildi; her adım sonrası `main` CI başarılı oldu.
- Issue #6’ya M02 Adım 1–5 ilerleme/tamamlanma yorumları eklendi.
- M02 test matrisi için `test/m02-rls-role-matrix` branch’i açıldı.
- `supabase/tests/m02_rls_role_matrix_test.sql` dosyasında 53 pgTAP assertion hazırlandı.
- Test matrisi; owner/viewer/editor rolleri, Vault alt varlık erişimi, Storage capture/export, append-only, entitlement, AI ledger ve harici kimlik sınırlarını kapsıyor.
- `scripts/verify_sql_policy.mjs` test matrisinin varlığını, 53 assertion’ı, `finish()`/`ROLLBACK` yapısını ve kapsama işaretlerini doğruluyor.
- Mevcut smoke test açıklaması düzeltildi; yanlış “match_related_nodes testi yapar” ifadesi kaldırıldı.
- `docs/05` içine M02 pgTAP matrisi bölümü eklendi.
- Test matrisi branch’i pushlandı, `verify-handoff.ps1` başarılı oldu ve PR #14 açıldı.
- Issue #6’ya M02 test matrisi ilerleme yorumu eklendi.
- PR #14 üzerinde Markdown, SQL/RLS, whitespace ve gitleaks CI işleri geçti.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 veritabanı güvenlik düzeltmeleri tamamlandı.
- M02 kod düzeltmeleri `main` üzerinde; test matrisi feature branch üzerinde ve PR #14 açıldı.
- PR #14’in `d2a0826` commit’inde dört CI kontrolü de geçti; bu state güncellemesi yeni bir CI çalışması tetikleyecek.
- pgTAP testi henüz **çalıştırılmadı**; bu makinede `supabase` ve Docker kurulu değil.
- M02 Issue #6, test matrisi merge edilse bile runtime test çalıştırılana kadar açık kalmalı.
- Test dosyası statik olarak CI’da korunuyor; runtime doğrulaması için Supabase CLI/Docker gerekiyor.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| Diğer bilgisayar kontrolü | `PASSED` | M02 başlangıcında `main`/`origin/main` eşitti, açık PR yoktu |
| PR #9–#13 CI | `PASSED` | Her PR’da Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI (M02 Adım 5 sonrası) | `PASSED` | Merge commit `0740d24` üzerinde dört iş başarılı |
| SQL/RLS policy script | `PASSED` | 20 tablo, 69 public policy, 38 Vault child policy, 4 storage policy, 32 integrity constraint, 13 SECURITY DEFINER |
| M02 pgTAP test structure | `PASSED` | 53 assertion, plan/finish/rollback ve kapsama işaretleri doğrulandı |
| Markdown lint | `PASSED` | README, AGENTS, CLAUDE, state, docs ve OpenCode komutları |
| Whitespace check | `PASSED` | `git diff --check` hatasız |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #14 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| Supabase pgTAP runtime | `NOT_RUN` | `supabase`/Docker kurulu değil |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #14’ün son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı merge et; Issue #6’yı runtime test tamamlanana kadar açık tut.
3. Supabase CLI ve Docker kurulumunu tamamla, `supabase db reset` + `supabase test db` ile M02 pgTAP matrisini gerçek ortamda çalıştır.

## 6. Blokajlar ve dış bağımlılıklar

- M02 test matrisi için bilinen kod blokajı yok.
- Runtime test için `supabase` CLI ve Docker Desktop kurulumu gerekiyor; bu makinede kurulu değil.
- GitHub Free private depoda branch protection/ruleset kullanılamıyor; CI + PR disiplini geçerli.
- iPhone ve Apple Developer Program hesabı bulunmadığından Siri fiziksel cihaz kabul testi sonraki milestone'da blokeli olacaktır.
- Gemini AppFunctions uçtan uca testi için Google Play ve Connected Apps developer preview erişimi gerekecektir.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile aynı hesaba giriş yapılmalıdır.
- Node.js 22 LTS veya üzeri gereklidir.
- Yeni secret gereksinimi yok.
- Runtime test için Supabase CLI ve Docker Desktop gereklidir.
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `test/m02-rls-role-matrix` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #6 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
