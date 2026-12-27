# MindLoom Production Deploy, Yedekleme ve İzleme Runbook'u

> **Durum (2026-12-23, sürüm 0.2.0):** FAZ 4 production canlıda. Supabase Cloud şeması
> uygulandı/doğrulandı (`20261221195947 p1_sql_security` dahil 38 migration satırı,
> 6 private bucket, eksik RLS/security_invoker 0, `health_ping()`); Supabase Free planında
> otomatik yedek/PITR yoktur ve kullanıcı riski 2026-12-17'de yazılı kabul etmiştir
> (`ACCEPTED_RISK`, §10.1). P0-5 kapsamında uzak `backup:db` + `verify:backup` + scratch restore
> 2026-12-22'de PASSED (§10.6).
> Vercel production `https://mindloom-sable.vercel.app` yayında (`GET /api/health` 200);
> Vercel env'leri ve GitHub repo değişken/secret'ları (`MINDLOOM_WEB_URL`,
> `MINDLOOM_SUPABASE_URL`, `MINDLOOM_SUPABASE_PUBLISHABLE_KEY`, `AI_WORKER_SECRET`,
> `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_AI_API_KEY`) tanımlı; `production-workers.yml` yeşil.
> Server medya kuyruğu (`ffmpeg` + LibreOffice) GitHub Actions `ubuntu-latest` runner'ında
> apt ile kurulan araçlarla `media-worker-once.ts` üzerinden çalışır (PR #176, §10.3);
> Vercel `/api/media/worker` serverless'ında bu ikili yoktur. P1-3 gözlemlenebilirlik +
> maliyet alarmı (PR #203) ve P1-4 özel SMTP (2026-12-23) tamamlandı; kalan manuel işler:
> opsiyonel `EXPO_ACCESS_TOKEN` (uzak `backup:db`/restore P0-5 ile tamamlandı).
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
| `VAULT_UNLOCK_SECRET` | Vercel (server-only) | **Evet** | Gizli Kasa web kilit çerezi HMAC anahtarı (zorunlu; rastgele 32 bayt; service role key kullanılmaz). |
| `TELEGRAM_BOT_TOKEN` / `CHANNEL_LINK_SECRET` | Vercel + Telegram bot işçisi (server-only) | **Evet** | Telegram yakalama kanalı. |
| `EXPO_ACCESS_TOKEN` | GitHub Actions secret | **Evet** | Expo push güvenlik token'ı (opsiyonel). |
| `SENTRY_DSN` | Vercel (server-only) | **Evet** | Opsiyonel server/edge SDK DSN override'ı; varsayılan Sentry proje DSN'i `apps/web/src/lib/sentry-config.ts` içindedir (public client key, auth token değil). |
| `SENTRY_ENVIRONMENT` | Vercel | Hayır | Opsiyonel hata olayı ortam etiketi (`production`, `preview`). |
| `SENTRY_TRACES_SAMPLE_RATE` | Vercel | Hayır | Opsiyonel trace örnekleme oranı (`0`–`1`; varsayılan prod `0.1`, dev `1`). |
| `SENTRY_AUTH_TOKEN` | Vercel/CI build secret | **Evet** | Yalnızca source map yüklemesi için; repoya yazılmaz. Yerelde ignored `.env.sentry-build-plugin` kullanılır. |
| `AI_COST_ALERT_DAILY_USD` | GitHub Actions repo variable (opsiyonel) | Hayır | 24 saatlik tahmini YZ maliyet alarm eşiği (varsayılan 5 USD). |
| `AI_FAILURE_RATE_ALERT_PERCENT` | GitHub Actions repo variable (opsiyonel) | Hayır | Terminal YZ çağrılarında başarısızlık oranı alarm eşiği (varsayılan 25). |
| `AI_ALARM_MIN_SAMPLES` | GitHub Actions repo variable (opsiyonel) | Hayır | Başarısızlık oranı alarmı için en az terminal çağrı sayısı (varsayılan 10). |
| `SMTP_HOST` | Supabase Dashboard (Authentication → SMTP Settings) | Hayır | Özel SMTP sunucusu; Gmail/Workspace için `smtp.gmail.com`. |
| `SMTP_PORT` | Supabase Dashboard | Hayır | Özel SMTP portu; Gmail için `587` (STARTTLS). |
| `SMTP_USER` | Supabase Dashboard | Hayır | Gmail/Workspace tam e-posta adresi. |
| `SMTP_PASS` | Supabase Dashboard (secret) | **Evet** | Google uygulama şifresi; yalnızca Supabase'de tutulur, repoya/Vercel'e yazılmaz. |
| `SMTP_SENDER_EMAIL` | Supabase Dashboard | Hayır | Gönderici adresi (kullanıcı adıyla aynı veya doğrulanmış alias). |
| `SMTP_SENDER_NAME` | Supabase Dashboard | Hayır | Gönderici görünen adı (`MindLoom`). |
| `LIBREOFFICE_PATH` | Web çalışma zamanı (server-only) | Hayır | Eski `.doc`/`.xls` dönüştürme için LibreOffice yolu (opsiyonel; standart yollar otomatik algılanır). |
| `FFMPEG_PATH` | Web çalışma zamanı (server-only) | Hayır | Video transkripti için ffmpeg yolu (opsiyonel; `PATH` ve yaygın kurulum yolları otomatik denenir). |
| `NEXT_PUBLIC_DEV_AUTH_*` / `EXPO_PUBLIC_DEV_AUTH_*` | Production'da **boş** | Hayır | Otomatik test girişi yalnızca yerel geliştirme içindir. |

GitHub Actions repository değişkenleri: `MINDLOOM_WEB_URL` (`https://<domain>`),
`MINDLOOM_SUPABASE_URL` (`https://<project-ref>.supabase.co`); opsiyonel eşikler
`AI_COST_ALERT_DAILY_USD`, `AI_FAILURE_RATE_ALERT_PERCENT`, `AI_ALARM_MIN_SAMPLES`.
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
ve yanına boyut + SHA-256 içeren `manifest.json` yazar. `data.sql` yalnızca uygulama şeması
`public` satırlarını içerir (`--schema public`); Supabase'in yönettiği `auth`/`storage` servis
şemaları platform tarafından yönetilir ve bu mantıksal dump'a dahil edilmez. Çıktılar `backups/`
veya `backups-prod/` altında tutulur ve gitignore kapsamındadır; secret veya bağlantı URL'i
manifest'e yazılmaz. Uzak dump için local `supabase/config.toml` PostgreSQL major sürümü
production ile aynı olmalıdır (production 17; config `major_version = 17`).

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
  Git dışındaki yerel bir env dosyasından `node --env-file=... scripts/backup-db.mjs` ile de
  okunabilir; değer loga veya repoya yazılmaz. `sslmode=require` yoksa bağlantı URL'ine eklenir.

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
   Supabase Postgres imajında `postgres` rolü superuser değildir; restore için `supabase_admin`
   kullan veya yetkili rolü seç.
2. Şema, veri ve rol ayarlarını sırayla yükle; her adımda `ON_ERROR_STOP=1` kullan:

   ```powershell
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f schema.sql
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f data.sql
   psql "$env:SCRATCH_DB_URL" -v ON_ERROR_STOP=1 -f roles.sql
   ```

3. RLS ve şema doğrulama sorgularını Scratch projesinde tekrarla; kritik tablo satır sayılarını
   (`workspaces`, `workspace_members`, `profiles`, `mind_nodes`, `timeline_entries`,
   `ai_analyses`, `project_tasks` vb.) production ile karşılaştır. Public tablo sayısı, RLS
   kapalı tablo (0), `security_invoker` olmayan view (0) ve politika sayısı da eşleşmelidir.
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
`CONVERTER_MISSING` ile reddedilir (PDF/DOCX/XLSX etkilenmez). Production'da medya kuyruğu
GitHub Actions `production-workers.yml` (`ubuntu-latest`) üzerinde `libreoffice-writer` ve
`libreoffice-calc` apt paketleriyle `apps/web/src/scripts/media-worker-once.ts` çalıştırılarak
işlenir (PR #176; Linux otomatik algılama `/usr/bin/soffice` vb., override `LIBREOFFICE_PATH`).
Farklı bir container/VM kullanılırsa `/api/media/worker` yerine aynı CLI çalıştırılır; Windows/macOS'ta
standart kurulum yolları otomatik algılanır. Smoke: `.doc`/`.xls` yüklemeleri `extracted_text`
üretti (`.doc` 36 karakter `legacy_doc`, `.xls` 54 karakter `legacy_xls`; §10.3).

### 5.4 Video Transkripti (FFmpeg)

Yüklenen videolar (`video-captures`, 50 MiB, MP4/WebM/MOV/M4V) `media_processing` kuyruğuna girer.
Worker videoyu indirdikten sonra `ffmpeg` ile tek kanallı 16 kHz AAC sesi ayırır ve mevcut STT
sağlayıcısına (`MEDIA_PROVIDER`) gönderir; transkript `timeline_entries.transcript_text` alanına
ve maliyet defterine (`media_transcription`) yazılır. `ffmpeg` yerelde çalışır; gizlilik kilidi
(`is_vault` / `allow_ai_processing=false`) sağlayıcı çağrısından önce uygulanır.

Standart Vercel serverless çalışma zamanında ffmpeg kurulu değildir; bu durumda Vercel
`/api/media/worker` çağrısında video işleri `FFMPEG_MISSING` ile başarısız arşivlenir (ses ve belge
işleri etkilenmez). Production'da medya kuyruğu GitHub Actions `production-workers.yml`
(`ubuntu-latest`) üzerinde apt `ffmpeg` kurularak `apps/web/src/scripts/media-worker-once.ts` ile
işlenir (PR #176); farklı bir container/VM kullanılırsa aynı CLI veya ffmpeg kurulu runtime ile
`FFMPEG_PATH` tanımlanır. Smoke: `.mp4` yüklemesi `ffmpeg 8.0.1` → `gemini-3.5-flash-lite` →
`transcript_text` + `media_transcription` kaydı üretti (§10.3).

## 6. Production Worker Zamanlayıcı (Cron)

`.github/workflows/production-workers.yml` `schedule` (`*/5`), `workflow_dispatch` ve
`repository_dispatch` (`worker-tick`) tetikleyicilerini taşır. `MINDLOOM_WEB_URL` repository
değişkeni boşsa iş atlanır (güvenli varsayılan); doluysa sırasıyla `/api/ai/worker` ve
`/api/embed/worker` uçlarını `x-mindloom-worker-secret: $AI_WORKER_SECRET` başlığıyla POST eder,
medya kuyruğunu runner üzerinde `ffmpeg` + LibreOffice apt kurulumundan sonra
`NODE_OPTIONS=--conditions=react-server pnpm --filter @mindloom/web exec tsx src/scripts/media-worker-once.ts` ile boşaltır (`server-only` koruması nedeniyle standalone CLI bu koşulu gerektirir); son adımda
`scripts/reminder-push.mjs --once` ile vadesi gelen hatırlatıcıları gönderir. Eşzamanlılık grubu
(`production-workers`) çakışan turları engeller.

### 6.1 Harici 5 dakikalık zamanlayıcı (P0-2)

GitHub Actions zamanlanmış koşuları 20 Aralık gözleminde ~2,5–6 saat arayla geliyordu; bu nedenle
production'da 5 dakikalık hatırlatıcı/kuyruk kadansı için **harici zamanlayıcı** kullanılır. Mevcut
`schedule` tetikleyicisi yedek olarak kalır; asıl tetikleme aşağıdaki gibidir:

1. GitHub'da fine-grained personal access token oluştur: yalnız `cgportakal/mindloom` repo'su,
   **Actions: Read and write** izni, kısa son kullanma tarihi. Token yalnız harici zamanlayıcıda
   saklanır; repoya, `.env` dosyasına veya dokümana yazılmaz.
2. Harici zamanlayıcıda (ör. cron-job.org) 5 dakikalık job oluştur:
   - URL: `https://api.github.com/repos/cgportakal/mindloom/actions/workflows/production-workers.yml/dispatches`
   - Yöntem: `POST`
   - Başlıklar: `Authorization: Bearer <FINE_GRAINED_PAT>`, `Accept: application/vnd.github+json`,
     `X-GitHub-Api-Version: 2022-11-28`, `Content-Type: application/json`
   - Gövde: `{"ref":"main"}`
   - Başarısızlık bildirimi/e-posta uyarısı açık; zaman aşımı 30 sn.
3. Alternatif `repository_dispatch` yolu: `POST
   https://api.github.com/repos/cgportakal/mindloom/dispatches`, gövde
   `{"event_type":"worker-tick"}`; fine-grained token'da **Contents: Write** gerekir.
4. Actions çalıştırması başarısız olursa workflow son adımı açık bir `Production worker failure`
   issue'su açar (aynı başlıkta açık issue varsa yenisi açılmaz); GitHub Actions başarısızlık
   bildirimleri de açık kalır. Harici zamanlayıcı tarafında HTTP/2xx dışı yanıt veya çağrı
   zaman aşımı için e-posta alarmı kurulur.
5. Doğrulama: harness job'u bir kez elle çalıştır (`workflow_dispatch`) ve Actions geçmişinde
   `workflow_dispatch` koşusunun yeşil olduğunu; ardından harici job'ın `202 Accepted` döndürdüğünü
   ve 15 dakikalık pencerede en az 3 yeni `workflow_dispatch`/`repository_dispatch` koşusu
   oluştuğunu doğrula. **Doğrulandı (2026-12-21):** cron-job.org 5 dk job + fine-grained PAT ile
   18:00:09–18:35:22 UTC arasında 8 ardışık `workflow_dispatch` koşusu success (`50864107760`,
   `50865122860`, `50866098241`, `50867078563`, `50868021675`, `50868926597`, `50869937703`,
   `50870818652`); 15 dakikalık pencerede 4 koşu (≥3) PASSED. `schedule` yedeği korunuyor.
   Hesap/PAT yoksa bu adım `BLOCKED_EXTERNAL_ACCOUNT` olarak işaretlenir.

- Gerekli GitHub ayarları: Bölüm 2'deki repository değişkenleri ve secret'ları (`MINDLOOM_WEB_URL`,
  `MINDLOOM_SUPABASE_URL`, `MINDLOOM_SUPABASE_PUBLISHABLE_KEY`; `AI_WORKER_SECRET`,
  `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_AI_API_KEY`; opsiyonel `EXPO_ACCESS_TOKEN`).
- İlk doğrulama: Actions > Production workers > Run workflow; AI/embed curl, medya CLI (`claimed`/
  `completed` JSON logu) ve reminder adımı yeşil olmalıdır.
- Telegram botu (`scripts/telegram-bot.mjs`) uzun ömürlü polling sürecidir; GitHub Actions cron
  yerine küçük ve sürekli bir konteyner/VM süreci olarak çalıştırılır veya webhook moduna
  taşınır. Bu adım FAZ 4b kapsamında ayrıca izlenir.
- Yerel Windows için `scripts/install-worker-task.ps1` Task Scheduler görevi yerel geliştirmede
  kullanılmaya devam eder; production'da kullanılmaz.

## 7. İzleme, Maliyet ve Alarmlar

- **Hata izleme (P1-3 + Sentry Next.js SDK):** Resmi `@sentry/nextjs` SDK'sı
  `apps/web/src/sentry.server.config.ts`, `sentry.edge.config.ts` ve `instrumentation-client.ts`
  ile başlatılır; `instrumentation.ts` `register()` runtime'a göre server/edge config'ini yükler
  ve `onRequestError` hem `Sentry.captureRequestError` hem `reportServerError` çağırır.
  Sunucu hataları ayrıca `[mindloom][observability]` redakte JSON logu olarak yazılır. E-posta,
  Bearer/token, API anahtarı ve DB URL'leri redakte edilir; istek header/cookie'leri, not içeriği
  ve kullanıcı bilgisi toplanmaz (`dataCollection` kapalı; client replay `maskAllText` +
  `blockAllMedia`, oturum replay örnekleme `0`, hata replay `1.0`). `beforeSend` kancası
  `scrubSentryEvent` ile ek alanları temizler. Sentry proje DSN'i public client key'dir;
  source map yüklemesi için `SENTRY_AUTH_TOKEN` yalnızca Vercel/CI secret'ında veya ignored
  `.env.sentry-build-plugin` dosyasında tutulur, repoya yazılmaz. CSP `connect-src` Sentry
  ingest origin'ini (`https://o4512657817796608.ingest.de.sentry.io`) içerir.
- **Uptime:** Harici izleme servisi `https://<domain>/api/health` adresini 1–5 dakikada bir
  yoklar; 2 ardışık `503` veya zaman aşımında alarm üretir.
- **Actions / işçi hata bildirimi:** `production-workers` başarısızlıkları GitHub bildirimleriyle
  izlenir; ilk başarısız koşuda workflow otomatik olarak `Production worker failure` issue'su açar
  (açık issue varsa tekrar açmaz). Harici zamanlayıcıda HTTP hatası/zaman aşımı için e-posta alarmı
  açıktır.
- **Vercel:** Başarısız deployment ve fonksiyon hata oranı bildirimleri açılır.
- **Supabase:** DB boyutu, bağlantı sayısı, Storage kullanımı ve yedek durumu dashboard'dan
  haftalık kontrol edilir; kota uyarıları etkinleştirilir.
- **Auth e-posta (P1-4):** Production auth e-postası Supabase Dashboard → Authentication →
  SMTP Settings altında Gmail/Google Workspace özel SMTP ile gönderilir: `smtp.gmail.com:587`,
  Gmail adresi + 16 karakterlik Google uygulama şifresi, gönderici adı `MindLoom`. Parola yalnızca
  Supabase'de saklanır; `.env.local`/Vercel/GitHub'a eklenmez. Gmail günlük limiti nedeniyle
  ölçekte kendi alan adıyla Resend/Brevo/SES'e geçiş değerlendirilir.
- **YZ maliyet ve başarısızlık alarmı (P1-3):** `production-workers` her turda
  `node scripts/cost-alarm.mjs --github-alert` çalıştırır; son 24 saatteki `ai_analyses`
  satırlarını Supabase REST + service role ile okur ve şu eşikleri değerlendirir:
  `AI_COST_ALERT_DAILY_USD` (varsayılan 5 USD), `AI_FAILURE_RATE_ALERT_PERCENT` (varsayılan 25)
  ve `AI_ALARM_MIN_SAMPLES` (varsayılan 10 terminal çağrı). Aşımda açık bir `Production AI alarm`
  GitHub issue'su açar; aynı başlıkta açık issue varsa tekrar açmaz. Gövdede token/maliyet,
  başarısızlık oranı, eşikler ve Actions koşu linki bulunur. Manuel tazeleme:
  `pnpm cost:alarm` (eşik aşımında exit 1; GitHub issue açmak için `--github-alert`).
  Aylık boyut için manuel SQL:

```sql
select date_trunc('month', created_at) as month,
       count(*) as calls,
       round(sum(estimated_cost_usd), 4) as total_usd
from public.ai_analyses
where created_at >= date_trunc('month', now())
group by 1;
```

- **Repo kapısı:** Her PR'da `pnpm verify:production` ve CI quality işi production hazırlık
  kontrolünü (gözlemlenebilirlik/uyarı işaretleri dahil) çalıştırır.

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
- [ ] `/api/health` `200` + tüm güvenlik başlıkları (nonce'lu `content-security-policy` dahil) doğrulandı.
- [ ] Eski `.doc`/`.xls` desteği gerekiyorsa production çalışma zamanında LibreOffice kurulu ve bir
  yükleme ile `extracted_text` doğrulandı (yoksa `CONVERTER_MISSING` beklenir).
- [ ] Video transkripti gerekiyorsa worker çalışma zamanında ffmpeg kurulu ve bir video yüklemesiyle
  `transcript_text` doğrulandı (yoksa `FFMPEG_MISSING` beklenir).
- [ ] GitHub değişken/secret'ları tanımlı; `production-workers` manuel tetiklemesi yeşil.
- [x] Harici 5 dakikalık zamanlayıcı (`cron-job.org` vb.) GitHub workflow dispatch'i çağırıyor;
  son 15 dakikada en az 3 tetikleme koşusu doğrulandı (2026-12-21: 18:00–18:35 UTC 8 ardışık
  `workflow_dispatch` success, 15 dk'da 4 koşu ≥3; `BLOCKED_EXTERNAL_ACCOUNT` kalktı).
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

> **Not:** Bu bölümdeki alt başlıklar tarihli doğrulama kayıtlarıdır; o tarihteki durumu yansıtır. Güncel durum için §1, §7 ve §10.8'e bakın (özel SMTP 2026-12-23'te P1-4 ile kapatıldı).

Bu ortamda çalıştırılan ve geçen kontroller:

- `pnpm verify:production` (repository hazırlık matrisi).
- `pnpm backup:db:local -- --out-dir backups` + `pnpm verify:backup` (yerel dump + manifest
  hash doğrulaması) ve Scratch veritabanına geri yükleme tatbikatı.
- `pnpm test` (yeni script ve sağlık ucu birim testleri dahil), `pnpm lint`, `pnpm typecheck`,
  `pnpm build`; production sunucuda `/api/health` ve güvenlik başlığı duman testi.

Güncelleme (2026-12-17): Supabase Cloud şeması Supabase MCP ile uygulandı/doğrulandı —
`supabase_migrations.schema_migrations` 36 satır (`20261217000100 production_table_grants` en son),
6 private bucket (`video-captures` 50 MiB dahil), eksik RLS/`security_invoker` 0,
`health_ping()` ve tablo yetkileri doğrulandı; veri tabloları 0 satır.

Production canlı doğrulaması ve duman testi kaydı §10.2'dedir. Hâlâ **`NOT_RUN`** olan manuel
adımlar:

- Supabase Cloud otomatik yedek/PITR etkinleştirme ve uzak `backup:db` + restore tatbikatı
  (Free plan + `SUPABASE_DB_URL` yok; risk yazılı kabul edildi, §10.1).
- Özel SMTP yapılandırması (`Authentication > SMTP`); Supabase varsayılan e-posta servisi kullanılıyor.
- `EXPO_ACCESS_TOKEN` (opsiyonel) tanımlanması.

Vercel serverless'ta ffmpeg/LibreOffice yoktur; server medya kuyruğu GitHub Actions runner'ında
çalıştırılarak bu kısıt giderildi (PR #176, §10.3). Vercel `/api/media/worker` manuel çağrısı hâlâ
`FFMPEG_MISSING`/`CONVERTER_MISSING` dönebilir; media kuyruğu cron tarafından runner'da boşaltılır.

### 10.1 Risk Kabul Kaydı — Supabase Cloud Yedekleme/PITR (2026-12-17)

- **Kapsam:** Production Supabase projesi `MindLoomZihinOS` (`FREE` plan), otomatik günlük
  yedek ve Point-in-Time Recovery (PITR) kapalı; dashboard `LAST BACKUP: No backups`.
- **Karar:** Kullanıcı, projeyi Pro plana yükseltmek yerine Free plan/otomatik yedeksiz devam
  riskini 2026-12-17'de yazılı olarak kabul etti (`ACCEPTED_RISK`).
- **Kabul edilen risk:** Veri kaybı, hatalı migration/operasyon veya projenin hareketsizlik
  nedeniyle duraklatılması durumunda otomatik yedek/PITR ile kurtarma yapılamaz.
- **Doğrulama (2026-12-22):** Uzak `backup:db` + `verify:backup` + Scratch restore tatbikatı
  `SUPABASE_DB_URL` ile PASSED; ayrıntılar §10.6. Otomatik günlük yedek/PITR Free plan nedeniyle
  hâlâ yoktur; risk kabulü geçerlidir ve haftalık çevrimdışı kopya zorunludur. Production verisiyle
  geliştirme/test yapılmaz; kritik veri girmeden önce Pro plan değerlendirilir veya en az haftalık
  `backup:db` kopyası alınır.

### 10.2 Production Canlı Doğrulama Kaydı (2026-12-17, PR #169–#173)

- **Migration:** `20261217000100_production_table_grants.sql` Supabase MCP ile uygulandı;
  `supabase_migrations.schema_migrations` 36 satır (`20261217000100 production_table_grants`);
  `authenticated` yeni tablo DML'leri (`attachment_highlights`, `push_tokens`, `serendipity_offers`),
  `service_role` tüm public tablo/sequence DML'i, `public.health_ping()` (security invoker,
  PUBLIC revoked, anon/authenticated/service_role execute) ve default privileges hizalandı.
- **Vercel:** Project `mindloom`, production `https://mindloom-sable.vercel.app`; env'ler
  Supabase integration + `AI_PROVIDER=google`, `MEDIA_PROVIDER=google`, `EMBEDDING_PROVIDER=google`,
  `MARKET_RESEARCH_PROVIDER=auto`, `MEDIA_CATALOG_PROVIDER=auto`, `GOOGLE_AI_API_KEY`,
  `AI_WORKER_SECRET`, `VAULT_UNLOCK_SECRET` (secret değerler yalnızca Vercel'de). `GET /api/health`
  200 `{"status":"ok","service":"mindloom-web","checks":{"database":"ok"}}`; `/` ve `/login` 200;
  güvenlik başlıkları (`strict-transport-security`, `x-content-type-options`, `x-frame-options`,
  `referrer-policy`, `permissions-policy`, nonce'lu `content-security-policy`) mevcut, `x-powered-by` yok.
- **Medya worker serverless düzeltmeleri:** `/api/media/worker` 500 `Failed to load external module
  pdf-parse: DOMMatrix is not defined` ve ardından `Cannot find module pdf.worker.mjs` hataları
  giderildi: `@napi-rs/canvas@0.1.80` + `pdfjs-dist@5.4.296` doğrudan bağımlılık/statik preload,
  `outputFileTracingIncludes` (canvas + pdfjs worker) ve `document-extraction` `pdf_parse_failed`
  sunucu logu. Üç worker ucu (`/api/ai/worker`, `/api/media/worker`, `/api/embed/worker`) worker
  secret ile 200 döndü.
- **GitHub Actions:** Repo vars `MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`; secrets
  `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`; `EXPO_ACCESS_TOKEN` opsiyonel boş.
  `production-workers.yml` `workflow_dispatch` koşusu `50128008200` PASSED (3 kuyruk + reminder push).
- **Auth:** Supabase Auth `anonymous_users=false`, email açık; kullanıcı Dashboard'da Site URL
  `https://mindloom-sable.vercel.app` ve Redirect URL `https://mindloom-sable.vercel.app/**`
  ayarladı (MCP API bu ayarı doğrudan okuyamaz; kullanıcı onayı). Özel SMTP `NOT_RUN`.
- **Production smoke (geçici kullanıcı, sonra silindi):**
  - Ctrl+K yakalama → `mind_nodes` + `timeline_entries` oluştu; canlı Gemini `tier1_enrichment`
    (`gemini-3.5-flash-lite`, 232 prompt/220 completion token, `$0.000111`, `platform_credit`)
    ve `semantic_embedding` (`gemini-embedding-001`, 1536 dim) tamamlandı; AI başlık/özet üretildi.
  - `/api/documents` ile 598 bayt PDF yükleme 200; `/api/media/worker` `claimed=1, completed=1`;
    `document_extraction` (`local-document-parser`) completed, `extracted_text="Production PDF smoke 42"`
    (23 karakter, 1 sayfa); fikir detayında AI başlık, belge eki ve `BELGE` metni görüntülendi.
  - Temizlik: geçici auth kullanıcısı ve workspace silindi, storage nesneleri kaldırıldı; `auth.users`,
    `profiles`, `workspaces`, `mind_nodes`, `timeline_entries`, `attachments`, `ai_analyses`,
    `storage.objects` 0 satır; yerel Supabase `--no-backup` durduruldu; geçici secret dosyaları silindi.
- **Kalan manuel kısıtlar (tarihsel; SMTP P1-4 ile §10.8'de kapatıldı):** `EXPO_ACCESS_TOKEN` (opsiyonel). Uzak `backup:db`/restore
  P0-5 ile 2026-12-22'de tamamlandı (§10.6). ffmpeg/LibreOffice gereksinimi server media runtime
  ile giderildi (§10.3).

### 10.3 Server Media Runtime Doğrulama Kaydı (2026-12-17, PR #176)

- **Uygulama:** `production-workers.yml` medya kuyruğunu Vercel serverless yerine GitHub Actions
  `ubuntu-latest` runner'ında işler: `apt-get install ffmpeg libreoffice-writer libreoffice-calc`
  (önerilen paketler hariç), `pnpm install --frozen-lockfile --filter @mindloom/web...`, ardından
  `NODE_OPTIONS=--conditions=react-server pnpm --filter @mindloom/web exec tsx src/scripts/media-worker-once.ts` (JSON `media_worker_once`
  logu; `failed>0`/`retried>0` ise exit 1). AI/embed kuyrukları Vercel uçlarında, reminder push
  Node adımında kalır; aynı CLI herhangi bir container/VM'de de kullanılabilir.
- **GitHub ayarları:** değişken `MINDLOOM_SUPABASE_PUBLISHABLE_KEY` ve secret `GOOGLE_AI_API_KEY`
  eklendi (mevcut `MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`, `AI_WORKER_SECRET`,
  `SUPABASE_SERVICE_ROLE_KEY` ile birlikte). Workflow ön kontrolü bu değerleri doğrular.
- **Koşular:** İlk doğrulama koşusu `50142783892` PASSED (`ffmpeg 8.0.1-3ubuntu2`,
  `LibreOffice 26.2.7.3`, medya CLI 0 claimed). Smoke koşusu `50143975052` PASSED
  (`claimed=3, completed=3, failed=0, retried=0`).
- **Production smoke (geçici kullanıcı, sonra temizlendi):**
  - `legacy-sample.doc` (9216 B) → `document_extraction` completed, `kind=legacy_doc`,
    `extracted_text="MindLoom eski belge dönüştürme testi"` (36 karakter).
  - `legacy-sample.xls` (5632 B) → `document_extraction` completed, `kind=legacy_xls`,
    `extracted_text="## Sayfa: Menü\n\nÜrün,Adet,Fiyat\nKahve,2,120\nTatlı,1,80"` (54 karakter, 1 sayfa).
  - `server-ffmpeg-smoke.mp4` (33844 B) → `media_transcription` completed,
    `provider_model=gemini-3.5-flash-lite`, `transcript_text="Mind Loom Production Server Fumbeg
    transcription smoke test."`, `source_mime_type=video/mp4`, `video_byte_length=33844`,
    `audio_mime_type=audio/mp4`, `byte_length=31761`, `language=tr`.
  - Tier1 enrichment + semantic embedding canlı Gemini ile tamamlandı; smoke kullanıcısı, workspace'i
    ve storage nesneleri silindi; DB tabloları 0 satır.
- **Kalan kısıt:** Vercel `/api/media/worker` serverless runtime'ında ffmpeg/LibreOffice olmadığı için
  manuel çağrıda video `.doc/.xls` `FFMPEG_MISSING`/`CONVERTER_MISSING` döner; production medya
  kuyruğu GitHub Actions runner'ında boşalır. `EXPO_ACCESS_TOKEN` opsiyonel boş; yedek riski kabul
  kaydı §10.1, özel SMTP o tarihte `NOT_RUN` (P1-4 ile §10.8'de kapatıldı).

### 10.4 P0-1 Production Hardening Doğrulama Kaydı (2026-12-20, PR #184)

- **Kod:** PR #184 squash merge `32a5d81`; `handoff/p0-1-production-hardening` etiketi.
  Altı canlı P0 düzeltmesi: medya odası URL XSS guard (`isSafeHttpUrl`; kart bağlantısı,
  iframe, audio, anchor), `/api/export` 1000 satırlık sayfalama + `EXPORT_QUERY_FAILED`,
  TR `freeTimeReasonContinue` placeholder, Telegram `normalizeLinkCode` paylaşımı,
  BYOK kaydet/sil typed hata kodu + i18n form mesajları, mobil console log temizliği.
- **Production migration:** `20261220201250_media_source_url_scheme.sql` Supabase MCP ile
  uygulandı; `public.media_items` üzerinde `media_items_source_url_scheme` check constraint'i
  (`source_url is null or source_url ~ '^https?://'`) oluştu. `schema_migrations` toplam 37 satır.
- **Kapılar:** `pnpm lint`, `pnpm typecheck`, `pnpm test` (560 Vitest + 45 node:test),
  `pnpm build`, mobil `export:android`, `node scripts/verify_sql_policy.mjs` PASSED; yerel
  Supabase reset + pgTAP (270 assertion / 24 dosya) + schema smoke PASSED; CI 4/4 PASSED.
- **Canlı doğrulama:** `https://mindloom-sable.vercel.app/api/health` 200 `status=ok`;
  yerel Supabase `--no-backup` durduruldu, portlar ve `adb reverse` temiz; `handoff-close.ps1`
  güvenlik ağı nedeniyle `NOT_RUN`, `verify-handoff.ps1` PASSED.

### 10.5 P0-2 Harici Zamanlayıcı Kaydı (2026-12-21)

- Repo tarafı tamamlandı: `production-workers.yml` `workflow_dispatch` + `repository_dispatch`
  (`worker-tick`) tetikleyicileri, başarısızlıkta otomatik GitHub issue adımı ve `issues: write`
  izni; `production-readiness` doğrulayıcısı bu işaretleri zorunlu tutuyor; §6.1 cron-job.org /
  GitHub API kurulum adımları eklendi.
- Canlı ölçüm (2026-12-21): cron-job.org 5 dk job + fine-grained PAT ile 18:00:09–18:35:22 UTC
  arasında 8 ardışık `workflow_dispatch` koşusu success (`50864107760`, `50865122860`,
  `50866098241`, `50867078563`, `50868021675`, `50868926597`, `50869937703`, `50870818652`);
  15 dakikalık pencerede 4 koşu (≥3) doğrulandı → `PASSED`; `schedule` yedeği korunuyor.
- Web build uyarı temizliği (2026-12-21, PR #190, `ee0f469`): `apps/web/src/app/layout.tsx`
  `themeColor` metadata'dan `viewport` export'una taşındı; `document-extraction.ts` ve
  `video-transcription.ts` dinamik fs/spawn çağrılarına `turbopackIgnore` eklendi; `turbo.json`
  `build.env` listesi Vercel/Supabase/AI ortam değişkenleriyle tamamlandı. Web build 0 Next/Turbopack
  warning; simüle Vercel env ile `turbo run build --filter=@mindloom/web --force` PASSED; CI
  Quality/Web/Mobile PASSED; Vercel production deploy success; health 200.

### 10.6 P0-5 Uzak Yedek ve Scratch Restore Kaydı (2026-12-22)

- **Kod düzeltmeleri:** Production PostgreSQL 17.12 iken local `supabase/config.toml`
  `major_version = 15` olduğu için `supabase db dump` pg_dump 15 ile "server version mismatch"
  veriyordu; config `major_version = 17` yapıldı. `data.sql` dump'ı `--schema public` ile
  uygulama verisiyle sınırlandı; böylece `schema.sql` ile tutarlı ve Scratch veritabanına
  restore edilebilir hale geldi (Supabase-managed `auth`/`storage` servis şemaları platform
  tarafından yönetilir). `backups-prod/` gitignore'a eklendi; birim testleri güncellendi.
- **Uzak yedek:** Session pooler (`SUPABASE_DB_URL`, git dışı yerel env dosyasından okunarak,
  `sslmode=require` eklenerek) ile `pnpm backup:db --out-dir <git-dışı-klasör> --label weekly`
  çalıştırıldı. `20261222T192146Z-weekly`: `schema.sql` 234535 bayt, `data.sql` 9000 bayt,
  `roles.sql` 297 bayt + `manifest.json`; `pnpm verify:backup <klasör>` PASSED
  (`files=3 bytes=243832`). Secret değerleri loglara yazılmadı.
- **Scratch restore:** Ayrı Geo/Scratch Postgres 17.12.0.006 container'ında (production'a
  dokunulmadan), `supabase_admin` ile `schema.sql` → `data.sql` → `roles.sql` sırayla
  `ON_ERROR_STOP=1` ile yüklendi; üç adım da exit 0 PASSED.
- **Satır sayısı ve RLS doğrulaması:** Production ve Scratch eşleşti —
  `table_count=24`, `rls_disabled=0`, `views_without_security_invoker=0`, `policy_count=83`;
  `workspaces=1`, `workspace_members=1`, `profiles=1`; `mind_nodes`, `node_branches`,
  `node_versions`, `timeline_entries`, `ai_analyses`, `project_tasks`, `attachments` ve
  `media_items` 0/0. Yedek Git dışındaki `.mindloom/backups-prod/` altında (şifreli/erişim
  kontrollü disk) tutulur; Scratch container'ı ve eski tam dump denemeleri temizlendi.
- **Yerel doğrulama:** `supabase/config.toml major_version = 17` ile yerel Supabase `db reset`
  PASSED; pgTAP 291 assertion / 25 dosya + schema smoke PASSED (geçici port eşlemesi sonrası
  config geri yüklendi). `backup-db-lib.test.mjs` 9/9 PASSED.
- **Sınırlama:** Storage dosya içerikleri ve Supabase-managed auth/storage şema verileri mantıksal
  `public` dump'ının dışındadır; otomatik günlük yedek/PITR Free plan riski kabulü (§10.1) devam
  eder. Haftalık uzak `backup:db` + `verify:backup` tekrarı operasyon görevidir.

### 10.7 P1-3 Gözlemlenebilirlik ve Maliyet Alarmı Kaydı (2026-12-22, PR #203)

- **Hata izleme:** `onRequestError` → `observability.ts` `reportServerError` redakte JSON logu
  üretir; 2026-12-24'te resmi Sentry Next.js SDK'sı eklendi (§10.9). İstek header/cookie/not
  içeriği gönderilmez.
- **Maliyet/başarısızlık alarmı:** `scripts/cost-alarm.mjs` (`--github-alert`) + lib; son 24 saat
  `ai_analyses` REST sayfalama (service role, Range header), toplam tahmini maliyet ve terminal
  başarısızlık oranı; varsayılan eşikler 5 USD / %25 / 10 terminal çağrı (`AI_COST_ALERT_DAILY_USD`,
  `AI_FAILURE_RATE_ALERT_PERCENT`, `AI_ALARM_MIN_SAMPLES`). Aşımda açık `Production AI alarm`
  GitHub issue'su aranır; yoksa oluşturulur, varsa tekrar açılmaz; gövdeye koşu URL'si eklenir.
  `production-workers.yml` her turda bu adımı çalıştırır; mevcut `Production worker failure`
  failure issue otomasyonu korunur.
- **Doğrulama:** `observability.test.ts` 6 Vitest; `cost-alarm-lib.test.mjs` 10 node:test;
  `pnpm lint/typecheck/test` **579 Vitest + 61 node:test**, `build`, `verify:sql`,
  `verify:production` **13/13**, `markdownlint`, `git diff --check` PASSED; CI Quality/Web/
  Supabase pgTAP/Mobile/Vercel PASSED. Production `workflow_dispatch` `51157892651` alarm adımı
  success (`totalCalls=0, totalCostUsd=0`, thresholds 5/25/10, no issue); Vercel deploy success,
  health 200. `.env.example`, `docs/09`, `docs/11` ve `production-readiness` güncellendi; secret
  değerleri repoya/loga yazılmadı.

### 10.8 P1-4 Özel SMTP (Gmail / Google Workspace) Kaydı (2026-12-23)

- **Yapılandırma:** Supabase Cloud projesinde Authentication → SMTP Settings altında **Enable
  Custom SMTP** açıldı; sağlayıcı Gmail/Google Workspace SMTP (`smtp.gmail.com`, port `587`),
  kullanıcı adı Gmail/Workspace adresi, parola olarak Google uygulama şifresi, gönderici adı
  `MindLoom` kullanıldı. Gönderici e-posta adresi kullanıcının giriş adresiyle eşleşiyor. SMTP
  parolası yalnızca Supabase Dashboard'da saklandı; repoya, `.env.example`'a, Vercel'e veya
  GitHub'a eklenmedi.
- **Canlı doğrulama (Supabase auth logları):** Auth yapılandırması `2026-12-23T20:01:06Z`'de
  yeniden yüklendi (e-posta rate limiti 2/1h → 30, custom SMTP etkin). `20:01:42Z` `/otp` isteği
  200 döndü; kullanıcı gelen kutusunda gönderici adresinin girdiği adres olduğunu doğruladı;
  sihirli bağlantı `20:02:00Z` `/verify` 303 → `/token` 200 ile `magiclink` girişi yaptı.
  Production `/api/health` 200 `status=ok`.
- **Sınırlama / sonraki adım:** Gmail/Workspace SMTP günlük gönderim limiti ve uygulama şifresi
  politikasına tabidir; Workspace yöneticisi uygulama şifrelerini kapatırsa auth e-postası
  kesilir. Ölçeklenen üretimde kendi alan adı + SPF/DKIM ile Resend/Brevo/SES gibi özel SMTP
  sağlayıcısına geçiş değerlendirilir; `EXPO_ACCESS_TOKEN` opsiyonel boş kalır.

### 10.9 Sentry Next.js SDK Entegrasyonu Kaydı (2026-12-24, PR #208, `737d6e6` → merge `cd904d8`)

- **Hatalı wizard çıktısı düzeltildi:** Wizard'ın kökte bıraktığı `next.config.js`,
  `instrumentation.js`, `instrumentation-client.js`, `sentry.server.config.js`,
  `sentry.edge.config.js` ve `pages/` örnek dosyaları `apps/web` yapısına taşındı/entegre edildi;
  örnek `pages/` dosyaları repoya alınmadı. `@sentry/nextjs` bağımlılığı kök `package.json`'dan
  `apps/web/package.json`'a taşındı, lockfile güncellendi.
- **Uygulama:** `apps/web/src/sentry.server.config.ts`, `sentry.edge.config.ts`,
  `instrumentation-client.ts`; `instrumentation.ts` `register()` + `onRequestError`
  (`Sentry.captureRequestError` + `reportServerError`); `next.config.ts`
  `withSentryConfig(nextConfig, …)` (mevcut güvenlik başlıkları/ayarlar korunarak); CSP
  `connect-src` Sentry ingest origin'ine açıldı. `dataCollection` ile userInfo/cookie/header/body/
  query/DB/AI veri toplama kapatıldı; client replay `maskAllText` + `blockAllMedia`; `beforeSend`
  `scrubSentryEvent` ile redaksiyon yapar. DSN public client key'dir; `SENTRY_AUTH_TOKEN`
  yalnızca Vercel/CI secret veya ignored `.env.sentry-build-plugin` dosyasındadır.
- **Doğrulama:** `pnpm lint`, `pnpm typecheck`, `pnpm test` (**582 Vitest + 61 node:test**),
  `pnpm build` (0 uyarı), `verify:production` (13/13), `markdownlint`, `git diff --check` PASSED.
  CI Quality/Web/Supabase pgTAP/Mobile/Vercel Preview PASSED; PR #208 squash merge `cd904d8`;
  Vercel production deploy success, `/api/health` 200 `status=ok`; `/login` 200 ve yanıt CSP
  `connect-src` Sentry ingest origin içeriyor, HTML'de Sentry mevcut. `.env.sentry-build-plugin`
  güvenlik ağı tarafından okunamadı; dosya ignored bırakıldı ve içeriği repoya/loga yazılmadı.
  Sentry dashboard canlı event doğrulaması `NOT_RUN` (public DSN SDK'da etkin, auth token okunamadı).
