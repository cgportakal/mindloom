# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `READY_FOR_NEXT_SESSION`
- Aktif milestone: `P1 — Fikir atölyesi` (web dilimi tamamlandı; M05 harici erişim bekliyor)
- Aktif branch: `main`
- Aktif issue: Yok
- Aktif PR: Yok
- Son tamamlanan: **P1 web fikir atölyesi (ilk dilim)**
- Son doğrulanmış kod commit’i: `b7c4f1c`
- `main` CI: `PASSED` (doküman düzenleme merge sonrası)
- Handoff etiketleri:
  - `handoff/m04-ready` → `36ab135` (M03 kapanışı)
  - `handoff/m04-ready-final` → `3599d61` (M04 başlangıç noktası)
  - `handoff/m04-complete` → `4f2f6a1` (M04 devir kapanışı)
  - `handoff/m04-hardened` → bu closeout commit’i
- Devir rehberi: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)
- Son güncelleme: `2026-12-09`
- Başlangıç baseline commit'i: `69456b8`
- Baseline etiketi: `baseline/antigravity`

## 2. Tamamlanan milestone’lar

### M00 — GitHub baseline

- Private repo, baseline tag, iki bilgisayarlı Git akışı.

### M01 — SDLC ve ajan devri

- OpenCode V2 config, `/session-start`, `/handoff`, Windows doğrulama betikleri, ilk CI.

### M02 — Veritabanı güvenliği

- Vault alt tablo RLS, Storage, entitlement, AI ledger, append-only tarihçe, cross-reference bütünlüğü ve external identity challenge akışı.
- 53 assertion’lık M02 pgTAP matrisi gerçek Supabase/Docker ortamında geçti.
- Issue #6 kapandı.

### M03 — Monorepo + web capture

- pnpm + Turborepo workspace, Next.js 16, Expo iskeleti, shared/db/ai/ui-tokens paketleri.
- Supabase Auth magic link, workspace bootstrap ve `Ctrl/Cmd+K` metin yakalama.
- `/api/capture` idempotent `mind_nodes` + `timeline_entries` yazımı.
- Frontend lint/typecheck/build CI ve production route smoke testi.
- Issue #17 kapandı.

### M03 audit hardening

- Next.js 16 `proxy.ts` ile Supabase SSR session refresh eklendi.
- Geçersiz JSON 400, deterministik workspace seçimi ve timeline `client_mutation_id` unique constraint’i eklendi.
- CI production server smoke testi eklendi.
- M03 audit PR #22 geçti ve Issue #21 kapandı.

### M04 — Mobile offline capture and sync foundation

- Ortak capture sözleşmesi `captureSource` ve `capturedAt` alanlarıyla genişletildi; web ve mobil aynı Zod şemasını kullanıyor.
- Expo SQLite üzerinde `capture_queue` tablosu: durum, deneme sayısı, yeniden deneme zamanı, hata kodu ve mutasyon kimliği.
- Hızlı yakalama ekranı: yerel kayıt tamamlanmadan başarı gösterilmiyor; çevrimdışı/çevrimiçi durumu ve kuyruk özeti görünür.
- Idempotent sync motoru: `mind_nodes` ve `timeline_entries` yazımı, `client_mutation_id` çakışma koruması ve yakalama zamanının `structured_payload` içinde korunması.
- Üstel geri çekilme (exponential backoff) ve geçici/kalıcı hata sınıflandırması.
- Zamanı gelen yeniden denemeler, uygulama açıkken 30 saniyelik yerel kuyruk kontrolüyle otomatik tetiklenir.
- Mobil sihirli bağlantı (magic link) kimlik doğrulaması, PKCE kod değişimi ve `mindloom://auth/callback` derin bağlantısı.
- Android bundle export’u CI kalite kapısına eklendi.
- PR #26, #27 ve #28 merge edildi; Issue #19 kapandı.

### M04 hardening — Güvenli oturum, testler ve kuyruk kurtarma

- `expo-secure-store` tabanlı parçalı oturum saklama; cihaz kilidiyle korunuyor ve çıkışta temizleniyor.
- 2 KB boyut sınırı için parçalama/birleştirme; yarım yazma oturumu bozuk sayıp yeniden giriş istiyor.
- Vitest ile 27 birim testi: backoff, hata sınıflandırma, parçalı depolama, satır üretimi.
- CI frontend işi artık `pnpm test` çalıştırıyor; test kapısı gerçek assertion’lara dayanıyor.
- Backoff üst sınırı düzeltildi; gecikme 5 dakikaya kadar çıkıyor.
- Kuyrukta başarısız kayıt için “Yeniden dene”, eşitlenen kayıtlar için temizleme ve satır silme eklendi.
- PR #29 merge edildi.

### Test kapsamı genişletme — shared ve ai

- `@mindloom/shared` için 16 test: capture sözleşmesi doğrulama ve `tr`/`en` anahtar eşitliği.
- `@mindloom/ai` için 4 test: `assertAiAllowed` gizlilik kilidi (opt-out ve Vault senaryoları).
- Bu iki paketteki yer tutucu `test` betikleri gerçek `vitest run` ile değiştirildi.
- Toplam çalışma alanı testi 47 (mobil 27, shared 16, ai 4); CI hepsini çalıştırıyor.
- PR #31 merge edildi.

### P1 — Web fikir atölyesi (ilk dilim)

- İki panelli atölye: arama, aşama filtresi ve fikir listesi.
- Aşama filtreleri: `seed` (Tohum), `sprout` (Filiz), `project` (Proje), `archived` (Arşiv).
- `mind_nodes.search_vector` üzerinde Postgres `websearch` sözdizimiyle tam metin arama.
- `/ideas/[id]` üç panelli detay: fikir listesi, ana doküman ve kronolojik akış.
- RLS kapsamlı okuma; geçersiz veya erişilemeyen fikir için çevrilmiş 404 sayfası.
- Web paketinde 20 Vitest testi (UUID, aşama/akış etiketleri, başlık/özet, arama ve filtre URL’si).
- CI smoke testi `/ideas/not-a-uuid` için 404 doğruluyor.
- PR #33 merge edildi.
- Detay sayfasında aşama geçişi: `seed → sprout → project → archived` (ve geri).
- Her aşama değişikliği `stage_change` zaman çizelgesi kaydı ve `from_stage`/`to_stage` yükü üretiyor.
- Server action; kimlik, sahiplik, geçersiz aşama ve aynı-aşama kontrollerini uyguluyor.
- Aşama doğrulaması için 5 birim testi eklendi.
- PR #35 merge edildi.
- Detaydan mevcut fikre not ekleme: timeline’a `text_note` yazan server action ve besteci.
- Not metni kırpılıyor, boş ve 20.000 karakterden uzun içerik reddediliyor.
- Sahiplik sorguda ve RLS’de doğrulanıyor; ana doküman P2 sentezine kadar değiştirilmiyor.
- Not doğrulaması için 6 birim testi eklendi.
- PR #37 merge edildi.
- Detayda görüntüle/düzenle modu: başlık ve ana doküman yerinde düzenlenebiliyor.
- Başlık isteğe bağlı (en fazla 200 karakter); doküman zorunlu (en fazla 50.000 karakter).
- Güncelleme `mind_nodes.title` ve `current_content_md` alanlarına yazılıyor; `updated_at` trigger’ı korunuyor.
- Doküman doğrulaması için 8 birim testi eklendi.
- PR #39 merge edildi.

## 3. Mevcut çalışma durumu

- `main` temiz ve P1 web dilimi dahil tüm doğrulanmış işleri içeriyor.
- Açık PR yok; P1 atölye branch’i merge sonrası silindi.
- Atölye: arama, aşama filtresi, fikir listesi, 3 panelli detay, aşama geçişi, fikre not ekleme ve doküman düzenleme yayında.
- `pnpm test` mobilde 27, `@mindloom/shared` içinde 16, `@mindloom/ai` içinde 4, `@mindloom/web` içinde 39 test çalıştırıyor (toplam 86); `db` ve `ui-tokens` paketlerinde yer tutucu betikler duruyor.
- Yerel Docker Desktop kurulu değil; yerel Supabase e2e testi yapılmadı.
- Mobil cihaz/emülatör uçtan uca testi henüz çalıştırılmadı.
- Sesli asistan adaptörleri (M05/M06) harici erişim ve cihaz gerektiriyor.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI (doküman düzenleme merge) | `PASSED` | Frontend + test, Markdown, SQL/RLS, pgTAP, secret, whitespace |
| `pnpm lint/typecheck` | `PASSED` | Doküman düzenleme branch’inde yerel doğrulama |
| `pnpm test` | `PASSED` | Toplam 86 Vitest testi (mobil 27, shared 16, ai 4, web 39); CI’da zorunlu adım |
| `pnpm build` | `PASSED` | Next.js production build; `/ideas/[id]` rotası üretildi |
| Route smoke | `PASSED` | `/login` 200, `/` 200, geçersiz fikir 404, geçersiz capture JSON 400 |
| `pnpm --filter @mindloom/mobile export:android` | `PASSED` | Metro Android bundle üretildi |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| Web auth + DB e2e | `NOT_RUN` | Yerel Supabase/Docker yok |
| Mobil cihaz offline→online sync e2e | `NOT_RUN` | Fiziksel cihaz/emülatör testi bekliyor |

## 5. Sıradaki atomik adımlar

1. P2 Katman-1 zenginleştirme iskeleti: sağlayıcıdan bağımsız YZ ağ geçidi, Zod çıktı şeması ve maliyet kaydı; anahtar yoksa stub sağlayıcı.
2. Cihaz veya emülatörde mobil sihirli bağlantı + çevrimdışı yakalama + otomatik sync kabul testini çalıştır (`docs/09` bölüm 6).
3. M05 (Gemini Connected Apps) için harici erişim hazır olduğunda asistan yakalama yolunu mevcut kuyruğa bağla; erişim yoksa `BLOCKED_EXTERNAL_ACCESS` olarak raporla.

## 6. Blokajlar ve dış bağımlılıklar

- Docker Desktop bu Windows oturumunda kurulu değil; yerel Supabase e2e testi için gerekir.
- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- Fiziksel Android cihaz/emülatör ve Supabase redirect URL ayarı mobil e2e için gerekir.
- iPhone/Apple Developer hesabı yok; M06 Siri fiziksel cihaz testi blokeli.
- Gemini/Connected Apps erişimi yok; M05 uçtan uca testi blokeli.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- pnpm 12.26.0 (`corepack prepare pnpm@12.26.0 --activate` veya global npm).
- `pnpm install --frozen-lockfile`.
- `.env.local` dosyasını `.env.example` üzerinden oluştur; `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` alanlarını doldur.
- Supabase Authentication → URL Configuration içine `mindloom://auth/callback` ve `http://localhost:3000/auth/callback` ekle.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.
- Ayrıntılı adımlar: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)

## 8. Devam talimatı

1. `git fetch origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1`
5. `AGENTS.md`, `README.md`, bu dosya ve docs/09 rehberini oku.
6. P2 ürün dilimine geç: Katman-1 YZ ağ geçidi ve zenginleştirme iskeleti.
7. M04 cihaz kabul testi için docs/09 bölüm 6’daki adımları uygula.
8. M05 için harici erişim durumunu kontrol et; erişim yoksa blokajı raporla.
9. Oturum sonunda commit + push yap, `scripts/verify-handoff.ps1` çalıştır ve bu dosyayı güncelle.
