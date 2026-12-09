# MindLoom — Project State

> Bu dosya bilgisayarlar ve ajanlar arasındaki canlı devir kaydıdır.
> Kalıcı kurallar `AGENTS.md`, geliştirme rehberi `README.md`, ayrıntılı görevler ise GitHub Issues ve PR'lardır.
> Secret, kişisel veri, makineye özel tam yol veya not içeriği bu dosyaya yazılmaz.

## 1. Aktif durum

- Durum: `HANDOFF_AUTOMATION_IN_REVIEW`
- Aktif milestone: `P1 — Fikir atölyesi` tamamlandı; sıradaki ürün dilimi **P2 — Katman-1 YZ**
- Aktif branch: `feat/handoff-automation`
- Aktif issue: Yok
- Aktif PR: [#45 — feat(handoff): automate cross-machine open/close protocol](https://github.com/cgportakal/mindloom/pull/45)
- Son tamamlanan: **HANDOFF otomasyonu (playbook + open/close betikleri)**
- Son doğrulanmış kod commit’i: `bd23f84`
- `main` CI: `PASSED`
- Handoff etiketleri:
  - `handoff/m04-ready` → `36ab135` (M03 kapanışı)
  - `handoff/m04-ready-final` → `3599d61` (M04 başlangıç noktası)
  - `handoff/m04-complete` → `4f2f6a1` (M04 devir kapanışı)
  - `handoff/m04-hardened` → `a8a24cf` (M04 sertleştirme kapanışı)
  - `handoff/s21-acceptance` → `ab28a21` (cihaz kabulü kapanışı)
  - `handoff/other-computer` → bu devir commit’i
- Devir rehberi: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)
- Son güncelleme: `2026-12-10`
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
- Mobil sihirli bağlantı (magic link) kimlik doğrulaması, PKCE kod değişimi ve derin bağlantı geri dönüşü.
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

### Test kapsamı genişletme — shared, ai, ui-tokens

- `@mindloom/shared` için 16 test: capture sözleşmesi doğrulama ve `tr`/`en` anahtar eşitliği.
- `@mindloom/ai` için 4 test: `assertAiAllowed` gizlilik kilidi (opt-out ve Vault senaryoları).
- `@mindloom/ui-tokens` için 3 test: React Native uyumlu sayısal boşluklar ve hex renkler.
- Yer tutucu `test` betikleri gerçek `vitest run` ile değiştirildi.
- Toplam çalışma alanı testi 89 (mobil 27, shared 16, ai 4, web 39, ui-tokens 3); CI hepsini çalıştırıyor.
- PR #31 merge edildi.

### P1 — Web fikir atölyesi

- İki panelli atölye: arama, aşama filtresi ve fikir listesi.
- Aşama filtreleri: `seed` (Tohum), `sprout` (Filiz), `project` (Proje), `archived` (Arşiv).
- `mind_nodes.search_vector` üzerinde Postgres `websearch` sözdizimiyle tam metin arama.
- `/ideas/[id]` üç panelli detay: fikir listesi, ana doküman ve kronolojik akış.
- RLS kapsamlı okuma; geçersiz veya erişilemeyen fikir için çevrilmiş 404 sayfası.
- Web paketinde 39 Vitest testi (UUID, aşama/akış etiketleri, başlık/özet, arama, filtre URL’si, aşama/not/doküman doğrulaması).
- CI smoke testi `/ideas/not-a-uuid` için 404 doğruluyor.
- Detay sayfasında aşama geçişi; her değişiklik `stage_change` zaman çizelgesi kaydı üretiyor.
- Detaydan mevcut fikre not ekleme; `text_note` kaydı (20.000 karakter sınırı).
- Başlık ve ana doküman düzenleme; başlık 200, doküman 50.000 karakter sınırıyla.
- PR #33, #35, #37 ve #39 merge edildi.

### Cihaz kabul testi — Samsung Galaxy S21 (2026-12-10)

- Cihaz: **SM-G991B**, Android **15 (SDK 35)**, arm64-v8a; USB hata ayıklama açık.
- Android platform-tools (adb 37.0.3) kuruldu; cihaz RSA onayıyla yetkilendirildi.
- Expo Go **58.0.6** resmî APK ile kuruldu; proje USB + `adb reverse` üzerinden açıldı.
- Sihirli bağlantı ile giriş başarılı; oturum `expo-secure-store`’da korundu.
- **Online yakalama:** DB’ye `mobile_quick` / `seed` olarak yazıldı.
- **Offline yakalama:** uçak modu + Supabase portu kesildi; kayıt yalnızca yerel kuyruğa yazıldı, DB’de görünmedi.
- **Kalıcılık:** uygulama zorla kapatılıp açıldı; oturum ve bekleyen kayıt korundu.
- **Otomatik sync:** ağ geri açıldıktan ~12 saniye sonra kayıt DB’ye düştü.
- **Web e2e:** aynı kullanıcıyla web sihirli bağlantı girişi yapıldı; iki fikir de canlı listede göründü.
- **Supabase yerel:** pgTAP 53/53 + schema smoke 1/1 geçti.
- Test sırasında bulunan ve düzeltilen sorunlar:
  - Expo Go’da `mindloom://` yerine `exp://<host>/--/auth/callback` üretilmesi.
  - `ui-tokens` boşluklarının `'24px'` string olmasından kaynaklanan mobil yatay taşma; sayısal değerlere çevrildi.
  - Next.js 16’nın `apps/web/AGENTS.md` üretmesi; `agentRules` kapatıldı.
  - Supabase yerel redirect listesine `exp://**` eklendi.

### HANDOFF otomasyonu — Açma/kapama playbook’u

- `HANDOFF.md`: ajan için tek açma/kapama/cihaz prosedürü, karar matrisi ve yasaklar.
- `scripts/handoff-open.ps1`: ön koşullar, fetch/pull, `pnpm install`, Supabase start, env otomatik doldurma, pgTAP; `-Device` ile adb reverse.
- `scripts/handoff-close.ps1`: lint/typecheck/test/build/export/verify:sql/markdown, `verify-handoff`, Supabase stop.
- `/session-start` ve `/handoff` komutları yeni akışa bağlandı.
- `README.md` ve `AGENTS.md` referansları güncellendi.
- Betiklerin uçtan uca doğrulaması bu PR’da yapılıyor.

## 3. Mevcut çalışma durumu

- `main` temiz; HANDOFF otomasyonu `feat/handoff-automation` branch’inde.
- `HANDOFF.md`, `handoff-open.ps1` ve `handoff-close.ps1` eklendi; komutlar bağlandı.
- Docker Desktop kurulu; yerel Supabase şu an durdurulmuş durumda.
- Betik doğrulaması: açılış → Supabase + env + pgTAP; kapanış → kapılar + verify-handoff + stop. İkisi de **PASSED**.
- `pnpm test` toplam **89** test çalıştırıyor; yalnızca `@mindloom/db` paketinde yer tutucu betik kaldı.
- S21 kabul testi tamamlandı; cihaz bağlantısı kesildi (`adb devices` boş).
- Metro ve web dev sunucuları test sonrası durduruldu; yeniden başlatma komutları `docs/09` içinde.
- `.env.local` dosyaları gitignored; diğer bilgisayarda yeniden oluşturulmalı.
- `pnpm test` toplam **89** test çalıştırıyor; yalnızca `@mindloom/db` paketinde yer tutucu betik kaldı.
- Sesli asistan adaptörleri (M05/M06) harici erişim ve cihaz gerektiriyor; S21 Android 15 olduğu için Android 16 AppFunctions kapsam dışı.
- Bu bilgisayar **kapatma için hazır**; tüm işler commit + push edildi.

## 4. Doğrulama sonuçları

| Kontrol | Sonuç | Not |
|---|---|---|
| `main` CI (cihaz kabulü merge) | `PASSED` | Frontend + test, Markdown, SQL/RLS, pgTAP, secret, whitespace |
| `pnpm lint/typecheck` | `PASSED` | Cihaz kabulü branch’inde yerel doğrulama |
| `pnpm test` | `PASSED` | Toplam 89 Vitest testi (mobil 27, shared 16, ai 4, web 39, ui-tokens 3) |
| `pnpm build` | `PASSED` | Next.js production build; `/ideas/[id]` rotası |
| Route smoke | `PASSED` | `/login` 200, `/` 200, geçersiz fikir 404, geçersiz capture JSON 400 |
| `pnpm --filter @mindloom/mobile export:android` | `PASSED` | Metro Android bundle üretildi |
| `pnpm verify:sql` | `PASSED` | 20 tablo, 69 policy, 33 constraint |
| Supabase yerel pgTAP | `PASSED` | 53/53 rol matrisi + 1/1 schema smoke |
| **Web auth + DB e2e** | `PASSED` | S21 kullanıcısıyla sihirli bağlantı; iki fikir listede |
| **Mobil cihaz offline→online sync e2e** | `PASSED` | SM-G991B Android 15; uçak modu → yeniden başlatma → ~12 sn’de sync |
| Markdown/secret/whitespace | `PASSED` | CI kapıları |
| `handoff-open.ps1` | `PASSED` | Fetch/pull, install, Supabase start, env korundu, pgTAP 53/53 + smoke 1/1 |
| `handoff-close.ps1` | `PASSED` | Tüm kapılar + verify-handoff; Supabase durduruldu |

## 5. Sıradaki atomik adımlar

1. HANDOFF otomasyon PR’ını CI sonrası merge et; `handoff/automation` etiketini oluştur.
2. P2 Katman-1 zenginleştirme iskeleti: sağlayıcıdan bağımsız YZ ağ geçidi, Zod çıktı şeması ve maliyet kaydı; anahtar yoksa stub sağlayıcı.
3. P1 mobil yakalama derinleştirme: ses kaydı, kamera/görsel ve Share Sheet (cihaz hazır).
4. M05 (Gemini Connected Apps) için Android 16+ cihaz/erişim sağlandığında asistan yakalama yolunu mevcut kuyruğa bağla; erişim yoksa `BLOCKED_EXTERNAL_ACCESS`.

## 6. Blokajlar ve dış bağımlılıklar

- GitHub Actions Docker runner’ı pgTAP doğrulamasını sağlıyor; yerel Docker artık kurulu.
- GitHub Free private depoda branch protection yok; CI + PR disiplini geçerli.
- S21 **Android 15** olduğu için Android 16+ AppFunctions/Gemini uçtan uca testi bu cihazda yapılamaz.
- Gemini/Connected Apps erişimi yok; M05 uçtan uca testi blokeli.
- iPhone/Apple Developer hesabı yok; M06 Siri fiziksel cihaz testi blokeli.
- Expo Go özel şemayı açamaz; yerel Supabase redirect listesinde `exp://**` bulunmalı.
- Production veritabanı hiçbir geliştirme veya test adımında kullanılmamalıdır.

## 7. Yeni bilgisayarda gereken ortam değişiklikleri

- GitHub deposu: `https://github.com/cgportakal/mindloom`
- GitHub CLI ile `cgportakal` hesabına giriş.
- Node.js 22 LTS veya üzeri.
- pnpm 12.26.0 (`corepack prepare pnpm@12.26.0 --activate` veya global npm).
- Docker Desktop (yerel Supabase için) ve Android platform-tools (`adb`).
- `pnpm install --frozen-lockfile`.
- `pnpm supabase:start` çıktısındaki URL/anahtarlarla **uygulama bazlı** env dosyaları:
  - `apps/web/.env.local` → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `apps/mobile/.env.local` → `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- Yerel Supabase redirect listesinde `http://localhost:3000/**`, `mindloom://**` ve `exp://**` bulunmalı.
- Telefon testi için: `adb reverse tcp:54321 tcp:54321`, `tcp:54324`, `tcp:8081`; Expo Go 58.x kurulu olmalı.
- Secret değerleri Git’e veya bu dosyaya yazılmaz.
- Ayrıntılı adımlar: [`docs/09-yeni-bilgisayar-devir-rehberi.md`](./docs/09-yeni-bilgisayar-devir-rehberi.md)

## 8. Devam talimatı

1. `git fetch --tags origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1` (cihaz varsa `-Device`)
5. `HANDOFF.md`, `AGENTS.md`, `README.md`, bu dosya ve docs/09 rehberini oku.
6. P2 ürün dilimine geç: Katman-1 YZ ağ geçidi ve zenginleştirme iskeleti.
7. P1 mobil ses/kamera/Share Sheet dilimini planla.
8. M05 için Android 16+ cihaz ve Gemini erişim durumunu kontrol et; yoksa blokajı raporla.
9. Oturum sonunda `HANDOFF.md` kapanış akışını uygula, `scripts/handoff-close.ps1` ve `scripts/verify-handoff.ps1` çalıştır, bu dosyayı güncelle.

## 9. Makine devri ve kapama notu (2026-12-10)

Son kapama devri tamamlandı. Açma/kapama artık [`HANDOFF.md`](./HANDOFF.md) ve otomasyon betikleriyle yapılır.

- `main` son doğrulanmış commit: `bd23f84`; son kod commit’i: `130f431`.
- Devir etiketi: `handoff/other-computer`.
- `main` CI: `PASSED`; toplam 89 test.
- Kapatma öncesi: yerel Supabase durduruldu, Metro/web kapalı, S21 bağlantısı kesildi, çalışma ağacı temiz.
- Açık PR ve açık Issue yok.
- Yerel Supabase test verisi bu makinede kaldı; diğer bilgisayarda `pnpm supabase:reset` ile temiz başlanmalı.
- `.env.local` dosyaları Git’te yok; diğer bilgisayarda yeniden oluşturulmalı.

### Diğer bilgisayarda ilk komutlar

```powershell
git fetch --tags origin
git switch main
git pull --ff-only
pnpm install --frozen-lockfile
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Ardından `apps/web/.env.local` ve `apps/mobile/.env.local` dosyalarını `docs/09` bölüm 4’e göre oluştur.

### Sıradaki iş

1. P2 Katman-1 YZ ağ geçidi ve zenginleştirme iskeleti.
2. P1 mobil ses/kamera/Share Sheet.
3. M05 Gemini (Android 16+ cihaz/erişim bekliyor).
