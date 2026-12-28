---
name: glm-quality
description: "GLM-5.3-Flash için kanıta dayalı kod kalitesi incelemesi: doğruluk, güvenlik, sürdürülebilirlik ve test yeterliliğini puanlar; her bulgu dosya:satır kanıtı taşır ve kapsam kapısı uygular. PR öncesi, büyük diff sonrası veya incele/kalite kontrolü isteklerinde @glm-quality ile kullanın."
---

# GLM-5.3-Flash kod kalitesi incelemesi

## Ne zaman

- PR açmadan veya birleştirmeden önce, büyük bir diff sonrasında, ya da kullanıcı "incele", "kalite kontrolü" dediğinde.

## Kapsam kapısı

- Her değişen satır isteğe bağlanabilir olmalı; bağlanamayanlar diff'ten çıkmalı ya da "Takip edilecekler" listesine gitmeli.
- Diff'i önce bütünüyle oku; bölüm bölüm yorumla, satır satır anlatma.

## Kontrol listesi (sırayla)

1. **Doğruluk:** mantık, sınır durumları, hata yolları, eşzamanlılık, yarış durumları.
2. **Güvenlik:** enjeksiyon, sırlar, yetkilendirme, yol geçişi, girdi doğrulama.
3. **Sözleşme:** API/DB/kanal uyumu, geriye dönük uyumluluk, sürüm etkisi.
4. **Performans:** sıcak yolda O(n²), N+1 sorgu, gereksiz kopya/dönüşüm.
5. **Testler:** kritik yollar kapsanıyor mu; hangi senaryo eksik.
6. **Okunabilirlik:** adlar, gereksiz soyutlama, ölü kod, kopyalanan bloklar.

Stil ve kirlilik yorumları yalnızca istenmişse.

## Kanıt kuralı

- Her bulgu: `dosya:satır` + neden bu bir sorun + kısa düzeltme önerisi.
- Önem: **P1** yanlış/güvensiz, **P2** riskli/bakım yükü, **P3** iyileştirme.
- En fazla 10 bulgu; en önemliler önce. Zayıf bulgu eklemekten kaçın.

## Puanlama

- Doğruluk / Güvenlik / Sürdürülebilirlik / Testler: 0-10 + tek cümle gerekçe.
- Karar: **ship** / **fix-first** (P1-P2 listesiyle) / **block**.

## Döngü

- Tek inceleme geçişi; düzeltme sonrasında yalnızca değişen satırları yeniden kontrol et.
- En fazla 2 tur; tur sonunda anlaşmazlık kalırsa kanıtlarla birlikte kullanıcıya sun.
- "Doğru" iddiası için gerçek kontrol çalıştır; olmayan araç "atlandı" olarak raporlanır, "geçti" değil.
- Derinlemesine bağımsız ikinci görüş gerekirse `ds-review-loop` veya `ds-jury` ile birleştir.
