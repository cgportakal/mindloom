---
name: glm-report
description: "GLM-5.3-Flash için anlaşılır raporlar: TL;DR, ne yapıldı, kanıtlar, bulgular, kararlar ve sonraki adımlar düzeninde, kullanıcının dilinde kısa rapor üretir. Görev sonunda, uzun çalışmalarda veya özetle/raporla isteklerinde @glm-report ile kullanın."
---

# GLM-5.3-Flash anlaşılır raporlar

## Amaç

Kullanıcının dilinde, kısa, kanıtlı ve eyleme dönük rapor. Varsayılan uzunluk ≤ 30 satır; istenirse detaylandır.

## Yapı

1. **TL;DR** — 1-3 satır: ne yapıldı/öğrenildi, mevcut durum.
2. **Ne yapıldı** — dosya yollarıyla değişiklik listesi.
3. **Kanıtlar** — çalıştırılan komut + gerçek çıktı (kısaltılmış); kanıt yoksa "doğrulanmadı" yaz.
4. **Bulgular** — önem derecesiyle (P1/P2/P3), `dosya:satır`.
5. **Kararlar** — verilen kararlar + tek cümle gerekçe.
6. **Sonraki adımlar** — 3-5 madde.
7. **Açık sorular / bekleyenler** — kullanıcı kararı gerektirenler.

## Kurallar

- Dil: kullanıcının dili (varsayılan Türkçe). Jargon yerine kısa açıklama; teknik adlar korunur.
- Her iddia etiketli: **ölçüldü** / **çıkarıldı** / **tahmin**.
- Kod referansları `dosya:satır`; uzun kod bloğu yerine diff göster.
- Süsleme, tekrar, "özet olarak" girişleri yok; boş bölümü sil.
- Hedef kitle ayarı: teknik detay isteniyorsa kanıtlar geniş; yönetici özetinde TL;DR + karar + risk yeter.
- Token/kullanım özetini yalnızca sorulursa ver: adım sayısı, cache isabeti, çıktı tokenı (bkz. `@glm-token`).
- Doğrulanmamış işi "bitti" diye rapor etme; `@glm-quality` incelemesi bu yapıya uyar.

## Örnek

- Kötü: "Değişiklikleri yaptım, testler geçiyor." — kanıtsız ve belirsiz.
- İyi: "auth.js:42'de zaman aşımı düzeltildi (P1). Kanıt: `npm test -- auth` → 12 passed (ölçüldü). Kalan: yeniden deneme politikası (P3)."
