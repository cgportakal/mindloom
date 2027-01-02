# 13 — P1-6 Nicel NFR Ölçüm Raporu

> **Tarih:** 2026-12-27 (güncelleme 2027-01-02) · **Durum:** Ölçüm betiği ve ilk yerel ölçümler tamamlandı; P1-6 kapandı. AUD-PERF ile `hybrid_search_nodes` RPC ve hibrit arama yolu eklendi; yeniden P95 ölçümü Supabase runtime/service role olmadığı için bu makinede `NOT_RUN`.

## 1. Amaç ve hedefler

`docs/03` NFR hedefleri doğrultusunda ölçüm altyapısı `scripts/nfr-measure.mjs` ve saf yardımcılar `scripts/nfr-measure-lib.mjs` olarak eklendi.

| Metrik | NFR | Hedef | Ölçüm sonucu |
| --- | --- | --- | --- |
| Yakalama ekranı açılış / kayıt onayı | NFR-PERF-01 | <500 ms / <150 ms | `NOT_RUN` (cihaz/JS ölçüm dosyası yok) |
| 100.000+ düğümde hibrit arama P95 | NFR-PERF-02 | <250 ms | **`FAILED`** (`HYBRID_SEARCH_NOT_IMPLEMENTED`) |
| Tier-1 otomatik zenginleştirme not başına ortalama maliyet | NFR-COST-01 | <$0,002 | `PASSED` ($0,000111) |
| Asistan yerel kuyruk yazımı P95 | NFR-PERF-03 | <300 ms | `NOT_RUN` (cihaz/JS ölçüm dosyası yok) |

## 2. Yöntem ve ortam

- **Ortam:** Yerel Supabase (geçici port eşlemesi, `127.0.0.1:55321`), Node 26, `AI_PROVIDER=stub`.
- **Veri seti:** `100.001` `mind_nodes` ve `100.001` `node_embeddings` (1536 boyut) sentetik kayıt; arama sorgusu `kahve`.
- **Örneklem:** `30` ölçüm, `5` ısınma turu (`--samples=30 --warmup=5`).
- **Metin arama:** PostgREST `/rest/v1/mind_nodes` üzerinde `search_vector=wfts(simple).kahve` (GIN indeks).
- **Vektör arama:** `/rest/v1/rpc/match_related_nodes` RPC (HNSW kosinüs indeks).
- **Maliyet:** `ai_analyses` içinde tamamlanmış `tier1_enrichment` satırları; `--mode=cost`.
- **Yerel maliyet fikstürü:** `gemini-3.5-flash-lite`, 232/220 token, `$0.000111` (production smoke kaydıyla uyumlu tek örnek).
- **Temizlik:** Yerel Supabase `--no-backup` durduruldu, `supabase/config.toml` geri yüklendi.

## 3. Ölçüm sonuçları

### NFR-PERF-02 — Hibrit arama: FAILED

- Uygulamada tek bir hibrit (metin + vektör) arama yolu yok; ana sayfa yalnızca `textSearch` çağırıyor.
- Bileşen ölçümleri:
  - Metin arama: P95 **2,05 ms** (min 1,59 / p50 1,73 / max 2,06; hedef bileşen olarak PASSED).
  - Vektör RPC: P95 **247,06 ms** (min 226,98 / p50 233,56 / max 248,95; hedef bileşen olarak PASSED ama sınırda).
- Metin + vektör seri toplamı ~249 ms; birleşik hibrit sorgu olmadığı için NFR-PERF-02 hedefi karşılanmış sayılmaz. **AUD-PERF** iyileştirme dilimi açıldı.

### NFR-COST-01 — Tier-1 maliyet: PASSED

- Tamamlanmış `tier1_enrichment` satır sayısı: `1`
- Ortalama maliyet: **$0,000111** (hedef <$0,002)
- Maksimum: $0,000111

### NFR-PERF-01 / NFR-PERF-03 — `NOT_RUN`

- Yakalama açılış/kayıt onayı ve asistan kuyruk yazımı için cihaz/JS ölçüm dosyası henüz üretilmedi.
- Betik `--capture-file=<json>` ile `{captureOpenMs, captureSaveMs, assistantQueueMs}` ölçümlerini raporlayacak şekilde hazır; gerçek cihaz enstrümantasyonu ayrı iş olarak takip edilir.

## 4. Denetim raporundaki ölçülmemiş alanlar

`DERIN_DENETIM_RAPORU_BIRLESIK.md` ile uyumlu olarak şu metrikler bu turda ölçülmedi (`NOT_RUN`): cold start/TTI/bundle boyutu, gerçek OOM, piksel taşması, flicker/CLS, canlı AI sağlayıcı yanıtları, Docker/Supabase runtime testleri, cihaz E2E ve iOS Siri.

## 5. Açılan iyileştirme dilimi

**AUD-PERF** kapsamı: birleşik hibrit arama (metin + vektör) ve 100.000+ kayıtta P95 <250 ms hedefi; audit PERF-1 (ana sayfa seri waterfall + GET yazımı), PERF-2 (ağır AI panellerinin eager yüklenmesi / `next/dynamic`), PERF-5/6 (mobil liste sanallaştırma, memoizasyon, eager ses oynatıcı) iyileştirmeleri; ardından `nfr:measure` yeniden çalıştırılır.

## 6. Yeniden üretim

```powershell
pnpm nfr:measure --mode=all --samples=30 --warmup=5 --query=kahve
pnpm nfr:measure --mode=cost
pnpm nfr:measure --mode=all --capture-file=./capture-metrics.json
```

Ortamda `SUPABASE_URL` (veya `NEXT_PUBLIC_SUPABASE_URL`) ve `SUPABASE_SERVICE_ROLE_KEY` yoksa betik `NOT_RUN` döner.

## 7. AUD-PERF sonrası güncelleme (2027-01-02)

- **Hibrit arama yolu:** `public.hybrid_search_nodes` RPC'si metin GIN (`search_vector` + `websearch_to_tsquery('simple', ...)`) ve HNSW vektör (`node_embeddings` cosine) sonuçlarını RRF ile tek turda birleştirir; `SECURITY INVOKER`, workspace/auth kapsamı, `is_vault` ve `allow_ai_processing=false` filtreleri uygulanır.
- **Uygulama:** Web ana sayfa araması `searchHybridIdeas` üzerinden hibrit RPC'yi kullanır; embedding sağlayıcı hatası veya sonuç yokluğunda mevcut metin araması fallback'i çalışır.
- **Ölçüm:** `scripts/nfr-measure.mjs` artık `hybrid_search_nodes` RPC P95 ölçer; `buildNfrReport` `hybridSearch` sonuçlarına göre `PASSED` (<250 ms), `FAILED` (>=250 ms) veya `NOT_RUN` (`HYBRID_SEARCH_NOT_MEASURED`) üretir.
- **Yerel yeniden ölçüm:** `pnpm nfr:measure --mode=search` bu makinede Supabase runtime / `SUPABASE_SERVICE_ROLE_KEY` olmadığı için `NOT_RUN` döndü; hedef P95 <250 ms ölçümü runtime ortamında yeniden çalıştırılmalıdır.
- **PERF-1/2/5/6/10/13:** Web streaming/lazy chunk/export ve mobil FlatList/memo/player iyileştirmeleri AUD-PKG-10/13 ile zaten uygulanmış ve doğrulanmıştır.
