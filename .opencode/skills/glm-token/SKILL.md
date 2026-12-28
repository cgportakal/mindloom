---
name: glm-token
description: "GLM-5.3-Flash için token ve maliyet disiplini: effort/varyant seçimi, önbellek kuralları (effort ve araç listesini sabit tutma), sınırlı araç çıktısı ve bilinçli sıkıştırma. Uzun oturumlarda, maliyet veya bağlam endişesinde, token tasarrufu isteklerinde @glm-token ile kullanın."
---

# GLM-5.3-Flash token ekonomisi

## Fiyat gerçeği (opencode-go / z.ai, Aralık 2026; kullanmadan önce doğrula)

- Giriş $0.15/M, cache okuma $0.03/M (5× ucuz), cache yazma $0, çıktı $0.50/M.
- Akıl yürütme tokenları çıktı olarak faturalanır; GLM düşünmeyi kapatamaz, yalnızca effort düşürülür.
- Görev maliyetinin çoğu girişten gelir; yüksek cache isabeti bir görevi kabaca 3 kata kadar ucuzlatabilir.

## Effort / varyant

- Gerçek değerler yalnızca `low` / `high` / `max`; `medium` ve `xhigh` sessizce eşlenir. Varsayılan `max`.
- `low`: keşif, arama, sınıflandırma, rutin özet, mekanik düzenleme. `high`: normal kodlama, düzeltme, test. `max`: zor planlama, mimari, kritik inceleme.
- Oturum ortasında effort **değiştirme**: effort istemin başına yakın işlenir ve tüm konuşma yeniden ön-doldurulur (cache düşer). Yüksek effort gerektiren plan/incelemeyi taze bir alt ajana ver.

## Önbellek kuralları

- Oturum başında model + varyant ve araç/MCP setini seç; oturum içinde araç ekleme veya çıkarma cache'i düşürür.
- Sabit önek: `AGENTS.md` ve talimat dosyalarını oturum ortasında düzenleme; dinamik içerik sonda kalsın.
- Append-only: düzeltmeleri yeni mesajla ver; eski mesajı yeniden yazdırma.
- Sonradan eklenen sistem mesajı chat-completions'da cache'i korur; yine de önek stabilitesini koru.
- Yeni görev → yeni oturum; tek soğuk başlangıç, tekrar tekrar sıkıştırma değil.

## Bağlam diyeti

- `glob`/`grep` ile konumla, sonra hedefli `read` (offset/limit); tüm büyük dosyayı yükleme.
- Araç çıktısını komutta sınırla (`Select-Object -First 80`, `--oneline -20`, sessiz bayraklar); 200 satırı aşacaksa dosyaya yaz ve dilim oku.
- Bağımsız okumaları tek paralel pakette gönder; yazmalar ve bağımlı çağrılar seri.
- Düzenlediğin dosyayı yeniden okuma; geniş taramayı alt ajana ver ("kısa sonuç + dosya yolları").

## Sıkıştırma / uzun oturum

- 1M bağlam vardır ama dikkat kalitesi için ~500-600k'da checkpoint yap: `PROGRESS.md` (hedef, tamamlanan, değişen dosyalar, kararlar, invariant'lar, sonraki 3 adım).
- OpenCode genel `buffer: 40000` ayarıyla 1M modelde otomatik sıkıştırma ~960k'da tetiklenir (geç). Görev sınırında manuel sıkıştırma veya yeni oturum tercih et.
- Uzun otonom işlerde her doğrulanmış adımdan sonra checkpoint; `ds-context-reset` ve `ds-ledger` bu akışı tamamlar.

## Ölçüm

- Cache isabet oranı (cached / prompt tokens), çıktı/akıl yürütme tokenı, kabul edilen iş başına tur sayısı.
- Uzun oturumda sağlıklı isabet yüksektir (%80+); düşükse önek bozulmasını ara: effort değişimi, araç listesi değişimi, talimat düzenlemesi.
