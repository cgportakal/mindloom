# Failed Attempts (Negative Memory)

Aynı duvara tekrar çarpmamak için başarısız denemeleri tam hata imzasıyla kaydet.
Biçim: tarih, deneme, tam hata imzası, kök neden, tekrar deneme notu.

## 2026-12-28 — `opencode-anti-loop@0.2.2` OpenCode V2'de yüklenmiyor

- **Deneme:** npm paketi `opencode-anti-loop@0.2.2`'yi V2 config'e eklemek.
- **Hata imzası:** `Plugin must export a default definition with an id and an effect or setup function.
  (cause: SchemaError(Expected object at ["default"]))` (joeyism/opencode-anti-loop issue #1, OpenCode CLI 2.6.x).
- **Kök neden:** Paket V1 API'si (`@opencode-ai/plugin ^1.14.48`) kullanıyor; V2 plugin API'si kırıcı değişti,
  V1 implementasyonları çalışmaz.
- **Tekrar deneme:** Eski paketi eklemeyin. V2 portu `plugins/anti-loop-v2` kullanılıyor; upstream V2 sürümü
  yayınlanırsa release notes okunup değerlendirilebilir.

## 2026-12-28 — `bd init` varsayılan prefix ile başarısız

- **Hata imzası:** `directory name "BeyinFırtınası" produces an invalid database name "BeyinFırtınası"`.
- **Kök neden:** Dizin adındaki Türkçe karakterler Dolt veritabanı adı kuralına uymuyor.
- **Çözüm:** `bd init --prefix mindloom --stealth --skip-agents --skip-hooks --non-interactive --quiet`.

## 2026-12-28 — `rtk init -g --opencode` Claude Code dosyalarını da oluşturuyor

- **Deneme:** `rtk init -g --opencode --auto-patch --no-patch` (ikisi birlikte hata: `--auto-patch cannot be used with --no-patch`).
- **Gözlem:** `rtk init -g --opencode --auto-patch`, OpenCode plugin'ine ek olarak `~/.claude/CLAUDE.md`,
  `~/.claude/RTK.md`, `~/.claude/settings.json` oluşturdu (öncesinde `~/.claude` yoktu).
- **Kök neden:** `--opencode` bayrağı "in addition to Claude Code" çalışır; Claude'u atlatan bayrak yok.
- **Çözüm:** Oluşturulan `~/.claude` kaldırıldı; OpenCode plugin'i (`plugins/rtk.ts`) korundu. Tekrar çalıştırılırsa
  önce `~/.claude` varlığı kontrol edilmeli.

## 2026-12-28 — Serena `--context opencode` çalışmıyor (Serena 2.1.0)

- **Hata imzası:** `serena/config/context_mode.py", line 259, in load` + process exit 1.
- **Doğrulama:** `serena context list` çıktısında `opencode` yok (agent, ide, codex, claude-code, ... var).
- **Çözüm:** `--context ide --project-from-cwd` kullanıldı; globalde disabled tutuluyor.

## 2026-12-28 — `bd init --agents-profile minimal` AGENTS.md üretmedi

- **Gözlem:** Geçici dizinde `bd init --prefix test --stealth --skip-hooks --agents-profile minimal` sonrası
  AGENTS.md oluşmadı (0 satır); `bd setup opencode --check` "AGENTS.md not found" dedi.
- **Sonuç:** `bd setup opencode` resmi full bölümü ekliyor (AGENTS.md 151 -> 281 satır). Şişkinlik bilinen ödün;
  yeni kurallar ayrı global instruction dosyasında tutuluyor.

## 2026-12-28 — `codebase-memory-mcp` CLI'ya JSON argümanı PowerShell'den geçirme

- **Gözlem:** PowerShell 5.1'de `cli index_status "{\"project\":\"...\"}"` çağrısı `missing required argument: project`
  verdi (iç tırnaklar native exe'ye bozuk gitti).
- **Çözüm:** MCP araçları Code Mode (`execute` -> `tools["codebase-memory"]`) üzerinden çağrıldı; sorunsuz çalıştı.

## 2026-12-28 — `tool-repair` tek elemanlı string dizisini scalar'a çeviriyor (gözlem, düzeltilmedi)

- **Gözlem:** `tools["codebase-memory"].get_architecture({ aspects: ["overview"] })` çağrısında tool-repair
  `unwrap:aspects [string] -> string` yapıp şemayı bozdu; araç `Expected array` hatası verdi.
- **Etki:** Yalnızca tek elemanlı dizi argümanlarında görüldü; kapsam dışı olduğu için düzeltilmedi.

## 2026-12-28 — RTK OpenCode hook `ls` -> `rtk ls` Windows'ta çalışmıyor (gözlem)

- **Hata imzası:** `rtk: Failed to resolve 'ls' via PATH, falling back to direct exec: Binary 'ls' not found on PATH`
  ve `rtk: Failed to run ls: Failed to spawn process: program not found`.
- **Kök neden:** `rtk hook opencode "ls"` rewrite döndürüyor; Windows'ta `ls` PowerShell alias'ıdır, `ls.exe` yoktur.
- **Not:** Hook'un kendisi çalışıyor (fresh standalone oturumda rewrite denendi). `git status` gibi allowlist'li
  komutlarda RTK izin sonucunu değiştirmemek için `{}` döndürüyor (tasarım gereği). `rtk gain` ve
  `rtk bypass <cmd>` manuel çalışıyor; bu davranış için RTK ayarı değiştirilmedi.
