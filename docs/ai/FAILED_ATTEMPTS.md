# Failed Attempts (Negative Memory)

Aynı duvara tekrar çarpmamak için başarısız denemeleri tam hata imzasıyla kaydet.
Biçim: tarih, deneme, tam hata imzası, kök neden, tekrar deneme notu.

## 2026-12-29 — `opencode-anti-loop@0.2.2` OpenCode V2'de yine yüklenmedi

- **Deneme:** `opencode plugin add opencode-anti-loop` (npm 0.2.2, OpenCode `v2.5.1`).
- **Hata imzası:** `failed to load plugin target=opencode-anti-loop ... Plugin must export a default
  definition with an id and an effect or setup function. (cause: SchemaError(Expected object at ["default"]))`
- **Kök neden:** Paket V1 API'si (`@opencode-ai/plugin ^1.14.48`) kullanıyor; V2 loader düz nesne +
  `id` + `setup` bekliyor.
- **Tekrar deneme:** Eski paketi config'e eklemeyin. `~/.config/opencode/plugins/anti-loop-v2` yerel
  V2 portu kullanılıyor (`node --test` 13/13). Upstream V2 sürümü çıkarsa release notes okunup değerlendirilebilir.

## 2026-12-29 — `bd setup opencode` ilk denemede AGENTS.md rename hatası

- **Hata imzası:** `write AGENTS.md: rename temp file: rename .\.2437868274.tmp AGENTS.md: Access is denied.`
- **Kök neden:** Geçici dosya kilidi/antivirüs kaynaklı geçici Windows paylaşım hatası (dosya salt okunur değildi).
- **Çözüm:** Aynı komut tekrar çalıştırıldı, `✓ Added beads section to existing AGENTS.md` ile tamamlandı.
- **Not:** Tekrarında ısrar etmek yerine dosya öznitelik/ACL ve rename testi yapıldı; ikinci denemede geçti.

## 2026-12-29 — `uv tool install serena-agent` Python 3.14'te `pyyaml` derleme hatası

- **Hata imzası:** `Failed to build pyyaml==6.0.2 ... Microsoft Visual C++ 14.0 or greater is required.`
- **Kök neden:** Python 3.14 için hazır wheel yok; uv kaynaktan derlemeye çalıştı, makinede MSVC yok.
- **Çözüm:** `uv tool install --python 3.13 serena-agent` (uv yönetimli Python 3.13 + hazır wheel) -> Serena 2.1.0.
- **Not:** Python 3.14 varsayılanıyla tekrar denemeyin; `--python 3.13` kullanın.

## 2026-12-29 — ast-grep MCP `uvx` bulunamadı (OpenCode servisi eski PATH)

- **Hata imzası:** `MCP server process exited with code 1: '"uvx"' is not recognized as an internal or
  external command, operable program or batch file.`
- **Kök neden:** Winget PATH'i güncelledi, ancak çalışan OpenCode servisi eski ortamı taşıyordu.
- **Çözüm:** `uvx.exe` `~/.local/bin`'e kopyalandı, `ast-grep` MCP komutu mutlak yolla güncellendi ve
  `opencode reload` çalıştırıldı -> `✓ ast-grep connected`.
- **Not:** MCP komutlarında çıplak `uvx` yerine mutlak yol kullanın; winget paket yolu güncellemede değişebilir.

## 2026-12-28 — `opencode-anti-loop@0.2.2` OpenCode V2'de yüklenmiyor

- **Deneme:** npm paketi `opencode-anti-loop@0.2.2`'yi V2 config'e eklemek.
- **Hata imzası:** `Plugin must export a default definition with an id and an effect or setup function.
  (cause: SchemaError(Expected object at ["default"]))`
- **Kök neden:** V1 API'si; V2 plugin API'si kırıcı değişti, V1 implementasyonları çalışmaz.
- **Tekrar deneme:** Eski paketi eklemeyin; V2 portu `plugins/anti-loop-v2` kullanın.

## 2026-12-28 — `bd init` varsayılan prefix ile başarısız

- **Hata imzası:** `directory name "BeyinFırtınası" produces an invalid database name "BeyinFırtınası"`.
- **Kök neden:** Dizin adındaki Türkçe karakterler Dolt veritabanı adı kuralına uymuyor.
- **Çözüm:** `bd init --prefix mindloom --stealth --non-interactive --quiet`.

## 2026-12-28 — `rtk init -g --opencode` Claude Code dosyalarını da oluşturuyor

- **Deneme:** `rtk init -g --opencode --auto-patch --no-patch` (ikisi birlikte hata: `--auto-patch cannot be used with --no-patch`).
- **Gözlem:** `--opencode` bayrağı "in addition to Claude Code" çalışır; `~/.claude/CLAUDE.md`,
  `~/.claude/RTK.md`, (auto-patch'te) `settings.json` oluşturur. Claude'u atlatan bayrak yok.
- **Çözüm:** `--no-patch` ile çalıştırıldı; oluşturulan `~/.claude/CLAUDE.md` ve `~/.claude/RTK.md`
  kaldırıldı, mevcut `~/.claude/skills/` dokunulmadı; `plugins/rtk.ts` korundu.

## 2026-12-28 — Serena `--context opencode` çalışmıyor (Serena 2.1.0)

- **Doğrulama:** `serena context list` çıktısında `opencode` yok (`agent, ide, codex, claude-code, ...` var).
- **Çözüm:** `--context ide --project-from-cwd` kullanıldı; globalde disabled tutuluyor.

## 2026-12-28 — `bd init --agents-profile minimal` AGENTS.md üretmedi

- **Gözlem:** Geçici dizinde `bd init ... --agents-profile minimal` sonrası AGENTS.md oluşmadı;
  `bd setup opencode --check` "AGENTS.md not found" dedi.
- **Sonuç:** `bd setup opencode` resmi full bölümü ekliyor (AGENTS.md 281 satır). Şişkinlik bilinen ödün;
  harness kuralları ayrı global instruction dosyasında tutuluyor.

## 2026-12-28 — `codebase-memory-mcp` CLI'ya JSON argümanı PowerShell'den geçirme

- **Gözlem:** PowerShell 5.1'de `cli index_status "{\"project\":\"...\"}"` çağrısı `missing required argument:
  project` verdi (iç tırnaklar native exe'ye bozuk gitti).
- **Çözüm:** MCP araçları Code Mode (`execute` -> `tools["codebase-memory"]`) üzerinden çağrıldı.

## 2026-12-28 — RTK OpenCode hook `ls` -> `rtk ls` Windows'ta çalışmıyor (gözlem)

- **Hata imzası:** `rtk: Failed to resolve 'ls' via PATH ... Binary 'ls' not found on PATH` ve
  `program not found`.
- **Kök neden:** `rtk hook opencode "ls"` rewrite döndürüyor; Windows'ta `ls` PowerShell alias'ıdır, `ls.exe` yoktur.
- **Not:** `git status` gibi allowlist'li komutlarda RTK izin sonucunu değiştirmemek için `{}` döndürüyor.
  `rtk gain` ve `rtk bypass <cmd>` manuel çalışıyor; ayar değiştirilmedi.
