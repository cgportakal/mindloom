# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardadır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `IN_PROGRESS`
- Aktif milestone: `M01`
- Aktif branch: `chore/m01-sdlc-ci-handoff`
- Aktif issue: [#2 — M01: Add SDLC, agent handoff commands and initial CI](https://github.com/cgportakal/mindloom/issues/2)
- Aktif PR: Henüz açılmadı; commit ve push sonrası oluşturulacak
- Son güncelleme: `2026-12-07 21:09 UTC`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`

## 2. Bu oturumda tamamlananlar

- `opencode.jsonc` geçerli OpenCode V2 JSON şemasına taşındı.
- `git push` için tam `deny` yerine `ask` izni tanımlandı; force push ve yıkıcı Git komutları hâlâ engelli.
- `/session-start` ve `/handoff` OpenCode komutları eklendi.
- `scripts/session-start.ps1` ile iki Windows makinesi için oturum doğrulama betiği eklendi.
- `scripts/verify-handoff.ps1` ile temiz çalışma ağacı, upstream eşitliği, state güncelliği ve izlenen `.env` denetimi eklendi.
- `scripts/verify_sql_policy.mjs` ile RLS, UPDATE politikası, view ve `SECURITY DEFINER` statik denetimi eklendi.
- Markdown lint yapılandırması ve CI workflow’ları eklendi.
- gitleaks secret taraması CI’ya eklendi.
- GitHub Free kararı olarak `main` güvenliği **CI + PR disipliniyle** sağlanacak; depo public yapılmayacak ve plan yükseltilmeyecek.
- README, AGENTS ve SDLC dokümanları güncel proje durumuna göre yeniden yazıldı.
- Siri/App Intents ve Gemini/AppFunctions mimarisi `docs/08-mobil-asistan-yakalama-mimarisi.md` içinde tanımlandı.
- Gereksinim dokümanına `FR-CAP-08..10`, `FR-SEC-05` ve asistan NFR’leri eklendi.

## 3. Mevcut çalışma durumu

- Uygulama kodu henüz yok; M01 yalnızca süreç, CI ve dokümantasyon altyapısıdır.
- `main` dalı temiz ve uzak depo ile eşit; M01 çalışması feature branch üzerinde.
- Çalışma ağacı bu state yazısı sırasında değişiklikleri içeriyor; commit/push sonrası `verify-handoff.ps1` doğrulanmalı.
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
| `session-start.ps1` | `PASSED` | Dirty branch üzerinde bilgi amaçlı çalıştırıldı; state alanları okundu |
| Secret pattern incelemesi | `MANUAL_REVIEW` | Yeni dosyalarda gerçek secret bulunmadı; gitleaks CI’da zorunlu |
| `verify-handoff.ps1` | `NOT_RUN` | Commit ve push sonrası çalıştırılmalı |
| TypeScript typecheck | `NOT_APPLICABLE` | Uygulama kodu yok |
| Unit test | `NOT_APPLICABLE` | Uygulama kodu yok |
| Supabase migration/test | `NOT_RUN` | Gerekli araçlar kurulu değil |
| Native test | `NOT_APPLICABLE` | Mobil uygulama yok |

## 5. Sıradaki atomik adımlar

1. M01 değişikliklerini atomik commit ile kaydet ve `chore/m01-sdlc-ci-handoff` branch’ini push’la.
2. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1` çalıştır ve tüm hataları düzelt.
3. PR aç, CI sonuçlarını bekle, CI başarılı olursa Issue #2 kapanacak şekilde merge et.

## 6. Blokajlar ve dış bağımlılıklar

- M01 için bilinen bir blokaj yok.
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
2. `chore/m01-sdlc-ci-handoff` branch’ine geç.
3. `git pull --ff-only` uygula.
4. Bu dosya, Issue #2 ve `AGENTS.md` içindeki protokolü oku.
5. “Sıradaki atomik adımlar” bölümündeki ilk tamamlanmamış işle devam et.
6. Oturum sonunda doğrulama sonuçlarını güncelle, commit ve push yap, sonra `scripts/verify-handoff.ps1` ile handoff’ı doğrula.
