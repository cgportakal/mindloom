---
name: glm-debug
description: "GLM-5.3-Flash için hata tespiti ve kök neden analizi: minimum yeniden üretim, sınanabilir varsayımlar, tek değişkenli izleme, kök neden düzeltmesi ve regresyon testi. Aynı hata iki kez geri geldiğinde, neden bozuk sorulduğunda veya @glm-debug ile kullanın."
---

# GLM-5.3-Flash hata tespiti ve kök neden

## 1. Hatayı tanımla

- Beklenen davranış vs gerçekleşen davranış: tek cümle + kanıt (hata mesajı, log aralığı).
- Yeniden üretim: en küçük komut veya test. Yeniden üretilemiyorsa nedenini ve hangi koşullarda görüldüğünü yaz.

## 2. Varsayımlar

- 3-5 sınanabilir hipotez yaz, olasılığa göre sırala; her biri için "nasıl test edilir" satırı ekle.
- Tek değişkenli izleme: `[DEBUG-<hex>]` işaretli log satırları; aynı anda birden fazla değişkeni değiştirme.
- İlk hipotezi test etmeden ikinciye geçme.

## 3. Araç çağrısı öz-denetimi (GLM'ye özel)

- Çağrıdan önce aracın zorunlu alanlarını kontrol et: `shell` → `command`; `edit` → `path` + `oldString` + `newString`; `write` → `path` + `content`.
- Yanıt yürütülmüş çıktı yerine ham markup/log metni olarak dönerse, çağrıyı tüm zorunlu alanlarla yeniden gönder.
- Boş `{}` argümanlar veya aynı çağrının ardışık tekrarları görünüyorsa dur ve durumu rapor et; `glm-assist` eklentisi bunları işaretler.
- Kaynak: zai-org/GLM-5 #188 (ara sıra eksik argüman), GLM-5.3 Flash topluluk raporları (2026-11-22 kontrolü).

## 4. Düzeltme ve doğrulama

- Kök nedende düzelt; belirtiyi gizleme, geniş `try/catch` ile susturma.
- Regresyon testi: hatayı yakalayan testi ekle; önce başarısız çalıştığını göster, sonra geçtiğini.
- Gerçek kontrol çalıştır (test/derleme/uygulama) ve çıktıyı göster. "Geçti" iddiası çıktısız olmaz.

## 5. Döngü koruması

- Aynı test veya aynı hata iki kez geri geldiğinde: dur; başarısız tüm düzeltmelerin ortak varsayımını adlandır, o varsayımı test et.
- Üç farklı yaklaşım listele, birini seç; ikinci yaklaşım da başarısızsa bulgularınla rapor et ve kullanıcıya sor.
- `ds-unstick` skill'i bu akışı tamamlar; birlikte kullanılabilir.

## Kesin duraklar

- Yıkıcı komutlar (silme, reset, force-push) önce sorulur.
- Testleri zayıflatmak, atlamak veya silmek çözüm sayılmaz.
- 2 kök neden turundan sonra ilerleme yoksa: rapor et, çalışmaya devam etme.
