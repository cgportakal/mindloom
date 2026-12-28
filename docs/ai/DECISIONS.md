# AI Architecture Decisions (ADR Log)

Yeni kararları en üste ekle: tarih, karar, gerekçe, reddedilen alternatifler, etkilenen modüller.
İptal edilen kararları silme; "Superseded by ADR-XXX" diye işaretle.

## ADR-015 — DCP global config'ten kaldırıldı (2026-12-29)

- **Karar:** Önceden kurulu `@tarquinen/opencode-dcp@latest` global `plugins` listesinden çıkarıldı.
- **Gerekçe:** DCP geçmiş mesajları yeniden yazarak önek/prompt-cache isabetini bozar; DeepSeek V4.1
  Flash-1214 önbellek indirimi varken maliyeti artırır. Görev kararı "DCP kurma" yönündeydi.
- **Reddedilenler:** DCP'yi açık bırakmak. Not: önbellek indirimi olmayan bir sağlayıcıya geçilirse
  yeniden değerlendirilebilir.
- **Etkilenen:** `~/.config/opencode/opencode.json`, yedek `opencode.json.bak.20261229-002541`.

## ADR-014 — ast-grep MCP ve MCP PATH düzeltmesi (2026-12-29)

- **Karar:** `ast-grep` MCP `uvx` yerine `%USERPROFILE%\.local\bin\uvx.exe` mutlak yoluyla çalışır.
  `uv.exe`, `uvx.exe`, `rtk.exe` `~/.local/bin`'e kopyalandı; `.local/bin` kullanıcı PATH'ine eklendi.
- **Gerekçe:** Çalışan OpenCode servisi winget PATH değişikliğinden önce açıldığı için `uvx` bulunamadı
  (`'"uvx"' is not recognized`). Mutlak yol + `opencode reload` bağlantıyı `connected` yaptı.
- **Etkilenen:** `~/.config/opencode/opencode.json` (`mcp.servers.ast-grep`), `~/.local/bin`.

## ADR-013 — Ağır MCP'ler on-demand; Serena `ide` context + Python 3.13 (2026-12-29)

- **Karar:** `serena`, `playwright`, `mobile`, `dart` globalde `"disabled": true`; şablonlar
  `docs/ai/mcp-profiles/` altında. Serena `uv tool install --python 3.13 serena-agent` ile 2.1.0
  olarak kuruldu; `--context ide --project-from-cwd` kullanılır.
- **Gerekçe:** Global araç şeması token maliyetini düşürmek. Serena 2.1.0'da `opencode` context'i yok
  (`serena context list`); `ide` terminal istemcileri için önerilen context. Python 3.14'te `pyyaml`
  derlemesi MSVC istedi; uv'nin yönettiği 3.13 hazır wheel kullandı.
- **Reddedilenler:** Tüm MCP'leri açık tutmak; `--context opencode`.
- **Etkilenen:** `~/.config/opencode/opencode.json`, `docs/ai/mcp-profiles/`.

## ADR-012 — Beads yeniden etkin (stealth) + AGENTS.md resmi blok (2026-12-29)

- **Durum:** ADR-008'in 2026-12-28 geri almasını geçersiz kılar.
- **Karar:** `bd init --prefix mindloom --stealth --non-interactive --quiet` ile `.beads` embedded Dolt
  (git dışı, `.git/info/exclude`), `bd setup opencode` ile resmi `profile:full` blok AGENTS.md'ye eklendi
  (151 -> 281 satır); `opencode-beads@0.9.0` pinli. `bd setup opencode --check` PASS.
- **Gerekçe:** Kullanıcı görevi Beads + opencode-beads kurulumunu ve doğrulamasını açıkça istedi.
  Dizin adı Türkçe karakter içerdiği için `--prefix mindloom` zorunlu.
- **Reddedilenler:** Markdown TODO ile takip (Beads kuralına aykırı), `.beads`'i commit etmek (stealth).
- **Etkilenen:** `.beads/` (yerel), `AGENTS.md`, global `plugins`.

## ADR-011 — Anti-loop: V1 paketi yerine yerel V2 portu `anti-loop-v2` (2026-12-29)

- **Karar:** `opencode-anti-loop@0.2.2` kurulmadı (V1 API, V2'de yüklenmiyor). Yerine
  `~/.config/opencode/plugins/anti-loop-v2` (id `anti-loop-v2`) yazıldı; `ctx.tool.hook("execute.before")`
  ve `execute.after` kullanır; aynı komut, test tekrarı, aynı çıktı, ardışık hata, keşif yayılımı ve
  aynı dosya incelemesini engeller. Varsayılan `maxRepeatedCommands: 4`, `maxIdenticalTests: 2`,
  `maxConsecutiveIdenticalOutputs: 5`, `maxHardLoops: 3`, `maxStepsWithoutFirstWrite: 12`,
  `maxStepsWithoutWrite: 25`, `allowRollback: false`.
- **Gerekçe:** V2 loader'ı düz nesne + `id` + `setup` bekler; V1 varsayılan fonksiyonu
  `SchemaError(Expected object at ["default"])` verir. `node --test` 13/13 geçti.
- **Reddedilenler:** V1 paketini eklemek, `allowRollback: true` (agresif).
- **Etkilenen:** `~/.config/opencode/plugins/anti-loop-v2/{index.js,logic.mjs,test.mjs,package.json}`.

## ADR-010 — Serena context: `ide` (2026-12-28)

- **Karar:** Serena MCP globalde `"disabled": true`, `codemode: false`, `--context ide`.

## ADR-009 — Global harness kuralları ayrı instruction dosyasında (2026-12-28)

- **Karar:** Arama önceliği, döngü kırıcı, kanıt, paralel çağrı ve güvenlik kuralları
  `~/.config/opencode/instructions/harness-rules.md` içinde; global `instructions` listesine eklendi.
  Proje kökündeki `AGENTS.md` (MindLoom anayasası) bu kurallarla şişirilmedi.
- **Gerekçe:** `AGENTS.md` zaten 151 satırdı; `bd setup opencode` resmi bloğu ekleyince 281 satır oldu.
  Kısa şablon `docs/ai/AGENTS.template.md` olarak yeni projeler için korunur.
- **Alternatifler:** `AGENTS.md` içine eklemek (şişkinlik), `AGENTS.template.md`'yi kök AGENTS yapmak
  (anayasa kaybı).
- **Etkilenen:** `~/.config/opencode/opencode.json`, `docs/ai/AGENTS.template.md`.

## ADR-008 — Beads: stealth yerel DB + pinli plugin (2026-12-28)

- **Durum:** Superseded by ADR-012 (2026-12-29) — Beads yeniden etkinleştirildi.
- **Karar (tarihsel):** `bd 1.4.2`, `.beads` embedded Dolt, `--prefix mindloom --stealth`; `bd setup opencode`
  resmi full AGENTS.md bölümünü ekledi; `opencode-beads@0.9.0` pinlendi.

## ADR-007 — RTK pre-context sıkıştırma (2026-12-28)

- **Karar:** `rtk 1.4.0` kuruldu, `rtk init -g --opencode` ile OpenCode V2 plugin'i (`plugins/rtk.ts`) eklendi.
- **Gerekçe:** RTK çıktıyı bağlama girmeden önce sıkıştırır; append-only geçmişi ve prompt-cache'i bozmaz.
  `rtk gain` gerçek tasarruf panelini gösterdi.
- **Not:** `rtk init` ayrıca `~/.claude/` dosyaları oluşturur; bu makinede oluşturulan `CLAUDE.md` ve
  `RTK.md` kaldırıldı (mevcut `~/.claude/skills/` korunur). `--no-patch` kullanıldığı için Claude
  settings hook'u eklenmedi.
- **Etkilenen:** `~/.config/opencode/plugins/rtk.ts`, `~/.local/bin/rtk.exe`.

## ADR-006 — Anti-loop: V1 eklentisi yerine yerel V2 portu (2026-12-28)

- **Durum:** ADR-011 ile aynı yönde güncellendi; V1 paketi V2'de yüklenmez.

## ADR-005 — Ağır MCP sunucuları on-demand (2026-12-28)

- **Karar:** `serena`, `playwright`, `mobile`, `dart` globalde `disabled: true`; şablonlar
  `docs/ai/mcp-profiles/` altında. Aktif: `codebase-memory`, `ast-grep`, `context7`, `browse`, `supabase`.

## ADR-004 — Tek kod grafiği motoru + ast-grep text (2026-12-28)

- **Karar:** `codebase-memory-mcp 0.13.0` tek indeksleme motoru; `auto_index=true`,
  `auto_index_limit=50000`. `ast-grep 0.51.4` CLI + `ast-grep-server` (uvx) MCP; `output_format: "text"`.
- **Gerekçe:** Paralel ikinci SQLite/vektör indeksleyici disk/bağlam şişirir; text çıktı ~%75 daha az token.
- **Reddedilenler:** `code-index-mcp`.

## ADR-003 — DCP (Dynamic Context Pruning) kurulmadı (2026-12-28)

- **Karar:** DCP varsayılan olarak KURULMADI (2026-12-29'da önceden kurulu kopya da kaldırıldı — ADR-015).
- **Gerekçe:** Geçmiş mesajları yeniden yazarak önek/prompt-cache isabetini bozar; DeepSeek V4.1
  Flash-1214 önbellek indirimi varken maliyeti artırır. Önbellek indirimi olmayan sağlayıcıda değerlendirilebilir.

## ADR-002 — Çift modelli ajan ayrımı (2026-12-28)

- **Karar:** `plan` ve `reviewer` -> `opencode-go/glm-5.3-flash`; `build` ->
  `opencode-go/deepseek-v4.1-flash`. `plan` `steps: 20`, `reviewer` `steps: 12`, `build` `steps: 100`.
- **Gerekçe:** Planlama/inceleme görsel-çoklu ortam ve mimari muhakeme; uygulama DeepSeek V4.1 Flash-1214.

## ADR-001 — Superpowers V2 pinleme (2026-12-28)

- **Karar:** `superpowers@git+https://github.com/obra/superpowers.git#v7.1.0` (commit `522986d`) pinli.
- **Gerekçe:** Kararlılık; unpinned/ranged paketler 24 saatte bir güncellenebilir, pinli sürüm manuel güncelleme ister.
