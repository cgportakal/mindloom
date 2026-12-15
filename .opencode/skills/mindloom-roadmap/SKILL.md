---
name: mindloom-roadmap
description: MindLoom (ZihinOS) deposunda her türlü geliştirme, planlama veya devir işinde kullanılır — sıradaki dilimi seçmek, faz sırasına sadık kalmak, doğrulama kapılarını uygulamak ve katman durum haritasını güncellemek için. MindLoom, ZihinOS, fikir yakalama, roadmap, dilim, slice, handoff anahtar kelimelerinde yüklenmelidir.
---

# MindLoom Roadmap — Oturum Protokolü

Bu skill, MindLoom'un **tek doğruluk kaynağı yol haritasına** sadık geliştirmeyi garanti eder.

## 1. Doğruluk kaynağı zinciri (bu sırayla oku)

1. **Master yol haritası:** `docs/10-master-yol-haritasi.md`
2. `AGENTS.md` — değiştirilemez mimari/güvenlik çerçevesi.
3. `PROJECT_STATE.md` — canlı devir: aktif milestone, branch, PR, doğrulama tablosu.
4. `HANDOFF.md` + `scripts/handoff-open.ps1` / `handoff-close.ps1` — açılış/kapanış prosedürü.

Çelişki görürsen (örn. harita FAZ 1 diyor, state başka söylüyor): **kodu yazmadan önce kullanıcıya rapor et**, hizala, sonra devam et.

## 2. Oturum açılışı

```powershell
git status --short --branch
git fetch --tags origin
git switch main
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1   # cihaz varsa -Device
```

- `main` CI `PASSED` değilse yeni dilim **başlanmaz**.
- Kirli çalışma ağacında sahibi bilinmeyen değişikliğe dokunma; raporla.

## 3. Dilim seçimi kuralı

1. Master haritada **aktif FAZ'ın ilk işaretsiz maddesi** seçilir.
2. 2026-12-16 itibarıyla aktif FAZ: **FAZ 5 (F5a/F5b/F5c/F5d/F5f/F5g/F5h tamamlandı; bağımsız kod dilimi kalmadı; F5e WhatsApp Cloud API hesap açılınca)**. FAZ 1, FAZ 2, FAZ 3 (3a-3e), FAZ 4a/4b yerel hazırlığı (PR #146), LibreOffice `.doc`/`.xls` (PR #148), FR-SEC-02 Gizli Kasa (PR #150), F5a medya katalog kartları (PR #152), F5b boş zaman/mod asistanı (PR #154), F5d ana ekran widget'ı (PR #156), FR-CAP-06 cihaz düzeltmeleri (PR #158), F5h ev süpürgesi (PR #160) ve F5f video yükleme + transkript tamamlandı. FAZ 4 bulut uygulaması erişim anahtarları bekliyor (`BLOCKED_CREDENTIALS_REQUIRED`); erişim yoksa kod uydurma; F5e hesap açılınca veya F5f canlı Gemini video STT smoke + FAZ 1/2 cihaz kabulü ile devam et.
3. Sıradaki FAZ maddesiyle eşleşmeyen bir iş istenirse: master haritanın **"Kapsam Kayması Mekanizması"** bölümüne (a) gerekçe, (b) ertelenen maddenin yeni FAZ'i yazılır — **yazılmadan PR merge edilmez**.
4. Kapsam büyüyorsa kır → mini dilim. Her dilim kısa ömürlü feature branch'te.

## 4. Dilim yaşam döngüsü (değişmez kapılar)

1. Uygulama: TypeScript `any` yok; i18n `tr`+`en` çift dil; DB değişikliğinde migration + RLS disiplini (UUIDv7 PK, her tabloda RLS, `(select auth.uid())` subquery, `USING`+`WITH CHECK`, FK indeksleri) + **pgTAP**.
2. Doğrulama — hepsi **PASSED** ya da açıkça **NOT_RUN** (asla varsayılan PASSED yazma):
   - `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build`
   - `node scripts/verify_sql_policy.mjs` (SQL/RLS değişince zorunlu)
   - Docker varsa `pnpm supabase:reset` + `pnpm supabase:test` + smoke
   - `npx markdownlint-cli` (docs değişince)
3. Kapanış:
   - `PROJECT_STATE.md` + master haritadaki FR matrisi / katman haritası / zaman çizelgesi / FAZ işaretlerini güncelle.
   - `verify-handoff.ps1` hatasız geçmeli; `git status --porcelain` boş olmalı.
   - PR aç → **CI tamamen yeşil olmadan merge yok** → squash merge → branch sil → `main` çek → gerekirse `handoff/...` tag.
   - Oturum biterse `handoff-close.ps1` (Supabase/Metro/web kapatılır).

## 5. Yasaklar (özet — tam liste `AGENTS.md`)

- `main`'e doğrudan push; force push; `git reset --hard`; `git clean -fd`; onaysız `branch -D`.
- Secret / service key / not içeriği → Git veya devir dosyalarına yazmak.
- Uydurma ilerleme yüzdesi veya doğrulanmamış `PASSED`.
- Production DB'yi herhangi bir geliştirme/test adımında kullanmak.

## 6. Aktif dilim kabul kriterleri (FAZ 4a/4b bulut uygulaması)

- FAZ 3a-3e tamamlandı (PR #133, #135, #140, #142, #144): Sokratik koç, canlı doküman sentezi, pazar araştırması, danışma kurulu/SWOT/Lean Canvas, MVP çıkarıcı + `project_tasks`.
- FAZ 4a/4b yerel hazırlığı tamamlandı (PR #146, `69cfdfe`): `backup:db`/`verify:backup` + restore tatbikatı, `verify:production` (11/11), `/api/health`, güvenlik başlıkları, `production-workers` cron workflow'u ve `docs/11-production-deploy-runbook.md`.
- LibreOffice `.doc`/`.xls` dönüştürme tamamlandı (PR #148, `b649a49`): otomatik `soffice` algılama + `LIBREOFFICE_PATH`, izole profil, gerçek fixture testi ve web → worker e2e; production runtime'da LibreOffice gereksinimi `docs/11` §5.3.
- FR-SEC-02 Gizli Kasa tamamlandı (PR #150, `b0e76fe`): bcrypt PIN RPC'leri + 5 deneme kilidi, `is_vault` AI opt-out trigger'ı, web Kasa PIN/çerez/export koruması, mobil biyometrik/PIN kilidi ve arka plan kilidi; web + SM-A276B cihaz e2e PASSED; kayıtlı parmak iziyle biyometrik prompt kabulü PASSED (Expo Go; `Parmak izinizi tarayın.` → vault açıldı); mevcut EAS dev build eski olduğu için native modül için yeniden build gerekir.
- F5a FR-MED-06 medya katalog kartları tamamlandı (PR #152, `12a986e`): `MEDIA_CATALOG_PROVIDER=auto|stub|live`; TMDB (anahtar varsa canlı, yoksa stub) + Google Books→OpenLibrary kitap arama; medya odasında kütüphane kartları; 10 birim test + 5 pgTAP; stub ve canlı OpenLibrary e2e PASSED; TMDB canlı çağrı `NOT_RUN` (`TMDB_API_KEY` yok).
- F5b FR-REM-03 boş zaman / mod asistanı tamamlandı (PR #154, `8384f8c`): ana sayfa paneli, 10/30/45+ dk + modlar + Akşam Film Modu, `v_free_time_candidates` filtresi, 3 gerekçeli öneri; 5 birim test + 5 pgTAP; web e2e PASSED, cihaz e2e `NOT_RUN` (panel web'de).
- F5d FR-CAP-06 ana ekran widget'ı tamamlandı (PR #156, `56539f5`): Android `MindLoomCaptureWidget` (4x2, Sesli Not / Hızlı Metin) tek dokunuşla ses kaydını başlatır veya metin alanına odaklanır; 6 birim test; Android cihaz e2e PASSED, iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.
- FR-CAP-06 cihaz düzeltmeleri tamamlandı (PR #158, `d2349e4`): çift widget niyeti/`Medya eklenemedi.` hatası, ses modunda klavye kapanması, eski geri bildirim ve development build Share Sheet köprüsü düzeltildi; EAS development APK'sı SM-A276B'de doğrulandı (widget ses/metin + tekrar dokunuş, Share Sheet, push `registered`, hatırlatıcı `scheduled 1`).
- F5h ev süpürgesi tamamlandı (PR #160, `98ccab9`): README durum/bilinen sınırlar/teknoloji yığını güncellendi; `@mindloom/db` test yer tutucusu migration çapraz kontrollü 5 Vitest testiyle değiştirildi; toplam 536 Vitest + 44 node:test.
- F5f video yükleme + transkript tamamlandı (PR #162, `80f084f`): private `video-captures` bucket (50 MB, MP4/WebM/MOV/M4V), `video_capture` timeline + storage politikaları (11 pgTAP; toplam 256 assertion / 22 dosya), web `/api/videos` + `VideoUpload`, mobil `Video` seçici/kuyruk/sync, `video-transcription.ts` ffmpeg 16 kHz mono AAC çıkarma + `media-processing-worker` STT/ledger (`source_mime_type`, `video_byte_length`, `audio_mime_type`), eksik ffmpeg `FFMPEG_MISSING` terminal hatası; web + SM-A276B cihaz e2e ve gerçek `ffmpeg 9.1` çıkarımı PASSED; canlı Gemini video STT smoke `NOT_RUN` (stub); toplam 549 Vitest + 44 node:test. Production runtime'da ffmpeg gereksinimi `docs/11` §5.4, kurulum `docs/09` §4.2.
- Sıradaki dilim: F5e WhatsApp Cloud API (hesap açılınca) veya F5f canlı Gemini video STT smoke + FAZ 1/2 cihaz kabulü; bağımsız kod dilimi kalmadı, FAZ 4 bulut erişimi bekliyor.
- Kalan bulut kabulü: production Supabase projesine migration/RLS (`supabase db push`), günlük yedek + PITR, uzak yedek doğrulaması, Vercel deploy, GitHub repo değişken/secret'ları ve `production-workers` ilk yeşil tetiklemesi; production DB hiçbir geliştirme/test verisiyle kirletilmez.
- Cloud hesabı/anahtarı yoksa kod uydurma; blokajı ve gerekli erişimleri (Supabase token + DB şifresi, Vercel erişimi, GitHub vars/secrets) `PROJECT_STATE.md`'e yaz.
- Cihaz e2e kaydı `PROJECT_STATE.md`'e işlenir (cihaz yoksa `NOT_RUN`).

## 7. Dilim kapanışında bu skill'in güncellenmesi

Master haritada FAZ maddesi ✅ olduğunda:
- Bölüm 6 FR matrisi, Bölüm 3 katman haritası, Bölüm 5 zaman çizelgesi, Bölüm 7 FAZ işaretleri güncellenir.
- Bu SKILL.md'nin "Dilim seçimi kuralı" bölümündeki **aktif FAZ işareti** yenisiyle değiştirilir.
- Repo'ya taşındıysa değişiklikler PR üzerinden gider (diğer makine aynı kaynağı okur).
