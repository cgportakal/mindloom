# 09 — Yeni Bilgisayar ve Ajan Devir Rehberi

Bu rehber, MindLoom (ZihinOS) projesine **ikinci bilgisayardan** devam edecek geliştirici veya yapay zekâ ajanı (AI agent) için hazırlanmıştır.

> 🎯 **Tek kural:** Projenin tek doğruluk kaynağı (single source of truth) GitHub deposudur. Dosya kopyalamak, USB bellek kullanmak veya makineye özel notlarla ilerlemek yoktur.

---

## 1. Şu anki durum

| Alan | Durum |
| :--- | :--- |
| Depo (repository) | `https://github.com/cgportakal/mindloom` — private (özel) |
| Ana dal (branch) | `main` |
| Son doğrulanan ana commit | `b7c4f1c` (doküman düzenleme merge) |
| Aktif milestone (kilometre taşı) | **P1 — Fikir atölyesi** (web dilimi tamamlandı); M05 harici erişim bekliyor |
| Aktif GitHub Issue | Yok — M04 Issue #19 kapandı |
| Açık PR (pull request) | Yok |
| Son tamamlanan | **P1 web fikir atölyesi (ilk dilim) + M04 sertleştirme** |
| CI (sürekli entegrasyon) | GitHub Actions — tüm kapılar yeşil |

### ✅ Tamamlanan ana aşamalar

- **M00:** GitHub başlangıcı, baseline (başlangıç çizgisi) etiketi.
- **M01:** Ajan devir protokolü, OpenCode komutları ve ilk CI.
- **M02:** Vault/RLS/Storage güvenliği; 53 pgTAP testi gerçek Supabase ortamında geçti.
- **M03:** pnpm + Turborepo monorepo, Next.js web, Supabase Auth ve ilk metin yakalama.
- **M03 audit:** Next.js 16 proxy ile oturum yenileme, capture idempotency ve CI smoke testleri.
- **M04:** Mobil çevrimdışı yakalama kuyruğu, güvenli oturum saklama, idempotent sync ve gerçek birim testleri.
- **P1 (web dilimi):** İki panelli atölye, tam metin arama, aşama filtreleri ve üç panelli fikir detayı.

### ⏳ Sıradaki iş

**P1 — Fikir atölyesi:** Web dilimi `main` dalında. Sıradaki ürün adımı, **P2 Katman-1 YZ zenginleştirme iskeleti**. Mobil çevrimdışı kabul testi cihaz/emülatör bekliyor. **M05 — Gemini Connected Apps** harici erişim bekliyor.

---

## 2. Yeni bilgisayarda ön koşullar

### Zorunlu araçlar

1. **Git for Windows**
2. **GitHub CLI (`gh`)**
3. **Node.js 22 LTS veya üzeri**
4. **pnpm 12.26.0**
5. İsteğe bağlı ama önerilen:
   - **Docker Desktop** → yerel Supabase (local Supabase) için
   - **Android Studio / SDK** → mobil geliştirme için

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

`.env.example` dosyasını `.env.local` olarak kopyala:

```powershell
Copy-Item .env.example .env.local
```

İçine **yerel Supabase** veya **Supabase Cloud development** (bulut geliştirme) bilgilerini yaz:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Mobil uygulama yalnızca `EXPO_PUBLIC_*` değişkenlerini okur. Mobil sihirli bağlantı (magic link) akışının çalışması için Supabase panelinde **Authentication → URL Configuration → Redirect URLs** listesine şu adresi ekle:

```text
mindloom://auth/callback
```

Yerel web akışı için `http://localhost:3000/auth/callback` adresi de listede olmalıdır.

### ⚠️ Güvenlik kuralları

- ❌ `service_role` anahtarı istemciye (client) konmaz.
- ❌ Gizli anahtarlar Git’e eklenmez.
- ❌ Production (canlı) veritabanı geliştirme için kullanılmaz.
- ✅ Yalnızca publishable (istemciye açık) anahtar kullanılır.

---

## 5. Yerel Supabase ve testler

### Docker varsa

```powershell
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql
pnpm supabase:stop
```

### Docker yoksa

- Supabase testleri CI’da otomatik çalışır.
- Yerel tarayıcı e2e testi (uçtan uca test) için Docker Desktop kurulması gerekir.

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

- Terminalde çıkan QR kodu Expo Go ile okut veya Android emülatöründe aç.
- İlk açılışta e-posta ile sihirli bağlantı iste; bağlantı `mindloom://auth/callback` üzerinden uygulamaya dönmelidir.
- Docker varsa yerel Supabase’in Mailpit adresinden bağlantıyı al: `http://127.0.0.1:54324`.

### Mobil kabul testi

1. Giriş yaptıktan sonra bir fikir yaz ve **Cihaza kaydet**.
2. Uçak modunu (airplane mode) aç, yeni bir fikir kaydet.
3. Uygulamayı kapatıp aç; kaydın yerel kuyrukta (local queue) durduğunu doğrula.
4. Ağ bağlantısını geri aç; kaydın otomatik eşitlendiğini ve durumun **Eşitlendi** olduğunu kontrol et.
5. Aynı kaydı ikinci kez göndermeyi dene; veritabanında çift `mind_nodes` veya `timeline_entries` oluşmamalı.
6. Web arayüzünde aynı fikrin göründüğünü doğrula.

> 🧪 Android bundle’ın derlendiğini cihaz olmadan doğrulamak için: `pnpm --filter @mindloom/mobile export:android`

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
10. Vitest ile 86 birim testi (mobil 27, shared 16, ai 4, web 39); CI artık `pnpm test` çalıştırıyor.
11. Kuyrukta başarısız kayıt için “Yeniden dene”, eşitlenen kayıtlar için temizleme aksiyonu eklendi.
12. Backoff üst sınırı düzeltildi: gecikme artık gerçekten 5 dakikaya kadar çıkıyor.

Kalan iş:

1. Fiziksel cihaz veya emülatörde yukarıdaki mobil kabul testini çalıştır.
2. Gerçek Supabase oturumu ve RLS ile uçtan uca (end-to-end) doğrulama yap.
3. Sonuçları `PROJECT_STATE.md` doğrulama tablosuna işle; cihaz testi yapılmadıysa `NOT_RUN` yaz.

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
| `.env.local` yok hatası | `.env.example` dosyasını kopyala ve Supabase bilgilerini doldur. |
| Docker yok | Yerel pgTAP/e2e çalışmaz; CI sonuçlarını kullan. |
| Supabase port çakışması | Çalışan eski Supabase konteynerlerini `pnpm supabase:stop --all` ile durdur. |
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

- 🐳 Yerel Docker Desktop kurulu değil.
- 🧪 Web auth + DB capture tarayıcı e2e testi henüz çalıştırılmadı.
- 📱 Mobil offline queue ve sync kodu hazır; cihaz/emülatör uçtan uca testi henüz çalıştırılmadı.
- 🔐 Oturum belirteçleri `expo-secure-store` ile parçalı saklanıyor; web’de SQLite anahtar-değer yedeği kullanılıyor.
- 🧪 Toplam 86 Vitest testi var (mobil 27, shared 16, ai 4, web 39); `db` ve `ui-tokens` paketlerindeki test betikleri hâlâ yer tutucu.
- 🖥️ Web atölyesinde arama, aşama filtresi, fikir detayı, aşama geçişi, fikre not ekleme ve doküman düzenleme var; sürüm geçmişi ve YZ zenginleştirme henüz yok.
- 🤖 Siri / Gemini adaptörleri henüz yok.
- 🍎 Fiziksel iPhone ve Apple Developer hesabı yok.
- 🔵 Gemini Connected Apps erişimi yok.
- 🔒 Production veritabanı kullanılmıyor.
