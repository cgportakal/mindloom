# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_TO_MERGE`
- Aktif milestone: `M02`
- Aktif branch: `fix/m02-vault-child-rls`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- Aktif PR: [#9 — fix(db): enforce vault-safe child row policies](https://github.com/cgportakal/mindloom/pull/9)
- M01 PR: [#5](https://github.com/cgportakal/mindloom/pull/5), [#7](https://github.com/cgportakal/mindloom/pull/7), [#8](https://github.com/cgportakal/mindloom/pull/8) — `MERGED`
- Son güncelleme: `2026-12-08 19:06 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M01 merge commit'i: `887f89f`

## 2. Bu oturumda tamamlananlar

- Diğer bilgisayardan gelen değişiklik kontrol edildi: `main` ve `origin/main` eşitti, açık PR yoktu.
- M02 Adım 1 için `fix/m02-vault-child-rls` branch’i açıldı.
- Vault alt varlıklar için parent-node odaklı `private.can_read_mind_node_in_workspace` ve `private.can_write_mind_node_in_workspace` yardımcıları tasarlandı.
- `node_links` için kaynak/hedef çift erişim yardımcıları eklendi.
- `media_highlights` için medya ve bağlanan fikir node’u çift erişim yardımcıları eklendi.
- 11 alt tablo için 44 Vault-aware RLS politikası yeniden yazıldı:
  `node_branches`, `node_versions`, `timeline_entries`, `attachments`, `node_embeddings`, `node_links`, `ai_sessions`, `ai_analyses`, `media_items`, `media_highlights`, `project_tasks`.
- `scripts/verify_sql_policy.mjs` artık `CREATE/DROP POLICY` sırasını işleyerek yalnızca final politika setini denetliyor.
- Statik denetleyiciye Vault alt tablo parent-access kuralı eklendi.
- `docs/05` içine M02 Vault alt varlık erişim kararı işlendi.
- Branch pushlandı, `verify-handoff.ps1` başarılı oldu ve PR #9 açıldı.
- PR #9 üzerinde Markdown, SQL/RLS, whitespace ve gitleaks CI işleri geçti.
- Issue #6’ya M02 Adım 1 ilerleme yorumu eklendi.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M02 yalnızca veritabanı güvenlik düzeltmeleridir.
- `main`, M01 sonrası temiz durumda; M02 Adım 1 feature branch üzerinde çalışılıyor.
- Çalışma ağacı bu state güncellemesi öncesi temizdi; PR #9 açıldıktan sonra state dosyası güncellendi.
- PR #9’in `f1e14ee` öncesi commit’inde dört CI kontrolü de geçti; bu state güncellemesi yeni bir CI çalışması tetikleyecek.
- Bu adım Storage düzeltmesini kapsamaz; Storage bir sonraki M02 atomik adımıdır.
- Bu adım append-only tarihçe, plan/kredi alanları ve AI ledger düzeltmelerini kapsamaz; onlar ayrı M02 adımlarıdır.
- `supabase`, `docker` ve `pnpm` bu makinede kurulu değil; migration runtime testi yapılamadı.
- Fiziksel iPhone ve Apple Developer Program hesabı yok.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| Diğer bilgisayar kontrolü | `PASSED` | `main`/`origin/main` eşit, açık PR yok, uzak yeni branch yok |
| SQL/RLS policy script | `PASSED` | 19 tablo, 75 final politika, 44 Vault-aware child policy, 9 SECURITY DEFINER fonksiyonu |
| Markdown lint | `PASSED` | README, AGENTS, CLAUDE, state, docs ve OpenCode komutları |
| Whitespace check | `PASSED` | `git diff --check` hatasız |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #9 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| Secret pattern incelemesi | `MANUAL_REVIEW` | Yeni dosyalarda gerçek secret bulunmadı; gitleaks CI’da zorunlu |
| Supabase migration/test | `NOT_RUN` | Gerekli araçlar kurulu değil |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. Bu state commit’inden sonra PR #9’in son CI çalışmasını doğrula.
2. CI yeşil kalırsa PR’ı squash merge et ve Issue #6 üzerinde M02 Adım 1’in tamamlandığını kaydet.
3. `main` branch’ine geçip `git pull --ff-only` uygula; ardından M02 Adım 2 Storage politikalarını düzelt.

## 6. Blokajlar ve dış bağımlılıklar

- M02 Adım 1 için bilinen bir blokaj yok.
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
2. `fix/m02-vault-child-rls` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #6 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
