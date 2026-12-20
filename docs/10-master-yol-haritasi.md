# MindLoom (ZihinOS) — Master Yol Haritası: Katman Katman Neredeyiz, Ne Geçtik, Sırada Ne Var

> **Bu dokümanın rolü:** MVP vaadinden 7 katmanlı sistem mimarisine kadar tüm projenin **tek doğruluk kaynağı**. Bundan sonraki her geliştirme dilimi bu haritaya sadık kalır; her dilim sonunda bu dosyanın durum işaretleri güncellenir.
>
> **Kanıt disiplini:** Durum işaretleri yalnızca kanıtlanabilir gerçeklere dayanır (git geçmişi, PR, CI, pgTAP, cihaz e2e, `PROJECT_STATE.md`). Uydurma yok; çalıştırılmayan kontrol `NOT_RUN` olarak yazılır.
>
> **Kanıt anı:** 2026-12-16 · `main` = `98ccab9` (`origin/main` doğrulandı) · son kapanış PR'leri #124–#160 · repo **public** · CI 4 workflow · **536 Vitest + 44 node:test · 245 pgTAP assertion / 21 dosya**.
>
> **Bu dosya şunların yerini alır (superseder):** `mindloom-mvp-ve-gelecek-plani.md`, `mindloom-yol-haritasi.md`, `mindloom-birlesik-rota.md`, `mindloom-ozet-rapor.md` (hepsi bu klasörde arşiv olarak kalır).
>
> **Durum işaretleri:** ✅ uçtan uca doğrulandı · 🔶 kısmen tamamlandı / teslim bekliyor · ⬜ başlanmadı · ❌ bilinçli olarak MVP dışı/ertelendi · ⛔ dış bağımlılığa blokeli · 🟡 `NOT_RUN` (kod yolu var, canlı kabul yok)

---

## 0. Kullanım Sözleşmesi (her oturum için)

1. **Dilim başında:** Bölüm 7'deki sıradaki FAZ'a bak; kapsam kaydırma yapacaksan önce Bölüm 10'daki mekanizmayı işlet.
2. **Dilim sonunda:** Bölüm 6 FR matrisi + Bölüm 3 katman haritası + Bölüm 5 zaman çizelgesi ilgili satırını güncelle; doğrulama sonucunu `PROJECT_STATE.md` tablosuna **gerçek** sonucuyla yaz.
3. **Depoya taşınma (önerilen):** Bu dosya ilk dokümantasyon diliminde `docs/10-master-yol-haritasi.md` olarak repoya alınır; iki makine de tek kaynaktan okur. Geçerli kopya artık repodadır: `docs/10-master-yol-haritasi.md`.
4. **Skill:** Bu haritayı her oturumda hatırlatan talimat `mindloom-roadmap` skill'idir (kurulum Bölüm 13'te).

---

## 1. Repo ve Altyapı Durumu (2026-12-14)

| Alan | Durum | Kanıt/Not |
|---|---|---|
| Repo | `cgportakal/mindloom` — **public** | Lisans yok → all rights reserved (`LICENSE`) |
| `main` | `98ccab9`, temiz | Son tag'ler: `handoff/final-2026-12-14` (`ab6095b`), `public-ci-closeout` (`a951bad`), `public-ci-final-state` (`71a878c`), `public-ci-final` (`21294fd`), `faz1-mobile-idea-detail` (`bf2c64e`), `dev-auto-login` (`8aeda97`), `faz2-timeline-revisions` (`87c614a`), `faz3a-socratic-coach` (`0fd73a9`), `faz3b-living-document-synthesis` (`0a4f99f`), `idea-detail-media-viewer` (`b8f3bd4`), `faz3c-market-research` (`b3fe392`), `faz3d-advisory-board` (`e57d8dc`), `faz3e-action-plan` (`2f869ae`), `faz4a-production-readiness` (`69cfdfe`), `libreoffice-legacy-documents` (`b649a49`), `fr-sec-02-vault-lock` (`b0e76fe`), `fr-med-06-media-catalog` (`12a986e`), `fr-rem-03-mood-assistant` (`8384f8c`), `fr-cap-06-home-widget` (`56539f5`), `fr-cap-06-device-fixes` (`d2349e4`), `f5h-housekeeping` (`98ccab9`) |
| Branch protection | ✅ | `main` required check: **"Quality, policy and secret scan"**; force push/deletion kapalı; admin bypass kapalı |
| CI | ✅ 4 path-filtreli workflow | `ci-quality` (Markdown, SQL policy, whitespace, gitleaks) · `ci-web` · `ci-mobile` · `ci-db` (pgTAP) |
| Testler | ✅ | **536 Vitest + 44 node:test · 245 pgTAP assertion / 21 dosya** + schema smoke |
| Repo güvenliği | ✅ | Secret scanning + **push protection** açık; vulnerability alerts açık; dış fork PR onayı `all_external_contributors`; Dependabot otomatik PR kapalı |
| Google API kısıtı | ✅ | Android app restriction doğrulandı: package `com.mindloomzihinos.app` + doğru EAS SHA-1 → Firebase Installation 200; sahte SHA-1 → 403. Yeni imza (yerel debug/Play) eklenirse SHA-1 listeye girilmeli |
| Servisler (kapanış) | ✅ | Supabase (`handoff-close.ps1 --no-backup`), Metro ve web dev kapalı; `adb` ters port yönlendirmeleri temizlendi; "MindLoom Workers" görevi Disabled; cihaz bağlantısı güvenle kesilebilir |

**Önceki oturumun olgunluk tahmini** (kaynak: 2026-12-14 devir notu; kanıt sayımı Bölüm 2–6'da):

```text
Çekirdek işlevsel MVP (web + backend)   ~85%
Mobil kullanıcı deneyimi                ~60%
Ürünleşme / canlı kullanım              ~50%
```

---

## 2. MVP Vaadi ↔ Bugünkü Konum

```mermaid
flowchart LR
    subgraph VAAT["MVP VAADİ (docs/01)"]
      V1["1. Sıfır sürtünmeli yakalama"]
      V2["2. Evrimsel yaşam döngüsü + zaman makinesi"]
      V3["3. İki katmanlı YZ fikir laboratuvarı"]
      V4["4. Medya okuma/dinleme merkezi"]
      V5["5. Akıllı hatırlatma + Serendipity"]
      V6["6. Vault + tam veri özgürlüğü"]
    end
    V1 -->|"6/7 kanal canlı; WhatsApp ⬜, asistan ⛔"| S1[" GENÇ→OLGUN "]
    V2 -->|"FR-VER-01..07 ✅; FR-VER-04 sentez ✅ (stub e2e; canlı Gemini smoke NOT_RUN 503)"| S2[" OLGUN "]
    V3 -->|"K1+STT+OCR+embed+BYOK+Gemini canlı ✅; L2 ajanlar ⬜"| S3[" BEYİN: büyük ölçüde canlı "]
    V4 -->|"FR-MED-01..06 ✅; TMDB canlı çağrı NOT_RUN (anahtar yok)"| S4[" OLGUN "]
    V5 -->|"FR-REM-01/02/03 ✅ (FCM teslim ✅)"| S5[" OLGUN "]
    V6 -->|"RLS+opt-out+ZIP export ✅; biyometrik/PIN kilit ✅"| S6[" OLGUN "]
```

| MVP Vaadi | Durum | Kanıt özeti |
|---|---|---|
| 1. Sıfır sürtünmeli yakalama | 🔶 | FR-CAP-01/02/04/05/07 ✅; belge alımı ✅; FR-CAP-03 görsel OCR ✅ (FR matrisine bak); **widget ✅ FR-CAP-06** (Android cihaz e2e; iOS cihaz testi `BLOCKED_DEVICE_REQUIRED`); **video yükleme + transkript ✅ F5f** (ffmpeg + STT; web/mobil; stub + canlı Gemini e2e); WhatsApp ❌ hesap yok, Siri/Gemini asistanı ⛔ |
| 2. Evrim + zaman makinesi | ✅ | FR-VER-01/02/03/05/06/07 ✅; **FR-VER-04 "YZ ile sentezle" ✅** (web önizleme + diff + onay + `ai_synthesis` sürümü; stub e2e PASSED, canlı Gemini smoke `NOT_RUN` — Google 503) |
| 3. YZ fikir laboratuvarı | ✅ | Katman-1 tam ✅ (canlı Gemini + BYOK + STT + OCR + embedding); FR-AI-02 Sokratik koç ✅ + FR-AI-03 pazar araştırması ✅ + FR-AI-04 danışma kurulu/SWOT/Lean Canvas ✅ + FR-AI-05 MVP çıkarıcı ✅ (web; canlı Gemini çağrıları kısmen `NOT_RUN`) |
| 4. Medya merkezi | ✅ | FR-MED-01/02/03/04/05 ✅ (oynatıcı PR #88); **FR-MED-06 ✅** (film/dizi TMDB + kitap Google Books→OpenLibrary katalog kartları; `MEDIA_CATALOG_PROVIDER=auto/stub/live`; canlı OpenLibrary e2e, TMDB canlı çağrı `NOT_RUN`) |
| 5. Hatırlatma/Serendipity | ✅ | FR-REM-01 ✅ (yerel bildirim + uzak push altyapısı; **FCM teslimi ✅**: `google-services.json` + EAS development build doğrulandı); FR-REM-02 ✅; **FR-REM-03 ✅** (boş zaman & mod asistanı: 10/30/45+ dk ve modlar + Akşam Film Modu; `v_free_time_candidates` filtresi; 3 gerekçeli öneri) |
| 6. Vault + taşınabilirlik | ✅ | FR-SEC-01/03/04 ✅ (RLS, opt-out, ZIP export); **FR-SEC-02 ✅** web Kasa PIN kilidi + mobil biyometrik/PIN kilidi; Vault notları varsayılan liste/aramada gizli, export PIN korumalı; `profiles.vault_pin_hash` istemciye kapalı, 5 hatalı denemede 5 dk kilit |

---

## 3. Yedi Katmanlı Mimari — Katman Katman Durum Haritası

`docs/02` mimarisini birebir izler; her kutu kanıtla işaretlidir (2026-12-14 durumu).

```mermaid
flowchart TB
    subgraph L1["KATMAN 1 — Yakalama & Offline Sınır"]
        C_Text["⌨️ Web Ctrl+K + mobil hızlı metin ✅"]
        C_Voice["🎙 Ses kaydı + STT transkript ✅"]
        C_Photo["📷 Fotoğraf/galeri + kamera ✅"]
        C_Docs["📄 PDF/DOCX/XLSX + taranmış PDF OCR ✅ (D1/D2)"]
        C_Share["🔗 Share Sheet (dev build, 4 görsel sınırı) ✅"]
        C_Telegram["🤖 Telegram botu: metin/ses/fotoğraf/belge ✅"]
        C_Offline["💾 SQLite kuyruk + idempotent sync ✅"]
        C_Widget["📱 Ana ekran widget ✅ FR-CAP-06 (Android cihaz e2e)"]
        C_Whats["💬 WhatsApp Cloud API ❌ hesap yok"]
        C_Video["🎬 Video yükleme + transkript ✅ (ffmpeg+STT)"]
        C_Siri["🗣 Siri (M06) ⛔ iPhone/Apple Dev yok"]
        C_GeminiAs["🗣 Gemini asistan (M05) ⛔ Connected Apps yok"]
    end

    subgraph L2["KATMAN 2 — İstemci Deneyimi (Turborepo)"]
        W_App["Web atölye ✅: liste/arama/aşama/not/doküman/diff/fork/merge + Reader + Medya odası + TTS + ZIP export"]
        W_Graph["Görsel Zihin Ağı (React Flow) 🔶 (semantik bağlar ✅; tam graf UI kanıtı yok)"]
        M_App["Mobil 🔶: yakala+medya+Share Sheet+hatırlatıcı+rollback ✅"]
        M_Detail["Mobil fikir detayı ❌ /ideas/[id] yalnızca sürüm listesi"]
        M_Edit["Mobil ana doküman + timeline + transkript görüntüleme ❌"]
        P_Pkgs["packages/shared,db,ai,ui-tokens ✅ (db testleri ✅ F5h ev süpürgesi)"]
        I18n["i18n tr/en ✅ (yeni metinlerde çift dil zorunlu)"]
    end

    subgraph L3["KATMAN 3 — API, Senkron & Kuyruk"]
        Rest["PostgREST/RPC + RLS ✅"]
        Pgmq["pgmq 'ai_enrichment' + worker ✅ (PR #83/#84)"]
        WorkerCLI["Periyodik CLI işçisi: pnpm ai:worker / :once ✅ (PR #86)"]
        Telegram["Telegram webhook (supabase/functions) ✅ (telegram-channel tag)"]
        Realtime["Supabase Realtime canlı kart ⬜"]
    end

    subgraph L4["KATMAN 4 — Veri, Versiyonlama & Zihin Ağı"]
        PG["PostgreSQL: UUIDv7, RLS her tabloda, FK indeksleri ✅ (178 pgTAP)"]
        DAG["Git-DAG versiyon/dal/merge RPC ✅ (drift kapalı)"]
        Vec["pgvector embedding + node_links semantik bağlar ✅ (FR-VER-07, stt-ocr-ver-serendipity tag)"]
        Stor["Storage: audio-notes + visual-captures + exports ✅ (ZIP export kullanıyor)"]
        Revis["timeline_entry_revisions ⬜ (transkript/OCR düzeltme modeli — FAZ 2)"]
    end

    subgraph L5["KATMAN 5 — İki Katmanlı YZ"]
        AIGw["AI Gateway + gizlilik kapısı (assertAiAllowed) + ai_analyses ledger ✅"]
        T1["Katman-1 otomatik zenginleştirme ✅ (pgmq + canlı Gemini)"]
        BYOK["BYOK + çoklu sağlayıcı ✅ FR-AI-06 (billing_source=user_byok)"]
        STT["STT işçisi ✅ FR-CAP-02"]
        OCR["OCR/Vision işçisi ✅ FR-CAP-03 (görsel + taranmış PDF)"]
        Emb["Embedding işçisi ✅ FR-VER-07"]
        Socrat["Sokratik 5N1K koçu ✅ FR-AI-02 (8 boyut + ai_sessions + timeline/doküman + maliyet defteri)"]
        L2Ag["Tüm Layer-2 ajanları ✅: pazar araştırma (FR-AI-03) + danışma kurulu/SWOT/Lean Canvas (FR-AI-04) + MVP çıkarıcı → project_tasks (FR-AI-05)"]
    end

    subgraph L6["KATMAN 6 — Medya & Hatırlatma"]
        Reader["Reader View + SSRF sertleştirme ✅ FR-MED-01"]
        HL["Metin alıntıları + fikre bağlama ✅ FR-MED-02"]
        TTS["Sesli okuma + mini çalar ✅ FR-MED-03"]
        Player["Gömülü oynatıcı YT/Spotify/ses ✅ FR-MED-04 (PR #88)"]
        Anchor["Zaman damgalı fikir çapası ✅ FR-MED-05"]
        Meta["TMDB / Google Books / OpenLibrary katalog kartları ✅ FR-MED-06"]
        Rem["Hatırlatıcı + cron + yerel bildirim ✅ FR-REM-01 (FCM teslimi ✅)"]
        Serend["Haftalık Serendipity ✅ FR-REM-02"]
        Mode["Mod / boş zaman asistanı ✅ FR-REM-03"]
    end

    subgraph L7["KATMAN 7 — Güvenlik, Vault & SaaS"]
        RLSx["Çok kiracılı RLS izolasyonu ✅ FR-SEC-01"]
        OptOut["allow_ai_processing=false veri çıkış kilidi ✅ FR-SEC-03 (gateway + pgTAP)"]
        Exporter["Markdown+JSON ZIP export ✅ FR-SEC-04"]
        RepoSec["Repo: branch protection + secret scan/push protection + vuln alerts ✅"]
        BioLock["Vault biyometrik/PIN istemci kilidi ✅ FR-SEC-02 (web PIN + mobil biyometrik/PIN; parmak izi prompt kabulü ✅ Expo Go)"]
        Prod["Production deploy + backup + monitoring + maliyet alarmı ✅ FAZ 4 (Vercel canlı ✅; Supabase Cloud ✅; cron ✅; server media runtime ffmpeg+LibreOffice ✅; yedek riski yazılı kabul ✅; kalan SMTP/backup manuel)"]
        Pay["Plan/ödeme (Stripe/Iyzico) ⬜ production sonrası"]
    end

    L1 --> L2
    L2 <--> L3
    L3 <--> L4
    L3 --> L5
    L3 --> L6
    L7 -.-> L4
    L7 -.-> L5
```

### Katman olgunluk özeti

| Katman | Olgunluk | Tek cümle |
|---|---|---|
| L1 Yakalama | Olgun | Fikrin cihazdan kaybolması pratikte imkansız; video yükleme + transkript ✅; kalan: WhatsApp, asistanlar (⛔). |
| L2 İstemci | Olgun | Web işbaşında; mobil fikir detayı, doküman düzenleme, revizyon ve silme eklendi (FAZ 1/2); cihaz kabulü SM-A276B Android 17'de tamamlandı (F1a/F1b/F2/F1c; silme düğmesi safe-area düzeltmesi PR #182). |
| L3 Kuyruk/API | Olgun | pgmq + periyodik CLI işçisi + Telegram webhook çalışıyor; Realtime ⬜. |
| L4 Veri | Olgun | RLS/DAG/embedding/storage tamam; append-only timeline düzeltme modeli `timeline_entry_revisions` ✅ (FAZ 2). |
| L5 YZ | Canlı, tam ajan seti | Katman-1 nöronları ateşlendi (Gemini+BYOK+STT+OCR+embed); Sokratik 5N1K koçu ✅ + canlı doküman sentezi ✅ + pazar araştırması ✅ + danışma kurulu/SWOT/Lean Canvas ✅ + MVP çıkarıcı/proje görevleri ✅ (web). |
| L6 Medya/Hatırlatma | Olgun | 6/6 medya FR ✅ (TMDB/Google Books/OpenLibrary katalog kartları ✅ FR-MED-06); hatırlatma+Serendipity+boş zaman/mod asistanı ✅ (FR-REM-03); FCM teslimi ✅. |
| L7 Güvenlik/SaaS | Prod canlı | DB/repo güvenliği güçlü; health ucu + güvenlik başlıkları + yedek/doğrulama + worker cron + runbook hazır (PR #146); **Supabase Cloud şeması 2026-12-17'de uygulandı/doğrulandı (36 migration, 6 private bucket, eksik RLS 0, `health_ping()`, yetki düzeltmeleri PR #169)**; **Vercel production `https://mindloom-sable.vercel.app` + GitHub Actions cron yeşil, canlı Gemini enrichment/embedding + PDF worker duman testi PASSED**; **server media runtime PR #176: GitHub Actions `ubuntu-latest` üzerinde apt `ffmpeg` + LibreOffice ile `.doc/.xls` ve video transkripti PASSED**; bulut yedek/PITR riski yazılı kabul (`ACCEPTED_RISK`, Free plan); yalnızca özel SMTP, uzak `backup:db`/restore ve opsiyonel `EXPO_ACCESS_TOKEN` manuel - FAZ 4. |

---

## 4. A'dan Z'ye Uçtan Uca Akış (tek fikrin yolculuğu)

```text
[A] YAKALA            [B] KUYRUK/SYNC        [C] KALICI VERİ            [D] BEYİN (YZ)              [E] ÜZERİNDE ÇALIŞ          [F] HATIRLA/YÜZLE           [G] TAŞI
─────────────        ──────────────         ────────────────           ────────────────            ───────────────────          ──────────────────          ────────────
Web Ctrl+K      ✅    idempotent upsert ✅    mind_nodes (UUIDv7)   ✅    Katman-1 zenginleştirme ✅   Web detay/doküman/diff ✅    FR-REM-01 hatırlatıcı ✅    ZIP export ✅
Mobil hızlı     ✅    client_mutation_id ✅    timeline append-only  ✅    Başlık/özet/etiket/soru  ✅   Aşama geçişi (seed→arch) ✅  Yerel bildirim         ✅    (FR-SEC-04)
Ses + STT       ✅    pgmq iş kuyruğu    ✅    node_versions (DAG)   ✅    STT transkripti         ✅   Branch fork/switch ✅        Haftalık Serendipity  ✅
Fotoğraf + OCR  ✅    periyodik worker   ✅    node_branches         ✅    OCR metni               ✅   Üç yönlü merge        ✅    Uzak push altyapısı   ✅
Share Sheet     ✅    Telegram webhook   ✅    attachments+Storage   ✅    Embedding + node_links  ✅   Mobil detay/düzenleme ✅  ←← FAZ 1   FCM teslimi        🔶
Belge (PDF/…)   ✅    offline SQLite     ✅    media_items/…        ✅    Gemini canlı + BYOK    ✅   AI sentez (VER-04)   ✅  ←← FAZ 3b  Mod asistanı       ✅  ←← FAZ 5
Telegram        ✅                                                                    Sokratik koç         ✅  ←← FAZ 3a
Widget          ✅ ←← FAZ 5                                                                 L2 ajanlar           ⬜  ←← FAZ 3 sonrası
WhatsApp        ⬜ ←← FAZ 5 (video transkripti ✅ F5f)
Siri/Gemini as. ⛔ FAZ 6
```

**Akışın tek kırık halkası:** `[E]` kutusunda mobil. Kullanıcı fikri yakalayabiliyor, beyin işleyebiliyor; ama **telefondan fikrin içine girip üzerinde çalışamıyor**. FAZ 1 tam burayı onarır.

---

## 5. Geçilen Aşamalar — Kanıt Zaman Çizelgesi

```mermaid
flowchart LR
    M00["M00 GitHub baseline ✅"] --> M01["M01 SDLC + ajan devri + CI ✅"]
    M01 --> M02["M02 DB güvenlik temeli: RLS, Vault, ledger, pgTAP ✅"]
    M02 --> M03["M03 Monorepo + web capture (auth, Ctrl+K, idempotent) ✅"]
    M03 --> M04["M04 Mobil offline capture + sync (S21 kabul) ✅"]
    M04 --> P1["P1 Web atölye + mobil ses/kamera + Share Sheet ✅"]
    P1 --> P2["P2 AI gateway + ledger + web önizleme ✅"]
    P2 --> P3["P3 Git-DAG versiyonlama (diff/rollback/fork/merge) ✅"]
    P3 --> MED["FR-MED Reader/alıntı/TTS/çapa/medya odası ✅"]
    MED --> AI1["FR-AI-01 s1 pgmq kuyruğu + worker (PR #83/#84) ✅"]
    AI1 --> WS["Periyodik CLI işçisi pnpm ai:worker (PR #86, worker-scheduler tag) ✅"]
    WS --> MED4["FR-MED-04 gömülü oynatıcı (PR #88) ✅"]
    MED4 --> REM["FR-REM-01/02 hatırlatıcı + Serendipity + push altyapısı (PR #90/#92/#94) ✅"]
    REM --> STO["STT + OCR + FR-VER-07 embedding (stt-ocr-ver-serendipity tag) ✅"]
    STO --> TG["Telegram kanalı (telegram-channel tag) ✅"]
    TG --> PKG["ZihinOS paket kimliği com.mindloomzihinos.app (zihinos-package tag) ✅"]
    PKG --> DOC["D1/D2 belge alımı: PDF/DOCX/XLSX + taranmış PDF OCR (PR #123/#124) ✅"]
    DOC --> PUB["Public repo + branch protection + 4 workflow CI (PR #125/#126/#127) ✅"]
    PUB --> HERE(["📍 BURADAYIZ — main = b579cee (2026-12-20, v0.2.0 + Zihinos simgesi + FAZ 1/2 cihaz kabulü)])
```

### Kanıt defteri

| Aşama | Kanıt | Doğrulama |
|---|---|---|
| M00–M04, P1–P3, FR-MED | PR #3–#80 arası geçmiş + `PROJECT_STATE.md` tablosu | CI + cihaz e2e (S21/SM-A276B) |
| FR-AI-01 s1 | PR #83/#84 | API e2e: capture→pgmq→`ai_analyses` completed |
| Periyodik işçi | PR #86 + `handoff/worker-scheduler-*` tag | `pnpm ai:worker` / `:once` |
| Gömülü oynatıcı | PR #88 | YT nocookie + Spotify embed + doğrudan ses |
| Hatırlatma + push | PR #90/#92/#94 | EAS, `push_tokens`, `pnpm reminder:push`; FCM teslimi ✅ `google-services.json` + EAS build |
| STT/OCR/embedding/Serendipity | `handoff/stt-ocr-ver-serendipity-closeout` tag | FR-CAP-02/03, FR-VER-07, FR-REM-02 kanıtları `PROJECT_STATE.md`'de |
| Telegram | `handoff/telegram-channel-*` tag | metin/ses/fotoğraf/belge |
| Paket kimliği | `handoff/zihinos-package-*` tag | Google API kısıtı: doğru SHA-1 → 200, sahte → 403 |
| Belge alımı (D1/D2) | PR #123/#124 + `handoff/final-2026-12-14` | taranmış PDF OCR e2e; `.doc/.xls` ✅ LibreOffice 26.8.3 canlı dönüştürme + fixture testi + web/worker e2e |
| Public CI kapanışı | PR #125/#126/#127 | branch protection + path-filtreli 4 workflow |

---

## 6. FR Matrisi — A'dan Z'ye Durum

### 6.1 FR-CAP — Yakalama

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-CAP-01 | Tek dokunuş metin/ses, zorunlu alan yok | ✅ |
| FR-CAP-02 | Ses kaydı + otomatik transkript | ✅ |
| FR-CAP-03 | Fotoğraf/ekran görüntüsü OCR | ✅ |
| FR-CAP-04 | Offline-first kuyruk + kayıpsız sync | ✅ |
| FR-CAP-05 | iOS/Android Share Sheet | ✅ (dev build; 4 görsel sınırı) |
| FR-CAP-06 | Ana ekran widget | ✅ Android `MindLoomCaptureWidget` (`expo-widgets` + Jetpack Compose, 4x2): **Sesli Not** / **Hızlı Metin** butonları `mindloom://capture?mode=voice` / `mode=text` açar; uygulama ses kaydını başlatır veya metin alanına odaklanır. 6 birim test + Android cihaz e2e (çift niyet/klavye/tekrar dokunuş düzeltmeleri PR #158 ile); iOS SwiftUI layout hazır, cihaz kabulü `BLOCKED_DEVICE_REQUIRED` |
| FR-CAP-07 | Telegram botu (WhatsApp sonraki faz) | ✅ Telegram · ❌ WhatsApp (hesap yok) |
| FR-CAP-08/09/10 | Siri / Gemini asistan yakalama + idempotency | ⛔ FAZ 6 (erişim/hesap yok; sözleşme `docs/08`) |
| — | Video yükleme + transkript | ✅ F5f: `video-captures` bucket (50 MB, MP4/WebM/MOV/M4V), web + mobil video yükleme, `video_capture` timeline, `media_processing` → ffmpeg (16 kHz mono AAC) → STT → `transcript_text` + `media_transcription` ledger; gizlilik kilidi geçerli; stub e2e + gerçek ffmpeg çıkarımı PASSED, canlı Gemini STT smoke PASSED (12 sn konuşma videosu → `gemini-3.5-flash-lite`, PR #165) |
| — | Belge alımı PDF/DOCX/XLSX + taranmış PDF | ✅ (D1/D2) · `.doc/.xls` ✅ LibreOffice otomatik algılama + dönüştürme (production runtime'da LibreOffice gerekir) |

### 6.2 FR-VER — Bilgi Mimarisi & Versiyonlama

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-VER-01 | Aşama evrimi + tarihçe | ✅ |
| FR-VER-02 | Otomatik polimorfik kart türü | ✅ |
| FR-VER-03 | Append-only kronolojik timeline | ✅ |
| FR-VER-04 | Canlı ana doküman + **YZ sentez akışı** | ✅ manuel düzenleme+versiyon ✅; web sentez paneli (kaynak toplama + önizleme + satır bazlı diff + onay → `ai_synthesis` sürümü + `document_synthesis` maliyet defteri); stub e2e PASSED, canlı Gemini smoke `NOT_RUN` (503) |
| FR-VER-05 | Diff + rollback-as-new-version | ✅ |
| FR-VER-06 | Senaryo dallanması (fork/switch/merge) | ✅ |
| FR-VER-07 | Embedding + otomatik `node_links` | ✅ |
| — | timeline düzeltme modeli | ✅ FAZ 2 (`timeline_entry_revisions`) |

### 6.3 FR-AI — YZ Laboratuvarı

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-AI-01 | Katman-1 otomatik zenginleştirme | ✅ (pgmq + canlı Gemini) |
| FR-AI-02 | Sokratik 5N1K koçu | ✅ web etkileşimli oturum (8 boyut, `ai_sessions`, `socratic_qa` timeline, doküman sürümü, `ai_analyses` ledger); mobil timeline görünümü; web e2e PASSED, cihaz e2e `NOT_RUN` |
| FR-AI-03 | Web & bölge/pazar araştırmacısı | ✅ web paneli + `location_market_research` defteri: Tavily/Google Places araçları (`auto` anahtar yoksa stub demo), kaynak URL temizlemeli yapılandırılmış rapor; stub e2e PASSED, canlı araç çağrıları `NOT_RUN` (anahtar yok) |
| FR-AI-04 | Sanal danışma kurulu / SWOT / Lean Canvas | ✅ web paneli + `advisory_board_swot` defteri: 4 persona, SWOT, 9 kutulu Lean Canvas, 3 risk/önlem/pivot ve pivotu senaryo dalına dönüştürme; web e2e + SM-A276B native smoke PASSED, canlı Gemini `NOT_RUN` |
| FR-AI-05 | Projeye dönüştürücü (MVP çıkarıcı) | ✅ web paneli + `action_plan_mvp` defteri: MVP kapsamı, 7 günlük doğrulama görevleri, kilometre taşları, bütçe kalemleri; idempotent `project_tasks` aktarımı ve `project` aşaması; web e2e + SM-A276B native smoke PASSED, canlı Gemini `NOT_RUN` |
| FR-AI-06 | Çoklu model + BYOK | ✅ |

### 6.4 FR-MED — Medya Merkezi

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-MED-01 | Reader View + ilerleme | ✅ |
| FR-MED-02 | Alıntı + yorum + fikre bağlama | ✅ |
| FR-MED-03 | TTS sesli okuma | ✅ (tarayıcı `speechSynthesis`; işitsel çıktı `NOT_RUN`) |
| FR-MED-04 | Gömülü oynatıcı YT/Spotify/Podcast | ✅ |
| FR-MED-05 | Zaman damgalı fikir çapası | ✅ |
| FR-MED-06 | TMDB / Google Books kartları | ✅ Medya odasında film/dizi/kitap arama + kütüphane kartı: TMDB (`TMDB_API_KEY` varsa canlı, yoksa auto stub), Google Books→OpenLibrary kitaplar (canlı anahtarsız), `media_items.summary` + katalog meta verileri; web e2e (stub + OpenLibrary canlı), 10 birim test, `media_catalog_test.sql` 5 pgTAP assertion; TMDB canlı çağrı `NOT_RUN` (anahtar yok) |

### 6.5 FR-REM — Hatırlatma

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-REM-01 | Tarih/saat + doğal dil hatırlatıcı + snooze | ✅ kod + cihaz bildirimi + FCM teslimi (`google-services.json` + EAS build) |
| FR-REM-02 | Haftalık Serendipity | ✅ |
| FR-REM-03 | Mod / boş zaman asistanı | ✅ Ana sayfada `FreeTimePanel`: 10/30/45+ dk ve modlar (Odaklanma/Geliştirme, Okuma, Dinlenme/İzleme) + Akşam Film Modu; `v_free_time_candidates` görünümünden süre/tür filtresi, yarım kalan içeriğe öncelik, 3 gerekçeli öneri; 5 birim test + 5 pgTAP assertion; web e2e PASSED; cihaz e2e `NOT_RUN` (panel web'de) |

### 6.6 FR-SEC — Güvenlik & SaaS

| Kod | Gereksinim | Durum |
|---|---|---|
| FR-SEC-01 | Çok kiracılı RLS izolasyonu | ✅ |
| FR-SEC-02 | Vault biyometrik/PIN istemci kilidi | ✅ web Kasa PIN (HttpOnly imzalı çerez, 15 dk) + mobil biyometrik/cihaz doğrulaması veya PIN; Vault notları varsayılan liste/aramada ve okuyucu/medya listelerinde gizli; export PIN-korumalı; 5 hatalı PIN denemesinde 5 dk kilit; pgTAP 14 assertion; web + cihaz PIN e2e PASSED; **parmak izi prompt kabulü PASSED** (Expo Go, kayıtlı parmak izi; `Parmak izinizi tarayın.` prompt → vault açıldı, fingerprint accept 1→2) |
| FR-SEC-03 | `allow_ai_processing=false` veri çıkış kilidi | ✅ |
| FR-SEC-04 | Markdown+JSON ZIP export | ✅ |
| FR-SEC-05 | Asistan güvenlik sözleşmesi | ⛔ FAZ 6 ile birlikte (sözleşme `docs/08`'de hazır) |
| — | Production deploy/backup/monitoring | ✅ FAZ 4 canlı: `https://mindloom-sable.vercel.app` health 200 + güvenlik başlıkları; Supabase Cloud 36 migration + `health_ping()` + yetki düzeltmeleri; Vercel env'leri; GitHub Actions `production-workers` yeşil; canlı Gemini enrichment/embedding + PDF `document_extraction` smoke PASSED; server media runtime (PR #176) GitHub Actions `ubuntu-latest` apt `ffmpeg` + LibreOffice ile `.doc/.xls` + video transkripti smoke PASSED; auth URL kullanıcı onaylı. Yedek riski yazılı kabul (`ACCEPTED_RISK`, Free plan); kalan manuel işler: özel SMTP, uzak `backup:db`/restore (`SUPABASE_DB_URL`), opsiyonel `EXPO_ACCESS_TOKEN` |
| — | Plan/ödeme | ⬜ FAZ 4 sonrası |

### 6.7 UX borcu (kullanıcı gözlemi, 2026-12-14)

| Sorun | Gerçek durum | Düzeltme |
|---|---|---|
| Mobilde "Kaldır" notu siliyor hissi | Yalnızca **yerel capture kuyruğundan** siler; sunucudaki fikre dokunmaz | Yeniden adlandır: **"Kuyruktan kaldır"** (FAZ 1) |
| Fikir silme yok | Sunucudan silme akışı yok | Ayrı + onaylı **"Fikri sil"** aksiyonu (FAZ 1) |
| Mobil fikir detayı boş | `/ideas/[id]` yalnızca sürüm listesi/rollback gösteriyor | Detay ekranı: başlık + ana doküman + timeline + transkript/OCR (read-only) (FAZ 1) |
| Mobil doküman düzenleme yok | Web'de var (`updateIdeaDocument` örnek alınabilir) | FAZ 1 |

---

## 7. KALAN YOL — Faz Planı (katman katman, build edilebilir)

Sıralama ilkesi: **önce kullanılabilirlik açığı** (mobil), **sonra doğruluk** (düzeltme), **sonra derinlik** (ajanlar), **sonra canlıya çıkış**, **en son kanal/opsiyon**. Blokajlı işler park halinde.

```mermaid
flowchart TD
    subgraph FAZ1["FAZ 1 — MOBİL KULLANILABİLİRLİK (en kritik açık)"]
      F1a["F1a ✅ Mobil fikir detayı: başlık + ana doküman + timeline + transkript/OCR (read-only) — SM-A276B cihaz kabulü PASSED"]
      F1b["F1b ✅ Mobil başlık/doküman düzenleme (web updateIdeaDocument mantığı) — SM-A276B cihaz kabulü PASSED (v2 + web yansıması)"]
      F1c["F1c ✅ UX: 'Kaldır'→'Kuyruktan kaldır' + ayrı onaylı 'Fikri sil' — SM-A276B cihaz kabulü PASSED (safe-area düzeltmesi PR #182)"]
    end
    subgraph FAZ2["FAZ 2 — DOĞRULUK: timeline düzeltme modeli"]
      F2a["F2a 🔶 timeline_entry_revisions migration + RLS + pgTAP — kod hazır"]
      F2b["F2b ✅ Web+mobil düzeltme UI (orijinal korunur, revizyon geçmişi görünür) — SM-A276B cihaz kabulü PASSED"]
      F2c["F2c 🔶 Düzeltme sonrası AI/embedding yeniden kuyruk — trigger hazır"]
    end
    subgraph FAZ3["FAZ 3 — BEYİN DERİNLİĞİ: etkileşimli ajanlar"]
      F3a["F3a ✅ Sokratik 5N1K koçu (FR-AI-02): eksik boyut tespiti + ai_sessions oturumu + cevapları timeline/dokümana işleme (PR #133)"]
      F3b["F3b ✅ AI ile ana dokümana sentez (FR-VER-04): yeni node_versions + change_summary + diff önizleme + onay (PR #135)"]
      F3c["F3c ✅ FR-AI-03 pazar araştırmacısı (PR #140)"]
      F3d["F3d ✅ FR-AI-04 danışma kurulu/SWOT/Lean Canvas (PR #142)"]
      F3e["F3e ✅ FR-AI-05 MVP çıkarıcı → project_tasks (PR #144)"]
    end
    subgraph FAZ4["FAZ 4 - CANLIYA ÇIKIŞ (production)"]
      F4a["F4a Supabase Cloud: migration/RLS/yetkiler ✅ (2026-12-17, 36 migration, 6 private bucket, `health_ping()`); yedek/PITR riski yazılı kabul ✅ (Free plan; uzak yedek NOT_RUN)"]
      F4b["F4b Web deploy (Vercel) ✅ `https://mindloom-sable.vercel.app` health 200; worker cron ✅ `production-workers.yml` yeşil; canlı Gemini enrichment/embedding + PDF smoke ✅; server media runtime ✅ GitHub Actions ubuntu-latest apt ffmpeg+LibreOffice (PR #176)"]
      F4c["F4c Secrets, observability, maliyet alarmları (env/secret'lar ✅; güvenlik başlıkları + health ✅; Sentry/maliyet kesintisi ⬜)"]
      F4d["F4d Plan/ödeme akışı (production sonrası)"]
    end
    subgraph FAZ5["FAZ 5 — ÜRÜN BOŞLUKLARI"]
      F5a["F5a ✅ FR-MED-06 TMDB/Google Books/OpenLibrary katalog kartları (PR #152)"]
      F5b["F5b ✅ FR-REM-03 boş zaman / mod asistanı (PR #154)"]
      F5c["F5c FCM teslim ✅: google-services.json + EAS build"]
      F5d["F5d ✅ Mobil widget (FR-CAP-06, PR #156; cihaz düzeltmeleri PR #158)"]
      F5e["F5e WhatsApp Cloud API (hesap açılınca)"]
      F5f["F5f ✅ Video yükleme + transkript (ffmpeg+STT)"]
      F5g["F5g ✅ Vault biyometrik/PIN kilidi (FR-SEC-02, PR #150)"]
      F5h["F5h ✅ Ev süpürgesi: README durum/teknoloji tazeleme, @mindloom/db testleri (PR #160; LibreOffice .doc/.xls ✅ PR #148)"]
    end
    subgraph FAZ6["FAZ 6 — BLOKAJLI PARK"]
      F6a["F6a M05 Gemini asistan ⛔ Connected Apps erişimi"]
      F6b["F6b M06 Siri ⛔ iPhone + Apple Developer"]
    end
    F1a --> F1b --> F1c --> F2a --> F2b --> F2c --> F3a --> F3b
    F3b --> F4a --> F4b --> F4c --> F4d
    F3b -.paralel.-> F3c --> F3d --> F3e
    F4c -.paralel.-> F5a
    F5a --> F5b --> F5c --> F5d --> F5e --> F5f --> F5g --> F5h
    F6a -.dış erişim.-> F4b
```

### FAZ 1 — kabul kriterleri (build edilebilir detay)

| Dilim | Dosyalar (öngörülen) | Kabul |
|---|---|---|
| F1a Mobil fikir detayı | `apps/mobile/app/ideas/[id].tsx`, `apps/mobile/src/db/ideas.ts`, yeni bileşenler | Mobilde başlık + ana doküman + timeline (transkript/OCR/belge metni read-only) + sürüm geçmişi/rollback görünür; RLS kapsamlı |
| F1b Mobil düzenleme | `apps/mobile/app/ideas/[id].tsx` (veya alt ekran), `packages/shared` capture/doküman sözleşmeleri | Başlık/doküman düzenlemesi web'e yansıyor (aynı `commit_node_version`/update yolu); offline düzenleme MVP dışı |
| F1c UX düzeltme | `apps/mobile/app/index.tsx`, `packages/shared/src/i18n/messages/tr.json` + `en.json` | "Kaldır" → "Kuyruktan kaldır" (fikri silmez); ayrı + onaylı "Fikri sil" aksiyonu; i18n çift dil |
| Kapılar | - | `pnpm lint/typecheck/test` + `pnpm --filter @mindloom/mobile export:android` + cihaz e2e; `verify-handoff.ps1` |

> **FAZ 1 uygulama durumu (2026-12-14):** F1a/F1b/F1c kodu tamamlanıp PR #128 ile `bf2c64e` olarak merge edildi; `lint`, `typecheck`, `test`, Android export ve CI web/mobile/quality PASSED. Cihaz e2e: SM-A276B Android 17'de F1a/F1b/F1c cihaz kabulü PASSED (detay, düzenleme + web yansıması, kuyruktan kaldırma, onaylı silme); 3 tuşlu navigasyon çubuğunda `Fikri sil` düğmesinin altında kalması `paddingBottom: 160` mobile safe-area düzeltmesiyle (PR #182) giderildi.
>
> **FAZ 2 uygulama durumu (2026-12-14):** `timeline_entry_revisions` migration + RLS + pgTAP (187 assertion) ve mobil/web düzeltme UI + worker revizyon önceliği PR #131 ile `87c614a` olarak merge edildi; CI web/mobile/quality/db PASSED; SM-A276B cihaz kabulü (F2 revizyon UI: `Düzeltilmiş metin`, orijinal `ocr_text` korunur, `timeline_entry_revisions` satırı, yenilemede kalıcılık) PASSED.
>
> **FAZ 3a uygulama durumu (2026-12-14):** Sokratik 5N1K koçu (FR-AI-02) PR #133 ile `0fd73a9` olarak merge edildi; `packages/ai` şeması + gateway + sağlayıcılar, `socratic_coach` analiz türü + `ai_sessions` indeksi + 9 pgTAP assertion, web etkileşimli koç paneli + server action’ları, mobil timeline soru/yanıt görünümü. Yerel web e2e (stub) ve canlı Google Gemini structured çıktı smoke PASSED; cihaz e2e `NOT_RUN` (koç başlatma web’de).
>
> **FAZ 3b uygulama durumu (2026-12-14):** Canlı ana doküman sentezi (FR-VER-04) PR #135 ile `0a4f99f` olarak merge edildi; `DocumentSynthesisSchema` + `synthesizeLivingDocument` gateway + prompt, `document_synthesis` analiz türü + 8 pgTAP assertion, web sentez paneli + server action’ları (defter doğrulamalı onay). Yerel web e2e (stub) PASSED; canlı Google Gemini sentez smoke `NOT_RUN` (HTTP 503); cihaz e2e `NOT_RUN` (panel web’de).
>
> **Tamamlama dilimi (2026-12-15):** Fikir detayında medya ekleri görüntüleme PR #137 ile `b8f3bd4` olarak merge edildi; web’de görsel/ses/video/belge önizleme + PDF `iframe`, mobilde görsel + `expo-audio` ses oynatıcı + belge/video açma; web ve SM-A276B cihaz e2e PASSED.
>
> **FAZ 3c uygulama durumu (2026-12-15):** Bölge ve pazar araştırmacısı (FR-AI-03) PR #140 ile `b3fe392` olarak merge edildi; `MarketResearchReportSchema` + `runMarketResearch` gateway + kaynak URL temizliği, `MARKET_RESEARCH_SYSTEM_PROMPT`, `market-research-tools` (Tavily + Google Places + stub), fikir detayı paneli + `runMarketResearchAction`, `location_market_research` defter kaydı + 5 pgTAP assertion. Stub araç/LLM ile web e2e ve rapor geri yükleme PASSED; canlı araç çağrıları `NOT_RUN` (anahtarlar yok); cihaz e2e `NOT_RUN` (panel web’de).
>
> **FAZ 3d uygulama durumu (2026-12-15):** Sanal danışma kurulu / SWOT + Lean Canvas (FR-AI-04) PR #142 ile `e57d8dc` olarak merge edildi; `AdvisoryBoardReportSchema` + `runAdvisoryBoard` gateway + prompt, fikir detayı paneli + server action, `advisory_board_swot` defter kaydı + 6 pgTAP assertion, pivotu `fork_node_branch` ile senaryo dalına dönüştürme. Web e2e (stub LLM) ve SM-A276B native smoke PASSED; canlı Gemini çağrısı `NOT_RUN`.
>
> **FAZ 3e uygulama durumu (2026-12-15):** Projeye dönüştürücü / MVP çıkarıcı (FR-AI-05) PR #144 ile `2f869ae` olarak merge edildi; `ActionPlanSchema` + `runActionPlanMvp` gateway + prompt, fikir detayı paneli + server action, `action_plan_mvp` defter kaydı + 6 pgTAP assertion, idempotent `project_tasks` aktarımı ve `stage_change` timeline kaydı. Web e2e (stub LLM) ve SM-A276B native smoke PASSED; canlı Gemini çağrısı `NOT_RUN`. FAZ 3 tamamlandı.
>
> **FAZ 4a/4b uygulama durumu (2026-12-15, güncelleme 2026-12-17):** Production hazırlık dilimi PR #146 ile `69cfdfe` olarak merge edildi; `backup:db` + `verify:backup` (schema/data/roles + SHA-256 manifest), `verify:production` (11 kontrol; CI quality + handoff-close kapısı), `GET /api/health` (200/503, proxy muafiyeti), güvenlik başlıkları, 5 dakikalık `production-workers` workflow'u (3 kuyruk + reminder push) ve `docs/11-production-deploy-runbook.md` eklendi. Yerel yedek + SHA doğrulama + scratch DB restore tatbikatı (satır sayıları eşit, RLS eksikliği 0), production sunucu health/başlık duman testi ve tüm kalite kapıları PASSED. 2026-12-17'de Supabase Cloud şeması Supabase MCP ile yakalandı: 14 eksik migration uygulandı, `supabase_migrations.schema_migrations` 35 satır (`20261216000100 video_captures` dahil), 6 private bucket, eksik RLS/security_invoker 0, 87 politika; veri tabloları 0 satır. Supabase Cloud projesi Free planında olduğu için bulut yedek/PITR, uzak `backup:db` ve restore tatbikatı `NOT_RUN`; kullanıcı 2026-12-17'de Free plan/otomatik yedeksiz devam riskini yazılı kabul etti (`ACCEPTED_RISK`, `docs/11` §10.1). Vercel deploy, GitHub repo variable/secret'ları ve ffmpeg'li production worker runtime'ı önceden blokeliydi. **2026-12-17 akşamı tamamlananlar (PR #169–#173, kod `1cee3e7`, `docs/11` §10.2):** `20261217000100_production_table_grants.sql` uygulandı (36 migration; `authenticated` DML, `service_role` DML/sequence, `public.health_ping()`); Vercel production `https://mindloom-sable.vercel.app` health 200 + güvenlik başlıkları; Vercel env (Supabase integration + `AI_PROVIDER=google`, `MEDIA_PROVIDER=google`, `EMBEDDING_PROVIDER=google`, `GOOGLE_AI_API_KEY`, `AI_WORKER_SECRET`, `VAULT_UNLOCK_SECRET`); GitHub Actions vars/secrets (`MINDLOOM_WEB_URL`, `MINDLOOM_SUPABASE_URL`, `AI_WORKER_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`; `EXPO_ACCESS_TOKEN` opsiyonel boş) ve `production-workers.yml` koşusu `50128008200` PASSED; medya worker serverless için `@napi-rs/canvas@0.1.80` + `pdfjs-dist@5.4.296` preload ve trace düzeltmesi; production smoke (geçici kullanıcı, sonra silindi): Ctrl+K yakalama → canlı Gemini `tier1_enrichment` (`gemini-3.5-flash-lite`, ~$0.000111) + `semantic_embedding` (1536 dim), `/api/documents` PDF → `/api/media/worker` `document_extraction` completed (“Production PDF smoke 42”); Auth URL Site URL/redirect kullanıcı onayıyla ayarlandı. Kalan manuel kısıtlar: Vercel serverless'ta ffmpeg/LibreOffice yok (video `.doc/.xls` `FFMPEG_MISSING`/`CONVERTER_MISSING`; container/VM gerekir), özel SMTP ve `SUPABASE_DB_URL` olmadan uzak `backup:db`/restore `NOT_RUN`. **Server media runtime (PR #176, `c77226c`):** `production-workers.yml` medya kuyruğunu GitHub Actions `ubuntu-latest` runner'ında `ffmpeg` + `libreoffice-writer`/`libreoffice-calc` (apt) kurup `apps/web/src/scripts/media-worker-once.ts` ile işler; ilk koşu `50142783892`, smoke koşusu `50143975052` PASSED (`claimed=3, completed=3`). Production smoke (geçici kullanıcı, sonra silindi): `.doc` → `legacy_doc` `extracted_text="MindLoom eski belge dönüştürme testi"` (36 karakter), `.xls` → `legacy_xls` `extracted_text` 54 karakter, video `.mp4` → `gemini-3.5-flash-lite` `transcript_text` + `media_transcription`; smoke verileri silindi (DB 0 satır). Kalan manuel işler yalnızca özel SMTP, uzak `backup:db`/restore (`SUPABASE_DB_URL`) ve opsiyonel `EXPO_ACCESS_TOKEN`.
>
> **LibreOffice `.doc`/`.xls` uygulama durumu (2026-12-15):** PR #148 ile `b649a49` olarak merge edildi; `resolveSofficeBinary` otomatik algılama (Windows/macOS/`LIBREOFFICE_PATH`), izole `UserInstallation` profili, `CONVERSION_FAILED` doğrulaması, gerçek LibreOffice 26.8.3.1 fixture'ları (`legacy-sample.doc`/`.xls`) ve test (14 test; yoksa canlı test `skipped`). Yerel makinede kullanıcı kapsamına kurulan LibreOffice ile web → upload → media worker → `extracted_text` (36/54 karakter) ve `document_extraction` kayıtları PASSED; arayüzde içerik göründü. Production runtime'da LibreOffice gereksinimi `docs/11` §5.3'te belgelendi.
>
> **FR-SEC-02 Gizli Kasa uygulama durumu (2026-12-15):** PR #150 ile `b0e76fe` olarak merge edildi; `profiles.vault_pin_hash` istemci kolon yetkilerinden çıkarıldı; bcrypt PIN belirleme/doğrulama RPC'leri (5 hatalı denemede 5 dk kilit) + `is_vault=true` iken `allow_ai_processing=false` zorlayan trigger eklendi (`vault_pin_test.sql`: 14 assertion). Web: `/vault` PIN oluşturma/unlock/kilit, imzalı HttpOnly çerez (15 dk), fikir detayında “Gizli Kasa'ya taşı / Kasadan çıkar”, kilitli fikir/sürüm/merge/okuyucu ekranları, varsayılan liste/arama/serendipity/medya-okuyucu listelerinden Vault gizleme, export PIN-korumalı. Mobil: `/vault` ekranı, `expo-local-authentication` (biyometrik/cihaz doğrulaması) + PIN fallback, arka plana geçince kilit, fikir detayında taşı/çıkar. Web e2e (PIN oluşturma, yanlış/doğru PIN, taşıma, liste/arama gizleme, kilitli sayfada başlık/içerik sızmaması, export redirect/zip, kasadan çıkarma) ve SM-A276B cihaz e2e (eski dev build PIN fallback + Expo Go; arka plan kilidi) PASSED; kayıtlı parmak iziyle **biyometrik sensör kabulü PASSED** (Expo Go, `Parmak izinizi tarayın.` prompt → vault açıldı, fingerprint accept 1→2); mevcut EAS dev build eski olduğu için native modül için yeniden build gerekir.
>
> **FR-MED-06 medya katalog kartları uygulama durumu (2026-12-15):** PR #152 ile `12a986e` olarak merge edildi. Medya odasında film/dizi/kitap adı araması: `MEDIA_CATALOG_PROVIDER=auto|stub|live`; TMDB (`TMDB_API_KEY` varsa canlı, yoksa auto stub; yönetmen/yaratıcı, afiş, yıl, özet, puan, TR platformları), Google Books (`GOOGLE_BOOKS_API_KEY` opsiyonel) → hata/boş sonuçta OpenLibrary yedeği (kapak, yazar, yıl, açıklama, puan). `media_items.summary` kolonu + katalog arama indeksi (`media_catalog_test.sql`: 5 assertion). `MediaCatalogSearch` bileşeni + `searchMediaCatalogAction`/`addCatalogMediaAction`, kütüphane kartları medya odasında afiş/kapak, tür, yönetmen/yazar, yıl, puan, özet ve platformlarla listelenir. Stub e2e (film+kitap ekleme, yenilemede kalıcılık), canlı OpenLibrary e2e (Google Books 429 → OpenLibrary yedeği, Victor Hugo kartı) PASSED; TMDB canlı çağrısı `NOT_RUN` (anahtar yok), Google Books canlı çağrısı bu ortamda 429 döndü. 10 birim test.
>
> **F5f video yükleme + transkript uygulama durumu (2026-12-16):** `20261216000100_video_captures.sql` ile private `video-captures` bucket (50 MiB, `video/mp4`, `video/webm`, `video/quicktime`, `video/x-m4v`), `attachments.bucket_id` ve `timeline_entries.entry_type` check'lerine `video-captures`/`video_capture` eklendi ve 4 storage politikası `documents` + `video-captures` kapsayacak şekilde yenilendi (`video_captures_test.sql`: 11 pgTAP assertion). Web: `POST /api/videos` multipart yükleme + fikir detayında “Video yükle” bileşeni (50 MB/MIME doğrulaması, `tr`/`en` hata metinleri). Mobil: `CaptureScreen` “Video” butonu (`expo-image-picker` `videos`), `video` yakalama türü, `video-captures` bucket + `video_capture` timeline eşlemesi ve 50 MB sınırı. AI/worker: `mediaKindForMimeType` video → `transcribe`; `video-transcription.ts` `FFMPEG_PATH`/otomatik algılama ile `-vn -ac 1 -ar 16000 -c:a aac -b:a 64k` ses çıkarır; `media-processing-worker` video dalında sesi STT'ye gönderir, `transcript_text` alanına yazar, düğüm işlerini yeniden kuyruğa alır ve `media_transcription` defter kaydına `source_mime_type`, `video_byte_length`, `audio_mime_type` ekler; eksik ffmpeg `FFMPEG_MISSING` terminal hatasıdır. Doğrulama: web `/api/videos` + tarayıcı e2e (fikir detayında video oynatıcı + transkript), SM-A276B cihaz e2e (video seç → kaydet → eşitle → worker → transkript), gerçek `ffmpeg 9.1` ses çıkarımı ve worker stub STT e2e PASSED; canlı Gemini video STT smoke (12 sn Zira TTS konuşma videosu → `gemini-3.5-flash-lite` → “Mindloom video transcription test. The quick brown fox jumps over the lazy dog.” + `media_transcription` ledgersi, PR #165) PASSED. Toplam **549 Vitest + 44 node:test**, pgTAP **256 assertion / 22 dosya**. PR #162 ile `80f084f` olarak `main`e alındı; CI 4/4 PASSED.
>
> **F5h ev süpürgesi uygulama durumu (2026-12-16):** PR #160 ile `98ccab9` olarak merge edildi. README "Güncel Proje Durumu", bilinen sınırlar ve teknoloji yığını gerçek bağımlılıklara göre tazelendi. `@mindloom/db` test yer tutucusu (`node -e "process.exit(0)"`) kaldırıldı; `packages/db/src/index.test.ts` ile 5 Vitest testi eklendi (`PUBLIC_TABLES` benzersiz/snake_case, çok kiracılı çekirdek tablolar, migration `create table public.*` çapraz kontrolü, `PublicTableName` ve `MindNodeSummary` tip sözleşmeleri). CI 4/4 yeşil. Toplam **536 Vitest + 44 node:test**, pgTAP **245 assertion / 21 dosya**.
>
> **FR-CAP-06 takip düzeltmeleri (2026-12-15, PR #158):** PR #158 ile `d2349e4` olarak merge edildi. Tek widget dokunuşunun route `mode` parametresi + `Linking` URL olayı ile iki kez işlenmesi `isDuplicateWidgetIntent` (1,5 sn) ve `recordingStartRef` ile engellendi; çift kayıt denemesinin ürettiği `Medya eklenemedi.` hatası giderildi. Widget ses modu başlarken klavye kapatılır/metin odağı blur edilir, eski `Eşitlendi.` geri bildirimi temizlenir. `_layout.tsx` ShareIntentBridge development build'de `isExpoGoClient()` ile etkinleştirilir. EAS development APK'sı (`777094e3-214c-44fd-adaa-6d197191a5fa`) SM-A276B'ye kuruldu; widget ses/metin + tekrar dokunuş, Share Sheet metin paylaşımı (`PaylasimTesti` → Supabase), push token (`registered`), hatırlatıcı (`scheduled 1`), fikir listesi/detayı ses oynatma PASSED; logcat hatasız. Toplam **531 Vitest + 44 node:test**.
>
> **FR-CAP-06 ana ekran widget'ı uygulama durumu (2026-12-15):** PR #156 ile `56539f5` olarak merge edildi. Android ana ekran widget'ı `MindLoomCaptureWidget` (`expo-widgets` + `@expo/ui` Jetpack Compose, 4x2) eklendi: merkezlenmiş kartta başlık, **Sesli Not** / **Hızlı Metin** butonları ve ipucu. Butonlar `openURL` ile `mindloom://capture?mode=voice` / `mode=text` deep link'ini açar (`app/capture.tsx` → `CaptureScreen`); `CaptureScreen` oturum hazır olunca ses kaydını otomatik başlatır veya metin alanına odaklanıp klavyeyi açar; aynı ekrana gelen yeni widget linklerini `Linking.addEventListener` ile işler ve `useFocusEffect` ile çift tetiklemeyi önler. `CaptureWidgetBridge` uygulama açılışında widget snapshot'ını `tr` i18n metinleri ve tema renkleriyle günceller; Expo Go'da bridge çalışmaz. iOS SwiftUI layout'u (`capture-widget.ios.tsx`) ve `app.json` konfigürasyonu hazır; iOS cihaz kabulü `BLOCKED_DEVICE_REQUIRED`. 4 birim test (`capture-intent.test.ts`), Android bundle export, `expo prebuild` + Android Gradle `assembleDebug` ve Android layout registry çıkarımı başarılı. Android cihaz e2e (SM-A276B, Android 17): widget galeriden eklendi; **Sesli Not** tek dokunuşla uygulamayı açıp kaydı başlattı (`Kaydediliyor...`), durdurulup `Cihaza kaydet` ile `mobile_quick` kaydı olarak eşitlendi; **Hızlı Metin** tek dokunuşla metin alanına odaklandı ve klavyeyi açtı, yazılan not kaydedilip eşitlendi. Toplam **536 Vitest + 44 node:test**, pgTAP **245 assertion / 21 dosya**.
>
> **FR-REM-03 boş zaman / mod asistanı uygulama durumu (2026-12-15):** PR #154 ile `8384f8c` olarak merge edildi. Ana sayfada `FreeTimePanel`: boş süre (10/30/45+ dk) ve mod (Odaklanma/Geliştirme, Okuma, Dinlenme/İzleme) + Akşam Film Modu (film/dizi, süre sınırı yok). `v_free_time_candidates` görünümünden (`security_invoker`, tamamlanmış/arşiv/Vault hariç) adaylar; `recommendFreeTime` tür/süre filtresi, yarım kalan içeriğe öncelik, en fazla 3 gerekçeli öneri (devam / süreye uygun / akşam filmi) üretir. `loadFreeTimeRecommendations` server action + `FreeTimePanel` istemci bileşeni; `tr`/`en` metinler. 5 birim test (`free-time.test.ts`) + 5 pgTAP (`free_time_view_test.sql`: security_invoker, filtreler, RLS). Web e2e (10 dk varsayılan, 30 dk yarım makale önceliği, Akşam Film Modu, Dinlenme/İzleme; Vault/bitmiş/arşiv gizli) PASSED; cihaz e2e `NOT_RUN` (panel web'de). Toplam **536 Vitest + 44 node:test**, pgTAP **245 assertion / 21 dosya**.

### FAZ 2 — mimari karar (öneri kesinleşti)

`timeline_entries` append-only'dir (`revoke update, delete`); transkript/OCR/belge metni **asla doğrudan UPDATE edilmez**. Düzeltme modeli:

```text
timeline_entry_revisions
├── id, workspace_id, original_entry_id → timeline_entries(id)
├── corrected_text, created_by, created_at
├── RLS: private.can_read/write_mind_node_in_workspace (Vault-güvenli)
└── kural: AI zenginleştirme + embedding EN SON revizyonu kullanır;
          düzeltme sonrası enqueue_node_processing yeniden tetiklenir
```

### FAZ 3 — ajan sözleşmesi

Tüm ajanlar `packages/ai` gateway'inden çıkar; `assertAiAllowed` + `ai_analyses` maliyet ledger'ı zorunlu; çıktılar Zod şemalı (`generateObject`/`streamObject`); FR-AI-02 eksik boyut çerçevesi: *Nerede, Nasıl, Kim/Hedef Kitle, Kiminle/Ekip, Neden Şimdi, Sermaye, Gelir Modeli*.

### FAZ 4–6 — kısa kabul notları

- **F4:** production DB hiçbir geliştirme/testte kullanılmaz; migration sırası yerel `supabase db reset` ile birebir doğrulanmadan push edilmez; secrets yalnızca platform secret deposunda.
- **F5:** her madde bağımsız dilim; F5c (FCM) teslimde Google API kısıtı listesi (package + SHA-1'ler) güncellenir.
- **F6:** blokaj çözülünce `docs/08` sözleşmesine (offline-first, idempotent, Vault'a kayıt yok, log yok) sadık kalınır; iPhone yoksa `BLOCKED_DEVICE_REQUIRED`.

---

## 8. Kritik Yol ve Bağımlılık Zinciri

```mermaid
flowchart LR
    K1["F1 Mobil detay/düzenleme"] --> K2["F2 timeline düzeltme"]
    K2 --> K3["F3a Sokratik koç"]
    K3 --> K4["F3b AI sentez (VER-04)"]
    K4 --> K5["F3c-e derin ajanlar"]
    K5 --> K6["F4 production deploy"]
    S1c["F5c FCM teslim"] -.-> K1
    S2c["F5a-d kanal/medya"] -.-> K6
    S3c["F6 asistanlar"] -.dış erişim.-> K6
```

**Tek cümle:** Mobil üzerinde-çalışma → düzeltme modeli → Sokratik koç → AI sentez → derin ajanlar → canlıya çıkış. Bu zincir bittiğinde MindLoom "yaşayan ikinci beyin" vaadini **cihazdan buluta** kadar kesintisiz tutar.

---

## 9. Dilim Yaşam Döngüsü Protokolü (her dilimde aynı)

**Dilim başında okunacak kaynaklar (çelişki varsa önce kullanıcıya rapor):**
1. `AGENTS.md` — değiştirilemez çerçeve (RLS disiplini, UUIDv7, i18n, kapılar, git protokolü)
2. `PROJECT_STATE.md` — canlı devir (aktif milestone/branch/PR, doğrulama tablosu)
3. `HANDOFF.md` + `scripts/handoff-open.ps1` — açılış prosedürü
4. `docs/03` FR matrisi — dilimin hedeflediği FR metni
5. `docs/01–09` ilgili mimari dokümanı
6. Bu dosya — sıradaki FAZ + kapsam kaydı mekanizması
7. GitHub Issues — varsa bağla, yoksa aç
8. `main` CI + son tag — yeşil doğrulanmadan yeni dilim başlanmaz

**Uygulama adımları:**
1. Ön kontrol: `git status --short --branch`, `git fetch --tags origin`, `main` CI `PASSED`
2. Kapsamı FR matrisiyle hizala; büyüyorsa kır → mini dilim
3. Feature branch (kısa ömürlü) + uygulama (Zod, i18n tr/en, RLS/policy → migration + pgTAP)
4. Kapılar: `pnpm lint` / `typecheck` / `test` / `build` / `verify:sql` / pgTAP+smoke / markdownlint / `verify-handoff.ps1` — hepsi `PASSED` ya açıkça `NOT_RUN`
5. Kapanış: `PROJECT_STATE.md` + bu dosyanın ilgili satırları güncellenir → PR → **CI tamamen yeşil olmadan merge yok** → squash merge → branch sil → `main` çek → gerekirse `handoff/...` tag
6. `git status --porcelain` boş değilse devir hazır değildir

---

## 10. Kapsam Kayması Mekanizması (geçmiş ders)

**Geçmişte olan:** Orijinal 14 günlük P1→P4 sırası terk edildi; medya odası ~7 dilimle aşırı ağırlık kazandı, beyin katmanı geride kaldı (76 commit'in ~23'ü `docs:` kaydıydı). Bu ders FAZ sırasının sabit tutulması gerektiğini öğretti.

**Kural:** Bir dilim, bu dosyadaki sıradaki FAZ maddesiyle eşleşmiyorsa:
1. Sıradan çıkarma **gerekçesi** yazılır (bu bölümün altına).
2. Ertelenen madde hangi FAZ'a taşındı işaretlenir.
3. Gerekçe yazılmadan PR merge edilmez.

**Aktif sapma kayıtları:**
- (2026-12-14) FAZ sırası, 2026-12-13 "beyin zinciri" planından **mobil kullanılabilirlik önceliğine** kaydırıldı — gerekçe: beyin katmanı canlıya çıktı (Gemini+STT+OCR+embed ✅); artık darboğaz kullanıcı deneyimi (kullanıcı gözlemi: "telefondan notu açamıyorum").
- (2026-12-15) FAZ 3c öncesi kısa tamamlama dilimi: **fikir detayında medya ekleri görüntüleme** (PR #137, `b8f3bd4`) — gerekçe: kullanıcı geri bildirimi "Fikirlerin detayında resim, ses, video veya belgenin kendisi görünmüyor"; mevcut FR-CAP-02/03, FR-VER-03 ve FR-MED-02 akışlarının okuma/oynatma ayağı eksikti. Yeni ürün kapsamı eklenmedi; FAZ 3c pazar araştırmacısı sırası korunuyor.
- (2026-12-16) F5h ev süpürgesi tamamlandı: README "Güncel Proje Durumu", bilinen sınırlar ve teknoloji yığını gerçek bağımlılıklara göre tazelendi; `@mindloom/db` test yer tutucusu migration tablolarıyla çapraz kontrol yapan 5 Vitest testiyle değiştirildi. Sapma yok.

---

## 11. Açık Kararlar (önerilerle)

| # | Karar | Öneri | Durum |
|---|---|---|---|
| 1 | Mobil detayda transkript düzeltme hemen mi, FAZ 2'de mi? | Önce **read-only + ana doküman düzenleme**; düzeltme FAZ 2'de | Kullanıcı onayına sunuldu |
| 2 | Transkript revizyonu: yeni tablo mu, RPC+audit mi? | **`timeline_entry_revisions` tablosu** (append-only tarihçeyle tutarlı, temiz izolasyon) | Öneri kesinleşti gibi; FAZ 2 başında teyit |
| 3 | Production deploy MVP'den önce mi, sonra mı? | **Sonra**: FAZ 1–3 bitmeden canlıya çıkılmaz | Kullanıcı onayına sunuldu |

---

## 12. Bilinen Sınırlar / Manuel İşler

- LibreOffice `.doc`/`.xls` ve video transkripti production'da `production-workers.yml` GitHub Actions `ubuntu-latest` runner'ında apt `ffmpeg` + `libreoffice-writer`/`libreoffice-calc` ile çalışır (PR #176; smoke PASSED). Vercel `/api/media/worker` serverless runtime'ında bu ikili yoktur; manuel tetiklemede `.doc/.xls` `CONVERTER_MISSING`, video `FFMPEG_MISSING` döner (`docs/11` §5.3–5.4).
- Production özel SMTP yapılandırılmadı (`NOT_RUN`); Supabase Cloud Free planında otomatik yedek/PITR yok (`ACCEPTED_RISK`, uzak `backup:db`/restore `NOT_RUN`); `EXPO_ACCESS_TOKEN` opsiyonel boş.
- FR-SEC-02 biyometrik sensör prompt kabulü ✅ (Expo Go, kayıtlı parmak izi; `Parmak izinizi tarayın.` → vault açıldı). Mevcut EAS development build eski olduğu için `expo-local-authentication` native modülünü içermez (PIN fallback'e düşer); biyometrik için yeni EAS build gerekir.
- TMDB canlı kart araması `NOT_RUN` (anahtar yok); Google Books canlı çağrısı bu ortamda 429 döndü, OpenLibrary yedeği canlı doğrulandı. Kitaplarda bazı OpenLibrary çalışmalarında açıklama/puan boş olabilir.
- FCM teslimi ✅: `google-services.json` + EAS development build doğrulandı.
- EAS development build mevcut; yeni native bağımlılıkta yeniden build gerekir; yeni imza SHA-1'i Google API kısıt listesine eklenmeli.
- Siri/Apple Developer ve Gemini Connected Apps erişimi yok (FAZ 6).
- WhatsApp Cloud API hesabı yok (FAZ 5).
- TTS işitsel çıktısı programatik doğrulanamaz (`NOT_RUN`).
- Eski GitHub PR sayfalarındaki commit kopyaları tamamen silinemez; repo geçmişi temizlendi.
- Yerel `.env.local` dosyaları repoda yok; yeni makinede `handoff-open.ps1` oluşturur.
- Production DB hiçbir geliştirme/test adımında kullanılmaz.

---

## 13. Build-Ready İlk Atomik Adım (başka oturum doğrudan uygulayabilir)

**Dilim:** FAZ 1 — Mobil Fikir Detayı + Ana Doküman Düzenleme + UX düzeltmesi (F1a+F1b+F1c tek dilim; büyürse F1c önce bağımsız mini dilim).

```powershell
# 1. Açılış (Supabase/Docker gerekmiyorsa açma; cihaz auth testi gerekiyorsa -Device)
git fetch --tags origin
git switch main
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1

# 2. Dal
git switch -c feat/mobile-idea-detail

# 3. Uygulama (öngörülen dosyalar)
#    apps/mobile/app/ideas/[id].tsx  → detay: başlık, ana doküman, timeline,
#                                      transkript/OCR/belge metni (read-only), sürüm/rollback korunur
#    apps/mobile/src/db/ideas.ts     → RLS'li sorgu katmanı genişletme
#    apps/mobile/app/index.tsx       → "Kuyruktan kaldır" + onaylı "Fikri sil"
#    packages/shared/src/i18n/messages/tr.json + en.json → yeni metinler çift dil

# 4. Kapılar
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter @mindloom/mobile export:android
# DB'ye dokunulmuyorsa pgTAP gerekmez; dokunuluyorsa: pnpm supabase:reset + pnpm supabase:test

# 5. Kapanış
#    PROJECT_STATE.md + bu dosyanın F1a/F1b/F1c satırları güncelle
#    PR → CI 6/6 yeşil → squash merge → branch sil → main çek → handoff tag
```

**Kabul kriterleri:**
1. Mobilde fikir içeriği + timeline görünür (transkript/OCR/belge read-only).
2. Başlık/doküman düzenlemesi web'e yansıyor.
3. "Kaldır" fikri silmiyor (yalnızca kuyruk); "Fikri sil" ayrı ve onaylı.
4. Cihaz e2e kaydı `PROJECT_STATE.md`'e işlenir (cihaz yoksa `NOT_RUN`).

---

## 14. Bu Dosyanın Bakımı + Skill Kurulumu

- **Güncelleme zamanı:** her dilim kapanışında (FR matrisi + katman haritası + zaman çizelgesi + FAZ işaretleri + sapma kayıtları).
- **Repoya taşıma (önerilen ilk dokümantasyon dilimi):** `docs/10-master-yol-haritasi.md` + README doküman haritasına satır. İki makine tek kaynaktan okur; bu plan-dizini kopyası arşive düşer.
- **Skill:** `mindloom-roadmap` skill'i her oturumda bu haritayı yükler/sadakati hatırlatır. Kurulum (build modunda tek adım):

```text
~/.config/opencode/skills/mindloom-roadmap/SKILL.md   → kullanıcı-genel (bu makine)
.opencode/skills/mindloom-roadmap/SKILL.md            → repo-seviye (her makine/CI)
```

Skill içeriği `.opencode/skills/mindloom-roadmap/SKILL.md` altında repodadır; kullanıcı-genel kopya `~/.config/opencode/skills/mindloom-roadmap/SKILL.md` altında tutulur.
