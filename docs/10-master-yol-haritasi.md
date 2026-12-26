# MindLoom (ZihinOS) — Master Yol Haritası (24 Aralık 2026 Güncellemesi)

> **Bu dokümanın rolü:** MVP vaadinden 7 katmanlı mimariye, tamamlanan işlerden kalan öncelikli dilimlere kadar projenin **tek doğruluk kaynağı**dır. Her geliştirme dilimi bu sıraya sadık kalır; dilim sonunda bu dosya ile `PROJECT_STATE.md`, `README.md` ve `mindloom-roadmap` skill'i güncellenir.
>
> **Kanıt disiplini:** Durumlar yalnızca kanıtlanabilir gerçeklere dayanır (git geçmişi, PR, CI, pgTAP, cihaz/API smoke, `PROJECT_STATE.md`, canlı health isteği). Uydurma ilerleme yüzdesi veya sapma oranı yazılmaz; çalıştırılmayan kontrol `NOT_RUN` kalır.
>
> **Kanıt anı:** 2026-12-24 · `main = f2437a0` (P1-7 mobil AI planı PR #213; P1-5 kapanış PR #212; P1-5 PR #211 `8a6979d`; Sentry org slug PR #210 `7fbbd36`; Sentry Next.js SDK PR #208 `cd904d8`; önceki `29ede4a` P1-4 kapanış PR #207; P1-4 kayıt PR #206 `53c6855`; önceki kapanış `ea5df21` PR #205; kod `3997b11` PR #203; önceki kapanış `146b626` PR #204; P0-5 `3506841` PR #201; P1-2 canlı kabul `8ad69a0` PR #199; P1-1d CSP `7ee34bd` PR #196) · sürüm **`v0.2.0`** · repo **public** · canlı Vercel health isteği **200 `status=ok`** · `main` CI yeşil · post-merge `workflow_dispatch` koşusu `51157892651` (2026-12-22, P1-3 cost alarm dahil) **PASSED**; `production-workers` `schedule` koşuları ~2,5–6 saat arayla geliyor; 5 dk harici zamanlayıcı cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success (15 dk'da 4 koşu ≥3) PASSED. P1-1 güvenlik/sağlamlık paketi P1-1a–d (PR #192–#196), P1-2 canlı YZ/katalog kabul turları (PR #199–#200), P0-5 yedek/restore (PR #201–#202), P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203–#205), P1-4 özel SMTP (PR #206–#207), Sentry Next.js SDK entegrasyonu (PR #208 + org slug PR #210), P1-5 kapsam kararı + native smoke (PR #211–#212) tamamlandı; P1-7 M-AI-1 Sokratik koç, M-AI-2 belge sentezi, M-AI-3 pazar araştırması, M-AI-4 danışma kurulu ve M-AI-5 aksiyon planı native UI tamamlandı (PR #215/#217/#219/#221/#223, 2026-12-26); P1-7 kapandı; derin denetim A1 (SEC-1/PKG-01) xlsx güvenlik düzeltmesi tamamlandı (PR #225, 2026-12-27; SheetJS 0.20.3 tarball, SEC-15 log redaksiyonu, CI audit adımı); P1-6 NFR ölçümleri tamamlandı (PR #227, 2026-12-27; `docs/13-nfr-olcum-raporu.md`; NFR-PERF-02 birleşik hybrid yok → FAILED, AUD-PERF açıldı; NFR-COST-01 $0.000111 PASSED; capture NOT_RUN; 597 Vitest + 68 node:test); derin denetim AUD-PKG-02 (SEC-2) üretimde stub fail-open kapatma tamamlandı (PR #229, 2026-12-28; fail-closed production provider guard'ları, readiness değer kontrolü, `reportServerError` resolve logları, `.env.example` provider değerleri `google`; 602 Vitest + 69 node:test); derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu tamamlandı (PR #231, 2026-12-28; kuyruk v4 `user_id`/`workspace_id`, kullanıcı filtreli sorgu/sync/hook, orphan legacy migration, 6 yeni mobile test; 608 Vitest + 69 node:test); derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı tamamlandı (PR #233, 2026-12-28; hata durumunda `resetShareIntent` çağrılmaz, i18n hata katmanı + yeniden dene/vazgeç, stable retry id, 6 yeni mobile test; 614 Vitest + 69 node:test); derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı tamamlandı (PR #235, 2026-12-28; migration transaction + `PRAGMA table_info` + aynı transaction `user_version`, `databasePromise` reject reset, `loadSessionOnce`/`useSession` loading/error/retry, capture ekranı retry, 4 yeni mobile test; 618 Vitest + 69 node:test); sıradaki dilim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase error görünürlüğü; doğrulama kayıtları `PROJECT_STATE.md` §4/§9'da tutulur.
>
> **Bu dosya hakkında:** Bu dosya repodaki tek doğruluk kaynağı master yol haritasıdır ve **23–24 Aralık durumuna göre güncellenmiştir**. `PROJECT_STATE.md`, `README.md`, `docs/09` ve `.opencode/skills/mindloom-roadmap/SKILL.md` aynı PR ile hizalanmıştır; eski `docs/10-birlesik-yol-haritasi.md` kaldırılmıştır.
>
> **Durum işaretleri:** ✅ uçtan uca doğrulandı/kapandı · 🔶 kısmen tamamlandı · ⬜ başlanmadı/açık · ❌ bilinçli ertelendi/MVP dışı · ⛔ dış bağımlılığa blokeli · 🟡 `NOT_RUN` (kod yolu var, kabul yok)

---

## 1. Tek Bakışta Güncel Durum (24 Aralık 2026)

- **İlk hedef (değişmedi):** Sıfır sürtünmeli fikir yakalama + Git-DAG versiyonlama/zaman makinesi + iki katmanlı YZ laboratuvarı + medya okuma/dinleme merkezi + akıllı hatırlatma/Serendipity + Gizli Kasa/veri taşınabilirliği; ilk günden çok kiracılı SaaS ve i18n (`docs/01`, `docs/03`, `docs/06`).
- **Tamamlanan ana omurga:** M00–M04, P1–P3, FR-MED-01..06, FR-AI-01..06 (kod), FR-REM-01..03, FR-SEC-01..04, FR-CAP-01..07, D1/D2 belge alımı, FAZ 1–3, FAZ 4 canlı production deploy, server media runtime (PR #176–#178), v0.2.0 release (PR #179), Zihinos uygulama ikonu (PR #180–#181), mobil safe-area düzeltmesi (PR #182), **FAZ 1/2 cihaz kabulü (PR #183, 20 Aralık)**, P0-1 production hardening (PR #184, `32a5d81`), P0-2 harici zamanlayıcı repo tarafı (PR #186, `f18663d`) ve P0-4 doküman senkronizasyonu (PR #188, `00b8822`), web build uyarı temizliği (PR #190, `ee0f469`), P0-2 canlı 5 dk harici zamanlayıcı (cron-job.org, 8 ardışık `workflow_dispatch`), **P1-1 güvenlik/sağlamlık paketi (P1-1a–d, PR #192–#196)**, P1-1d kapanışı (PR #198, `688e0ca`), **P1-2 canlı YZ/katalog kabul turları (PR #199, `8ad69a0`, 2026-12-22)**, **P0-5 uzak yedek/restore (PR #201, `3506841`)**, **P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203, `3997b11`)**, **P1-4 özel SMTP (PR #206, `53c6855`, 2026-12-23)**, **Sentry Next.js SDK entegrasyonu (PR #208 + org slug PR #210)** ve **P1-5 kapsam kararı + native smoke (PR #211, 2026-12-24)**.
- **Canlı production:** Vercel `https://mindloom-sable.vercel.app`; Supabase Cloud 38 migration (`20261217000100 production_table_grants` + `20261220000100 media_source_url_scheme` + `20261221000100 p1_sql_security`); canlı Gemini `tier1_enrichment` + `semantic_embedding` + PDF `document_extraction` + **server media runtime smoke** (`50143975052`: `claimed=3, completed=3` — `.doc` 36 karakter, `.xls` 54 karakter, video transkripti + `media_transcription` ledger'ı) PASSED. Production worker'ları GitHub Actions `ubuntu-latest` runner üzerinde ffmpeg + LibreOffice kurulu olarak çalışıyor.
- **20 Aralık cihaz kabulü:** SM-A276B Android 17 (`R5GLB04QKFP`) üzerinde F1a mobil detay, F1b düzenleme + v2 + web yansıması, F2 OCR timeline revizyonu (orijinal korunur + revizyon satırı + kalıcılık), F1c `Kuyruktan kaldır` (yalnız yerel) ve onaylı `Fikri sil` PASSED; silme butonunun 3 tuşlu nav bar altında kalması PR #182 (`paddingBottom: 160`) ile düzeltildi; smoke verileri silindi (DB 0 satır). Böylece 17 Aralık raporundaki FAZ 1/2 cihaz kabulü `NOT_RUN` ↔ `PASSED` çelişkisi kapanmıştır.
- **Test tabanı (tek kaynak):** [PROJECT_STATE.md](./PROJECT_STATE.md) §1'deki güncel satır — **618 Vitest + 69 node:test, 291 pgTAP assertion / 25 dosya + schema smoke** (PR #184/P1-1a–P1-5 + Sentry SDK + M-AI-1 + M-AI-2 + M-AI-3 + M-AI-4 + M-AI-5 + A1 + P1-6 + AUD-PKG-02 + AUD-PKG-03 + AUD-PKG-04 + AUD-PKG-05).
- **Hâlâ kritik açıklar:**
  - **P1-1 (kapandı, 21–22 Aralık):** 16 Aralık tarama raporundaki 10 P1 bulgusu P1-1a–P1-1d (PR #192–#196) ile kapatıldı; kalan P1 bulgusu yok. P1-1d `lib/csp.ts` + `proxy.ts` nonce'lu CSP; yerel tarayıcıda `/media` embed/audio ve `/reader` CSP ihlalsiz PASSED.
  - **P0-2 (kapandı, 21 Aralık):** PR #186 `f18663d` ile `workflow_dispatch` + `repository_dispatch` (`worker-tick`), başarısızlıkta GitHub issue ve `docs/11` §6.1 cron-job.org/fine-grained PAT runbook'u eklendi; post-merge `workflow_dispatch` koşusu `50679566631` PASSED. Canlı 5 dk harici zamanlayıcı cron-job.org + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success (15 dk'da 4 koşu ≥3) PASSED; `schedule` yedeği ~2,5–6 saat kadansla sürüyor.
  - **P0-4 (kapandı, 21 Aralık):** Repo `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla senkronize edildi; köhnemiş 16 Aralık başlığı, `BURADAYIZ` ve §11/§13 kaldırıldı; `.opencode/skills/mindloom-roadmap/SKILL.md` dilim seçimini P0→P3 sırasına çevirdi; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı; `docs/09` referansları güncellendi; `PROJECT_STATE.md` test tabanı tek satırda.
  - **P0-5 (kapandı, 22 Aralık):** Supabase Free planında otomatik yedek/PITR yok (kullanıcı 17 Aralık riskini yazılı kabul etti: `ACCEPTED_RISK`); uzak `backup:db` + `verify:backup` + Scratch restore tatbikatı `SUPABASE_DB_URL` ile 2026-12-22'de PASSED (üç dosya manifest doğrulaması; Scratch'te 24 tablo, 0 RLS açığı, 83 politika ve kritik satır sayıları production ile eşit). **Kalan risk:** otomatik günlük yedek/PITR Free plan nedeniyle yok; haftalık çevrimdışı kopya operasyonu manuel sürdürülür.
- **Ürün boşlukları:** WhatsApp Cloud API (hesap yok), Siri/Gemini sistem asistanları (FR-CAP-08/09/10, FR-SEC-05, FAZ 6 M05/M06 — cihaz/erişim yok), iOS cihaz doğrulaması (`BLOCKED_DEVICE_REQUIRED`), görsel Zihin Ağı (React Flow) UI'si, F4d plan/ödeme.
- **Canlı kabulü eksik kalanlar (2026-12-24):** FR-VER-04, FR-AI-03, FR-AI-04 ve FR-AI-05 yerel canlı Gemini + araç smoke'larıyla PASSED; production Vercel env'de araştırma anahtarları doğrulanmadı (yoksa `auto` stub). FR-MED-06 TMDB canlı `NOT_RUN` (`TMDB_API_KEY` yok; kullanıcı OpenLibrary/stub davranışını kabul etti); FR-MED-03 işitsel çıktı `NOT_RUN` (insan dinlemesi gerekir); P1-5 kapsam kararı tamamlandı (web-only panellerde ayrı native UI yok, web kabul yeterli; SM-A276B Android 17 native smoke'ta `socratic_qa` ve `v2 YZ sentezi` görüntülendi). **Kullanıcı kararı (2026-12-24):** beş AI paneli için native UI yapılacak → P1-7 (M-AI-1..5, `docs/12`); P1-6 NFR ölçümleri P1-7 sonrasına ertelendi; FR-REM-03 web-only kalır; iOS/Siri Park'ta `BLOCKED_DEVICE_REQUIRED`.

---

## 2. İlk Plan ↔ Gerçekleşen Sapma Özeti (Kanıtlı)

| Konu | Planlanan | Gerçekleşen | Değerlendirme |
|---|---|---|---|
| Canlıya çıkış zamanı | `docs/06`: P1 Gün 1–3'te Supabase Cloud + Vercel canlı | Depo ilk commit **7 Aralık**; canlı production deploy **17 Aralık** (PR #166–#175), işlevsel hazırlık 15 Aralık (#146) | “3. gün canlı” hedefi ilk commit'ten 10 gün sonra tamamlandı; neden cloud erişim/secret blokajı |
| 14 günlük P1→P4 sırası | P1 → P2 → P3 → P4 | P1 web → P2 gateway → P3 Git-DAG → FR-MED ağırlığı → FR-AI-01 kuyruk → STT/OCR/reminder/BYOK/Telegram/belge → FAZ 1–3 → production | `docs/10` §10 kayıtlı: medya odası ~7 dilim ağırlık kazandı, beyin katmanı geride kaldı |
| FAZ önceliği | 13 Aralık “beyin zinciri” planı | 14 Aralık'ta mobil kullanılabilirlik önceliğine kaydırıldı | Belgelenmiş sapma (`docs/10` §10) |
| Araya giren dilim | FAZ 3c öncesi sıra | 15 Aralık PR #137 fikir detayı medya ekleri görüntüleme | Belgelenmiş sapma; yeni ürün kapsamı eklenmedi |
| FAZ 4 / FAZ 5 sırası | Akışta F4 sonrası/paralel F5 zinciri | F5a/b/d/g/f/h ve LibreOffice 15–16 Aralık'ta, cloud deploy 17 Aralık'ta tamamlandı | Cloud erişim blokajı nedeniyle pratikte F5 öne alındı; `docs/10` §10'da ayrı kayıt yok |
| Kapsam eklemeleri | İlk `docs/03` FR listesi | F5f video + ffmpeg transkript, LibreOffice `.doc/.xls`, widget, F5h ev süpürgesi, v0.2.0 ikon/safe-area sonradan eklendi | Yol haritasına şeffaf işlendi; orijinal kapsama göre genişleme |
| Ana doküman editörü | `docs/06`: TipTap | TipTap bağımlılığı yok; sade/metin düzenleme | Planlanan teknoloji seçiminden sapma |
| Zihin Ağı graf UI | `docs/06` P2 Gün 6: React Flow | React Flow yok; semantik bağlar + “İlgili fikirler” paneli var | Kapsam eksiği |
| Reader View | `docs/03`/`06`: `@mozilla/readability` | Özel HTML→Markdown çıkarıcı + SSRF/parser sertleştirmesi | İşlevsel hedef sağlandı, bağımlılık tercihi farklı |
| TTS | `docs/03` matrisi: sunucu TTS (OpenAI/Edge TTS) | Tarayıcı `speechSynthesis` | Sunucu maliyeti yok; tarayıcı/OS sesine bağlı, işitsel kabul yok |
| Canlı YZ sağlayıcısı | OpenRouter merkezli ağ geçidi | Canlı doğrulanan sağlayıcı Google Gemini; OpenRouter canlı `NOT_RUN` | Pratikte Gemini ağırlıklı dağıtım |
| Worker zamanlaması | Trigger.dev / Edge Worker önerisi | pgmq + Node CLI + GitHub Actions runner | Mimariyle tutarlı tercih; `schedule` gerçek kadansı 5 dk değil (saatler); harici cron-job.org 5 dk kadans P0-2 ile PASSED (8 ardışık dispatch) |
| Asistan fazları | `docs/06` §3: M04–M07 | M05/M06 dışındakiler `docs/10` FAZ 6'da ayrı takip edilmiyor; hiçbiri başlamadı | Takip kapsamı netleştirilmeli (Park) |

---

## 3. Güncel FR / Faz Durum Matrisi

### 3.1 Ürün gereksinimleri

| Alan | Durum | Not |
|---|---|---|
| FR-CAP-01..05 | ✅ | Metin/ses, STT, OCR, offline sync, Share Sheet (Android dev build; iOS denenmedi) |
| FR-CAP-06 | ✅/⛔ | Android widget cihaz e2e PASSED; iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED` |
| FR-CAP-07 | ✅ Telegram · ⬜ WhatsApp | Telegram canlı doğrulandı; WhatsApp hesabı yok |
| FR-CAP-08/09/10 + FR-SEC-05 | ⛔ | Siri/Gemini asistanları + idempotency + güvenlik sözleşmesi başlanmadı |
| Video / belge | ✅ | F5f video + D1/D2 + LibreOffice kodda; production server media runtime smoke `50143975052` PASSED (`claimed=3, completed=3`; .doc/.xls + video transkripti) |
| FR-VER-01..03, 05..07 | ✅ | Git-DAG, timeline, diff/rollback/fork/merge, embedding/semantik bağlar |
| FR-VER-04 | ✅ | Sentez paneli + `ai_synthesis` sürümü stub e2e PASSED; canlı Gemini sentezi `gemini-3.5-flash-lite` ile yerel e2e PASSED (`document_synthesis`, 850/650 token, $0.000345, v2 `ai_synthesis`, `sourceEntryCount=2`); native fikir detayında v2 `YZ sentezi` + değişiklik özeti SM-A276B Android 17'de görüntülendi; M-AI-2 native sentez paneli (PR #217, 2026-12-26): SM-A276B Android 17 `R5GLB04QKFP` cihazda önizleme v2→v3 (`1` yeni timeline kaydı), uygulama → v3 `ai_synthesis` + `document_synthesis` ledger PASSED |
| FR-AI-01, FR-AI-06 | ✅ | pgmq + worker + canlı Gemini enrichment; BYOK şifreli Vault; OpenRouter canlı `NOT_RUN` |
| FR-AI-02 | ✅ | Web etkileşimli koç + canlı Gemini structured smoke PASSED; M-AI-1 native Sokratik koç paneli (PR #215, 2026-12-26): SM-A276B Android 17 `R5GLB04QKFP` cihazda start→%75 soru, cevap→%88 + timeline `socratic_qa` + `v3 Kullanıcı` + doküman güncellemesi PASSED |
| FR-AI-03 | ✅/🟡 | Stub e2e PASSED; canlı Tavily + Google Places + canlı Gemini sentezi yerel e2e PASSED (`location_market_research`, live tool provider, 4303/1530 token, $0.001042, 5 kaynak, 5 rakip, TRY); M-AI-3 native panel (PR #219, 2026-12-26): SM-A276B Android 17 `R5GLB04QKFP` cihazda stub araştırma raporu (skor 6/10, 3 rakip/fırsat/trend, sermaye dökümü, 2 mevzuat notu, 3 kaynak) ve `location_market_research` ledger (982/644 token, $0, 3 citation) PASSED; production Vercel env kurulumu `NOT_RUN` (anahtar yoksa auto stub) |
| FR-AI-04, FR-AI-05 | ✅ | Web e2e (stub LLM) PASSED; canlı Gemini çağrıları yerel e2e PASSED (`advisory_board_swot` $0.001281, 4 persona; `action_plan_mvp` $0.000788, 7 görev/4 milestone/2 bütçe, TRY); M-AI-4 native panel (PR #221, 2026-12-26): SM-A276B Android 17 `R5GLB04QKFP` cihazda stub kurul raporu (4 persona, SWOT, 9 Lean Canvas, 3 risk/pivot) ve pivot dalı `pivot-605f88c9` oluşturma PASSED; M-AI-5 native panel (PR #223, 2026-12-26): SM-A276B Android 17 `R5GLB04QKFP` cihazda stub MVP planı (özet, kapsam, 7 doğrulama görevi, kilometre taşları, bütçe + `₺500.000` toplam) ve `Görevlere aktar` → 13 `project_tasks` (`[plan:...]`), aşama `project`, timeline `Aşama değişimi`, `action_plan_mvp` ledger (627/623 token, $0) PASSED |
| FR-MED-01, 02, 04, 05 | ✅ | Reader View + güvenlik, alıntı, gömülü oynatıcı, zaman damgalı çapa |
| FR-MED-03 | ✅/🟡 | Tarayıcı TTS çalışıyor; işitsel çıktı `NOT_RUN` (insan dinlemesi gerekir) |
| FR-MED-06 | 🔶/🟡 | Stub + canlı OpenLibrary PASSED; TMDB canlı `NOT_RUN` (anahtar yok; kullanıcı OpenLibrary/stub davranışını kabul etti) |
| FR-REM-01, 02 | ✅ | Doğal dil + snooze + yerel bildirim + FCM development build teslimi; Serendipity |
| FR-REM-03 | ✅ | Web paneli PASSED; native UI yok — P1-5 kapsam kararıyla cihaz e2e kapsam dışı (web kabul yeterli) |
| FR-SEC-01..04 | ✅ | RLS, Vault PIN/biyometrik, AI opt-out, ZIP export (P0-1 export sayfalama + XSS/DB şema guard düzeltildi) |
| FAZ 1/2 cihaz kabulü | ✅ | 20 Aralık SM-A276B Android 17: F1a/F1b/F2/F1c PASSED (PR #182 safe-area, #183 closeout); smoke verileri silindi |
| FAZ 4 production | ✅ | Vercel + Supabase Cloud + health + server media runtime + `production-workers` schedule koşuları başarılı; özel SMTP P1-4 ile tamamlandı; kalan yalnızca opsiyonel `EXPO_ACCESS_TOKEN`; P0-2 canlı 5 dk harici zamanlayıcı cron-job.org ile PASSED (8 ardışık dispatch; `schedule` yedeği ~2,5–6 saat) |
| FAZ 4c/4d | ✅/❌ | FAZ 4c gözlemlenebilirlik + maliyet alarmı P1-3 ile ✅: resmi `@sentry/nextjs` SDK (server/edge/client, PII kapalı, beforeSend redaksiyon, CSP ingest izni) + `onRequestError` + redakte JSON log; `cost-alarm.mjs` 24 saatlik `ai_analyses` maliyet/başarısızlık eşiği (`Production AI alarm` issue); worker failure issue mevcut. FAZ 4d plan/ödeme production sonrası ertelendi |
| v0.2.0 release | ✅ | Sürümler 0.2.0 (kök/web/mobil/paketler/app.json), Zihinos ikonu (mobil+web), README/docs/state güncel (PR #179–#181) |
| FAZ 5 | ✅/⬜ | F5a/b/c/d/f/g/h ✅; yalnız F5e WhatsApp ⛔ (hesap yok) |
| FAZ 6 | ⛔ | M05 Gemini + M06 Siri; iPhone/Apple Developer ve Connected Apps erişimi yok |

### 3.2 Süreç / belge açıkları (P0-4 ile kapatıldı — 21 Aralık)

1. **Repo master planı güncel:** `docs/10-master-yol-haritasi.md` 20–21 Aralık durumuna çekildi; köhnemiş 16 Aralık başlığı (`98ccab9`, 536+44 test), `BURADAYIZ — b579cee` zaman çizelgesi ve eski §11/§13 kararları kaldırıldı; P0–P3 öncelikli plan repoda tek doğruluk kaynağıdır.
2. **Skill senkronize:** `.opencode/skills/mindloom-roadmap/SKILL.md` dilim seçimini P0→P1→P2→P3 sırasına göre yapar; güncel durum, kapılar ve kapanış akışı bu dosyayla uyumludur.
3. **Eski dosya kaldırıldı:** `docs/10-birlesik-yol-haritasi.md` repodan kaldırıldı; `docs/09-yeni-bilgisayar-devir-rehberi.md` referansları `docs/10-master-yol-haritasi.md` adresine güncellendi.
4. **State tek kaynak:** `PROJECT_STATE.md` §1'de test tabanı tek satırda (`618 Vitest + 69 node:test; 291 pgTAP assertion / 25 dosya + schema smoke`) yer alır; bu dosya test toplamını oraya atıfla tekrar etmez.

---

## 4. En Kritikten Düşüğe Öncelikli Plan

> Sıra ilkesi: **önce canlı güvenlik/veri bütünlüğü ve operasyon güvenilirliği → sonra canlı kabul ve güvenlik sertleştirmesi → sonra ürün tamamlama/kalite → en son temizlik/ticari genişleme**. Blokajlı işler Park bölümünde tutulur. Yüzde/efor tahmini yoktur.

### ✅ 17–20 Aralık'ta kapananlar (bu plandan düşenler)
- **P0-3 ✅ Kapandı — Server media runtime:** PR #176 + kayıt/kapanış #177–#178. Actions `ubuntu-latest` runner'da ffmpeg 8.0.1 + LibreOffice 26.2.7.3; production smoke run `50143975052` `claimed=3, completed=3` — `.doc` 36 karakter, `.xls` 54 karakter, video transkripti `gemini-3.5-flash-lite` + `media_transcription` ledger'ı PASSED; smoke verileri silindi.
- **P0-2 ✅ Kapandı (repo tarafı PR #186, `f18663d`, closeout PR #187 `4238fa4`; canlı doğrulama 2026-12-21):** `production-workers` `schedule` + `workflow_dispatch` + `repository_dispatch` (`worker-tick`) tetiklemeleri, başarısızlıkta `Production worker failure` issue otomasyonu ve `docs/11` §6.1 harici zamanlayıcı runbook'u eklendi; readiness testi 17 marker doğrular; post-merge `workflow_dispatch` koşusu `50679566631` PASSED ve 19–20 Aralık 10 ardışık `schedule` koşusu success. Cron-job.org 5 dk job + fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success (15 dk'da 4 koşu ≥3); `schedule` yedeği korunuyor.
- **P1-5 ✅ Kapandı (2026-12-24, PR #211):** FAZ 1/2 cihaz kabulü 20 Aralık'ta SM-A276B Android 17'de PASSED (PR #182 safe-area, PR #183 kapanış); kapsam kararı: web-only AI/panel maddeleri için ayrı native UI yok, web kabul yeterli; native smoke SM-A276B Android 17 üzerinde `socratic_qa` sorusu/cevabı ve `v2 YZ sentezi` sürümünü doğruladı. iOS/Siri akışları Park'ta (`BLOCKED_DEVICE_REQUIRED`).
- **P0-4 ✅ Kapandı — Doküman senkronizasyonu (PR #188, `00b8822`):** repo `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla yenilendi, eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı, `docs/09` referansları güncellendi, `mindloom-roadmap` skill'i P0→P3 sırasına çevrildi, `PROJECT_STATE.md` test tabanı tek satırda.
- **Plan dışı ara kapanışlar:** v0.2.0 release + devir dokümanları refleksi (#179), Zihinos uygulama ikonu mobil+web (#180–#181), mobil detay alt boşluk düzeltmesi (#182).

### P0 — KRİTİK (hemen; canlı sistem ve veri güvenliği)

| ID | Durum | Dilim / İş | Neden P0 | Kabul kriteri |
|---|---|---|---|---|
| **P0-1** | ✅ **KAPANDI (PR #184, `32a5d81`, 2026-12-20)** | **Canlı P0 hata paketi** — 16 Aralık tarama raporundaki 6 P0: (1) medya `source_url` şema guard'ı + DB check constraint + pgTAP (`javascript:` iframe XSS), (2) `/api/export` `.range()` sayfalama + manifest sayı kontrolü (1000 satırda sessiz eksik ZIP riski), (3) `tr.json` `%{progress}` format düzeltmesi, (4) Telegram link kodu normalizasyon uyumu web↔bot, (5) `saveAiCredential` RPC hata yayımı, (6) mobil `console.log/warn` kalıntıları | Production canlıda XSS riski, kullanıcı verisinde sessiz kayıp ve sessiz işlem başarısızlığı var | Seçilen tüm düzeltmeler için birim/pgTAP testleri; `pnpm lint/typecheck/test/build` + `verify:sql` + pgTAP + smoke PASSED; ilgili bulgular raporda kapatıldı işaretlenir — 6 canlı P0 kapatıldı: XSS guard + migration `20261220000100` + pgTAP 3 assertion (`media_source_url_scheme_test`), export `.range()` sayfalama (1500 satır testi), TR `{progress}` düzeltmesi, Telegram `normalizeLinkCode`, BYOK tipli hata + arayüz i18n, mobil console log temizliği. `pnpm lint/typecheck/test/build` (560 Vitest + 45 node:test), `verify_sql`, pgTAP 270/24 + smoke, CI 4/4 PASSED; production migration 37 satır; kapanış PR #185 `519f50f`. |
| **P0-2** | ✅ **KAPANDI (repo PR #186, `f18663d`; canlı doğrulama 2026-12-21)** | **Cron kadansı kararı/iyileştirmesi** — kullanıcı kararı **harici zamanlayıcı ile 5 dk hedef**; `production-workers.yml` `schedule` + `workflow_dispatch` + `repository_dispatch` (`worker-tick`) tetiklemeleriyle çalışır, başarısızlıkta tekilleştirilmiş `Production worker failure` GitHub issue açar; `docs/11` §6.1 cron-job.org + fine-grained PAT kurulumu, §7 alarm, §8 go-live, §10.5 kayıt | Hatırlatıcılar production'da saatler gecikebilir; workflow'un gerçek kadansı `*/5` iddiasıyla uyuşmuyor | Harici zamanlayıcı cron-job.org + yalnız `cgportakal/mindloom` Actions read/write fine-grained PAT ile 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success (15 dk'da 4 koşu ≥3) PASSED; başarısızlık bildirimi/alarm repo tarafında hazır; sonuç `PROJECT_STATE.md` + `docs/11`'e işlendi (repo doğrulaması `50679566631` PASSED) |
| **P0-3** | ✅ **KAPANDI** | Server media runtime (Actions runner ffmpeg + LibreOffice) | Vercel serverless ffmpeg/LibreOffice yokluğu | Production smoke `50143975052` `claimed=3, completed=3` PASSED; kayıtlar #177–#178 |
| **P0-4** | ✅ **KAPANDI (PR #188, `00b8822`)** | **Master plan & devir senkronizasyonu** — repo `docs/10-master-yol-haritasi.md` 20–21 Aralık P0–P3 planıyla yenilendi; köhnemiş 16 Aralık başlığı, `BURADAYIZ` ve §11/§13 kaldırıldı; `.opencode/skills/mindloom-roadmap/SKILL.md` P0→P3 sırasına çevrildi; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı; `docs/09` referansları güncellendi; `PROJECT_STATE.md` test tabanı tek satırda | Aktif plan/skill dosyaları 16 Aralık durumunu anlatıyordu; ajanlar yanlış sıradaki işi seçebilirdi | Doküman PR'ı CI yeşil + `markdownlint` + `verify-handoff` PASSED; repo'daki plan/state/skill satırları 21 Aralık `main` ile tutarlı |
| **P0-5** | ✅ **KAPANDI (PR #201, 2026-12-22)** | **Production yedek/restore** — `SUPABASE_DB_URL` sağlanınca haftalık uzak `backup:db` + `verify:backup` + scratch restore tatbikatı; PITR/yedekli plan kararı (kullanıcı 17 Aralık Free plan riskini yazılı kabul etti: `ACCEPTED_RISK`) | Production'da otomatik yedek yok; tek kopya veri kaybı riski en yüksek operasyonel risklerden biri (kabul edilmiş olsa da teknik açık) | Uzak yedek klasörü + SHA-256 manifest doğrulaması + restore edilmiş scratch DB'de satır sayısı eşitliği; `docs/11` ve state'te `PASSED` kaydı; aksi halde riskin güncelliği açıkça yazılır. **Sonuç:** `SUPABASE_DB_URL` (Session pooler, `sslmode=require`) ile `20261222T192146Z-weekly` yedeği alındı; `verify:backup` 3 dosya/243832 bayt PASSED; Postgres 17.12 scratch restore `schema→data→roles` exit 0; 24 tablo, 0 RLS açığı, 0 security_invoker açığı, 83 politika ve kritik satır sayıları production ile eşit. `config.toml major_version=17` + `data.sql --schema public` düzeltmeleri PR #201'de |

### P1 — YÜKSEK (production sertleştirme, güvenlik, canlı kabul)

| ID | Durum | Dilim / İş | Neden | Kabul kriteri |
|---|---|---|---|---|
| **P1-1** | ✅ **KAPANDI — P1-1a (PR #192) + P1-1b (PR #193) + P1-1c (PR #194) + P1-1d (PR #196)** | **Güvenlik/sağlamlık P1 paketi** — 16 Aralık tarama raporundaki 10 P1: `VAULT_UNLOCK_SECRET` fallback'inin kaldırılması; kullanıcı tetiklemeli YZ aksiyonlarına kota/rate limit (`QUOTA_EXCEEDED`); worker auth'un `lib/worker-auth.ts` altında tekilleştirilmesi + timing-safe karşılaştırma + prod'da zorunlu secret; CSP başlığı; OpenRouter `AbortSignal.timeout(60_000)`; BYOK model adı regex + `encodeURIComponent`; reminder-push `is_vault=eq.false` filtresi; Telegram `consumeLinkChallenge` atomikliği + `TELEGRAM_POLL_TIMEOUT` doğrulaması + yükleme boyut ön kontrolü; BYOK credentials `created_by` sahiplik sınırı migration + pgTAP | Canlı güvenlik açıkları, maliyet kötüye kullanımı, gizli içerik sızma riskleri ve yetki sınırı sorunları | P1-1a (PR #192): vault secret fallback kaldırıldı + `CONFIG_MISSING`, worker auth tekilleştirildi (timing-safe, prod'da secret zorunlu, session fallback yalnız dev), OpenRouter timeout/network error, BYOK model regex + `encodeURIComponent`, reminder-push `is_vault=false`, Telegram poll timeout guard + 25MB upload ön kontrolü PASSED. P1-1b (PR #193): `20261221000100_p1_sql_security` migration — `consume_link_challenge` atomik RPC, `user_ai_credentials` doğrudan DML revoked, BYOK update `created_by` sahipliği + delete workspace owner `(workspace_id, provider)`, pgTAP 291 assertion / 25 dosya PASSED. P1-1c (PR #194): `ai-quota.ts` 24 saatlik kullanıcı kotası (`AI_DAILY_USER_LIMIT`, varsayılan 50), altı aksiyonda provider/araç öncesi `QUOTA_EXCEEDED`, UI + tr/en i18n PASSED. P1-1d (PR #196): `lib/csp.ts` + `proxy.ts` nonce'lu `Content-Security-Policy` (`strict-dynamic`, Supabase connect, YouTube/Spotify/audio frame-media, `/reader`), CSP validator + 4 Vitest; yerel tarayıcıda `/media` iframe/audio + `/reader` konsol ihlali yok PASSED |
| **P1-2** | ✅ **KAPANDI (PR #199, 2026-12-22)** | **Canlı YZ/katalog kabul turları** — FR-VER-04 canlı Gemini sentezi; FR-AI-03 canlı Tavily + Google Places araçları + canlı sentez; FR-AI-04/FR-AI-05 canlı Gemini; FR-MED-06 TMDB canlı arama; FR-MED-03 işitsel kabul | Kod ve stub e2e vardı; canlı sağlayıcı kabulü olmayan ajanlar production'da sürpriz hata/veri riski taşıyordu | Yerel canlı kabul PASSED (2026-12-22): FR-VER-04 `document_synthesis` 850/650 token $0.000345; FR-AI-04 `advisory_board_swot` 1354/2865 token $0.001281; FR-AI-05 `action_plan_mvp` 2278/1400 token $0.000788; FR-AI-03 `location_market_research` live (`web=tavily`, `places=google_places`) 4303/1530 token $0.001042, 5 kaynak/5 rakip, ilk istek geçici `AI_FAILED` sonrası tekrar PASSED. Kullanıcı kararı (2026-12-22): TMDB anahtarı yok → OpenLibrary/stub kabul, TMDB canlı `NOT_RUN`; FR-MED-03 insan dinlemesi `NOT_RUN`; production Vercel env anahtarları doğrulanmadı (`auto` stub davranışı korunur) |
| **P1-3** | ✅ **KAPANDI (PR #203, 2026-12-22; Sentry SDK PR #208, 2026-12-24)** | **Production gözlemlenebilirlik + maliyet alarmı (F4c kalanı)** — Sentry benzeri hata izleme entegrasyonu; YZ harcaması/başarısızlık oranı için eşik alarmı; worker koşu başarısızlıklarının görünür bildirimi | Production canlı; cron sessiz hata, maliyet artışı ve hata yığılmaları şu an yalnız manuel GitHub/DB loglarıyla görülebilir | En az hata izleme + maliyet alarmı + worker hata bildirimi yapılandırılır; `.env.example`/runbook güncellenir, secret'lar repoya girmez. **Sonuç:** PR #203 JSON log + `cost-alarm.mjs` 24h maliyet/başarısızlık + `Production AI alarm` issue + worker failure issue; PR #208 resmi `@sentry/nextjs` SDK'sı (server/edge/client, `dataCollection` PII kapalı, `scrubSentryEvent` beforeSend, client replay `maskAllText`/`blockAllMedia`, CSP Sentry ingest origin, `withSentryConfig`, node:crypto edge uyumu). 582 Vitest + 61 node:test; `verify:production` 13/13; Sentry dashboard canlı event doğrulaması `NOT_RUN` (auth token dosyası güvenlik ağıyla okunamadı) |
| **P1-4** | ✅ **KAPANDI (2026-12-23)** | **Özel SMTP** | Production auth/e-posta teslimi Supabase varsayılanına bağlı; özel SMTP `NOT_RUN` | Supabase Cloud SMTP yapılandırması + test e-postası doğrulaması; `docs/11` güncellemesi. **Sonuç:** Gmail/Google Workspace SMTP (`smtp.gmail.com:587`, uygulama şifresi, gönderici adı `MindLoom`) Supabase Dashboard'da etkinleştirildi; auth config reload `2026-12-23T20:01:06Z`, `/otp` 200, kullanıcı e-postayı aldı ve `/verify`→`/token` magiclink girişi 200 PASSED; health 200. Parola yalnızca Supabase'de; docs/11 §10.8 |
| **P1-5** | ✅ **KAPANDI (PR #211, 2026-12-24)** | **Kalan cihaz kabul notları** — FAZ 1/2 cihaz kabulü 20 Aralık'ta kapandı; web paneli maddelerinin kapsam kararı ve cihaz native smoke | Kayıtlarda bazı maddeler “panel web'de” gerekçesiyle cihaz e2e'siz duruyordu; kapsam netliği gerekli | Kullanıcı kararı (2026-12-24): web-only AI panelleri (FR-AI-02, FR-REM-03, sentez, pazar araştırması, danışma kurulu, aksiyon planı) için ayrı native UI yok, web kabulü yeterli; ek native smoke yapıldı. **Sonuç:** SM-A276B Android 17 (`R5GLB04QKFP`) native dev build'de `MindLoom Native Smoke` fikir detayı açıldı; `socratic_qa` sorusu `Hedef müşteri segmenti hangisi?` + cevabı timeline'da, `v2 YZ sentezi` + `Sokratik koç cevabı ana dokümana işlendi.` sürüm kartında görüntülendi PASSED. **Güncelleme (2026-12-24):** beş AI paneli için bu web-only kapsam kararı P1-7 M-AI-1..5 native UI ile geri alındı; FR-REM-03 web-only kalır. iOS kabulü Park B-2/B-3 `BLOCKED_DEVICE_REQUIRED`. Sonrasında Metro/adb reverse/Supabase kapatıldı, geçici config geri yüklendi. |
| **P1-6** | ✅ **KAPANDI (PR #227, 2026-12-27)** | **Nicel NFR kabul ölçümleri** — `docs/03`: yakalama açılış/kayıt süresi (<500 ms / <150 ms), hibrit arama P95 (<250 ms), not başına Katman-1 maliyet tavanı (<$0.002) | Planda olan ölçülebilir kalite kriterleri için kayıtlı benchmark kanıtı yok | Ölçüm betiği/test raporu + state'te sonuç; hedef tutmuyorsa iyileştirme dilimi açılır. **Sonuç:** `scripts/nfr-measure.mjs` + lib + 7 node:test + `docs/13-nfr-olcum-raporu.md`; yerel 100,001 node_embedding ile text P95 2.05 ms, vector RPC P95 247.06 ms; birleşik hybrid yok → **NFR-PERF-02 FAILED** (`HYBRID_SEARCH_NOT_IMPLEMENTED`) ve **AUD-PERF** açıldı; **NFR-COST-01 PASSED** ($0.000111); NFR-PERF-01/03 `NOT_RUN`; 597 Vitest + 68 node:test, `verify:production` 13/13 |
| **AUD-PERF** | ⬜ **AÇIK — KUYRUKTA** | **Derin denetim — Performans remediasyonu (PKG-10/13; PERF-1/2/5/6)** — birleşik hybrid search ve ağır panel/liste performansı | `docs/13`: NFR-PERF-02 FAILED (`HYBRID_SEARCH_NOT_IMPLEMENTED`); text 2.05 ms + vector 247.06 ms ayrı; PERF-1 GET UPDATE/seri await; PERF-2 eager 7+ panel; PERF-5/6 mobil ScrollView+map/eager player | Birleşik hybrid search (text+vector) P95 <250 ms; `next/dynamic` lazy paneller; homepage GET write kaldırma + `Promise.all`; mobil `FlatList`/`memo`/player mount-on-play; regresyon testleri + ölçüm |
| **AUD-PKG-02** | ✅ **KAPANDI (PR #229, 2026-12-28)** | **Derin denetim SEC-2 / PKG-02** — üretimde AI/medya/araç sağlayıcıları varsayılan `stub` (fail-open) ve readiness yalnız varlık kontrolü | `ai-provider-resolve.ts:68,104-106`; `ai-provider.ts:23,50`; `market-research-tools.ts:387-418`; `media-catalog-tools.ts:471-504`; `production-readiness-lib.mjs:1-20` | `NODE_ENV==='production'` iken `AI_PROVIDER`/`MEDIA_PROVIDER`/`MARKET_RESEARCH_PROVIDER`/`MEDIA_CATALOG_PROVIDER` stub veya eksik anahtarla açık hata (`AI_PROVIDER_NOT_CONFIGURED`/`MEDIA_PROVIDER_NOT_CONFIGURED`/`MARKET_RESEARCH_NOT_CONFIGURED`/`MediaCatalogError NOT_CONFIGURED`); `ai-provider-resolve` catch logları `reportServerError`; readiness `validateEnvExample` provider değer kontrolü (`!== 'stub'`, non-empty); `.env.example` `AI_PROVIDER=google`, `MEDIA_PROVIDER=google`; **Sonuç:** 5 yeni Vitest + 1 node:test, 602 Vitest + 69 node:test, `verify:production` 13/13 |
| **AUD-PKG-03** | ✅ **KAPANDI (PR #231, 2026-12-28)** | **Derin denetim SEC-3 / PKG-03** — mobil kuyrukta `user_id`/`workspace_id` yok; ortak cihazda hesaplar arası veri karışması | `capture-queue.ts:120-141`; `sync-engine.ts:59-81`; `capture-screen.tsx:417-419` | Kuyruğa `user_id` (+`workspace_id`), tüm sorgular kullanıcı filtreli, signOut politikası, eski satırlar için orphan migration, testler; **Sonuç:** DB v4 `user_id`/`workspace_id`, legacy satırlar `orphaned`; tüm queue/sync/hook kullanıcı filtreli; capture screen/share-intent oturum kullanıcısı; signOut synced satırları temizler, bekleyenler kullanıcıya bağlı kalır; 6 yeni mobile test, 608 Vitest + 69 node:test, `export:android`; cihaz smoke `NOT_RUN` (PKG-03 kabulü birim testle kanıtlı) |
| **AUD-PKG-04** | ✅ **KAPANDI (PR #233, 2026-12-28)** | **Derin denetim RES-1 / PKG-04** — Share intent hatasında reset yok + kullanıcı hata bildirimi yok | `share-intent-bridge.tsx`; `share-plan.ts` | **Yap:** Enqueue/persist hatasında `resetShareIntent` çağırma; kullanıcıya i18n hata bildirimi ve yeniden denenebilir içerik; `.catch(() => undefined)` yutmasını kaldır. **Sonuç:** saf `saveSharedCaptureFlow` (AUTH_REQUIRED/SHARE_CAPTURE_FAILED/başarı), hata katmanı (yeniden dene/vazgeç), stable retry id, `mobileShareIntentFailed`/`mobileShareIntentDiscard` tr+en, 6 yeni mobile test; 614 Vitest + 69 node:test, lint/typecheck/test/build/verify:sql/verify:production 13/13, diff-check; cihaz smoke `NOT_RUN` (kabul simülasyon testleriyle kanıtlı) |
| **AUD-PKG-05** | ✅ **KAPANDI (PR #235, 2026-12-28)** | **Derin denetim RES-3 + RES-6 / PKG-05** — SQLite açılış promise reject olunca tekrar denemiyor; migration atomik değil; `use-session` getSession hatasında loading takılı kalabiliyor | `capture-queue.ts`; `hooks/use-session.ts`; `screens/capture-screen.tsx` | `databasePromise` reject → `.catch` ile `null`; migration `withExclusiveTransactionAsync` + `PRAGMA table_info` kolon varlık kontrolü + aynı transaction `user_version`; `use-session` try/catch/finally `loading=false` + hata state + capture ekranında retry; **Sonuç:** `CAPTURE_QUEUE_COLUMN_MIGRATIONS` + transaction, `loadSessionOnce` saf helper, capture retry UI, tr/en `mobileSessionLoadFailed`, 4 yeni mobile test (queue retry/migration + session-load 3), mobile 102; 618 Vitest + 69 node:test, lint/typecheck/test/build/verify:sql/verify:production 13/13, diff-check |
| **AUD-PKG-06** | ⬜ **AÇIK — SIRADAKİ** | **Derin denetim RES-2 + UX-1 / PKG-06** — web error/loop sınırı ve Supabase `error` görünürlüğü yok; mobil kök ErrorBoundary yok | `apps/web/src/app/error.tsx`, `global-error.tsx`, `loading.tsx`; `apps/mobile/app/_layout.tsx`; server Supabase çağrıları | Web i18n hata sayfası (`reset()` retry) + skeleton, mobil expo-router `ErrorBoundary` + lazy bridge sarmalama, tüm server Supabase çağrılarında `{data,error}` ayrıştır + `reportServerError` + gerçek yoklukta `notFound()`; testler |
| **P1-7** | ✅ **KAPANDI (PR #215/#217/#219/#221/#223, 2026-12-26)** | **Mobil AI panelleri native UI (M-AI-1..5)** — FR-AI-02 Sokratik koç, FR-VER-04 belge sentezi, FR-AI-03 pazar araştırması, FR-AI-04 danışma kurulu, FR-AI-05 aksiyon planı için native ekranlar; `apps/web/src/app/api/mobile/ai/*` Bearer JWT API'leri + ortak sunucu servis çekirdeği; `EXPO_PUBLIC_WEB_URL`; her panel ayrı PR + cihaz smoke | P1-5'te web-only kabul edilen beş AI paneli mobilde kullanılamıyor; kullanıcı 2026-12-24'te native UI istedi | `docs/12-mobil-ai-panelleri-native-ui-plani.md` onaylandı; her dilim API + native UI + quota/privacy/RLS + Vitest + SM-A276B Android 17 cihaz smoke + PR/CI kapanışı; M-AI-1 (FR-AI-02), M-AI-2 (FR-VER-04), M-AI-3 (FR-AI-03), M-AI-4 (FR-AI-04) ve M-AI-5 (FR-AI-05) 2026-12-26'da PASSED (PR #215/#217/#219/#221/#223, SM-A276B Android 17 native smoke); P1-7 tamamlandı |
| **AUD-A1** | ✅ **KAPANDI (PR #225, 2026-12-27)** | **Derin denetim remediasyonu — A1 / SEC-1 / PKG-01 xlsx HIGH** — xlsx ^0.18.5 Prototype Pollution + ReDoS; SEC-15 PDF hata mesajı logu; CI audit adımı | `pnpm audit --prod` 2 HIGH xlsx; CI'de audit yok | SheetJS ≥0.20.2 tarball; parsing davranışı korunur; corrupt/oversize/`__proto__` testleri; CI `pnpm audit --prod --audit-level=high`; **Sonuç:** SheetJS 0.20.3 tarball, zip header guard, testler, PDF log adı, CI audit; `pnpm audit --prod --audit-level=high` exit 0 (2 moderate minimatch), 597 Vitest + 61 node:test, verify:production 13/13 |

### P2 — ORTA (ürün tamamlama, mimari eksikler, kalite refaktörü)

| ID | Durum | Dilim / İş | Neden / Not | Kabul kriteri |
|---|---|---|---|---|
| **P2-1** | ⬜ | **F4d Plan/ödeme akışı** — Stripe veya Iyzico entegrasyonu, plan kademeleri ve kredi/kullanım sınırı | Production sonrası bilinçli ertelenmiş ticari parça; P1 kota/rate limit temeli ile uyumlu olmalı | Ödeme sağlayıcısı test/sandbox akışı, webhook doğrulaması, RLS/entitlement kuralları, kullanıcı plan ekranı |
| **P2-2** | ⬜ | **Görsel Zihin Ağı (React Flow) UI'si** — semantik/manuel bağları grafik ağ üzerinde gösterme, `node_links` gezinme | `docs/06` P2 Gün 6 planından kalan kapsam eksiği; şu an semantik bağlar yalnız ilişkili fikir listesinde | RLS kapsamlı graf verisi + tıklanabilir düğüm/bağ + mobil/web erişilebilirlik; büyük veri için performans sınırı |
| **P2-3** | ⬜ | **TTS ürün kararı** — tarayıcı `speechSynthesis` mı, sunucu TTS mi? | Şu an tarayıcı/OS sesine bağlı ve işitsel kabul yok; `docs/03` sunucu TTS öneriyordu | Karar kaydı + kabul testi (sesli okuma başlatma/duraklatma/devam/ilerleme); sunucu seçilirse maliyet ledger'ı |
| **P2-4** | ⬜ | **P2 refaktör grupları (tarama raporu R1–R18)** — worker/route/auth tekrarları, `gateway.ts` onarım blokları, `assertNodeAiAllowed`, hata sınıfları, `requireUser`, MIME/boyut/path sabitleri, ek gruplama, vault kilit kapısı, locale cookie boilerplate vb. | Tekrar eden kodlar bakım ve hata riskini büyütür; davranış değiştirmeden küçük PR'larla yapılmalı | Her grup için mevcut testler + gerekli birim testleri PASSED; davranış değişikliği yok; PR başına dar kapsam |
| **P2-5** | ⬜ | **Supabase Realtime canlı kart** | Mimari haritada planlanan ancak şu an kullanılmayan düşük öncelikli yetenek | Realtime aboneliği + RLS uyumlu güncelleme + bağlantı kopma davranışı testi |
| **P2-6** | ⬜ | **Kullanıcı geri bildirimine dayalı küçük UX/erişilebilirlik iyileştirmeleri** | Ürünleşme kalitesini artırır; yeni özellik eklemeden önce kullanıcı gözlemiyle önceliklendirilir | Her madde kısa dilim + e2e/i18n tr+en |

### P3 — DÜŞÜK (temizlik, ölü kod, doküman ve küçük iyileştirmeler)

| ID | Durum | Dilim / İş | Not |
|---|---|---|---|
| **P3-1** | ⬜ | **P3 temizlik listesi (tarama raporu C1–C11)** — 4 ölü i18n anahtarı; ölü export'lar; (P0-4 ile kapatıldı) bayat `docs/10-birlesik-yol-haritasi.md` kaldırma; `next.config.ts` ölü `pdfjs-dist` referansı; `@mindloom/ui-tokens` kullanımının netleştirilmesi; `google.ts` mojibake yorumları; büyük dosya bölme (`stub.ts`, fikir detay sayfaları, `capture-screen.tsx`, `media-catalog-tools.ts`); `settings/ai` sabit placeholder + DB'ye yazılan locale'siz markdown başlıkları; README eski sürüm/ifade düzeltmeleri; `MAX_QUEUE_BATCH`/başlık bütçesi açıklamaları; widget native ignored klasör doğrulama notu | Davranış değişikliği olmadan veya küçük testle yapılır; markdownlint + CI yeşil |
| **P3-2** | ⬜ | **Bakım hijyeni** — `PROJECT_STATE.md`'de test toplamı/doğrulama tablosunun tek kaynaktan tazelenmesi; handoff tag isimlendirme kontrolü; yeni dilimlerde eski rapor satır numaralarına değil işlevsel tanıma atıf | Süreç okunabilirliğini korur |

### Park — BLOKAJLI / DIŞ BAĞIMLILIK BEKLEYEN İŞLER (P0–P3 sırasına girmez)

| ID | İş | Blokaj / Tetikleyici |
|---|---|---|
| **B-1** | F5e WhatsApp Cloud API yakalama | WhatsApp Business hesabı/erişimi yok; hesap açılınca bağımsız dilim (P1/P2 seviyesinde ele alınır) |
| **B-2** | FAZ 6 sistem asistanları: FR-CAP-08 Siri, FR-CAP-09 Gemini/AppFunctions, FR-CAP-10 idempotency, FR-SEC-05 güvenlik sözleşmesi; ayrıca `docs/06` §3 M04/M07 asistan fazlarının yol haritasına ayrı maddeler olarak eklenmesi | iPhone/Apple Developer hesabı ve Android 16+ Gemini Connected Apps erişimi yok; sözleşme `docs/08`'de hazır |
| **B-3** | iOS cihaz kabulü: iOS widget, Share Sheet, biyometrik/PIN, varsa push | Fiziksel iPhone/Apple Developer yok; `BLOCKED_DEVICE_REQUIRED` |
| **B-4** | TMDB production anahtarı (opsiyonel) | Kullanıcı 2026-12-22'de TMDB canlı kabulü yerine OpenLibrary/stub davranışını kabul etti; anahtar sonradan eklenirse FR-MED-06 canlı smoke açılır. Tavily/Google Places yerel canlı kabulü PASSED; production Vercel env kurulumu istenirse ayrı işletim adımı |

---

## 5. Dilim Yaşam Döngüsü ve Değişmez Kapılar

1. **Açılış:** `git status --short --branch`, `git fetch --tags origin`, `main` üzerinde çalış, `handoff-open.ps1` (cihaz için `-Device`), `AGENTS.md` + `PROJECT_STATE.md` + `docs/10` + `HANDOFF.md` oku; çelişki varsa kodu yazmadan raporla.
2. **Dilim seçimi:** Bu dosyadaki **P0 → P1 → P2 → P3** sırasının ilk işaretsiz maddesi. Park maddeleri dış bağımlılık çözülmeden açılmaz. Kapsam büyürse kır → mini dilim; sıradan çıkarma yapılırsa Bölüm 6'daki gerekçe kaydı yazılır.
3. **Uygulama kuralları:** TypeScript `any` yok; i18n `tr`+`en`; DB değişiminde migration + RLS disiplini (UUIDv7, her tabloda RLS, `(select auth.uid())`, USING+WITH CHECK, FK indeksleri) + pgTAP; Vault/`allow_ai_processing=false` veri çıkış kilidi korunur; secret'lar repoya/loga yazılmaz; production DB geliştirme/testte kullanılmaz.
4. **Doğrulama kapıları (hepsi PASSED ya da açıkça NOT_RUN):**
   - `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`
   - `node scripts/verify_sql_policy.mjs` (SQL değişince)
   - Docker varsa `pnpm supabase:reset` + `pnpm supabase:test` + schema smoke
   - `npx markdownlint-cli` (docs değişince)
   - `verify:production` (production/deploy dosyaları değişince)
   - `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-close.ps1` / `verify-handoff.ps1`; `handoff-close.ps1` güvenlik ağıyla engellenirse kapılar tek tek çalıştırılır, `verify-handoff.ps1` kullanılır ve `NOT_RUN` kaydedilir
5. **Kapanış:** `PROJECT_STATE.md` + bu dosyanın FR matrisi/bölüm 1–4'ü + repo `docs/10` + skill aktif dilim satırı güncellenir → feature branch → PR → **CI tamamen yeşil olmadan merge yok** → squash merge → branch sil → `main` çek → gerekirse `handoff/...` tag; `git status --porcelain` boş olmalı.

---

## 6. Kapsam Kayması Mekanizması

**Kural:** Sıradaki P0–P3 maddesi dışında bir iş yapılacaksa:
1. Sıradan çıkarma gerekçesi bu bölüme yazılır.
2. Ertelenen maddenin hangi önceliğe/dilime kaydırıldığı işaretlenir.
3. Gerekçe yazılmadan PR merge edilmez.

**Geçmiş kayıtlar (özet, `docs/10` §10'dan):**
- (2026-12-13/14) Medya odası ağırlığı nedeniyle orijinal 14 günlük P1→P4 sırasından sapma; FAZ sırası mobil kullanılabilirlik önceliğine kaydırıldı. Gerekçe: kullanıcı geri bildirimi (“telefondan notu açamıyorum”).
- (2026-12-15) FAZ 3c öncesi PR #137 medya ekleri görüntüleme tamamlama dilimi. Yeni ürün kapsamı eklenmedi.
- (2026-12-16) F5h ev süpürgesi tamamlandı; sapma yok.
- (2026-12-17) PR #176 server media runtime; PR #177–#178 kayıt/kapanış. P0-3 kapandı.
- (2026-12-20) P0-1 production hardening PR #184 (`32a5d81`) ve kapanış PR #185 (`519f50f`); P0-2 harici zamanlayıcı repo tarafı PR #186 (`f18663d`) ve kapanış PR #187 (`4238fa4`).
- (2026-12-21) P0-4 doküman senkronizasyonu (PR #188, `00b8822`): repo `docs/10` 20–21 Aralık planıyla yenilendi; skill P0→P3 sırasına çevrildi; eski `docs/10-birlesik-yol-haritasi.md` kaldırıldı.
- (2026-12-21) Web build uyarı temizliği (PR #190, `ee0f469`) ve P0-2 canlı 5 dk harici zamanlayıcı doğrulaması (cron-job.org + fine-grained PAT; 18:00–18:35 UTC 8 ardışık `workflow_dispatch` success, 15 dk'da 4 koşu).
- (2026-12-21) P1-1a (PR #192, `7452d51`) güvenlik paketi ve P1-1b (PR #193) SQL güvenlik migration'ı (`consume_link_challenge` atomik RPC + BYOK sahiplik sınırları); pgTAP 291 assertion / 25 dosya.
- (2026-12-21) P1-1c (PR #194) AI kullanıcı kotası (`AI_DAILY_USER_LIMIT`, varsayılan 50; `QUOTA_EXCEEDED` provider/araç öncesi guard).
- (2026-12-21/22) P1-1d (PR #196) nonce'lu CSP (`lib/csp.ts` + `proxy.ts`; `strict-dynamic`, Supabase connect, YouTube/Spotify/audio frame-media, `/reader`); P1-1 güvenlik paketi tamamlandı; kapanış PR #198 (`688e0ca`, `handoff/p1-1d-closeout`).
- (2026-12-22) P0-5 uzak yedek/restore (PR #201): `SUPABASE_DB_URL` Session pooler ile `backup:db` + `verify:backup` PASSED; Postgres 17.12 Scratch restore `schema→data→roles` PASSED; 24 tablo/0 RLS açığı/83 politika ve kritik satır sayıları production ile eşit. `config.toml major_version=17` ve `data.sql --schema public` düzeltmeleri; `backups-prod/` gitignore.
- (2026-12-22) P1-3 gözlemlenebilirlik + maliyet alarmı (PR #203): `onRequestError` + `observability.ts` redakte JSON / opsiyonel Sentry DSN; `scripts/cost-alarm.mjs` 24h `ai_analyses` maliyet/başarısızlık eşiği + dedupe `Production AI alarm` issue; `verify:production` 13/13.
- (2026-12-24) Sentry Next.js SDK entegrasyonu (PR #208): wizard'ın kökteki hatalı dosyaları `apps/web` yapısına taşındı; `@sentry/nextjs` app bağımlılığı; server/edge/client config + `withSentryConfig`; PII kapalı `dataCollection` + `scrubSentryEvent`; CSP ingest origin; `node:crypto` edge uyumu; 582 Vitest + 61 node:test; build 0 uyarı.
- (2026-12-24) P1-5 kapsam kararı + native smoke (PR #211): web-only AI panelleri (FR-AI-02, FR-REM-03, sentez, araştırma, kurul, aksiyon planı) için ayrı native UI yok, web kabul yeterli; SM-A276B Android 17 native smoke'ta `socratic_qa` sorusu/cevabı ve `v2 YZ sentezi` + değişiklik özeti görüntülendi; iOS/Siri Park'ta.
- (2026-12-22) P1-2 canlı YZ/katalog kabul turları (PR #199): FR-VER-04 Gemini sentezi, FR-AI-04/05 Gemini raporları ve FR-AI-03 Tavily + Google Places canlı araştırması yerel ledger ile PASSED; TMDB canlı ve işitsel çıktı kullanıcı kararıyla `NOT_RUN` (OpenLibrary/stub kabul).
- (2026-12-20) PR #179–#183: v0.2.0 release, Zihinos ikonu, mobil safe-area düzeltmesi, FAZ 1/2 cihaz kabulü closeout. P1-5'teki FAZ 1/2 cihaz açığı kapandı; o tarihte P0-1/P1-1/P1-2/P1-3/P1-4/P1-6 ve P0-5 açıktı (sonradan sırasıyla kapatıldı; yalnız P1-5 kısmen/P1-6 açık).
- (2026-12-23) P1-4 özel SMTP: Supabase Cloud Authentication → SMTP Settings altında Gmail/Google Workspace SMTP (`smtp.gmail.com:587`, uygulama şifresi) etkinleştirildi; auth config reload, `/otp` 200, kullanıcı e-posta teslimini doğruladı, `/verify`→`/token` magiclink girişi PASSED; parola yalnızca Supabase'de, `docs/11` §10.8.
- (2026-12-24) Kullanıcı kapsam kayması: P1-5'te web-only kabul edilen beş AI paneli için mobil native UI istendi. Yeni P1-7 (M-AI-1..5) açıldı; detaylı plan `docs/12-mobil-ai-panelleri-native-ui-plani.md`; P1-6 NFR ölçümleri P1-7 sonrasına ertelendi. İlk dilim M-AI-1 Sokratik koç.
- (2026-12-26) P1-7 M-AI-1 Sokratik koç native UI (PR #215): shared `socratic-service.ts` + Bearer `/api/mobile/ai/socratic/{start,answer}` + native `SocraticCoachPanel`; SM-A276B Android 17 native smoke PASSED (75%→88%, timeline/doc/v3); 592 Vitest + 61 node:test.
- (2026-12-26) P1-7 M-AI-2 belge sentezi native UI (PR #217): `synthesis-service.ts` + Bearer `/api/mobile/ai/synthesis/{preview,apply}` + native `DocumentSynthesisPanel`; SM-A276B Android 17 native smoke PASSED (v2→v3, 1 kaynak, v3 `ai_synthesis` + `document_synthesis` ledger); 592 Vitest + 61 node:test.
- (2026-12-26) P1-7 M-AI-3 pazar araştırması native UI (PR #219): shared `market-research-service.ts` + Bearer `/api/mobile/ai/market-research` + native `MarketResearchPanel`; SM-A276B Android 17 native smoke PASSED (Kadikoy/kahve dukkani/1500 m, skor 6/10, 3 rakip/fırsat/trend, sermaye dökümü, 2 mevzuat notu, 3 kaynak; `location_market_research` ledger 3 citation); 593 Vitest + 61 node:test.
- (2026-12-26) P1-7 M-AI-4 danışma kurulu native UI (PR #221): shared `advisory-board-service.ts` + Bearer `/api/mobile/ai/advisory-board` ve `/advisory-board/pivot` + native `AdvisoryBoardPanel`; SM-A276B Android 17 native smoke PASSED (4 persona, SWOT, 9 Lean Canvas, 3 risk/pivot; `pivot-605f88c9` dalı, timeline `Senaryo dalı`, `advisory_board_swot` ledger 767/944 token $0); 594 Vitest + 61 node:test.
- (2026-12-26) P1-7 M-AI-5 aksiyon planı native UI (PR #223): shared `action-plan-service.ts` + Bearer `/api/mobile/ai/action-plan` ve `/action-plan/import` + native `ActionPlanPanel`; SM-A276B Android 17 native smoke PASSED (stub plan raporu, 7 doğrulama görevi, bütçe ₺500.000; import 13 `project_tasks`, aşama `project`, timeline `Aşama değişimi`, `action_plan_mvp` ledger 627/623 token $0); 595 Vitest + 61 node:test.
- (2026-12-27) Derin denetim remediasyonu A1 (SEC-1/PKG-01, PR #225): xlsx ^0.18.5 → SheetJS 0.20.3 tarball; zip-header guard + corrupt/oversize/`__proto__` testleri; PDF parse log redaksiyonu (SEC-15); CI web `pnpm audit --prod --audit-level=high`; audit exit 0 (2 moderate minimatch Expo transitive, HIGH yok); 597 Vitest + 61 node:test.
- (2026-12-27) P1-6 nicel NFR ölçümleri (PR #227): `scripts/nfr-measure.mjs` + lib + 7 node:test + `docs/13-nfr-olcum-raporu.md`; 100,001 node_embedding ile text P95 2.05 ms, vector RPC P95 247.06 ms; birleşik hybrid yok → NFR-PERF-02 FAILED (`HYBRID_SEARCH_NOT_IMPLEMENTED`, AUD-PERF açıldı); NFR-COST-01 PASSED $0.000111; NFR-PERF-01/03 `NOT_RUN`; 597 Vitest + 68 node:test.
- (2026-12-28) Derin denetim AUD-PKG-02 (SEC-2, PR #229): üretimde stub/auto-anahtarsız fail-closed (`ai-provider.ts`, `media-provider.ts`, `market-research-tools.ts`, `media-catalog-tools.ts`), resolve catch logları (`reportServerError`), readiness provider değer kontrolü (`AI_PROVIDER`, `MEDIA_PROVIDER`, `MARKET_RESEARCH_PROVIDER`, `MEDIA_CATALOG_PROVIDER`), `.env.example` provider değerleri `google`; 602 Vitest + 69 node:test.
- (2026-12-28) Derin denetim AUD-PKG-03 (SEC-3, PR #231): mobil kuyruk DB v4 `user_id`/`workspace_id`, kullanıcı bazlı filtreler + sync/hook, share-intent/ekran oturum kullanıcısı, signOut synced temizle + bekleyen kullanıcıya bağlı, legacy `orphaned` migration; 6 yeni mobile test, 608 Vitest + 69 node:test.
- (2026-12-28) Derin denetim AUD-PKG-04 (RES-1, PR #233): share intent hata yolu (`saveSharedCaptureFlow`, hata katmanı yeniden dene/vazgeç, `resetShareIntent` yalnız başarı/manuel vazgeçmede, stable retry id, tr/en i18n), 6 yeni mobile test; 614 Vitest + 69 node:test; cihaz smoke `NOT_RUN`.
- (2026-12-28) Derin denetim AUD-PKG-05 (RES-3+6, PR #235): SQLite v4 migration transaction + `PRAGMA table_info` + aynı transaction `user_version`, `databasePromise` reject reset; `loadSessionOnce` + `useSession` loading/error/retry + capture ekranı retry; 4 yeni mobile test; 618 Vitest + 69 node:test.

---

## 7. Açık Kararlar

| # | Karar | Öneri / Durum |
|---|---|---|
| 1 | Mobil transkript düzeltme hemen mi, FAZ 2'de mi? | Çözüldü: FAZ 2'de `timeline_entry_revisions` ile yapıldı (PR #131). |
| 2 | Transkript revizyonu tablo mu RPC mi? | Çözüldü: append-only `timeline_entry_revisions` tablosu. |
| 3 | Production deploy MVP'den önce mi sonra mı? | Çözüldü: FAZ 1–3 sonrası 17 Aralık'ta canlıya çıkıldı. |
| 4 | P1-2 canlı ajan kabulünde dış API anahtarları (Tavily, Google Places, TMDB) sağlanacak mı? | Kısmen çözüldü (2026-12-22): Tavily + Google Places yerel `.env.local` ile sağlandı ve canlı FR-AI-03 + Gemini sentezi PASSED; production Vercel env kurulumu doğrulanmadı (`auto` stub). TMDB anahtarı sağlanmadı; kullanıcı OpenLibrary/stub davranışını kabul etti. |
| 5 | P0-5 yedek/restore: Free plan kabul edilmişken ücretli plan/PITR mı, yalnız `SUPABASE_DB_URL` ile haftalık uzak `backup:db` mı? | Çözüldü (2026-12-22): `SUPABASE_DB_URL` ile haftalık uzak `backup:db` + `verify:backup` + scratch restore tatbikatı PASSED; Free plan/PITR yokluğu riski kabul edilmiş durumda ve haftalık çevrimdışı kopya operasyonu manuel sürdürülür. |
| 6 | P2-3 TTS: tarayıcı `speechSynthesis` (mevcut) yeterli mi, sunucu TTS'e geçilecek mi? | Açık; işitsel kabul ve maliyet karşılaştırması sonrası karar. |
| 7 | `docs/06` §3'teki asistan fazlarından M04 AppFunctions ve M07 tam arka planın yol haritası takibi | Açık; FAZ 6 Park'ına ayrı maddeler olarak eklenmeli. |
| 8 | P0-2 cron kadansı: 5 dakikalık hedef için harici zamanlayıcı/trigger mı, mevcut ~2,5–6 saatlik seyrek `schedule` mı ürün açısından kabul mü? | Çözüldü: kullanıcı kararı harici zamanlayıcı + 5 dk hedef. Repo tarafı (PR #186, `f18663d`) ve canlı cron-job.org 5 dk kurulumu 21 Aralık 18:00–18:35 UTC arasında 8 ardışık `workflow_dispatch` success ile doğrulandı; `schedule` yedeği korunuyor. |
| 9 | P0-4 plan/skill/state senkronizasyonu ne zaman yapılacak? | Çözüldü: ayrı doküman PR'ı (PR #188, `00b8822`) ile kapatıldı; repo `docs/10`, `docs/09`, skill ve `PROJECT_STATE.md` hizalandı. |

---

## 8. Build-Ready Sıradaki Atomik Adım — AUD-PKG-06 (RES-2+UX-1) Hata Sınırları ve Supabase Hata Görünürlüğü

> **Başka oturumda build moduna geçince doğrudan bu bölümden başla.** P0-4, P0-5, P1-1..P1-5, P1-7 M-AI-1..5 native UI (PR #215/#217/#219/#221/#223), derin denetim A1 (PR #225), P1-6 NFR (PR #227), AUD-PKG-02 (PR #229) ve AUD-PKG-03 (PR #231, 2026-12-28) kapandı; AUD-PERF (PKG-10/13) kuyrukta. Derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı PR #233 ile tamamlandı (2026-12-28; 614 Vitest + 69 node:test). Derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı PR #235 ile tamamlandı (2026-12-28; 618 Vitest + 69 node:test). Sıradaki dilim **AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü**'dür; kaynak `DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-06 (satır ~302-307) / `PROJECT_STATE.md` §4. AUD-PERF (PKG-10/13) ve AUD-PKG-07.. sırada.

### Başlangıç komutları
```powershell
git fetch --tags origin
git switch main
git pull --ff-only
git status --short --branch
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1
git switch -c fix/aud-pkg-06-res-2-ux-1
```

### Kaynak ve kapsam
- **Kaynak:** `DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-06 (satır ~302-307), `docs/10` §4/§8, `PROJECT_STATE.md` §4.
- **AUD-PKG-06 kapsamı:** Web `error.tsx`/`global-error.tsx`/`loading.tsx` (i18n hata/retry + skeleton), mobil `app/_layout.tsx` expo-router `ErrorBoundary` + lazy bridge sarmalama; tüm server Supabase çağrılarında `{data,error}` ayrıştır, `error` varsa `reportServerError` + hata fırlat, gerçek yoklukta `notFound()`; `page.tsx` reminders UPDATE bu pakette taşınmaz (PKG-10); testler + docs/state.
- **Sonraki dilimler:** AUD-PERF (PKG-10/13) ve audit Faz 1: AUD-PKG-07 (UI-1 editör state desync), AUD-PKG-08 (UI-2/RES-4/RES-7/RES-10); kalan audit PKG'leri `DERIN_DENETIM_RAPORU_BIRLESIK.md` §4/§5.
- **Sonraki dilimler:** P2/P3 dilimleri (`docs/10` §5); FR-REM-03 web-only kalır, iOS/Siri Park'ta `BLOCKED_DEVICE_REQUIRED`.
- **Kapsam dışı:** yeni AI özelliği, FR-REM-03, iOS/Siri (Park), diğer audit dilimleri, `main`'e doğrudan push, production DB'de test.

### P1-1 yapılacaklar ve kabul kriterleri (tamamlandı — PR #192–#196)
1. `VAULT_UNLOCK_SECRET` fallback'inin kaldırılması; eksikse açık hata.
2. Kullanıcı tetiklemeli YZ aksiyonlarına kota/rate limit (`QUOTA_EXCEEDED`).
3. Worker auth'un `lib/worker-auth.ts` altında tekilleştirilmesi + timing-safe karşılaştırma + prod'da zorunlu secret.
4. CSP başlığı.
5. OpenRouter `AbortSignal.timeout(60_000)`.
6. BYOK model adı regex + `encodeURIComponent`.
7. Reminder-push `is_vault=eq.false` filtresi.
8. Telegram `consumeLinkChallenge` atomikliği + `TELEGRAM_POLL_TIMEOUT` doğrulaması + yükleme boyut ön kontrolü.
9. BYOK credentials `created_by` sahiplik sınırı migration + pgTAP.
10. Her madde için birim/pgTAP testi ve ilgili güvenlik bulgusunun raporda kapatıldı işaretlenmesi.

### Kapılar
```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
node scripts/verify_sql_policy.mjs
# DB migration varsa:
pnpm supabase:start
pnpm supabase:reset
pnpm supabase:test
pnpm exec supabase test db supabase/checks/rls_and_schema_smoke_test.sql
# Docs değişirse:
npx --yes markdownlint-cli@0.50.1 --config .markdownlint.json README.md AGENTS.md CLAUDE.md PROJECT_STATE.md docs/*.md .opencode/skills/mindloom-roadmap/SKILL.md
# Production/deploy dosyası değişirse:
pnpm verify:production
# Kapanış:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-handoff.ps1
```
- `handoff-close.ps1` güvenlik ağıyla engellenirse kapılar tek tek çalıştırılır, `verify-handoff.ps1` kullanılır ve `NOT_RUN` kaydedilir. Tüm kapılar PASSED ya da açıkça NOT_RUN; CI 4/4 yeşil olmadan merge yok; squash merge sonrası branch sil + `main` çek + `handoff/...` etiketi.

### P1-1 sonrası sıradaki kısa sıra
- **P1-2:** ✅ kapandı (2026-12-22) — canlı YZ/katalog kabul turları (FR-VER-04, FR-AI-03, FR-AI-04/05, FR-MED-06, FR-MED-03); ayrıntılar ve `NOT_RUN` gerekçeleri `PROJECT_STATE.md` §4.
- **P1-3:** ✅ kapandı (2026-12-22, PR #203) — gözlemlenebilirlik + maliyet alarmı: `onRequestError` + redakte JSON/opsiyonel Sentry DSN; `cost-alarm.mjs` 24h maliyet/başarısızlık eşiği ve `Production AI alarm` issue; `verify:production` 13/13.
- **P1-4:** ✅ kapandı (2026-12-23, PR #206) — Gmail/Google Workspace SMTP Supabase Dashboard'da etkin; `/otp`→magiclink girişi ve kullanıcı e-posta teslimi PASSED (`docs/11` §10.8).
- **P1-5:** ✅ kapandı (2026-12-24, PR #211) — web-only AI panelleri için ayrı native UI yok/cihaz e2e zorunlu değil; SM-A276B Android 17 native smoke'ta `socratic_qa` ve `v2 YZ sentezi` görüntülendi; iOS/Siri Park'ta.
- **P1-6:** ✅ kapandı (2026-12-27, PR #227) — NFR ölçüm betiği/lib/testleri + `docs/13-nfr-olcum-raporu.md`; text P95 2.05 ms, vector P95 247.06 ms; birleşik hybrid yok → NFR-PERF-02 FAILED (AUD-PERF açık); NFR-COST-01 PASSED $0.000111; capture NOT_RUN; 597 Vitest + 68 node:test.
- **AUD-PERF:** ⬜ kuyrukta — birleşik hybrid search + PERF-1/2/5/6/10/13 remediasyonu.
- **AUD-PKG-02:** ✅ kapandı (2026-12-28, PR #229) — SEC-2 üretimde stub fail-open kapatma, readiness provider değer kontrolü, resolve logları; 602 Vitest + 69 node:test.
- **AUD-PKG-03:** ✅ kapandı (2026-12-28, PR #231) — SEC-3 mobil kuyruk hesap izolasyonu (`user_id`/`workspace_id`, kullanıcı filtreli sync, orphan migration); 6 yeni mobile test, 608 Vitest + 69 node:test; cihaz smoke NOT_RUN.
- **AUD-PKG-04:** ✅ kapandı (2026-12-28, PR #233) — RES-1 share intent hata dayanıklılığı: hata durumunda reset yok, i18n hata katmanı, retry/discard, stable id; 6 yeni mobile test, 614 Vitest + 69 node:test; cihaz smoke NOT_RUN.
- **AUD-PKG-05:** ✅ kapandı (2026-12-28, PR #235) — RES-3+6 migration transaction/table_info/user_version, promise retry, session loading/error/retry; 4 yeni mobile test, 618 Vitest + 69 node:test.
- **AUD-PKG-06:** ⬜ sıradaki — RES-2+UX-1 hata sınırları + Supabase error görünürlüğü (web error/loading, mobil ErrorBoundary, server query error helper).
- **P1-7:** ✅ kapandı (2026-12-26, PR #215/#217/#219/#221/#223) — M-AI-1..5 native UI tamamlandı; Sokratik koç, belge sentezi, pazar araştırması, danışma kurulu ve aksiyon planı; her biri ayrı PR + cihaz smoke.
- **P0-2 canlı kurulum:** 2026-12-21'de cron-job.org + fine-grained PAT ile 5 dk kadans doğrulandı (18:00–18:35 UTC 8 ardışık `workflow_dispatch` success, 15 dk'da 4 koşu ≥3); `schedule` yedeği korunuyor.
- **P0-5:** ✅ kapandı (2026-12-22, PR #201) — uzak `backup:db` + `verify:backup` + scratch restore PASSED (`docs/11` §10.6); haftalık çevrimdışı kopya operasyonu manuel sürdürülür.
- **P1-1 güvenlik/sağlamlık paketi tamamlandı:** P1-1a (PR #192), P1-1b (PR #193), P1-1c (PR #194), P1-1d CSP (PR #196), kapanış PR #198. P1-3 gözlemlenebilirlik + maliyet alarmı PR #203, P1-4 özel SMTP 2026-12-23, P1-5 kapsam kararı + native smoke PR #211 ile kapandı; derin denetim A1 (SEC-1/PKG-01) xlsx düzeltmesi PR #225 ile kapandı (2026-12-27); P1-6 NFR ölçümleri PR #227 ile kapandı (2026-12-27); derin denetim AUD-PKG-02 (SEC-2) stub fail-open kapatma PR #229 ile kapandı (2026-12-28); derin denetim AUD-PKG-03 (SEC-3) mobil kuyruk hesap izolasyonu PR #231 ile kapandı (2026-12-28); derin denetim AUD-PKG-04 (RES-1) share intent hata dayanıklılığı PR #233 ile kapandı (2026-12-28); derin denetim AUD-PKG-05 (RES-3+6) SQLite ve oturum dayanıklılığı PR #235 ile kapandı (2026-12-28); sıradaki dilim AUD-PKG-06 (RES-2+UX-1) hata sınırları ve Supabase hata görünürlüğü (`DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-06, `docs/10` §8).

---

## 9. Bu Dosyanın Bakımı ve Repo Senkronizasyonu

- **Güncelleme zamanı:** Her dilim kapanışında Bölüm 1 (özet), Bölüm 3 (FR matrisi) ve Bölüm 4'teki işaretler güncellenir; yeni sapma varsa Bölüm 6'ya yazılır.
- **Tek doğruluk kaynağı:** Bu dosya (repo `docs/10-master-yol-haritasi.md`) ekip ve ajanlar için tek yol haritası kaynağıdır. Plan-dizini kopyası yalnız geçici çalışma notudur; çelişki durumunda repo dosyası geçerlidir. `PROJECT_STATE.md` canlı devir/doğrulama kaydı, `README.md` ürün özeti, `docs/09` makine devri rehberidir.
- **Skill:** `.opencode/skills/mindloom-roadmap/SKILL.md` P0-4 ile P0→P1→P2→P3 öncelik sırasına göre dilim seçecek şekilde güncellendi; her dilim kapanışında güncel tutulur.
- **Bağlı raporlar:** 16 Aralık kod tarama bulguları P0-1, P1-1, P2-4 ve P3-1 maddelerinin kaynağıdır; 17–21 Aralık plan-sapma ve kapanış kayıtları Bölüm 1–4 ve 6'nın temelidir. Yeni bulgular bu dosyada ilgili maddeye işlenir.

---
