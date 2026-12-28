# 09 — Yeni Bilgisayar ve Ajan Devir Rehberi

Bu rehber, MindLoom (ZihinOS) projesine **ikinci bilgisayardan** devam edecek geliştirici veya yapay zekâ ajanı (AI agent) için hazırlanmıştır.

> 🤖 **Ajanlar için:** Açma/kapama prosedürünün tek kaynağı [`HANDOFF.md`](../HANDOFF.md) dosyasıdır. Bu rehber insan odaklı kurulum ve sorun giderme ayrıntılarını içerir.
> 🎯 **Tek kural:** Projenin tek doğruluk kaynağı (single source of truth) GitHub deposudur. Dosya kopyalamak, USB bellek kullanmak veya makineye özel notlarla ilerlemek yoktur.

---

## 1. Şu anki durum

| Alan | Durum |
| :--- | :--- |
| Depo (repository) | `https://github.com/cgportakal/mindloom` — public; lisans yok, tüm haklar saklı |
| Ana dal (branch) | `main` |
| Son doğrulanan ana commit | `7068ea1` (AUD-PKG-13 kapanış PR #257; kod `6782f24` PR #256; önceki `41e1645` AUD-PKG-12 PR #251; önceki `c1bb7ae` AUD-PKG-11 PR #249; production health 200) |
| Aktif milestone (kilometre taşı) | **FAZ 4 production + server media runtime tamam; P0-1/P0-2/P0-4/P0-5, P1-1 güvenlik paketi, P1-2 canlı kabul, P1-3 gözlemlenebilirlik, P1-4 özel SMTP, Sentry SDK + org slug, P1-5 kapsam kararı, P1-7 M-AI-1..5 native UI, P1-6 NFR ölçümleri, derin denetim A1 xlsx, AUD-PKG-02..AUD-PKG-13 kapandı; kalite skill'leri proje düzeyinde aktif (20 skill); AUD-PKG-14 `BLOCKED_OTHER_MACHINE` (rapor diğer bilgisayarda, `docs/14-aud-pkg-14-devir-notu.md`); sıradaki açık dilim AUD-PERF; FAZ 5 yalnızca F5e WhatsApp (hesap yok) açık** |
| Aktif GitHub Issue | Yok — açık Issue yok |
| Açık PR (pull request) | Yok |
| Son tamamlanan | **Derin denetim AUD-PKG-13 (RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9) medya dayanıklılığı ve fan-out (2026-12-28, PR #256): mobil native streaming signed-URL upload + boyut ön kontrolü + 180 sn cancel timeout; web documents/videos raw stream upload + 60 sn timeout + gerçek bayt sayacı; sync/discard/clear/replace sonrası yerel medya silme + açılışta orphan sweep; share-intent hata temizliği; mobil/web signed URL batch (100) + sınırlı eşzamanlılık (4); mobil fikir detayı FlatList + RefreshControl, memo satır/ekler, player mount-on-play; 27 yeni Vitest, 719 Vitest + 69 node:test; cihaz smoke `NOT_RUN`** |
| Makine durumu | Kapatma için hazırlandı; Supabase/Metro/web durduruldu, portlar boş, cihaz bağlantısı kesilebilir |
| CI (sürekli entegrasyon) | GitHub Actions — tüm kapılar yeşil |

### ✅ Tamamlanan ana aşamalar

- **M00:** GitHub başlangıcı, baseline (başlangıç çizgisi) etiketi.
- **M01:** Ajan devir protokolü, OpenCode komutları ve ilk CI.
- **M02:** Vault/RLS/Storage güvenliği; 53 pgTAP testi gerçek Supabase ortamında geçti.
- **M03:** pnpm + Turborepo monorepo, Next.js web, Supabase Auth ve ilk metin yakalama.
- **M03 audit:** Next.js 16 proxy ile oturum yenileme, capture idempotency ve CI smoke testleri.
- **M04:** Mobil çevrimdışı yakalama kuyruğu, güvenli oturum saklama, idempotent sync ve gerçek birim testleri.
- **P1 (web dilimi):** İki panelli atölye, tam metin arama, aşama filtreleri ve üç panelli fikir detayı.
- **Cihaz kabulü:** Samsung Galaxy S21 (Android 15) üzerinde offline → yeniden başlatma → otomatik sync ve web e2e doğrulandı.
- **HANDOFF:** `HANDOFF.md` + `handoff-open.ps1` / `handoff-close.ps1` ile açma/kapama otomasyonu doğrulandı.
- **P2 (iskelet):** sağlayıcıdan bağımsız YZ ağ geçidi, gizlilik kilidi, Zod şeması, stub/OpenRouter sağlayıcıları ve maliyet tahmini.
- **P2 (kalıcılık):** detayda “YZ ile zenginleştir” önizlemesi, `ai_analyses` kaydı (service-role, sunucu) ve başlık/etiket uygulama; yerel Supabase e2e doğrulandı.
- **P1 (mobil medya):** ses kaydı (`expo-audio`), kamera/galeri (`expo-image-picker`), medya kuyruğu ve Storage/timeline/attachments yüklemesi; S21’de ses + galeri + kamera e2e doğrulandı, oturum yenilense de kuyruk veri kaybetmedi.
- **P1 (Share Sheet):** `expo-share-intent` + development build altyapısı; paylaşılan metin/görseller yerel kuyruğa düşer (en fazla 4 görsel).
- **P3 (Git-DAG versiyonlama):** atomik sürüm RPC'leri, sürüm paneli + rollback, satır bazlı diff, senaryo dalları (fork/switch), üç yönlü merge/çakışma çözümü, YZ sentezi sürümü ve mobil rollback.
- **D1 (belge alımı):** private `documents` bucket (25 MB), PDF/DOCX/XLSX çıkarımı, `.doc`/`.xls` LibreOffice dönüştürme, `extracted_text`, media worker belge dalı, Telegram `document`, mobil `expo-document-picker` + kuyruk v3.
- **D2 (web + OCR):** `/api/documents` multipart yükleme, fikir detayında “Belge yükle”, taranmış PDF’de ilk 10 sayfa PNG → OCR → `document_ocr`.
- **Kabul:** web yükleme tarayıcı e2e, gerçek Gemini OCR, Expo Go 58 ve EAS development build belge akışı geçti.
- **F5f (video):** private `video-captures` bucket (50 MB, MP4/WebM/MOV/M4V), web `/api/videos` + mobil `Video` seçici, `video_capture` timeline, `media_processing` worker'da `ffmpeg` ile 16 kHz mono AAC ses çıkarma → STT → `transcript_text` + `media_transcription` defteri.

### ⏳ Sıradaki iş

**Son durum:** Derin denetim AUD-PKG-13 (RES-5+RES-8+PERF-3+PERF-5+PERF-6+RES-9) medya dayanıklılığı ve fan-out PR #256 ile tamamlandı (2026-12-28; 27 yeni Vitest, 719 Vitest + 69 node:test; cihaz smoke `NOT_RUN`). Önceki: Derin denetim AUD-PKG-12 (SEC-6+UI-7+UI-9+PERF-4+PERF-9+ARC-8) web sertleştirme ve UX ince ayar PR #251 ile tamamlandı (2026-12-28; 692 Vitest + 69 node:test). Derin denetim AUD-PKG-11 (ARC-1+UI-3+UI-8) mobil i18n, liste ve erişilebilirlik PR #249 ile tamamlandı (2026-12-28; 133 mobile test, 686 Vitest + 69 node:test). Derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı PR #246 ile tamamlandı (2026-12-28; 675 Vitest + 69 node:test; export ölçümü ve cihaz smoke `NOT_RUN`). Derin denetim AUD-PKG-09 (SEC-4+SEC-11+SEC-5+SEC-12) veritabanı ve API güvenliği PR #244 ile tamamlandı (2026-12-28; 667 Vitest + 69 node:test; 314 pgTAP assertion / 26 dosya). Derin denetim AUD-PKG-08 (UI-2+RES-4+RES-7+RES-10) küçük hata yönetimi paketi PR #242 ile tamamlandı (2026-12-28; 660 Vitest + 69 node:test). Derin denetim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü PR #237 ile tamamlandı (2026-12-28; 633 Vitest + 69 node:test). Derin denetim AUD-PKG-07 (UI-1) mobil editör state desync PR #240 ile tamamlandı (2026-12-28; 639 Vitest + 69 node:test). P0-5 uzak yedek/restore, P1-1 güvenlik/sağlamlık paketi (P1-1a–d, PR #192–#198), P1-2 canlı YZ/katalog kabul turları, P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203), P1-4 özel SMTP (PR #206), P1-5 kapsam kararı + native smoke (PR #211, 2026-12-24), P1-7 M-AI-1..5 native UI (PR #215/#217/#219/#221/#223, 2026-12-26), derin denetim A1 xlsx güvenlik düzeltmesi (PR #225, 2026-12-27) ve P1-6 nicel NFR ölçümleri (PR #227, 2026-12-27; `docs/13-nfr-olcum-raporu.md`) tamamlandı. Derin denetim AUD-PKG-02 (SEC-2) stub fail-open kapatma PR #229 ile tamamlandı (2026-12-28; 602 Vitest + 69 node:test). Derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı PR #233 ile tamamlandı (2026-12-28; 614 Vitest + 69 node:test). Derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı PR #235 ile tamamlandı (2026-12-28; 618 Vitest + 69 node:test). Derin denetim AUD-PKG-10 (PERF-1+PERF-2+PERF-7) web performansı PR #246 ile tamamlandı (2026-12-28; 675 Vitest + 69 node:test). **Sıradaki iş:** **AUD-PKG-14** (kullanıcı önceliği; diğer bilgisayarda rapor bölümü bulunursa) veya **AUD-PERF — performans remediasyonu (birleşik hibrit arama + PERF-1/2/5/6/10/13)** (`docs/13-nfr-olcum-raporu.md`, `docs/10` §8). AUD-PKG-13 PR #256 ile kapandı; kalite skill'leri proje düzeyinde aktif (20 skill). **AUD-PKG-14 `BLOCKED_OTHER_MACHINE`:** rapor diğer bilgisayarda; orada ilk iş `docs/14-aud-pkg-14-devir-notu.md` §2 kontrol listesi. Kalan manuel işler/blokajlar: opsiyonel `EXPO_ACCESS_TOKEN`, F5e WhatsApp hesabı, fiziksel iPhone/Siri (`BLOCKED_DEVICE_REQUIRED`), Gemini Connected Apps; production Vercel'de Tavily/Google Places/TMDB anahtarları doğrulanmadı (TMDB için OpenLibrary/stub kabul edildi). Sentry official SDK public DSN ile etkin; dashboard canlı event `NOT_RUN`. Gmail/Workspace SMTP bilgileri Supabase Dashboard'da tutulur (`.env.local`/Vercel'e yazılmaz). Tüm sıra: `docs/10-master-yol-haritasi.md`.

### Diğer bilgisayarda PKG-14 kontrolü

- Kaynak rapor: `DERIN_DENETIM_RAPORU_BIRLESIK.md` (diğer bilgisayarda). Bu makinede bulunamadı; durum `BLOCKED_OTHER_MACHINE`.
- Adımlar ve doldurulacak PKG-14 tablosu: [`docs/14-aud-pkg-14-devir-notu.md`](./14-aud-pkg-14-devir-notu.md).
- Rapor bölümü repoya işlenmeden PKG-14 kodu yazılmaz; rapor yoksa sıradaki açık dilim AUD-PERF'tir.

---

## 2. Yeni bilgisayarda ön koşullar

### Zorunlu araçlar

1. **Git for Windows**
2. **GitHub CLI (`gh`)**
3. **Node.js 22 LTS veya üzeri**
4. **pnpm 12.26.0**
5. **Docker Desktop** → yerel Supabase (local Supabase) için zorunlu.
6. **Android platform-tools (`adb`)** → fiziksel cihaz testi için.
7. İsteğe bağlı (**eski `.doc`/`.xls` belge dönüştürme** için): **LibreOffice** — standart kurulum yolları otomatik algılanır; farklı konum için `apps/web/.env.local` içine `LIBREOFFICE_PATH` yazılır. Ayrıntı §4.1.
8. İsteğe bağlı (**video transkripti** için): **FFmpeg** — `PATH` veya yaygın Windows kullanıcı kurulumu otomatik algılanır; farklı konum için `apps/web/.env.local` içine `FFMPEG_PATH` yazılır. Ayrıntı §4.2.
9. İsteğe bağlı (yalnızca **native dev build** / Share Sheet için):
   - **JDK 17** (Temurin 17 vb.) ve `JAVA_HOME`
   - **Android SDK cmdline-tools** + şu paketler: `platforms;android-37.0`, `build-tools;37.0.0`, `ndk;27.1.12297006`, `cmake;3.22.1`
   - **ninja 1.12+** (CMake 3.22 ile gelen 1.10 uzun yolları desteklemez)
   - Depoyu **kısa ve ASCII** bir kökte tut (ör. `C:\ml`); derleme komutları `docs/09` §6’da
   - **Expo Go 58.x** → telefonda hızlı test için (dev build gerekmez)

### GitHub girişi

```powershell
gh auth login
gh auth status
```

Hesap: `cgportakal` olmalıdır.

### pnpm kurulumu

Önce Corepack (Node ile gelen paket yöneticisi) denenir:

```powershell
corepack enable
corepack prepare pnpm@12.26.0 --activate
pnpm --version
```

Corepack yoksa:

```powershell
npm install --global pnpm@12.26.0
pnpm --version
```

> 💡 Windows’ta `pnpm` bulunamazsa oturum `PATH` (komut arama yolu) ayarına şunu ekle:
> `C:\Users\<kullanıcı>\AppData\Roaming\npm`

---

## 3. Depoyu indirme ve bağımlılıkları kurma

```powershell
git clone https://github.com/cgportakal/mindloom.git
cd mindloom
pnpm install --frozen-lockfile
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1
```

`scripts/session-start.ps1` şunları kontrol eder:

- Git çalışma ağacı (working tree) temiz mi?
- Uzak dal (remote branch) ile yerel dal eşit mi?
- `PROJECT_STATE.md` mevcut ve güncel mi?
- Sıradaki iş nedir?

OpenCode kullanıyorsan aynı kontrolü şu komutla yapabilirsin:

```text
/session-start
```

---

## 4. Ortam değişkenleri (environment variables)

Expo ve Next.js env dosyalarını **kendi uygulama dizinlerinden** okur; kök `.env.local` yeterli değildir.

```powershell
Copy-Item .env.example apps/web/.env.local
Copy-Item .env.example apps/mobile/.env.local
```

`apps/web/.env.local` içine:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`apps/mobile/.env.local` içine:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
EXPO_PUBLIC_WEB_URL=http://127.0.0.1:3000   # yerel cihaz: adb reverse tcp:3000 tcp:3000; production: Vercel URL
```

YZ için **sunucu tarafı** değişkenler (asla `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` yapılmaz):

```dotenv
AI_PROVIDER=stub                 # stub | google | openrouter
AI_MODEL=gemini-3.5-flash-lite
MEDIA_PROVIDER=stub              # stub | google  (STT + OCR)
MEDIA_MODEL=gemini-3.5-flash-lite
EMBEDDING_PROVIDER=local         # local | google | openai
EMBEDDING_MODEL=gemini-embedding-001
GOOGLE_AI_API_KEY=               # Google AI Studio; asla commit edilmez
OPENROUTER_API_KEY=
AI_DAILY_USER_LIMIT=50          # kullanıcı başına 24 saatlik YZ aksiyon kotası (varsayılan 50)
SENTRY_DSN=                     # opsiyonel: server/edge SDK DSN override'ı (varsayılan proje DSN'i Kodda public client key)
SENTRY_ENVIRONMENT=             # opsiyonel: hata olayı ortam etiketi
SENTRY_TRACES_SAMPLE_RATE=0.1   # opsiyonel: trace örnekleme (0-1)
SENTRY_AUTH_TOKEN=              # opsiyonel: yalnızca source map upload (secret; .env.sentry-build-plugin ignored)
AI_COST_ALERT_DAILY_USD=5       # GitHub Actions 24 saatlik YZ maliyet alarm eşiği
AI_FAILURE_RATE_ALERT_PERCENT=25 # terminal YZ başarısızlık oranı alarm eşiği
AI_ALARM_MIN_SAMPLES=10         # başarısızlık oranı için en az terminal çağrı sayısı
SUPABASE_SERVICE_ROLE_KEY=
VAULT_UNLOCK_SECRET=             # zorunlu: Gizli Kasa web kilidi HMAC anahtarı (rastgele 32 bayt; service role key kullanılmaz)
MEDIA_CATALOG_PROVIDER=auto      # auto | stub | live
TMDB_API_KEY=                    # opsiyonel: film/dizi canlı katalog
GOOGLE_BOOKS_API_KEY=            # opsiyonel: kitaplar (boşsa/429'da OpenLibrary)
MARKET_RESEARCH_PROVIDER=auto    # auto | stub | live
TAVILY_API_KEY=                  # opsiyonel: pazar araştırması web araması (auto'da iki anahtar gerekir)
GOOGLE_PLACES_API_KEY=           # opsiyonel: Google Places API (New) rakip araması
```

`AI_PROVIDER=stub`, `MEDIA_PROVIDER=stub` ve `EMBEDDING_PROVIDER=local` anahtarsız çalışır.
`google` için `GOOGLE_AI_API_KEY` gerekir; model varsayılanı `gemini-3.5-flash-lite` (2.5-flash yeni anahtarlara kapalı), embedding `gemini-embedding-001` (1536 boyut).
`openrouter` için `OPENROUTER_API_KEY`; OpenAI embedding için `EMBEDDING_PROVIDER=openai` + `OPENAI_API_KEY` gerekir. Resmi `@sentry/nextjs` SDK'sı server/edge/client config'leriyle aktiftir; varsayılan Sentry proje DSN'i `apps/web/src/lib/sentry-config.ts` içinde public client key olarak tanımlıdır. `SENTRY_AUTH_TOKEN` yalnızca source map yüklemesi içindir (secret; repoya yazılmaz). Hatalar ayrıca `[mindloom][observability]` redakte JSON logu olarak yazılır; maliyet/başarısızlık alarm eşikleri GitHub repository variable'ları olarak da tanımlanabilir (`scripts/cost-alarm.mjs`).
`SUPABASE_SERVICE_ROLE_KEY` yalnızca web sunucusunda `ai_analyses` defterine yazmak için kullanılır; asla istemciye açılmaz. `VAULT_UNLOCK_SECRET` Gizli Kasa web kilidi için zorunludur; boş bırakılırsa kilit açma çerezi oluşturulmaz ve `/vault` yapılandırma hatası gösterir. `handoff-open.ps1` yerel Supabase anahtarını ve rastgele `VAULT_UNLOCK_SECRET` değerini `apps/web/.env.local` içine otomatik yazar.

Yerel Supabase sihirli bağlantı (magic link) akışı için `supabase/config.toml` içindeki `additional_redirect_urls` listesinde şu adresler bulunmalı:

```toml
additional_redirect_urls = ["http://localhost:3000/**", "mindloom://**", "exp://**"]
```

- `http://localhost:3000/**` → web callback
- `mindloom://**` → dev/standalone mobil build
- `exp://**` → Expo Go geliştirme oturumu

Supabase Cloud kullanılıyorsa aynı adresler panelde **Authentication → URL Configuration → Redirect URLs** altına eklenir.

### 4.1 LibreOffice (eski `.doc`/`.xls` belgeleri)

`apps/web` eski Office biçimlerini `soffice` ile geçici olarak `.docx`/`.xlsx`'e çevirir.
Windows'ta standart kurulum yolları (`%ProgramFiles%\LibreOffice\program\soffice.com/.exe` ve
`%LOCALAPPDATA%\Programs\LibreOffice\program\soffice.com/.exe`) otomatik algılanır; macOS'ta
`/Applications/LibreOffice.app/Contents/MacOS/soffice` kullanılır. Farklı bir konum için
`apps/web/.env.local` içine `LIBREOFFICE_PATH=<çalıştırılabilir-yol>` yazılır.

Yönetici yetkisi olmadan kullanıcı kapsamına çıkarma örneği (yalnızca yerel geliştirme; sürümü
güncel kararlı sürümle değiştirin ve indirilen MSI'ın SHA-256'sını doğrulayın):

```powershell
curl.exe -L --fail -o "$env:TEMP\LibreOffice_Win_x86-64.msi" `
  "https://download.documentfoundation.org/libreoffice/stable/<sürüm>/win/x86_64/LibreOffice_<sürüm>_Win_x86-64.msi"
msiexec /a "$env:TEMP\LibreOffice_Win_x86-64.msi" /qn TARGETDIR="$env:LOCALAPPDATA\Programs\LibreOffice"
& "$env:LOCALAPPDATA\Programs\LibreOffice\program\soffice.com" --version
```

Doğrulama: `pnpm --filter @mindloom/web exec vitest run src/lib/document-extraction.test.ts`
gerçek `.doc`/`.xls` fixture'larını dönüştürür; LibreOffice yoksa ilgili test `skipped` olur.
Production medya worker'ı GitHub Actions `ubuntu-latest` runner'ında `libreoffice-writer libreoffice-calc` paketlerini apt ile kurarak çalışır (PR #176; smoke run `50143975052` PASSED); Vercel `/api/media/worker` serverless runtime'ında LibreOffice yoktur (`docs/11` §5.3).

### 4.2 FFmpeg (video transkripti)

Video yüklemelerinde `media_processing` worker'ı videodan tek kanallı 16 kHz AAC sesi ayırır ve bunu
mevcut STT sağlayıcısına (`MEDIA_PROVIDER`) gönderir. `FFMPEG_PATH` tanımlıysa doğrudan o kullanılır;
Windows'ta `%LOCALAPPDATA%\Programs\ffmpeg\bin\ffmpeg.exe` ve `%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe`,
macOS'ta Homebrew yolları, Linux'ta `/usr/bin/ffmpeg` otomatik denenir; bulunamazsa `PATH` üzerindeki
`ffmpeg` çağrılır. `ffmpeg` yoksa video işleri `FFMPEG_MISSING` terminal hatasıyla arşivlenir; ses ve
belge işleri etkilenmez.

Windows'ta yönetici yetkisi olmadan kullanıcı kapsamına kurulum örneği (indirilen zip'in SHA-256'sını
doğrulayın):

```powershell
$zip = "$env:TEMP\ffmpeg-release-essentials.zip"
Invoke-WebRequest -Uri "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" -OutFile $zip
Expand-Archive -LiteralPath $zip -DestinationPath "$env:TEMP\ffmpeg-extract" -Force
$exe = Get-ChildItem "$env:TEMP\ffmpeg-extract" -Recurse -Filter ffmpeg.exe | Select-Object -First 1
$dest = "$env:LOCALAPPDATA\Programs\ffmpeg\bin"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -LiteralPath $exe.FullName -Destination (Join-Path $dest "ffmpeg.exe") -Force
& (Join-Path $dest "ffmpeg.exe") -version | Select-Object -First 1
```

Doğrulama: `pnpm --filter @mindloom/web exec vitest run src/lib/video-transcription.test.ts` (geçersiz
`FFMPEG_PATH` ile `FFMPEG_MISSING` yolu da sınanır). Production medya kuyruğu GitHub Actions `ubuntu-latest` runner'ında `ffmpeg` apt ile kurularak `media-worker-once.ts` üzerinden çalışır (PR #176; video smoke run `50143975052` PASSED); Vercel `/api/media/worker` serverless runtime'ında ffmpeg yoktur (`docs/11` §5.4).

### Geliştirme otomatik girişi

Yerel testte magic link beklemeden giriş için (yalnızca development):

```text
apps/mobile/.env.local:
EXPO_PUBLIC_DEV_AUTH_EMAIL=dev@mindloom.local
EXPO_PUBLIC_DEV_AUTH_PASSWORD=<yerel-test-parolası>

apps/web/.env.local:
NEXT_PUBLIC_DEV_AUTH_EMAIL=dev@mindloom.local
NEXT_PUBLIC_DEV_AUTH_PASSWORD=<yerel-test-parolası>
```

- Bu değerler repoda yoktur; `.env.local` gitignore’ludur.
- `NODE_ENV=production` / production build’de otomatik giriş çalışmaz.
- Test hesabı yalnızca yerel Supabase’de oluşturulur; gerçek kullanıcı hesabı kullanılmaz.

### ⚠️ Güvenlik kuralları

- ❌ `service_role` anahtarı istemciye (client) konmaz.
- ❌ Gizli anahtarlar Git’e eklenmez.
- ❌ Production (canlı) veritabanı geliştirme için kullanılmaz.
- ✅ Yalnızca publishable (istemciye açık) anahtar kullanılır.

---

## 5. Yerel Supabase ve testler

### Docker varsa (bu makinede kurulu)

```powershell
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql
pnpm supabase:stop
```

Bu makinede doğrulanan sonuç: **178 pgTAP assertion / 12 dosya + 1/1 schema smoke PASS**.
İlk `supabase:start` imaj indirmeleri nedeniyle uzun sürebilir; Docker Desktop açık olmalıdır.

### Docker yoksa

- Supabase testleri CI’da otomatik çalışır.
- Yerel tarayıcı ve cihaz e2e testi için Docker Desktop kurulması gerekir.

### Yerel e-posta kutusu

`pnpm supabase:start` çıktısındaki **Mailpit** adresini aç:

```text
http://127.0.0.1:54324
```

Magic link (sihirli bağlantı) e-postası burada görünür.

---

## 6. Projeyi çalıştırma

### Web uygulaması

```powershell
pnpm --filter @mindloom/web dev
```

Tarayıcı:

```text
http://localhost:3000
```

### İlk kabul testi

1. `/login` sayfasında e-posta gir.
2. Mailpit’te gelen magic link’e tıkla.
3. Oturum açıldığında kişisel workspace’in (çalışma alanı) oluştuğunu doğrula.
4. `Ctrl/Cmd + K` ile hızlı yakalama panelini aç.
5. Bir metin yaz ve kaydet.
6. Kaydın listede göründüğünü doğrula.
7. Aynı `clientMutationId` (istemci işlem kimliği) ile ikinci kez gönderimde çift kayıt olmadığını kontrol et.

### Mobil uygulama

```powershell
pnpm --filter @mindloom/mobile dev
```

#### Development build (Share Sheet için gerekli)

`expo-share-intent` native kod içerdiği için Expo Go’da çalışmaz. Yerel dev build için:

1. **JDK 17** kur (Temurin 17 yeterli) ve `JAVA_HOME` ayarla.
2. **Android cmdline-tools** indir, `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest` altına aç.
3. Gerekli SDK paketlerini kur (lisansları kabul et):
   ```powershell
   sdkmanager "platforms;android-37.0" "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;3.22.1"
   ```
   Gerekli sürümler `node_modules/react-native/gradle/libs.versions.toml` ve `expo-modules-core` ile uyumludur; Expo SDK yükseltmesinde yeniden kontrol et.
4. **Kısa ve ASCII bir kökten klonla.** Windows’ta CMake yolları 260 karakteri aşabildiği için depoyu uzun/Türkçe karakterli bir yolda derlemek güvenilir değildir:
   ```powershell
   git clone <depo-url> C:\ml
   cd C:\ml
   pnpm install --frozen-lockfile --node-linker hoisted
   ```
   `--node-linker hoisted`, `.pnpm/<paket>@<hash>` ara dizinlerini kaldırıp yolları kısaltır.
5. CMake 3.22’nin `CONFIGURE_DEPENDS` doğrulaması bu makinede sonsuz döngüye girebilir. Depodaki init script ile yeniden üretimi kapat:
   ```powershell
   cd C:\ml\apps\mobile\android
   .\gradlew.bat -I C:\ml\scripts\android\gradle-cmake-workaround.gradle :app:assembleDebug -PreactNativeArchitectures=arm64-v8a
   ```
   > CMake 3.22 ile gelen ninja 1.10 uzun yolları desteklemez. Gerekirse ninja 1.12+ indirip `%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe` dosyasını değiştir (eski sürümü yedekle). JDK 17’de `JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8` ayarla.
6. Native projeyi üret ve APK’yı kur (depoya commit edilmez):
   ```powershell
   pnpm --filter @mindloom/mobile exec expo prebuild --platform android --no-install
   adb install -r app\build\outputs\apk\debug\app-debug.apk
   ```
7. Metro’yu dev-client modunda başlat ve uygulamayı bağla:
   ```powershell
   pnpm --filter @mindloom/mobile exec expo start --dev-client --localhost --port 8081
   adb shell am start -a android.intent.action.VIEW -d "mindloom://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081"
   ```
8. Share Sheet testi: Galeri’de bir görsel aç → **Paylaş** → **Daha fazla** → **MindLoom**. Ayrıca metin paylaşımı da aynı kuyruğa düşer.

> `apps/mobile/android` ve `apps/mobile/ios` `.gitignore` içindedir; her makinede `expo prebuild` ile yeniden üretilir. Expo Go ile normal geliştirme akışı bozulmaz: Share Sheet köprüsü yalnızca dev build’de yüklenir. `patches/expo-share-intent@9.0.0.patch`, paylaşılan dosya bilgisi okunamadığında oluşan native çökmeyi engeller.
>
> **Native bağımlılık değişimi:** `expo-document-picker` gibi yeni native modüller eklendiğinde development build yeniden derlenmelidir; aksi halde `Cannot find native module` alınır. Yerel Android araç zinciri yoksa `eas build -p android --profile development` ile APK üretip `adb install -r <apk>` kullan. Expo Go 58 belge seçiciyi destekler; dev build yalnızca native parity ve push/Share Sheet için gerekir.

**USB + Expo Go (önerilen, magic link için en güvenilir yol):**

1. Telefonda **Geliştirici seçenekleri → USB hata ayıklama** açık olsun.
2. `adb devices` çalıştır; telefonda çıkan RSA uyarısını onayla.
3. Portları bilgisayara yönlendir:
   ```powershell
   adb reverse tcp:54321 tcp:54321
   adb reverse tcp:54324 tcp:54324
   adb reverse tcp:8081 tcp:8081
   ```
4. Metro’yu localhost modunda başlat:
   ```powershell
   pnpm --filter @mindloom/mobile exec expo start --localhost --port 8081
   ```
5. Telefonda Expo Go’yu aç ve `exp://127.0.0.1:8081` adresine git. Expo Go yoksa resmî APK: `https://github.com/expo/expo-go-releases/releases` (SDK 58 için `Expo-Go-58.0.6.apk`).
6. Sihirli bağlantı iste; Mailpit’i `http://127.0.0.1:54324` üzerinden açıp bağlantıyı telefonda aç.

> Expo Go özel `mindloom://` şemasını açamaz. Mobil uygulama Expo Go’da otomatik olarak `exp://<host>/--/auth/callback` üretir; yerel Supabase redirect listesinde `exp://**` bulunmalıdır.

### Mobil kabul testi

1. Giriş yaptıktan sonra bir fikir yaz ve **Cihaza kaydet**.
2. Uçak modunu (airplane mode) aç; test sırasında Supabase portunu da kes:
   ```powershell
   adb reverse --remove tcp:54321
   ```
3. Yeni bir fikir kaydet; kaydın yalnızca yerel kuyrukta olduğunu doğrula.
4. Uygulamayı zorla kapatıp yeniden aç; oturumun ve bekleyen kaydın korunduğunu gör.
5. Ağı geri aç ve portu geri ekle:
   ```powershell
   adb reverse tcp:54321 tcp:54321
   ```
6. Kaydın otomatik eşitlendiğini ve durumun **Eşitlendi** olduğunu kontrol et.
7. Web arayüzünde aynı fikrin göründüğünü doğrula.

> ✅ **Sonuç (2026-12-10, SM-G991B / Android 15):** Online kayıt DB’ye düştü; uçak modunda kayıt yalnızca cihazda kaldı; uygulama yeniden açıldığında korundu; ağ açıldıktan ~12 saniye sonra DB’ye senkronize oldu; web listesinde iki fikir de göründü.
>
> 🧪 Android bundle’ın derlendiğini cihaz olmadan doğrulamak için: `pnpm --filter @mindloom/mobile export:android`

### 6.1 Periyodik YZ işçisi (FR-AI-01)

Mobil yakalamalar `pgmq` kuyruğuna düşer; web yakalamaları yanıt sonrası otomatik boşalır. Yalnızca mobil birikimi için periyodik tetikleyici gerekir.

```powershell
# Web ile aynı sır (apps/web/.env.local içinde AI_WORKER_SECRET)
$env:AI_WORKER_SECRET = '<ayni-sir>'
pnpm ai:worker:once     # tek sefer (cron / Task Scheduler)
pnpm ai:worker          # 60 sn döngü, hata halinde üstel geri çekilme
```

- `AI_WORKER_URL` verilmezse `http://127.0.0.1:3000/api/ai/worker` kullanılır.
- Windows Task Scheduler: 5 dakikada bir `pnpm ai:worker:once`; Linux/macOS: `*/5 * * * * cd /path/mindloom && pnpm ai:worker:once`.
- İşçi yalnızca sayaç/JSON özeti loglar; not içeriği loglanmaz.
- Sağlayıcı anahtarı yokken stub çalışır; gerçek OpenRouter + BYOK dilim 2b olarak blokeli.

### 6.1.1 Birleşik işçi zamanlayıcısı (önerilen)

AI, medya (STT/OCR), embedding ve hatırlatıcı göndericisini tek süreçte sırayla çalıştırır.

```powershell
pnpm workers:once        # tek tur (Task Scheduler/cron)
pnpm workers             # 60 sn döngü + backoff
```

- `WORKERS=ai,media,embed,reminders` ile alt küme; `WORKER_URL_BASE` (varsayılan `http://127.0.0.1:3000`) ve `WORKER_ENV_FILE` (`apps/web/.env.local`) ayarlanabilir.
- Windows kaydı (her 1 dk, gizli):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/install-worker-task.ps1
# kaldırma
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/install-worker-task.ps1 -Remove
```

- Görev, oturum açıkken çalışır; Next.js sunucusu ve yerel Supabase açık olmalıdır.
- Linux/macOS: `*/1 * * * * cd /path/mindloom && pnpm workers:once`.

### 6.1.2 BYOK — kullanıcı kendi anahtarını ekler

Web arayüzü: `http://localhost:3000/settings/ai`

- Sağlayıcı seç (gemini/openai/openrouter), anahtarı yapıştır, isteğe bağlı model/etiket gir.
- Anahtar **Supabase Vault** içinde şifreli saklanır; tabloda yalnızca `****abcd` maskesi görünür, tarayıcıya geri dönmez.
- Worker’lar önce kullanıcının anahtarını dener (`billing_source = user_byok`), yoksa platform anahtarına düşer.
- “Kaldır” hem tablo satırını hem Vault kaydını siler.
- Sunucu tarafı okuma yalnızca `service_role` RPC’si ile yapılır; istemciye açık değildir.

### 6.1.3 Telegram yakalama kanalı

1. BotFather’dan bot oluştur, token’ı al.
1. `apps/web/.env.local` içine ekle:

```dotenv
TELEGRAM_BOT_TOKEN=123456:abc...
TELEGRAM_BOT_USERNAME=mindloom_bot
CHANNEL_LINK_SECRET=<32+ bayt rastgele>
```

1. Web arayüzünde **Ayarlar → Kanallar** → “Bağlama kodu oluştur”; çıkan kodu bottan `/start KOD` olarak gönder.
1. Botu çalıştır:

```powershell
pnpm telegram:bot        # uzun yoklama
pnpm telegram:bot:once   # tek tur (test)
```

- Metin, ses kaydı ve fotoğraf desteklenir; ses/görsel otomatik olarak STT/OCR hattına girer.
- Bot mesajları `capture_source=telegram_bot` ile kaydedilir; `tg:<chat>:<update_id>` idempotenttir.
- Webhook yerine long-polling kullanılır; sunucuya public HTTPS gerekmez.

### 6.1.4 Veri dışa aktarımı (FR-SEC-04)

- Web: ana sayfada **Dışa aktar** veya doğrudan `GET /api/export`.
- Oturum çerezi yoksa `Authorization: Bearer <access_token>` ile de çağrılabilir.
- Arşiv: `README.md`, `export.json`, `workspaces.json`, `ideas.json`, `links.json`, `attachments.json`, fikir bazlı Markdown/JSON ve `files/` medya kopyaları.
- RLS kullanıcı istemcisi kullanılır; yalnızca erişilebilen veriler paketlenir.

### 6.2 Uzak push bildirimleri (FR-REM-01)

Yerel bildirimler cihazda çalışır; uygulama kapalıyken sunucudan bildirim için **development build + FCM** gerekir. Expo Go SDK 53+ uzak push desteklemez.

#### Hazır olanlar
- EAS projesi bağlı: `@cgportakal/mindloom` (`extra.eas.projectId`).
- `eas.json` development profili (APK, developmentClient).
- `push_tokens` tablosu + RLS; uygulama giriş sonrası `getExpoPushTokenAsync` ile token kaydeder (dev build’de).
- Gönderici: `pnpm reminder:push` / `pnpm reminder:push:once` (`EXPO_ACCESS_TOKEN` opsiyonel).

#### Tamamlanan kurulum (13.12.2026)

- ✅ Firebase projesi `mindloomzihin`, Android paketi `com.mindloomzihinos.app`; `apps/mobile/google-services.json` repoda ve `android.googleServicesFile` bağlı.
- ✅ FCM V1 **servis hesabı anahtarı** EAS’e yüklendi (`eas credentials -p android` → Google Service Account). Workspace org policy’si anahtar üretimini engellediği için proje kişisel Google hesabında oluşturuldu.
- ✅ `eas build -p android --profile development` → APK cihaza kuruldu; keystore mevcut EAS kimliğinden kullanıldı.
- ✅ Expo Go tespiti `isRunningInExpoGo()` ile yapılıyor (`apps/mobile/src/lib/runtime.ts`); development build artık `expo-go` durumuna düşmüyor.
- ✅ Cihazda giriş sonrası `[push] registration registered`; `push_tokens` satırı düştü.
- ✅ `pnpm reminder:push:once` → `due 1 / messages 1 / ok 1`; bildirim panelinde “Uzak push testi” görüldü, dokunuşta fikir ekranı açıldı.

#### İşletim

- Zamanlayıcı: 1 dk’da bir `pnpm reminder:push:once` (Task Scheduler/cron) veya sürekli `pnpm reminder:push`.
- Servis hesabı anahtarı yalnızca EAS credentials’ta tutulur; repoya eklenmez. `google-services.json` istemci yapılandırmasıdır ve `.gitleaks.toml` allowlist’indedir.

---

## 7. Zorunlu kalite kontrolleri

Her değişiklikten sonra:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:sql
```

Markdown değişikliklerinde:

```powershell
npx --yes markdownlint-cli@0.50.1 --config .markdownlint.json README.md AGENTS.md CLAUDE.md PROJECT_STATE.md docs/*.md .opencode/commands/*.md
```

Oturum sonunda:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1
```

---

## 8. M04 durumu ve kalan iş

M04 tamamlandı ve `main` dalına alındı. Yeni bir değişiklik için kısa ömürlü branch aç:

```powershell
git switch main
git pull --ff-only
git switch -c feat/<kisa-isim>
```

Tamamlananlar:

1. `packages/shared` capture sözleşmesi `captureSource` ve `capturedAt` alanlarıyla genişletildi.
2. Expo SQLite kuyruk tablosu; durum (status), deneme sayısı (attempt count), yeniden deneme zamanı ve hata kodu ile oluşturuldu.
3. Yerel kayıt tamamlanmadan başarı mesajı gösterilmiyor.
4. Idempotent sync motoru `mind_nodes` ve `timeline_entries` tablolarına `client_mutation_id` ile yazıyor.
5. Exponential backoff ve geçici/kalıcı hata sınıflandırması eklendi.
6. Mobil sihirli bağlantı (magic link) kimlik doğrulaması ve derin bağlantı (deep link) geri dönüşü eklendi.
7. Android bundle export’u CI’a kalite kapısı olarak eklendi.
8. Zamanı gelen yeniden denemeler uygulama açıkken 30 saniyelik yerel kuyruk kontrolüyle otomatik tetikleniyor.
9. `expo-secure-store` tabanlı parçalı oturum saklama; belirteçler cihaz kilidiyle korunuyor ve çıkışta temizleniyor.
10. Vitest ile 276 birim testi + 9 node:test (mobil 59, shared 16, ai 31, web 168, ui-tokens 3); CI artık `pnpm test` çalıştırıyor.
11. Kuyrukta başarısız kayıt için “Yeniden dene”, eşitlenen kayıtlar için temizleme aksiyonu eklendi.
12. Backoff üst sınırı düzeltildi: gecikme artık gerçekten 5 dakikaya kadar çıkıyor.

Kalan iş:

1. Fiziksel cihaz kabul testi **tamamlandı** (2026-12-10, SM-G991B / Android 15).
2. Web auth + DB e2e **tamamlandı**; sihirli bağlantı ve canlı liste doğrulandı.
3. Reader View (FR-MED-01), metin alıntıları (FR-MED-02), sesli okuma (FR-MED-03), gömülü oynatıcı (FR-MED-04), FR-AI-01 dilim 1+2a, FR-REM-01 MVP, STT/OCR (FR-CAP-02/03), semantik bağlar (FR-VER-07) ve haftalık zihin özeti (FR-REM-02) tamamlandı. Sıradaki: gerçek sağlayıcı anahtarları veya yakalama kanalları - sıra `docs/10-master-yol-haritasi.md`.

### P1 web fikir atölyesi

- İki panelli atölye: tam metin arama (`q`), aşama filtresi (`stage`) ve fikir listesi.
- Üç panelli detay: `/ideas/[id]` üzerinde fikir listesi, ana doküman ve kronolojik akış.
- Aşamalar: `seed` (Tohum), `sprout` (Filiz), `project` (Proje), `archived` (Arşiv).
- Detay sayfasında aşama geçişi; her değişiklik `stage_change` zaman çizelgesi kaydı üretiyor.
- Detaydan mevcut fikre not ekleme; `text_note` zaman çizelgesi kaydı (20.000 karakter sınırı).
- Başlık ve ana doküman düzenleme; başlık 200, doküman 50.000 karakter sınırıyla.
- Sıradaki ürün adımı: P2 Katman-1 YZ zenginleştirme iskeleti.

---

## 9. Sık karşılaşılan sorunlar

| Sorun | Çözüm |
| :--- | :--- |
| `pnpm` bulunamıyor | `PATH`’e `C:\Users\<kullanıcı>\AppData\Roaming\npm` ekle veya global kur. |
| Turbo “package manager binary” bulamıyor | pnpm’in `PATH`’te olduğundan emin ol. |
| `.env.local` yok hatası | Her uygulama için ayrı dosya oluştur: `apps/web/.env.local` ve `apps/mobile/.env.local`. |
| Docker yok | Yerel pgTAP/e2e çalışmaz; Docker Desktop kur veya CI sonuçlarını kullan. |
| Supabase port çakışması | `pnpm supabase:stop --no-backup` çalıştır; CI tarafında retry adımı vardır. |
| `adb devices` → `unauthorized` | Telefonda **Allow USB debugging** / **Always allow** seçeneğini onayla. |
| Expo Go projeyi açmıyor | `adb reverse tcp:8081 tcp:8081` ve `expo start --localhost` kullan; URL `exp://127.0.0.1:8081` olmalı. |
| Mobil magic link `mindloom://` dönüyor | Expo Go `exp://**` ister; `supabase/config.toml` redirect listesini ve `getAuthRedirectUrl` mantığını kontrol et. |
| Oturum rastgele kapanıyor | `apps/web/src/proxy.ts` dosyasının mevcut olduğundan emin ol. |
| Capture çift kayıt oluşturuyor | `client_mutation_id` ve timeline unique constraint’ini kontrol et. |
| CI kırmızı | `gh pr checks <PR-numarası>` ile hangi işin düştüğünü gör. |

---

## 10. Bilgisayar değiştirme protokolü

### Bu bilgisayardan ayrılmadan önce

1. Tüm değişiklikleri commit et.
2. Branch’i push et.
3. `PROJECT_STATE.md` içine sıradaki işi yaz.
4. `scripts/verify-handoff.ps1` çalıştır.
5. Çalışma ağacının temiz olduğunu doğrula.

### Diğer bilgisayarda devam ederken

1. `git fetch origin`
2. `git switch main`
3. `git pull --ff-only`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/session-start.ps1`
5. `PROJECT_STATE.md` ve aktif GitHub Issue’yu oku.
6. Yeni kısa ömürlü branch aç.
7. İş bitince `/handoff` veya `scripts/verify-handoff.ps1` ile devri kapat.

---

## 11. Mevcut sınırlamalar

- 🐳 Docker Desktop bu makinede kurulu ve çalışıyor; yeni makinede de gerekir.
- 🧪 Web auth + DB capture e2e testi **geçti** (S21 kullanıcısı, sihirli bağlantı).
- 📱 Mobil offline queue ve sync cihazda **geçti**; yeniden başlatma ve otomatik sync doğrulandı.
- 🔐 Oturum belirteçleri `expo-secure-store` ile parçalı saklanıyor; Expo Go’da WebCrypto olmadığı için PKCE `plain` yöntemine düşüyor (yerel geliştirme).
- 🧪 Toplam 276 Vitest + 9 node:test var (mobil 59, shared 16, ai 31, web 168, ui-tokens 3); yalnızca `db` paketinde yer tutucu betik kaldı.
- 🎙️ Mobil ses kaydı, kamera/galeri, medya yükleme ve Share Sheet (dev build) çalışıyor.
- 🖼️ Web medya odası `/media`: imzalı URL ile ses oynatma, görsel önizleme ve indirme; tarayıcı e2e geçti.
- ⏱️ FR-MED-05: oynatıcıda “Bu saniyeye fikir bağla” ile zaman damgalı çapa; fikir detayında “Medya çapaları” ve doğru saniyeye atlayan oynatıcı bağlantısı.
- 📖 FR-MED-01 Reader View: `/reader` üzerinden makale linki eklenir, reklamsız metin çıkarılır; okuma yüzdesi kaydedilir ve kaldığı yerden devam eder.
- ✍️ FR-MED-02 metin alıntıları: seçilen metin + yorum yeni/mevcut fikre bağlanır; fikir detayında “Metin alıntıları” ve “Metne git” bağlantısı bulunur.
- 🔊 FR-MED-03 sesli okuma: yerel tarayıcı sesiyle cümle cümle dinleme, hız/ses seçimi, uygulama içi mini çalar ve kaldığı cümleden devam.
- 📺 FR-MED-04 gömülü oynatıcı: YouTube/Spotify bağlantıları nocookie/embed olarak, doğrudan ses dosyaları HTML5 oynatıcıyla medya odasında açılır.
- ⏰ FR-REM-01 MVP: doğal dil/tarih hatırlatıcı, ana sayfada “şimdi” bandı, snooze/kapat; push bildirimi yok (uygulama içi).
- 📲 FR-REM-01 cihaz bildirimi: yaklaşan hatırlatıcılar yerel bildirim olarak planlanır; dokununca ilgili fikir açılır (Expo Go’da yerel, uzak push değil).
- ☁️ Uzak push altyapısı: EAS projesi, `push_tokens` (+RLS), token kaydı ve `pnpm reminder:push` göndericisi hazır; yalnızca Firebase/FCM `google-services.json` eksik.
- 🚫 Uzak push: altyapı hazır, ancak Firebase/FCM `google-services.json` ve dev build kurulumu olmadan cihazda teslim edilemez (`BLOCKED_EXTERNAL_CREDENTIALS`).
- 📲 SM-A276B cihazında 68 sn ses kaydı Storage'a yüklendi ve aynı kayıt web medya odasında oynatıldı.
- 🧠 P2 ağ geçidi ve web önizlemesi var; gerçek OpenRouter çağrısı anahtar bekliyor, yerel stub varsayılan.
- 🖥️ Web atölyesinde arama, aşama filtresi, fikir detayı, aşama geçişi, fikre not ekleme ve doküman düzenleme var; sürüm geçmişi ve YZ zenginleştirme henüz yok.
- 📱 S21 **Android 15**; SM-A276B **Android 17** M05 cihaz testi için hazır, Gemini erişimi bekleniyor.
- 🤖 Siri / Gemini adaptörleri henüz yok.
- 🍎 Fiziksel iPhone ve Apple Developer hesabı yok.
- 🔵 Gemini Connected Apps erişimi yok.
- 🔒 Production veritabanı kullanılmıyor.

---

## 12. Makine kapama ve diğer bilgisayara geçiş (2026-12-10)

Bu makine kapatılmadan önce devir tamamlandı. Tek doğruluk kaynağı GitHub’dır; dosya kopyalanmaz.

### Kapatmadan önce yapılanlar

- `main` dalı `origin/main` ile eşitlendi; çalışma ağacı temiz.
- Tüm değişiklikler commit + push edildi; açık PR ve Issue yok.
- `handoff/other-computer` etiketi oluşturuldu.
- Yerel Supabase durduruldu; Metro ve web dev sunucuları kapalı.
- S21 USB bağlantısı kesildi; cihaz kabul testi tamamlandı.
- Yerel `.env.local` dosyaları Git’e eklenmedi.

### Otomasyon

```powershell
# Açılış: fetch/pull, install, Supabase, env, pgTAP
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1

# Açılış + cihaz (adb reverse + Expo Go kontrolü)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1 -Device

# Kapanış: tüm kapılar + verify-handoff + Supabase stop
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-close.ps1
```

Ayrıntılı karar matrisi ve ajan sırası: [`HANDOFF.md`](../HANDOFF.md).

### Diğer bilgisayarda ilk adımlar

```powershell
git fetch --tags origin
git switch main
git pull --ff-only
pnpm install --frozen-lockfile
```

Ardından `docs/09` bölüm 4’e göre **uygulama bazlı** env dosyalarını oluştur:

- `apps/web/.env.local`
- `apps/mobile/.env.local`

Supabase ve kalite kontrolleri:

```powershell
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:sql
```

### Kontrol listesi

- [ ] `git log --oneline -3` ve `git tag --list "handoff/*"` beklenen commit/tag’i gösteriyor.
- [ ] `pnpm install --frozen-lockfile` hatasız.
- [ ] `apps/web/.env.local` ve `apps/mobile/.env.local` dolu.
- [ ] `pnpm supabase:start` sonrası Studio ve Mailpit erişilebilir.
- [ ] pgTAP 53/53 + schema smoke 1/1 geçiyor.
- [ ] `pnpm lint/typecheck/test/build` geçiyor (89 test).
- [ ] Web sihirli bağlantı girişi ve fikir listesi çalışıyor.
- [ ] Fiziksel cihaz varsa `adb reverse` + Expo Go ile offline→online testi tekrarlanıyor.

### Açık işler

1. FR-AI-01 dilim 2b: OpenRouter canlı çağrı + BYOK + mobil yakalamalar için periyodik worker tetikleyicisi.
2. Gerçek medya sağlayıcıları: STT (Whisper/Groq) ve OCR; anahtar gelince `MEDIA_PROVIDER` ile devreye alınacak. Kuyruk ve UI hazır (`pnpm media:worker`).
3. Gerçek embedding sağlayıcısı: `EMBEDDING_PROVIDER=openai` + `OPENAI_API_KEY`; yerel hash sağlayıcısı varsayılan.
4. İşçi zamanlayıcıları: ✅ `pnpm workers` + `scripts/install-worker-task.ps1` (Windows Task Scheduler). Production’da cron/servis olarak çalıştırılacak.
5. FR-SEC-04 tam veri dışa aktarımı (MD+JSON ZIP) veya FR-MED-06 TMDB/kitap kartları.
6. M05 Gemini (SM-A276B Android 17 hazır; Gemini/Connected Apps erişimi bekleniyor).
7. M06 Siri (Apple Developer/iPhone bekliyor).
