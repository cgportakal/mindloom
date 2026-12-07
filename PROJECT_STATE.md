# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_NEXT_SESSION`
- Aktif milestone: `M02`
- Aktif branch: `main`
- Aktif issue: [#6 — M02: Remediate critical database security and RLS](https://github.com/cgportakal/mindloom/issues/6)
- M01 issue: [#2 — M01: Add SDLC, agent handoff commands and initial CI](https://github.com/cgportakal/mindloom/issues/2) — `CLOSED`
- M01 PR: [#5 — chore: add M01 SDLC, agent handoff and CI](https://github.com/cgportakal/mindloom/pull/5) — `MERGED`
- Son güncelleme: `2026-12-07 21:16 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`
- M01 merge commit'i: `f111803`

## 2. Bu oturumda tamamlananlar

- `opencode.jsonc` geçerli OpenCode V2 JSON şemasına taşındı.
- `git push` için tam `deny` yerine `ask` izni tanımlandı; force push ve yıkıcı Git komutları engelli kaldı.
- `/session-start` ve `/handoff` OpenCode komutları eklendi.
- `scripts/session-start.ps1` ile iki Windows makinesi için oturum doğrulama betiği eklendi.
- `scripts/verify-handoff.ps1` ile temiz çalışma ağacı, upstream eşitliği, state güncelliği ve izlenen `.env` denetimi eklendi.
- `scripts/verify_sql_policy.mjs` ile RLS, UPDATE politikası, view ve `SECURITY DEFINER` statik denetimi eklendi.
- Markdown lint, whitespace, SQL policy ve gitleaks secret taraması içeren CI eklendi.
- GitHub Free kararı uygulandı: `main` güvenliği **CI + PR disipliniyle** sağlanıyor.
- README, AGENTS ve SDLC dokümanları güncel proje durumuna göre yenilendi.
- Siri/App Intents ve Gemini/AppFunctions mimarisi `docs/08-mobil-asistan-yakalama-mimarisi.md` içinde tanımlandı.
- Gereksinim dokümanına `FR-CAP-08..10`, `FR-SEC-05` ve asistan NFR’leri eklendi.
- PR #5 merge edildi; Issue #2 kapandı ve `main` üzerindeki CI de başarılı oldu.
- Nihai M01 state PR #7 merge edildi ve `main` CI başarıyla tamamlandı.
- Bir sonraki güvenlik milestone’ı için Issue #6 açıldı.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M01 tamamlandı ve M02 veritabanı güvenlik düzeltmeleri için hazır.
- `main`, `origin/main` ile eşit ve M01 değişikliklerini içeriyor.
- M01 ve state takip branch’lerinin uzak kopyaları silindi.
- Bu dosya `main` için yazılmıştır. Bir feature branch üzerinde okunuyorsa, önce bu state PR’ının merge edilip edilmediği kontrol edilmelidir.
- `supabase`, `docker` ve `pnpm` bu makinede kurulu değil.
- Fiziksel iPhone ve Apple Developer Program hesabı yok; Siri cihaz kabul testi sonraki fazda blokeli izlenecek.
- Gemini uçtan uca testi Google Play ve Connected Apps developer preview erişimi gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| OpenCode config JSON parse | `PASSED` | `opencode.jsonc` geçerli JSON olarak ayrıştırıldı |
| SQL/RLS policy script | `PASSED` | 19 tablo, 75 politika, 1 view ve 3 SECURITY DEFINER fonksiyonu denetlendi |
| Markdown lint | `PASSED` | README, AGENTS, CLAUDE, state, docs ve OpenCode komutları |
| CI YAML parse | `PASSED` | `.github/workflows/ci.yml` js-yaml ile doğrulandı |
| `session-start.ps1` | `PASSED` | State alanları ve branch durumu doğru okundu |
| `verify-handoff.ps1` | `PASSED` | Temiz ağaç, upstream eşit, state diff içinde |
| PR #5 CI | `PASSED` | Markdown, SQL/RLS, whitespace ve secret scan geçti |
| `main` CI | `PASSED` | M01 ve nihai state merge commit’lerinde push CI başarılı |
| Secret pattern incelemesi | `MANUAL_REVIEW` | Yeni dosyalarda gerçek secret bulunmadı; gitleaks CI’da zorunlu |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Supabase migration/test | `NOT_RUN` | Gerekli araçlar kurulu değil |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. `main` üzerinden M02 için kısa ömürlü bir feature branch aç ve Vault alt tablo RLS sızıntılarını kapat.
2. Storage erişim politikalarını parent node ve Vault sahipliği doğrulamasıyla güncelle.
3. Plan/kredi alanları, AI kullanım kayıtları ve append-only tarihçe için pgTAP rol matrisi tasarla.

## 6. Blokajlar ve dış bağımlılıklar

- M01 için bilinen blokaj yok.
- M02 için bilinen blokaj yok; ancak Supabase migration testleri için yerel araç kurulumu gerekecek.
- GitHub Free private depoda branch protection/ruleset kullanılamıyor; kullanıcı CI + PR disiplini kararını onayladı.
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
2. `main` branch’ine geç ve `git pull --ff-only` uygula.
3. `AGENTS.md`, `README.md`, bu dosya ve Issue #6’yı oku.
4. M02 için kısa ömürlü bir feature branch aç.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
