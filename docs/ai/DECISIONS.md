# AI Architecture Decisions (ADR Log)

Yeni kararları en üste ekle: tarih, karar, gerekçe, reddedilen alternatifler, etkilenen modüller.
İptal edilen kararları silme; "Superseded by ADR-XXX" diye işaretle.

## ADR-010 — Serena context: `ide` (2026-12-28)

- **Karar:** Serena MCP globalde `"disabled": true`, `codemode: false`, `--context ide --project-from-cwd` ile kayıtlı.
- **Gerekçe:** Kurulu Serena 2.1.0 `serena context list` çıktısında `opencode` context'i yok; `--context opencode`
  process exit 1 veriyor. Docs, terminal istemcileri için `ide` context'ini öneriyor.
- **Reddedilenler:** `--context opencode` (çalışmıyor), globalde açık tutmak (araç şeması token maliyeti).
- **Etkilenen:** `~/.config/opencode/opencode.json` (`mcp.servers.serena`).

## ADR-009 — Global harness kuralları ayrı instruction dosyasında (2026-12-28)

- **Karar:** Arama önceliği, döngü kırıcı, kanıt, paralel çağrı ve güvenlik kuralları
  `~/.config/opencode/instructions/harness-rules.md` içinde; global `instructions` listesine eklendi.
  Proje kökündeki `AGENTS.md` (MindLoom anayasası) değiştirilmedi.
- **Gerekçe:** `AGENTS.md` zaten 151 satırdı; `bd setup opencode` resmi Beads bloğunu ekledi ve 281 satıra çıktı.
  Yeni kuralları oraya eklemek şişkinliği artırırdı.
- **Alternatifler:** `AGENTS.md` içine eklemek (şişkinlik), `docs/ai/AGENTS.template.md`'yi kök AGENTS yapmak (anayasa kaybı).
- **Etkilenen:** `~/.config/opencode/opencode.json`, `docs/ai/AGENTS.template.md`.

## ADR-008 — Beads: stealth yerel DB + pinli plugin (2026-12-28)

- **Durum:** 2026-12-28'de geri alındı (kullanıcı kararı: Beads şu an kurulmayacak; `AGENTS.md` bloğu ve `.beads` kaldırıldı). Aşağıdaki kayıt tarihsel deneme notudur.
- **Karar:** `bd 1.4.2`, `.beads` embedded Dolt, `--prefix mindloom --stealth --skip-agents --skip-hooks` ile
  başlatıldı. `bd setup opencode` resmi (full) AGENTS.md bölümünü ekledi. `opencode-beads@0.9.0` pinlendi.
- **Gerekçe:** Dizin adı Türkçe karakter içerdiği için prefix gerekliydi; stealth `.beads/`'ı git dışında tutar.
  `opencode-beads` V2.1.2+ uyumlu (OpenCode 2.6.7).
- **Reddedilenler:** `bd init` varsayılan prefix (geçersiz DB adı), `--agents-profile minimal` (AGENTS.md üretmedi).
- **Etkilenen:** `.beads/`, `AGENTS.md` (281 satır), global plugins.

## ADR-007 — RTK pre-context sıkıştırma (2026-12-28)

- **Karar:** `rtk 1.4.0` kuruldu, `rtk init -g --opencode --auto-patch` ile OpenCode V2 plugin'i (`plugins/rtk.ts`) eklendi.
- **Gerekçe:** RTK çıktıyı bağlama girmeden önce sıkıştırır; append-only geçmişi ve prompt-cache'i bozmaz.
  `rtk gain` gerçek tasarruf panelini gösterdi.
- **Not:** `rtk init` ayrıca `~/.claude/` dosyaları oluşturdu; bu makinede öncesinde yoktu ve kaldırıldı.
  Servisin PATH'i winget kurulumundan eski olduğu için `rtk.exe` ve `bd.exe` `~/.local/bin` altına kopyalandı
  (plugin `candidateRtkDirs` ve shell PATH'i orayı görüyor; bakım scripti `-Apply` sırasında tazeler).
  Windows'ta `ls` rewrite'ı `ls.exe` olmadığı için hata veriyor; bilinen sınırlama STATE.md'de.
- **Etkilenen:** `~/.config/opencode/plugins/rtk.ts`, `~/.local/bin/rtk.exe`, `~/.local/bin/bd.exe`.

## ADR-006 — Anti-loop: V1 eklentisi yerine yerel V2 portu (2026-12-28)

- **Karar:** `opencode-anti-loop@0.2.2` KURULMADI (V1 API, OpenCode V2'de yüklenmiyor — issue #1).
  Yerine `~/.config/opencode/plugins/anti-loop-v2` yazıldı; aynı README option adlarını (`maxRepeatedCommands`,
  `maxIdenticalTests`, `maxConsecutiveIdenticalOutputs`, `maxHardLoops`, `maxStepsWithoutWrite`,
  `maxStepsWithoutFirstWrite`, `testCommandPatterns`, `allowRollback`) destekler.
- **Gerekçe:** V1 plugin default export'u V2 loader'da `Plugin must export a default definition with an id...` hatası verir.
  V2 hook API (`ctx.tool.hook("execute.before"/"execute.after")`) ile tekrar eden komut, aynı çıktı, test tekrarı,
  ardışık hata ve keşif yayılımı engellenir. 8 birim testi geçti.
- **Reddedilenler:** V1 paketini eklemek (yüklenmez), `allowRollback: true` (agresif; desteklenmiyor).
- **Etkilenen:** global plugins, `~/.config/opencode/plugins/anti-loop-v2/`.

## ADR-005 — Ağır MCP sunucuları on-demand (2026-12-28)

- **Karar:** `serena`, `playwright`, `mobile`, `dart` globalde `disabled: true`; şablonlar `docs/ai/mcp-profiles/` altında.
- **Gerekçe:** Bağlam şişkinliği ve araç şeması token maliyetini önlemek. Aktif olanlar: `codebase-memory`, `ast-grep`,
  `context7`, `browse` (mevcut). `supabase` mevcut durumda OAuth bekliyor.
- **Etkilenen:** `~/.config/opencode/opencode.json`, `docs/ai/mcp-profiles/`.

## ADR-004 — Tek kod grafiği motoru + ast-grep text (2026-12-28)

- **Karar:** `codebase-memory-mcp 0.13.0` tek indeksleme motoru; `auto_index=true`, `auto_index_limit=50000`.
  `ast-grep 0.51.4` CLI + `ast-grep-server` (uv tool) MCP; varsayılan `output_format: "text"`.
- **Gerekçe:** Paralel ikinci SQLite/vektör indeksleyici disk/bağlam şişirir; text çıktı ~%75 daha az token.
- **Reddedilenler:** `code-index-mcp` (çakışma/şişkinlik).

## ADR-003 — DCP (Dynamic Context Pruning) kurulmadı (2026-12-28)

- **Karar:** `opencode-dynamic-context-pruning` varsayılan olarak KURULMADI.
- **Gerekçe:** Geçmiş mesajları yeniden yazarak önek/prompt-cache isabetini bozar; DeepSeek V4.1 Flash-1214
  önbellek indirimi varken maliyeti artırır. **Not:** Önbellek indirimi olmayan bir sağlayıcıya geçilirse değerlendirilebilir.
- **Etkilenen:** yok (bilinçli kurulum dışı).

## ADR-002 — Çift modelli ajan ayrımı (2026-12-28)

- **Karar:** `plan` ve `reviewer` -> `opencode-go/glm-5.3-flash`; `build` -> `opencode-go/deepseek-v4.1-flash`.
  `plan` `steps: 20`, `reviewer` `steps: 12`, `build` `steps: 100`. Model kimlikleri `opencode models` çıktısından doğrulandı.
- **Gerekçe:** Planlama/inceleme görsel-çoklu ortam ve mimari muhakeme; uygulama DeepSeek V4.1 Flash-1214.
- **Etkilenen:** `opencode.jsonc`, `~/.config/opencode/opencode.json`.

## ADR-001 — Superpowers V2 pinleme (2026-12-28)

- **Karar:** `superpowers@git+https://github.com/obra/superpowers.git#v7.1.0` (commit 522986d) pinli.
- **Gerekçe:** Kararlılık; unpinned/ranged paketler OpenCode tarafından 24 saatte bir güncellenebilir, pinli sürümler
  manuel güncelleme ister. Skill'ler (`brainstorming`, `writing-plans`, `systematic-debugging`,
  `verification-before-completion`, `using-git-worktrees`) yüklendi.
- **Etkilenen:** global plugins.
