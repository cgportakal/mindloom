# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `BLOCKED_RUNTIME_TOOLING`
- Aktif milestone: `M02`
- Aktif branch: `main`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: Yok; M02 kod ve test PR’ları merge edildi
- Son güncelleme: `2026-12-08 19:32 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M02 test matrisi merge commit'i: `08c3558`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: M02 başlangıcında `main`/`origin/main` eşitti ve açık PR yoktu.
- M02 Adım 1 tamamlandı: Vault alt tablo RLS sızıntıları kapatıldı.
- M02 Adım 2 tamamlandı: Storage erişimi parent-node ve kullanıcı bazlı yetkilendirmeye taşındı.
- M02 Adım 3 tamamlandı: plan/kredi alanları, AI analiz kaydı ve append-only tarihçe korumaya alındı.
- M02 Adım 4 tamamlandı: workspace/node/branch/version referans bütünlüğü 32 composite FK ile zorunlu kılındı.
- M02 Adım 5 tamamlandı: harici kimlikler tek kullanımlık challenge akışına bağlandı.
- M02 test matrisi tamamlandı: 53 assertion’lık pgTAP rol/Storage matrisi eklendi.
- PR #9, #10, #11, #12, #13 ve #14 merge edildi.
- Her merge sonrası `main` CI başarılı oldu.
- Issue #6’ya tüm M02 adımlarının ilerleme/tamamlanma yorumları eklendi.
- Mevcut smoke test açıklaması düzeltildi; yapmadığı `match_related_nodes` testini iddia etmesi engellendi.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 yalnızca veritabanı güvenlik ve test altyapısıdır.
- M02 kod düzeltmeleri ve pgTAP test matrisi `main` üzerinde tamamlandı.
- `main`, `origin/main` ile eşit ve çalışma ağacı temiz.
- M02 Issue #6 açık kalıyor çünkü pgTAP runtime testi yapılmadı.
- Bu makinede `supabase` CLI ve Docker kurulu değil.
- Runtime test için kullanıcı onayı/kurulumu gerekiyor; ajan bunu kendi başına kurmamalı.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| Diğer bilgisayar kontrolü | `PASSED` | M02 başlangıcında `main`/`origin/main` eşitti, açık PR yoktu |
| PR #9–#14 CI | `PASSED` | Her PR’da Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI (M02 test matrisi sonrası) | `PASSED` | Merge commit `08c3558` üzerinde dört iş başarılı |
| SQL/RLS policy script | `PASSED` | 20 tablo, 69 public policy, 38 Vault child policy, 4 storage policy, 32 integrity constraint, 13 SECURITY DEFINER |
| M02 pgTAP test structure | `PASSED` | 53 assertion, plan/finish/rollback ve kapsama işaretleri doğrulandı |
| Supabase pgTAP runtime | `NOT_RUN` | `supabase` CLI ve Docker kurulu değil |
| Secret pattern incelemesi | `MANUAL_REVIEW` | Yeni dosyalarda gerçek secret bulunmadı; gitleaks CI’da zorunlu |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Supabase CLI ve Docker Desktop kurulumunu kullanıcı onayıyla tamamla.
2. Yerel stack’i başlat, `supabase db reset` ile tüm migration’ları sıfırdan uygula.
3. `supabase test db` ile `m02_rls_role_matrix_test.sql` ve smoke testini çalıştır; hataları düzeltip runtime test geçtiğinde Issue #6’yı kapat.

## 6. Blokajlar ve dış bağımlılıklar

- M02 runtime doğrulaması `supabase` CLI ve Docker Desktop kurulumuna blokeli.
- Kullanıcı, araç kurulumunu onaylamadan yükleme yapılmamalı.
- GitHub Free private depoda branch protection/ruleset kullanılamıyor; CI + PR disiplini geçerli.
- iPhone ve Apple Developer Program hesabı bulunmadığından Siri fiziksel cihaz kabul testi sonraki milestone'da blokeli olacaktır.
- Gemini AppFunctions uçtan uca testi için Google Play ve Connected Apps developer preview erişimi gerekecektir.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile aynı hesaba giriş yapılmalıdır.
- Node.js 22 LTS veya üzeri gereklidir.
- Runtime test için Supabase CLI ve Docker Desktop gereklidir.
- Yeni secret gereksinimi yok.
- Secret değerleri bu dosyaya veya Git'e yazılmaz.

## 8. Devam talimatı

1. `git fetch origin` çalıştır.
2. `main` branch’ine geç ve `git pull --ff-only` uygula.
3. `AGENTS.md`, `README.md`, bu dosya ve Issue #6’yı oku.
4. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
5. Araç kurulumu gerekiyorsa kullanıcıdan açık onay al.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
