# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M02`
- Aktif branch: `fix/m02-storage-vault-policies`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: [#10 — fix(storage): enforce node and user aware access](https://github.com/cgportakal/mindloom/pull/10)
- Tamamlanan M02 Adım 1 PR: [#9 — fix(db): enforce vault-safe child row policies](https://github.com/cgportakal/mindloom/pull/9) — `MERGED`
- Son güncelleme: `2026-12-08 19:11 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M02 Adım 1 merge commit'i: `0a5887f`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: M02 başlangıcında `main`/`origin/main` eşitti ve açık PR yoktu.
- M02 Adım 1 tamamlandı: Vault alt tablo RLS sızıntıları parent-node/workspace-aware yardımcılarla kapatıldı.
- PR #9 merge edildi, uzak branch silindi ve `main` CI başarıyla tamamlandı.
- Issue #6’ya M02 Adım 1 ilerleme ve tamamlanma yorumları eklendi.
- M02 Adım 2 için `fix/m02-storage-vault-policies` branch’i açıldı.
- Capture bucket’ları için `{workspace_id}/{node_id}/...` path sözleşmesi eklendi.
- Export bucket’ı için `{workspace_id}/{user_id}/...` path sözleşmesi eklendi.
- `private.can_read_storage_capture`, `can_write_storage_capture`, `can_read_storage_export` ve `can_write_storage_export` yardımcıları eklendi.
- `storage.objects` politikaları parent-node ve kullanıcı bazlı erişime taşındı.
- MindLoom bucket’larının `public=false` kalması için migration düzeyi assertion eklendi.
- `scripts/verify_sql_policy.mjs` artık `storage.objects` final politikalarını da denetliyor.
- `docs/05` içine Storage path ve yetkilendirme sözleşmesi işlendi.
- M02 Adım 2 branch’i pushlandı, `verify-handoff.ps1` başarılı oldu ve PR #10 açıldı.
- Issue #6’ya M02 Adım 2 ilerleme yorumu eklendi.
- PR #10 üzerinde Markdown, SQL/RLS, whitespace ve gitleaks CI işleri geçti.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 veritabanı güvenlik düzeltmeleri devam ediyor.
- M02 Adım 1 (`main` üzerinde) tamamlandı.
- M02 Adım 2 Storage değişiklikleri feature branch üzerinde ve PR #10 açıldı.
- PR #10’in `63459e1` commit’inde dört CI kontrolü de geçti; bu state güncellemesi yeni bir CI çalışması tetikleyecek.
- Bu adım plan/kredi alanları, AI ledger, append-only tarihçe ve external identity akışını kapsamaz.
- `supabase`, `docker` ve `pnpm` bu makinede kurulu değil; migration runtime testi yapılamadı.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| Diğer bilgisayar kontrolü | `PASSED` | M02 başlangıcında `main`/`origin/main` eşitti, açık PR yoktu |
| PR #9 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI (M02 Adım 1 sonrası) | `PASSED` | Merge commit `0a5887f` üzerinde dört iş başarılı |
| SQL/RLS policy script | `PASSED` | 19 tablo, 75 public policy, 44 Vault child policy, 4 storage policy, 13 SECURITY DEFINER |
| Markdown lint | `PASSED` | README, AGENTS, CLAUDE, state, docs ve OpenCode komutları |
| Whitespace check | `PASSED` | `git diff --check` hatasız |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #10 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| Supabase migration/test | `NOT_RUN` | Gerekli araçlar kurulu değil |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #10’in son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı squash merge et ve Issue #6 üzerinde Storage adımının tamamlandığını kaydet.
3. `main` branch’ine geçip `git pull --ff-only` uygula; ardından M02 Adım 3 için plan/kredi, AI ledger ve append-only tarihçe modelini tasarla.

## 6. Blokajlar ve dış bağımlılıklar

- M02 Adım 2 için bilinen bir blokaj yok.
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
2. `fix/m02-storage-vault-policies` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #6 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
