---
name: memory-sync
description: "Anlamlı bir özellik veya hata çözümünden sonra kalıcı hafızayı günceller: docs/ai/STATE.md, gerekiyorsa DECISIONS.md ve FAILED_ATTEMPTS.md, Beads (bd) görev durumu ve codebase-memory-mcp endeks tazelemesi. Bağlam sıkıştırmasında sıfır kayıp için kullanılır."
---

# Memory Sync

Anlamlı her özellik, hata çözümü, mimari karar veya başarısız denemeden sonra çalıştır.

## 1. STATE.md güncelle

`docs/ai/STATE.md` içinde:
- Aktif hedef ve mevcut durum,
- Tamamlanan adımlar (kanıt komutu/commit ile),
- Yarım kalan işler ve bilinen kırık alanlar,
- Sıradaki ilk 3 atomik adım,
- Son güncellenen tarih.

Mevcut içeriği silme; ilgili bölümü güncelle. Kanıtsız tamamlandı yazma.

## 2. Karar ve başarısızlık kayıtları

- Mimari karar verdiysen `docs/ai/DECISIONS.md`: tarih, karar, gerekçe, reddedilen alternatifler, etkilenen modüller.
- Denediğin yaklaşım başarısız olduysa `docs/ai/FAILED_ATTEMPTS.md`: tarih, deneme, tam hata imzası, kök neden, "tekrar deneme" notu.
- Aynı başarısız yaklaşımı tekrar önermeden önce `FAILED_ATTEMPTS.md` ve `DECISIONS.md` oku.

## 3. Beads (bd) güncelle

Beads workspace varsa (`bd where`):
- İşi sahiplen: `bd update <id> --claim`
- Tamamla: `bd close <id> --reason "..."`
- Yeni iş: `bd create "..." -p 2 --deps discovered-from:<id>`
- Kalıcı içgörü: `bd remember "..."`

Yoksa atla ve rapora `bd: yok` yaz.

## 4. Kod grafiğini tazele

Kod değiştiyse:
- MCP `codebase-memory-mcp`: `index_repository` ile ilgili projeyi yenile (veya `detect_changes` sonucu eskiyse).
- Anahtar dosya/sembol değiştiyse `search_graph` ile görünürlüğünü doğrula.

## 5. Kapanış kontrolü

- `docs/ai/STATE.md` tarihi bugüne güncel mi?
- Karar/başarısızlık kaydı gerekiyorsa yazıldı mı?
- `bd` durumu ve kod grafiği tutarlı mı?
- Tüm iddialar taze kanıta dayanıyor mu? Değilse `UNVERIFIED` etiketi var mı?
