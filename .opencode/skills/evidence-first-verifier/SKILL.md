---
name: evidence-first-verifier
description: "Kanıt Yoksa İddia Yok kapısı: görevi kapatmadan önce çalıştırılan komutu, exit code'u, kritik çıktıyı ve doğrulanan platform/viewport'u raporlamayı zorunlu kılar; doğrulanamayan parçaları UNVERIFIED/DOĞRULANAMADI işaretler ve uydurma başarı raporunu yasaklar."
---

# Evidence-First Verifier

Görev kapatılmadan, PR açılmadan veya "düzeltildi/çalışıyor/tamamlandı" denmeden önce bu kapıyı çalıştır.

## Kapı prosedürü

1. Kabul kriterlerini tek tek listele.
2. Her kriter için bu oturumda **taze** olarak çalıştırılmış komutu, exit code'u ve kritik çıktı özetini yaz.
3. Önceki oturum çıktıları, tahminler veya "muhtemelen çalışır" kanıt sayılmaz.
4. Ortam yoksa (emülatör kapalı, API anahtarı yok, Docker yok, cihaz bağlı değil) uydurma; açıkça işaretle.
5. UI doğrulaması yaptıysan platformu, viewport'u, tarayıcıyı, console hatalarını ve başarısız ağ isteklerini raporla.

## Durum etiketleri

| Etiket | Anlamı |
| --- | --- |
| `VERIFIED` | Bu oturumda taze komut/çıktı ile kanıtlandı |
| `UNVERIFIED` / `DOĞRULANAMADI` | Hiç çalıştırılmadı veya sonuç doğrulanamadı |
| `BLOCKED_DEVICE_REQUIRED` | Fiziksel cihaz/emülatör/Xcode gibi zorunlu ortam yok |
| `NOT_RUN` | Ortam/izin/zaman nedeniyle çalıştırılmadı; nedeni yazıldı |

## Yasaklar

- Taze çıktı olmadan "kuruldu", "çalışıyor", "düzeltildi", "tamamlandı", "testler geçti" deme.
- Başarısız komutu gizleme; exit code ve hata satırını özetle.
- Doğrulanamayan kısmı genel ifadelerle geçiştirme.

## Rapor şablonu

```md
| Kriter | Komut | Exit | Kanıt (kısa çıktı) | Platform/Viewport | Durum |
| --- | --- | --- | --- | --- | --- |
| ... | ... | 0 | ... | web/chromium 1440x900 | VERIFIED |
```

Kapanış cümlesi yalnızca tüm zorunlu kriterler `VERIFIED` ise "Tamamlandı" olabilir; aksi halde
kalan `UNVERIFIED` maddeleri açıkça yaz.
