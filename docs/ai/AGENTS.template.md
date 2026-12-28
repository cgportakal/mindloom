# AGENTS.md — {{PROJE_ADI}} (şablon)

Bu dosya yeni projeler için kısa, kararlı ajan kurallarıdır. Hedef: **≤120 satır**. Projeye özel
gerçekleri doldur; geçici durum bilgisini `docs/ai/STATE.md` içinde tut.

## 1. Mimari ve stack (değişmeyen gerçekler)

- Ürün: {{tek cümle}}
- Uygulamalar: {{apps/web, apps/mobile, apps/desktop ...}}
- Paketler: {{packages/shared, packages/db, packages/ai ...}}
- Bağımlılık yönü: uygulamalar -> `packages/*`; `packages/shared` çerçevelerden bağımsızdır.
- Çok kiracılılık: her tablo, API ve depolama yolu `workspace_id`/`user_id` izolasyonuna uyar.
- i18n: kullanıcıya dönük metinler `messages/tr.json` ve `messages/en.json` içinden gelir.
- Gizli değerler (`SUPABASE_SERVICE_ROLE_KEY`, API anahtarları, kullanıcı BYOK) istemciye sızmaz.

## 2. Kesin komutlar

```bash
{{install komutu}}        # bağımlılıklar
{{dev komutu}}            # yerel geliştirme
{{typecheck komutu}}
{{lint komutu}}
{{test komutu}}
{{build komutu}}
{{db/verify komutu}}
```

Değişiklik sonrası ilgili komut gerçekten çalıştırılır; çıktısı görülmeden "çalışıyor" denmez.

## 3. Arama önceliği (token tasarrufu)

1. `codebase-memory-mcp` grafiği: `search_graph`, `trace_path`, `get_code_snippet`, `detect_changes`.
2. `ast-grep` (MCP `output_format: "text"` veya CLI) ile yapısal arama.
3. Gerekiyorsa `serena`/LSP sembol araçları.
4. En son dar satır aralıklı `read` (`offset` + `limit`).

Asla tüm repoyu veya geniş grep dökümünü okuma. `node_modules`, `dist`, `build`, `coverage`, `.turbo`,
`.expo`, `.next`, `.dart_tool`, `Pods`, `target` gibi üretilmiş dizinleri okuma.

## 4. Döngü kırıcı kural

- Aynı hatada **2 başarısız hipotezden** sonra tahmin ederek düzenlemeyi DURDUR.
- Diagnostic/log ekle, kök nedeni kanıtla veya `plan` moduna (GLM-5.3-Flash) eskalasyon öner.
- Dosya değişmeden aynı testi/komutu tekrarlama; `anti-loop-v2` eklentisi bunu otomatik keser.

## 5. Kanıt kuralı

- Taze araç çıktısı olmadan "düzeltildi / çalışıyor / tamamlandı" demek YASAKTIR.
- Rapor: çalıştırılan komut + exit code + kritik çıktı + platform/viewport.
- Test edilemeyen her parça `DOĞRULANAMADI` / `UNVERIFIED`; cihaz yoksa `BLOCKED_DEVICE_REQUIRED`.
- `evidence-first-verifier` skill'ini görev kapanışında uygula.

## 6. Paralel çağrı kuralı (Build)

- Bağımsız okuma, arama, dosya ve doğrulama çağrılarını tek turda paralel yürüt.
- Onaylı planın dışına çıkma; kapsam dışı bulguları `docs/ai/STATE.md` "Found, not fixed" altına yaz.

## 7. Kalıcı hafıza

- `docs/ai/STATE.md`: hedef, tamamlananlar (kanıtlı), yarım işler, bilinen kırıklar, sıradaki 3 adım.
- `docs/ai/DECISIONS.md`: ADR kayıtları (tarih, karar, gerekçe, reddedilen alternatifler, modüller).
- `docs/ai/FAILED_ATTEMPTS.md`: başarısız denemeler, tam hata imzası, kök neden, "tekrar deneme" notu.
- Beads workspace varsa: `bd ready`, `bd update <id> --claim`, `bd close <id>`, `bd prime`.
- Anlamlı her iş sonunda `memory-sync` skill'ini uygula.

## 8. Güvenlik

- `.env*`, `*.pem`, `*.key`, `*secrets*` dosyalarını okuma/paylaşma.
- Yıkıcı komutlar (`git push`, `git reset --hard`, `rm -rf`, `npm publish`, `adb uninstall`) onay ister.
- Yeni paket/MCP eklemeden önce gerekçe ve token maliyetini değerlendir.

## 9. Prompt-cache ve token disiplini

- Geçmiş mesajları yeniden yazan/önek bozan mekanizmaları (ör. DCP) önbellek indirimi olan sağlayıcıda kurma.
- Ağır MCP sunucularını (Playwright, mobile, serena, dart) globalde `"disabled": true` tut;
  proje bazında `docs/ai/mcp-profiles/` şablonlarından etkinleştir.
- RTK sıkıştırılmış çıktı bağlama girmeden önce üretilir; prompt-cache'i bozmaz.
