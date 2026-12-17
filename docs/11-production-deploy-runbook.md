# MindLoom Production Deploy, Yedekleme ve İzleme Runbook'u

> **Durum (2026-12-17):** FAZ 4a/4b hazırlık dilimi. Bu depoda deploy, yedekleme, sağlık ucu ve
> worker cron altyapısı hazırdır; repository tarafı `pnpm verify:production` ile doğrulanır.
> Supabase Cloud şeması 2026-12-17'de uygulandı/doğrulandı (35 migration satırı, 6 private bucket,
> eksik RLS/security_invoker 0). Supabase projesi Free planındadır; otomatik yedek/PITR yoktur ve
> kullanıcı bu riski 2026-12-17'de yazılı olarak kabul etmiştir (`ACCEPTED_RISK`, §10.1). Uzak
> `backup:db`/restore tatbikatı `SUPABASE_DB_URL` olmadığı için `NOT_RUN`dur. Vercel hesabı/CLI
> token'ı ve GitHub repository değişken/secret'ları bu ortamda tanımlı olmadığı için Vercel deploy
> ve cron tetiklemesi **`BLOCKED_CREDENTIALS_REQUIRED`** durumundadır.
>
> **Kural:** Production veritabanı hiçbir geliştirme/test verisiyle kirletilmez. Her migration
> önce yerel `supabase db reset` + `pnpm supabase:test` ile doğrulanır, sonra `supabase db push
> --dry-run` çıktısı incelenerek push edilir.

## 1. Kapsam ve Ön Koşullar

- Production Supabase projesi (ayrı workspace, güçlü DB şifresi, günlük yedek + PITR).
- Vercel projesi (GitHub deposu `cgportakal/mindloom`, Root Directory `apps/web`).
- GitHub repository ayarları: Actions için ortam değişkeni/secret'ları.
- Yerel kalite kapıları yeşil: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
  `pnpm verify:sql`, `pnpm verify:production`, `pnpm supabase:test`.
- Migration sırası yerel temiz kurulumla doğrulanmış olmalı (`pnpm supabase:reset`).

## 2. Ortam Değişkenleri Matrisi

| Değişken | Nerede | Gizli mi | Açıklama |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel (Production/Preview) | Hayır | Production Supabase URL'i. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel (Production/Preview) | Hayır | Anon/publishable anahtar. |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (server-only), GitHub Actions secret | **Evet** | Ledger/worker/reminder yazımları. Asla `NEXT_PUBLIC_*` yapılmaz. |
| `SUPABASE_DB_URL` | Yalnızca yedekleme makinesi/CI ortamı | **Evet** | Session pooler bağlantı adresi; yalnızca `backup:db` için. |
| `AI_PROVIDER` / `AI_MODEL` | Vercel | Hayır | Production'da `stub` yerine `google`, `openrouter` veya seçilen sağlayıcı. |
| `GOOGLE_AI_API_KEY` / `OPENROUTER_API_KEY` | Vercel (server-only) | **Evet** | Sağlayıcı anahtarı; asla `NEXT_PUBLIC_*` yapılmaz. |
| `MEDIA_PROVIDER` / `MEDIA_MODEL` | Vercel | Hayır | STT/OCR sağlayıcısı (`google` veya `stub`). |
| `EMBEDDING_PROVIDER` / `EMBEDDING_MODEL` | Vercel | Hayır | Embedding sağlayıcısı (`google`, `openai` veya `local`). |
| `OPENAI_API_KEY` | Vercel (server-only) | **Evet** | Yalnızca OpenAI embedding seçilirse. |
| `MARKET_RESEARCH_PROVIDER` | Vercel | Hayır | `auto` / `live` / `stub`. |
| `TAVILY_API_KEY` / `GOOGLE_PLACES_API_KEY` | Vercel (server-only) | **Evet** | Canlı pazar araştırması anahtarları. |
| `MEDIA_CATALOG_PROVIDER` | Vercel | Hayır | Film/dizi/kitap kartları: `auto` / `live` / `stub`. |
| `TMDB_API_KEY` | Vercel (server-only) | **Evet** | TMDB v3 API anahtarı; yoksa film/dizi auto modda stub. |
| `GOOGLE_BOOKS_API_KEY` | Vercel (server-only) | **Evet** | Opsiyonel Google Books anahtarı; hata/boş sonuçta OpenLibrary yedeği. |
| `AI_WORKER_SECRET` | Vercel (server-only), GitHub Actions secret | **Evet** | Worker uçlarının `x-mindloom-worker-secret` başlığı. |
| `VAULT_UNLOCK_SECRET` | Vercel (server-only) | **Evet** | Gizli Kasa web kilit çerezi HMAC anahtarı (opsiyonel; boşsa service role key kullanılır; production'da ayrı rastgele değer önerilir). |
| `TELEGRAM_BOT_TOKEN` / `CHANNEL_LINK_SECRET` | Vercel + Telegram bot işçisi (server-only) | **Evet** | Telegram yakalama kanalı. |
| `EXPO_ACCESS_TOKEN` | GitHub Actions secret | **Evet** | Expo push güvenlik token'ı (opsiyonel). |
| `LIBREOFFICE_PATH` | Web çalışma zamanı (server-only) | Hayır | Eski `.doc`/`.xls` dönüştürme için LibreOffice yolu (opsiyonel; standart yollar otomatik algılanır). |
| `FFMPEG_PATH` | Web çalışma zamanı (server-only) | Hayır | Video transkripti için ffmpeg yolu (opsiyonel; `PATH` ve yaygın kurulum yolları otomatik denenir). |
| `NEXT_PUBLIC_DEV_AUTH_*` / `EXPO_PUBLIC_DEV_AUTH_*` | Production'da **boş** | Hayır | Otomatik test girişi yalnızca yerel geliştirme içindir. |

GitHub Actions repository değişkenleri: `MINDLOOM_WEB_URL` (`https://<domain>`),
`MINDLOOM_SUPABASE_URL` (`https://<project-ref>.supabase.co`).
GitHub Actions secret'ları: `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `EXPO_ACCESS_TOKEN`.
Secrets yalnızca platform secret deposunda tutulur; repoya, `.env.example` değerlerine veya
loglara yazılmaz.

## 3. Supabase Cloud: Proje, Migration ve RLS

### 3.1 Proje Oluşturma

1. Supabase Dashboard'da yeni bir production organizasyonu/projesi aç; bölgeyi kullanıcı kitlesine
   yakın seç ve DB şifresini parola yöneticisine kaydet.
2. Dashboard'dan Project Ref, API URL, publishable (anon) anahtar ve service role anahtarını al;
   service role anahtarını yalnızca Vercel/GitHub secret olarak kullan.
3. Authentication > URL Configuration: Site URL `https://<domain>`, Redirect URLs
   `https://<domain>/**` ve `mindloom://**`. Anonymous sign-in kapalı; production e-posta teslimi
   için özel SMTP yapılandır.
4. Database > Backups: günlük otomatik yedekleri ve mümkünse Point-in-Time Recovery (PITR)
   seçeneğini aç. Saklama süresini (en az 7 gün günlük) kurulum notuna yaz.

### 3.2 Link ve Migration Öncesi Kapılar

```powershell
pnpm exec supabase login
pnpm exec supabase link --project-ref <PROJECT_REF>
pnpm exec supabase db push --dry-run
```

- `--dry-run` çıktısındaki migration listesi, yerel `supabase/migrations` sırasıyla birebir
  eşleşmelidir. Yeni migration varsa önce yerel `pnpm supabase:reset` ve `pnpm supabase:test`
  çalıştırılır; `pnpm verify:sql` hatasız olmalıdır.
- Onay sonrası uygulama:

```powershell
pnpm exec supabase db push --yes
```

- Migration geri alma (down) yerine ileri düzeltme migration'ı yazılır; production'a asla
  `supabase db reset` uygulanmaz.

### 3.3 RLS ve Şema Doğrulaması

Production SQL Editor'de aşağıdaki sorgular çalıştırılır. İlk iki sorgu **0 satır** dönmelidir.

```sql
-- RLS kapalı public tablolar
select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not c.relrowsecurity;

-- security_invoker olmayan public view'lar
select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'v'
  and not coalesce('security_invoker=true' = any(c.reloptions), false);
```

Beklenen bucket'lar `article-snapshots`, `audio-notes`, `documents`, `exports`,
`video-captures` ve `visual-captures` olmalı ve hepsi `public = false` olmalıdır:

```sql
select id, public, file_size_limit
from storage.buckets
order by id;
```

Ek kontroller: `select count(*) from pg_policies where schemaname = 'public';` beklenen politika
sayısını (yerel migration sonrası sayı) verir; `private` şemasındaki `SECURITY DEFINER`
fonksiyonlarda `set search_path = ''` ve `revoke execute` kuralları `pnpm verify:sql` ile
denetlenmiştir. Storage bucket'ları migration tarafından oluşturulur; dosya boyutu ve MIME
sınırları (`audio-notes` 50 MiB, `visual-captures` 20 MiB, `video-captures` 50 MiB,
`article-snapshots` 20 MiB, `exports` 500 MiB, `documents` 25 MiB) dashboard'da teyit edilir.

## 4. Yedekleme ve Geri Yükleme

### 4.1 Yerel Yedek Alma ve Doğrulama

`backup:db` komutu `supabase db dump` ile üç dosya üretir (`schema.sql`, `data.sql`, `roles.sql`)
ve yanına boyut + SHA-256 içeren `manifest.json` yazar. Çıktılar `backups/` altında tutulur ve
gitignore kapsamındadır; secret veya bağlantı URL'i manifest'e yazılmaz.

```powershell
pnpm backup:db:local -- --out-dir backups --label manual-drill
pnpm verify:backup backups/<YYYYMMDDTHHmmssZ>-manual-drill
```

### 4.2 Uzak (Production) Yedek

- Supabase günlük otomatik yedeğine ek olarak haftalık çevrimdışı kopya alınır.
- **Risk kabulü (2026-12-17):** Production Supabase projesi Free planındadır; otomatik günlük
  yedek ve PITR yoktur (`LAST BACKUP: No backups`). Kullanıcı bu durumda devam riskini yazılı
  kabul etmiştir (§10.1). `SUPABASE_DB_URL` sağlandığında bu bölümdeki haftalık uzak `backup:db`
  ve restore tatbikatı yine çalıştırılmalıdır.
- `SUPABASE_DB_URL` değeri Dashboard > Connect > Session pooler bağlantı adresidir
  (`sslmode=require`); yalnızca yedekleme kabuğunda geçici ortam değişkeni olarak tutulur.

```powershell
$env:SUPABASE_DB_URL = '<SESSION_POOLER_URI>'
pnpm backup:db -- --out-dir backups-prod --label weekly
pnpm verify:backup backups-prod/<YYYYMMDDTHHmmssZ>-weekly
Remove-Item Env:\SUPABASE_DB_URL
```

- Yedek klasörü şifreli bir diskte/bulut kasasında saklanır; erişim yalnızca proje sahibindedir.
- Önerilen saklama: 7 günlük, 4 haftalık, 12 aylık kopya.
- `supabase db dump` depolama nesnelerinin (Storage dosya içeriği) baytlarını değil, DB
  metadata'sını yedekler. Storage dosyaları için Supabase Storage yedekleme/çoğaltma politikası
  ayrıca uygulanır.
- Production yedeği hiçbir zaman geliştirme makinesine geri yüklenmez; geri yükleme tatbikatı
  ayrı bir Scratch Supabase projesinde/veritabanında yapılır.

### 4.3 Geri Yükleme Tatbikatı

1. Boş bir Scratch Supabase projesi veya ayrı veritabanı oluştur (production'a dokunma).
2. Şema, veri ve rol ayarlarını sırayla yükle; her adımda `ON_ERROR_STOP=1` kullan:

   ```powershell
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f schema.sql
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f data.sql
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f roles.sql
   ```

3. RLS ve şema doğrulama sorgularını Scratch projesinde tekrarla; kritik tablo satır sayılarını
   (`mind_nodes`, `timeline_entries`, `ai_analyses`, `project_tasks`) production ile karşılaştır.
4. Tatbikat tarihini/sonucunu `PROJECT_STATE.md` doğrulama tablosuna işle; başarısız adım varsa
   yedek formatını düzeltmeden production yedeği geçerli sayılmaz.

## 5. Vercel Web Deploy

### 5.1 Proje Ayarları

- Vercel > Add Project > GitHub `cgportakal/mindloom` deposunu içe aktar.
- Framework Preset: **Next.js**. Root Directory: **`apps/web`**. Install Command: otomatik
  (`pnpm install --frozen-lockfile`, pnpm workspace kökten algılanır). Build Command: otomatik
  `next build`. Node.js sürümü: **22** (proje `engines.node >= 22`).
- Environment Variables: Bölüm 2'deki tabloya göre Production kapsamına ekle. Preview kapsamı
  mümkünse ayrı bir staging Supabase projesine bağlanır; aynı production projesi kullanılacaksa
  Preview deploy'ları dış kullanıcılara açılmaz.
- `NEXT_PUBLIC_DEV_AUTH_EMAIL`, `NEXT_PUBLIC_DEV_AUTH_PASSWORD` ve
  `EXPO_PUBLIC_DEV_AUTH_*` production/preview ortamlarında tanımlanmaz (boş bırakılır).
- Deployment koruması: production dalı `main`; PR preview'ları otomatik oluşur.

### 5.2 Deploy Sonrası Doğrulama

```powershell
curl.exe -fsS https://<domain>/api/health
curl.exe -fsS -o NUL -w "%{http_code}`n" https://<domain>/login
curl.exe -sI https://<domain>/login
```

- `/api/health` `200` ve `{"status":"ok","service":"mindloom-web","checks":{"database":"ok"},...}`
  döndürmelidir. Supabase erişilemezse `503` + `status: "degraded"` döner (cache'lenmez).
- `curl -sI` yanıtında `x-content-type-options: nosniff`, `x-frame-options: DENY`,
  `referrer-policy`, `permissions-policy` ve production'da
  `strict-transport-security: max-age=31536000; includeSubDomains` başlıkları görünmelidir;
  `x-powered-by` başlığı olmamalıdır.
- Sihirli bağlantı girişi, Ctrl+K yakalama, medya yükleme ve bir YZ aksiyonu duman testinden
  geçirilir; `ai_analyses` maliyet kaydı oluştuğu doğrulanır.

### 5.3 Eski Office Belgeleri (LibreOffice)

`.doc` ve `.xls` yüklemeleri `soffice` ile geçici `.docx`/`.xlsx` dosyalarına çevrilir.
Standart Vercel serverless çalışma zamanında LibreOffice kurulu değildir; bu iki biçim
`CONVERTER_MISSING` ile reddedilir (PDF/DOCX/XLSX etkilenmez). Eski Office belgelerini production'da
desteklemek için `/api/media/worker` işini LibreOffice kurulu bir container/VM üzerinde çalıştırın
(veya web uygulamasını böyle bir runtime'da barındırın) ve farklı konumdaysa `LIBREOFFICE_PATH`
değişkenini tanımlayın. Windows/macOS'ta standart kurulum yolları otomatik algılanır. Dağıtım
sonrası bir `.doc` ve `.xls` yüklemesiyle `extracted_text` oluştuğu doğrulanır.

### 5.4 Video Transkripti (FFmpeg)

Yüklenen videolar (`video-captures`, 50 MiB, MP4/WebM/MOV/M4V) `media_processing` kuyruğuna girer.
Worker videoyu indirdikten sonra `ffmpeg` ile tek kanallı 16 kHz AAC sesi ayırır ve mevcut STT
sağlayıcısına (`MEDIA_PROVIDER`) gönderir; transkript `timeline_entries.transcript_text` alanına
ve maliyet defterine (`media_transcription`) yazılır. `ffmpeg` yerelde çalışır; gizlilik kilidi
(`is_vault` / `allow_ai_processing=false`) sağlayıcı çağrısından önce uygulanır.

Standart Vercel serverless çalışma zamanında ffmpeg kurulu değildir; bu durumda video işleri
`FFMPEG_MISSING` ile başarısız arşivlenir (ses ve belge işleri etkilenmez). Production'da video
transkriptini desteklemek için `/api/media/worker` işini ffmpeg kurulu bir container/VM üzerinde
çalıştırın veya web uygulamasını böyle bir runtime'da barındırın; farklı konumdaysa `FFMPEG_PATH`
tanımlayın. Dağıtım sonrası kısa bir test videosu yüklenip `transcript_text` oluştuğu doğrulanır.

## 6. Production Worker Zamanlayıcı (Cron)

`.github/workflows/production-workers.yml` her 5 dakikada bir çalışır ve `workflow_dispatch` ile
elle de tetiklenebilir. `MINDLOOM_WEB_URL` repository değişkeni boşsa iş atlanır (güvenli varsayılan);
doluysa sırasıyla `/api/ai/worker`, `/api/media/worker`, `/api/embed/worker` uçlarını
`x-mindloom-worker-secret: $AI_WORKER_SECRET` başlığıyla POST eder ve `scripts/reminder-push.mjs
--once` ile vadesi gelen hatırlatıcıları gönderir. Eşzamanlılık grubu (`production-workers`)
çakışan turları engeller.

- Gerekli GitHub ayarları: Bölüm 2'deki repository değişkenleri ve secret'ları.
- İlk doğrulama: Actions > Production workers > Run workflow; üç uç ve reminder adımı yeşil
  olmalıdır.
- Telegram botu (`scripts/telegram-bot.mjs`) uzun ömürlü polling sürecidir; GitHub Actions cron
  yerine küçük ve sürekli bir konteyner/VM süreci olarak çalıştırılır veya webhook moduna
  taşınır. Bu adım FAZ 4b kapsamında ayrıca izlenir.
- Yerel Windows için `scripts/install-worker-task.ps1` Task Scheduler görevi yerel geliştirmede
  kullanılmaya devam eder; production'da kullanılmaz.

## 7. İzleme, Maliyet ve Alarmlar

- **Uptime:** Harici izleme servisi `https://<domain>/api/health` adresini 1–5 dakikada bir
  yoklar; 2 ardışık `503` veya zaman aşımında alarm üretir.
- **Actions:** `production-workers` başarısızlıkları GitHub bildirimleriyle izlenir; 3 ardışık
  hatada sahip bilgilendirilir.
- **Vercel:** Başarısız deployment ve fonksiyon hata oranı bildirimleri açılır.
- **Supabase:** DB boyutu, bağlantı sayısı, Storage kullanımı ve yedek durumu dashboard'dan
  haftalık kontrol edilir; kota uyarıları etkinleştirilir.
- **YZ maliyet defteri:** Her YZ çağrısı `ai_analyses` tablosuna token ve tahmini maliyet yazar.
  `workspaces.monthly_ai_credit_limit_usd` alanı veri modelinde mevcuttur ancak gateway'de
  otomatik bütçe kesintisi henüz uygulanmamıştır; aylık maliyet raporu ve eşik alarmı FAZ 4c'de
  tamamlanır:

```sql
select date_trunc('month', created_at) as month,
       count(*) as calls,
       round(sum(estimated_cost_usd), 4) as total_usd
from public.ai_analyses
where created_at >= date_trunc('month', now())
group by 1;
```

- **Repo kapısı:** Her PR'da `pnpm verify:production` ve CI quality işi production hazırlık
  kontrolünü çalıştırır.

## 8. Go-Live Kontrol Listesi

- [ ] Yerel kapılar yeşil: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
  `pnpm verify:sql`, `pnpm verify:production`.
- [ ] Supabase Cloud projesi açıldı; `supabase db push --dry-run` incelendi ve `supabase db push`
  uygulandı; tüm migration'lar kayıtlı.
- [ ] Production RLS/şema sorguları 0 eksik döndü; 6 storage bucket `public=false` (`video-captures` dahil).
- [ ] Auth Site URL / redirect URLs / SMTP / anonymous kapalı ayarları yapıldı.
- [ ] Günlük yedek + PITR açık; uzak yedek alındı ve `verify:backup` ile doğrulandı; restore
  tatbikatı Scratch projede geçti. *(2026-12-17: Free plan/otomatik yedek yok, risk yazılı kabul
  edildi — `ACCEPTED_RISK`; uzak yedek + restore tatbikatı `NOT_RUN`.)*
- [ ] Vercel production deploy yeşil; env değişkenleri yalnızca gerekli kapsamlarda tanımlı;
  dev auth değişkenleri yok.
- [ ] `/api/health` `200` + tüm güvenlik başlıkları doğrulandı.
- [ ] Eski `.doc`/`.xls` desteği gerekiyorsa production çalışma zamanında LibreOffice kurulu ve bir
  yükleme ile `extracted_text` doğrulandı (yoksa `CONVERTER_MISSING` beklenir).
- [ ] Video transkripti gerekiyorsa worker çalışma zamanında ffmpeg kurulu ve bir video yüklemesiyle
  `transcript_text` doğrulandı (yoksa `FFMPEG_MISSING` beklenir).
- [ ] GitHub değişken/secret'ları tanımlı; `production-workers` manuel tetiklemesi yeşil.
- [ ] Uptime ve hata alarmları etkin; ilk maliyet/usage kontrolü yapıldı.
- [ ] Mobil EAS production profili production Supabase URL/anahtarına yönlendirildi (ayrı dilim).

## 9. Rollback ve Olay Müdahalesi

- **Web:** Vercel > Deployments > önceki yeşil deployment > Promote/Rollback; env değişikliği
  nedeniyleyse değişkeni geri alıp yeniden deploy et.
- **Veritabanı:** Migration'lar ileri uyumludur; geri alma yerine düzeltici migration yazılır.
  Veri kaybı varsa PITR ile yeni bir instance'a kurtarma yapılır, doğrulama sonrası DNS/bağlantı
  yönlendirilir; doğrudan production üzerine restore denenmez.
- **Secret sızıntısı:** Supabase service role/anon anahtarlarını ve sağlayıcı API anahtarlarını
  dashboard'dan rotate et; Vercel/GitHub secret'larını güncelle; `gitleaks` geçmişini kontrol et
  ve gerekirse geçmişten temizle.
- **Worker durması:** Actions turunu elle çalıştır (`workflow_dispatch`); kuyruk birikimi
  dashboard'dan `pgmq` kuyruk uzunluğu ile kontrol edilir.

## 10. Yerel Doğrulama Kaydı (Bulut Erişimi Olmadan)

Bu ortamda çalıştırılan ve geçen kontroller:

- `pnpm verify:production` (repository hazırlık matrisi).
- `pnpm backup:db:local -- --out-dir backups` + `pnpm verify:backup` (yerel dump + manifest
  hash doğrulaması) ve Scratch veritabanına geri yükleme tatbikatı.
- `pnpm test` (yeni script ve sağlık ucu birim testleri dahil), `pnpm lint`, `pnpm typecheck`,
  `pnpm build`; production sunucuda `/api/health` ve güvenlik başlığı duman testi.

Güncelleme (2026-12-17): Supabase Cloud şeması Supabase MCP ile uygulandı/doğrulandı —
`supabase_migrations.schema_migrations` 35 satır (`20261216000100 video_captures` dahil),
6 private bucket (`video-captures` 50 MiB dahil), eksik RLS/`security_invoker` 0, 87 politika,
veri tabloları 0 satır.

Bulut erişimi gerektiren ve **`NOT_RUN`** durumunda olan adımlar:

- `supabase link`, `supabase db push --dry-run`, `supabase db push --yes` (Supabase CLI token'ı yok;
  şema Supabase MCP ile uygulandı).
- Supabase Cloud otomatik yedek/PITR etkinleştirme ve uzak `backup:db` + restore tatbikatı
  (Free plan + `SUPABASE_DB_URL` yok; risk yazılı kabul edildi, §10.1).
- Vercel proje oluşturma/deploy (Vercel hesabı/CLI token yok).
- GitHub Actions production worker ilk tetiklemesi (production URL ve secret'lar yok).

### 10.1 Risk Kabul Kaydı — Supabase Cloud Yedekleme/PITR (2026-12-17)

- **Kapsam:** Production Supabase projesi `MindLoomZihinOS` (`FREE` plan), otomatik günlük
  yedek ve Point-in-Time Recovery (PITR) kapalı; dashboard `LAST BACKUP: No backups`.
- **Karar:** Kullanıcı, projeyi Pro plana yükseltmek yerine Free plan/otomatik yedeksiz devam
  riskini 2026-12-17'de yazılı olarak kabul etti (`ACCEPTED_RISK`).
- **Kabul edilen risk:** Veri kaybı, hatalı migration/operasyon veya projenin hareketsizlik
  nedeniyle duraklatılması durumunda otomatik yedek/PITR ile kurtarma yapılamaz.
- **Açık kalan doğrulamalar:** Uzak `backup:db` (haftalık çevrimdışı kopya) ve Scratch projede
  restore tatbikatı `SUPABASE_DB_URL` sağlanana kadar `NOT_RUN`dur. `SUPABASE_DB_URL` sağlandığında
  §4.2 ve §4.3 adımları çalıştırılıp sonuç `PROJECT_STATE.md`'ye işlenmelidir.
- **Hafifletme notu:** Production verisiyle geliştirme/test yapılmaz; kritik veri girmeden önce
  Pro plan değerlendirilir veya en az haftalık `backup:db` kopyası alınır.
