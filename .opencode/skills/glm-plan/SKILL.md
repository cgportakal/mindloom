---
name: glm-plan
description: "GLM-5.3-Flash için planlama: görevi tek geçişte tasarıma bağlar, kabul kontrolü olan numaralı plan yazar, taze bir incelemeyle düzeltir ve adım adım uygular. Çok dosyalı işlerde, kapsam belirsizken, önce plan denildiğinde veya @glm-plan ile kullanın."
---

# GLM-5.3-Flash planlama

Bu skill, GLM-5.3-Flash'ın bilinen bir zayıflığına karşı çalışır: keşfe dalıp karar vermemek (aynı dosyayı üç kez okuyup hiçbir şey yazmamak). Kural: bir geçiş okuduktan sonra tasarıma bağlan, sonra yaz.

## 1. Görevi kilitle

1. Görevi tek cümlede yeniden ifade et: hedef + beklenen en küçük değişiklik.
2. Kabul kriterlerini 2-4 maddeyle yaz.
3. Kapsam dışını tek satırda listele; bunları yapmayacaksın.

## 2. Tek geçişte tasarım

- İlgili dosyaları listele; her birini yalnızca ihtiyaç duyduğun aralıkla bir kez oku.
- Aynı okumayı üçüncü kez yapma: karar ver. `glm-assist` eklentisi bunu işaretler.
- Tasarımı 5-10 satırda yaz: tip/imza değişiklikleri, modül sınırları, veri akışı, riskli nokta.

## 3. Planı yaz

`PLAN.md` dosyasına numaralı adımlar yaz:

- Her adım: ne yapılacak (dosya/fonksiyon) + kabul kontrolü (çalıştırılabilir komut).
- Adım sayısı: küçük iş 3-5, büyük iş 6-10; daha büyüyorsa önce böl.
- Son adım: genel doğrulama (test/derleme/çalıştırma).

## 4. Taze geçişte eleştiri

- Planını yeni bir geçişte oku: eksik adım, yanlış varsayım, daha basit yol.
- En fazla 2 düzeltme turu; ikinci turdan sonra hâlâ netleşmiyorsa 2-3 seçenek sun ve kullanıcıya sor.
- Mümkünse plan incelemesini taze bağlamlı bir alt ajana ver; çıktıyı "kısa bulgu + gerekçe" olarak iste.

## 5. Onay kapısı ve uygulama

- Önemsiz olmayan işlerde planı kullanıcıya göster ve onay al; onaysız uygulamaya başlama.
- Adımları tek tek uygula; her adımdan sonra kabul kontrolünü çalıştır ve çıktıyı kaydet.
- Kontrol başarısızsa `@glm-debug` akışına geç; planı değiştirmeden kör deneme yapma.
- Plan değişirse `PLAN.md`'yi güncelle; geçmişi silme.

## Kesin duraklar

- Kullanıcı onayı olmadan: deploy, veri silme, force-push, plan dışı bağımlılık ekleme.
- 2 plan revizyonundan sonra netleşmeyen kapsam.
- Kabul kontrolü olmayan adım.
