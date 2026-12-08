# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M02`
- Aktif branch: `fix/m02-external-identity-challenges`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: [#13 — fix(db): require external identity challenges](https://github.com/cgportakal/mindloom/pull/13)
- Tamamlanan M02 PR’ları:
  - [#9 — fix(db): enforce vault-safe child row policies](https://github.com/cgportakal/mindloom/pull/9) — `MERGED`
  - [#10 — fix(storage): enforce node and user aware access](https://github.com/cgportakal/mindloom/pull/10) — `MERGED`
  - [#11 — fix(db): protect entitlements and history](https://github.com/cgportakal/mindloom/pull/11) — `MERGED`
  - [#12 — fix(db): enforce cross reference integrity](https://github.com/cgportakal/mindloom/pull/12) — `MERGED`
- Son güncelleme: `2026-12-08 19:25 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M02 Adım 4 merge commit'i: `fa79a39`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: M02 başlangıcında `main`/`origin/main` eşitti ve açık PR yoktu.
- M02 Adım 1 tamamlandı: Vault alt tablo RLS sızıntıları kapatıldı.
- M02 Adım 2 tamamlandı: Storage erişimi parent-node ve kullanıcı bazlı yetkilendirmeye taşındı.
- M02 Adım 3 tamamlandı: plan/kredi alanları, AI analiz kaydı ve append-only tarihçe korumaya alındı.
- M02 Adım 4 tamamlandı: workspace/node/branch/version referans bütünlüğü 32 composite FK ile zorunlu kılındı.
- PR #9, #10, #11 ve #12 merge edildi; her adım sonrası `main` CI başarılı oldu.
- Issue #6’ya M02 Adım 1–4 ilerleme/tamamlanma yorumları eklendi.
- M02 Adım 5 için `fix/m02-external-identity-challenges` branch’i açıldı.
- `external_identity_link_challenges` tablosu tasarlandı; RLS aktif ve challenge kayıtları server-only yazılır.
- Challenge kodu için yalnızca hash saklanır; `challenge_code_hash` istemciye select grant’ına dahil edilmedi.
- Aynı workspace/kanal/harici kimlik için tek aktif challenge olacak partial unique index eklendi.
- `external_identities.verified_at` alanı eklendi.
- `external_identities.is_verified` ve `verified_at` istemci yazışına kapatıldı.
- `scripts/verify_sql_policy.mjs` harici kimlik koruma ve challenge grant kurallarını doğruluyor.
- `docs/05` içine harici kanal kimlik doğrulama akışı eklendi.
- M02 Adım 5 branch’i pushlandı, `verify-handoff.ps1` başarılı oldu ve PR #13 açıldı.
- Issue #6’ya M02 Adım 5 ilerleme yorumu eklendi.
- PR #13 üzerinde Markdown, SQL/RLS, whitespace ve gitleaks CI işleri geçti.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 veritabanı güvenlik düzeltmeleri devam ediyor.
- M02 Adım 1–4 `main` üzerinde tamamlandı.
- M02 Adım 5 değişiklikleri feature branch üzerinde ve PR #13 açıldı.
- PR #13’in `2dee882` commit’inde dört CI kontrolü de geçti; bu state güncellemesi yeni bir CI çalışması tetikleyecek.
- Challenge üretme ve doğrulama RPC’leri henüz yok; ilk uygulama kodu fazında eklenecek.
- pgTAP tam rol/Storage matrisi hâlâ açık.
- `supabase`, `docker` ve `pnpm` bu makinede kurulu değil; migration runtime testi yapılamadı.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| Diğer bilgisayar kontrolü | `PASSED` | M02 başlangıcında `main`/`origin/main` eşitti, açık PR yoktu |
| PR #9 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| PR #10 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| PR #11 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| PR #12 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI (M02 Adım 4 sonrası) | `PASSED` | Merge commit `fa79a39` üzerinde dört iş başarılı |
| SQL/RLS policy script | `PASSED` | 20 tablo, 69 public policy, 38 Vault child policy, 4 storage policy, 32 integrity constraint, 13 SECURITY DEFINER |
| Markdown lint | `PASSED` | README, AGENTS, CLAUDE, state, docs ve OpenCode komutları |
| Whitespace check | `PASSED` | `git diff --check` hatasız |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #13 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| Supabase migration/test | `NOT_RUN` | Gerekli araçlar kurulu değil |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #13’ün son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı squash merge et ve Issue #6 üzerinde harici kimlik challenge adımının tamamlandığını kaydet.
3. `main` branch’ine geçip `git pull --ff-only` uygula; ardından M02 kapanışı için pgTAP rol/Storage matrisine başla.

## 6. Blokajlar ve dış bağımlılıklar

- M02 Adım 5 için bilinen bir blokaj yok.
- Migration runtime testi için `supabase`/Docker kurulumu gerekecek; bu makinede kurulu değil.
- GitHub Free private depoda branch protection/ruleset kullanılamıyor; CI + PR disiplini geçerli.
- iPhone ve Apple Developer Program hesabı bulunmadığından Siri fiziksel cihaz kabul testi sonraki milestone'da blokeli olacaktır.
- Gemini AppFunctions uçtan uca testi için Google Play ve Connected Apps developer preview erişimi gerekecektir.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile aynı hesaba giriş yapılmalıdır.
- Node.js 22 LTS veya üzeri gereklidir.
- Yeni secret gereksinimi yok.
- Uygulama kodu eklenene kadar pnpm/Docker/Supabase kurulumu zorunlu değildir.
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `fix/m02-external-identity-challenges` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #6 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
