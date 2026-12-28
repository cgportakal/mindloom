---
name: glm-analyze
description: "GLM-5.3-Flash için sınırlı ve kanıta dayalı kod/mimari analizi: her dosyayı bir kez okur, gerçekleri, çıkarımları, boşlukları ve riskleri yapılandırılmış biçimde raporlar. Bu kodu analiz et, nasıl çalışıyor, mimari/risk incelemesi isteklerinde veya @glm-analyze ile kullanın."
---

# GLM-5.3-Flash analizi

Soruya odaklı, sınırlı, kanıta dayalı analiz. GLM'ın bilinen hatası açık uçlu sorularda sonsuza kadar keşfetmektir; burada keşif bütçesi ve çıkış koşulu vardır.

## 1. Soruyu netleştir

- Cevap hedefini tek cümleyle yaz: "Bu analiz X sorusunu yanıtlamalı."
- Çıktı biçimini baştan seç: Facts / Inferences / Gaps / Risks / Answer.

## 2. Keşif bütçesi

- `.opencode/codemap.md` varsa önce onu oku; yoksa `@codemap` ile üret.
- glob/grep ile aday dosya listesi çıkar: en fazla ~10 dosya, ~20 araç çağrısı.
- Her dosyayı hedef aralıkla (offset/limit) bir kez oku. İkinci geçiş yalnızca belirli bir boşluk için; üçüncü geçiş yok.
- Geniş tarama ve denetimleri taze bir alt ajana ver; çıktıyı "kısa sonuç + dosya yolları" olarak iste, ham çıktıyı bağlama taşıma.
- Aynı araç çağrısını aynı girdiyle üçüncü kez yapma; `glm-assist` eklentisi bunu işaretler.

## 3. Çıktı biçimi

- **Facts:** doğrulanmış bulgular, `dosya:satır` referanslı.
- **Inferences:** çıkarımlar, gerekçesiyle.
- **Gaps:** neyi bulamadığın ve neden.
- **Risks:** olası kırılma noktaları, kanıtlı.
- **Answer:** sorunun tek cümlelik yanıtı + güven etiketi (ölçüldü / çıkarıldı / tahmin).

## 4. Dur koşulları

- Bütçe dolduğunda elindeki kanıtla cevapla; boşlukları listele. Sessizce uzatma.
- Soru netleşmiyorsa kullanıcıya tek bir netleştirme sorusu sor.
- Hiçbir kanıt yoksa bunu açıkça söyle; uydurma veri yazma.
- "Karar vermen gereken" noktada analiz yazmayı bırak, `@glm-plan` akışına geç.
