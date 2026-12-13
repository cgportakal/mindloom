# MindLoom — Birleşik Yol Haritası

> Kaynak: 13.12.2026 tarihli durum analizi + `PROJECT_STATE.md` sıradaki dilimleri.
> Son hizalama: 13.12.2026 · `main` = `f820809` (işçi zamanlayıcısı) · `main` CI PASSED.
> Amaç: Yakalama/versiyonlama omurgası sağlam; odak **“beyin” katmanı** (iş kuyruğu + otomatik YZ + embedding). Görsel-işitsel dilimler blokaj anında araya girer.

---

## Sıra (değer + bağımlılığa göre)

1. **P2-A — Otomatik zenginleştirme kuyruğu** 🧠 — ✅ **Dilim 1 (PR #83):** pgmq kuyruğu, stub worker, `ai_analyses` ledger. ✅ **Dilim 2a (PR #86):** periyodik/tek sefer CLI işçisi (`pnpm ai:worker`, `pnpm ai:worker:once`), 401/backoff davranışı, mobil birikimi için harici zamanlayıcı. ✅ **Gerçek sağlayıcı (Gemini, yerel):** `AI_PROVIDER=google` ile canlı başlık/etiket/tür/sorular. 🔶 **Dilim 2b:** BYOK şifreli anahtar saklama ve OpenRouter yönlendirmesi hâlâ sırada.
2. **P2-C — STT (FR-CAP-02) + OCR (FR-CAP-03)** 🎙️🖼️ — ✅ **Tamamlandı (PR #100):** `media_processing` kuyruğu, gizlilik kapısı, `MediaProvider` + stub, `transcript_text`/`ocr_text`, maliyet defteri, UI. ✅ **Medya → YZ (PR #106):** transkript/OCR metni AI zenginleştirmesine ve embedding’e girdi; işler yeniden kuyruğa alınır.
3. **FR-VER-07 — Embedding + semantik bağlar** 🕸️ — ✅ **Tamamlandı (PR #101):** `node_embeddings` kuyruğu, yerel hash embedding + OpenAI istemcisi, `node_links` otomatik bağlar, “İlgili fikirler” paneli. Gerçek anlamsal kalite için `EMBEDDING_PROVIDER=openai`.
4. **FR-MED-04 — Gömülü oynatıcı (YouTube/Spotify/podcast)** 📺 — ✅ **Tamamlandı (PR #88):** bağlantı tanıma, nocookie/Spotify embed, doğrudan ses oynatıcı; blokaj anında sıçrama dilimi artık hazır.
5. **FR-REM-01/02 — Hatırlatıcılar** ⏰ — ✅ **FR-REM-01 MVP (PR #90)**, ✅ **cihaz yerel bildirimleri (PR #92)**, ✅ **uzak push altyapısı (PR #94)**, ✅ **Zihinos paket + Firebase (PR #96)**, ✅ **uzak push teslimi (PR #98)**, ✅ **FR-REM-02 haftalık zihin özeti (PR #102):** tohum seçimi + hızlı kararlar. FR-REM-03 yok.
6. **Yakalama kanalları — Telegram/WhatsApp botu** 🤖 — `supabase/functions` + aynı capture sözleşmesi.
7. **Güvenlik & dışa aktarım** 🔒 — FR-SEC-04 ZIP dışa aktarım, FR-SEC-02 Vault istemci biyometrik kilidi. M05/M06 dış erişim çözülünce sıraya girer.
8. **Ev süpürgesi** 🧹 — README durum bölümü, `@mindloom/db` test yer tutucusu.

**Kural:** Ana hat “beyin” zinciri (1→3) tamamlandı; sıradaki odak gerçek sağlayıcı anahtarları ve yakalama kanalları. Her dilim feature branch + PR + CI + pgTAP + cihazsız e2e ile kapatılır.

---

## Sapma kontrolü — eski planlamaların doğrulanması

Her dilim **başında ve sonunda** aşağıdaki kaynaklar okunur; çelişki varsa önce kullanıcıya raporlanır, sonra dilim yeniden hizalanır:

1. `AGENTS.md` — mimari kurallar (RLS, uuidv7, i18n, test kapıları, git protokolü).
2. `PROJECT_STATE.md` — aktif milestone/branch/PR, doğrulama tablosu, sıradaki adımlar.
3. `HANDOFF.md` + `scripts/handoff-open.ps1` — oturum açılış/kapanış prosedürü (kapanış `main` üzerinde yapılmaz).
4. `docs/03-fonksiyonel-ve-teknik-gereksinimler.md` — ilgili FR matrisi.
5. `docs/06-hizli-prototipleme-sureci.md` — orijinal sıra; sapma varsa gerekçesi kaydedilir.
6. İlgili `docs/01–09` — mimari/devir uyumu.
7. GitHub Issues + son CI/tag durumu.

### Dilim yaşam döngüsü

1. **Ön kontrol:** `git status --short --branch`, `git fetch --tags`, `main` CI PASSED, sapma raporu.
2. **Hizalama:** kapsamı FR matrisi + docs ile karşılaştır; büyüyorsa küçük dilimlere böl.
3. **Uygulama:** feature branch, Zod, i18n `tr`/`en`, migration + pgTAP + policy doğrulaması.
4. **Doğrulama:** lint / typecheck / test / build / `verify:sql` / pgTAP+smoke / markdownlint / `verify-handoff.ps1`.
5. **Kapanış:** `PROJECT_STATE.md` + `docs/09` güncelle, PR, CI 6/6, squash merge, tag, blokaj/NOT_RUN raporu.

### Bilinen blokajlar

- OpenRouter sunucu anahtarı yok (dilim 2b için gerekli), Gemini/Connected Apps ve Apple erişimi yok (M05/M06).
- Production DB kullanılmaz; doğrulama yerel Supabase + CI pgTAP.
- TTS işitsel çıktısı programatik doğrulanamıyor (`NOT_RUN`).
- FR-AI-01 dilim 2a sınırı: mobil yakalamalar için CLI işçisi (`pnpm ai:worker`) harici zamanlayıcıyla çalıştırılmalı; yerleşik Supabase Cron/Edge tetikleyicisi yok. Dilim 2b’de sağlayıcıyla birlikte değerlendirilecek.
- FR-REM-01 yerel bildirimleri cihazda çalışıyor; uzak push için development build + EAS/FCM kimliği gerekli (`NOT_RUN`).
