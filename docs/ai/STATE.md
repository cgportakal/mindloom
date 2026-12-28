# AI Project State

Last updated: 2026-12-29

## Aktif hedef

GLM-5.3-Flash (plan/inceleme) + DeepSeek V4.1 Flash-1214 (build) için kanıta dayalı, düşük token'lı,
döngü önleyen ve kalıcı hafızalı OpenCode mühendislik altyapısını bu makinede kurmak ve doğrulamak.

## Tamamlananlar (kanıtlı)

- **Ortam:** Windows 11 (`10.0.26300`), PowerShell 5.1; OpenCode `v2.5.1` (V2); Node `v26.13.0`,
  npm `11.20.0`, pnpm `12.26.0`, winget `1.30.320`, Python `3.14.2` (Serena için uv `3.13` kullandı).
- **Model kimlikleri (`opencode models`):** `opencode-go/glm-5.3-flash` (GLM-5.3-Flash) ve
  `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash-1214). `opencode debug agents` doğruladı:
  `plan` -> `glm-5.3-flash` (steps 20), `build` -> `deepseek-v4.1-flash` (steps 100),
  `reviewer` -> `glm-5.3-flash` (steps 12, subagent).
- **Kurulan CLI/araçlar:** `codebase-memory-mcp 0.13.0` (`%LOCALAPPDATA%\Programs\codebase-memory-mcp`,
  `auto_index=true`, `auto_index_limit=50000`), `ast-grep 0.51.4` (`@ast-grep/cli`), `uv 0.14.0`,
  `rtk 1.4.0` (winget `rtk-ai.rtk`), `bd 1.4.2` (`@beads/bd`), `serena-agent 2.1.0`
  (`uv tool install --python 3.13 serena-agent`).
- **MCP (`opencode mcp list`):** `ast-grep`, `browse`, `codebase-memory`, `context7`, `supabase` =
  **connected**; `dart`, `mobile`, `playwright`, `serena` = **disabled**. `ast-grep` MCP `uvx` mutlak
  yol (`%USERPROFILE%\.local\bin\uvx.exe`) ile çalışıyor; `serena` 2.1.0'da `opencode` context'i
  olmadığı için `--context ide --project-from-cwd` ile kayıtlı.
- **Eklentiler (`opencode plugin list`):** `superpowers` (`522986d`, pin `#v7.1.0`, upstream tag peel
  `522986d`), `rtk` (local `plugins/rtk.ts`), `anti-loop-v2` (local `plugins/anti-loop-v2`),
  `opencode-beads 0.9.0`, `cc-safety-net 2.12.7`, `opencode-github-sync 4.1.1`.
  - `opencode-anti-loop@0.2.2` V1 API nedeniyle V2'de yüklenmiyor; yerine `anti-loop-v2` yazıldı ve
    `node --test` ile **13/13** test geçti. Canlı smoke (`opencode run --standalone --auto --model
    opencode-go/glm-5.3-flash`): `echo anti-loop-probe` 3 kez başarılı, 4. çağrı
    `anti-loop: "echo anti-loop-probe" already ran 3 time(s) without a file change (limit 4)...` ile engellendi.
  - DCP (`@tarquinen/opencode-dcp@latest`) global config'ten **kaldırıldı** (prompt-cache kararı).
- **RTK:** `rtk --version` -> `rtk 1.4.0`; `rtk gain` paneli çalışıyor ("No tracking data yet");
  `rtk init -g --opencode --no-patch` OpenCode plugin'ini kurdu, `rtk init --show` OpenCode satırı `[ok]`.
  `~/.local/bin` içine `rtk.exe`, `uv.exe`, `uvx.exe` kopyalandı ve kullanıcı PATH'ine eklendi.
- **Superpowers skill'leri yüklendi:** `brainstorming`, `writing-plans`, `systematic-debugging`,
  `verification-before-completion`, `using-git-worktrees`, `using-superpowers`, `executing-plans`,
  `dispatching-parallel-agents`, `test-driven-development`, `requesting-code-review`,
  `receiving-code-review`, `finishing-a-development-branch`, `writing-skills`,
  `subagent-driven-development`, `diagnosing-superpowers`.
- **Özel skill'ler:** `evidence-first-verifier`, `repo-map-navigator`, `cross-platform-qa`,
  `memory-sync`, `stack-maintenance-audit` (`.opencode/skills/*/SKILL.md`).
- **Kod grafiği:** Bu repo endeksi `ready` (6021 node, 14871 edge, `indexed_at=2026-12-28T21:30:03Z`);
  `search_graph(name_pattern="verify_sql")` 2 sonuç döndürdü. `ast-grep` MCP `find_code`
  (`export default`, typescript, text) 1 eşleşme döndürdü. `context7` MCP bağlı.
- **Global kurallar:** `~/.config/opencode/instructions/harness-rules.md` yazıldı ve global config
  `instructions` listesine eklendi; oturuma yüklendi.
- **Ajan/izin config'i:** `opencode.jsonc` içinde `plan`, `build`, `reviewer`, `security-reviewer` ve
  güvenlik izinleri (`.env` deny, `*.pem`/`*.key`/`*secrets*` ask, yıkıcı komut ask/deny,
  `skill *@sha256:*` ask) tanımlı. `opencode debug agents` ile doğrulandı.
- **Beads:** `bd init --prefix mindloom --stealth --non-interactive --quiet` (`prefix: mindloom`,
  DB `.beads/embeddeddolt`, `.git/info/exclude` ile git dışında). `bd setup opencode` AGENTS.md'ye
  resmi bloğu ekledi (151 -> 281 satır); `bd setup opencode --check` -> `✓ OpenCode integration installed`.
- **Hafıza şablonları:** `docs/ai/AGENTS.template.md`, `docs/ai/STATE.md`, `docs/ai/DECISIONS.md`,
  `docs/ai/FAILED_ATTEMPTS.md`, `docs/ai/mcp-profiles/*` (playwright, mobile, flutter, desktop, serena).
  `.git/info/exclude` içinden `docs/ai` satırları kaldırıldı; `.serena/` eklendi.
- **Bakım scripti:** `.opencode/scripts/maintain-stack.ps1 -Check` -> **12 PASS, 1 WARN, 0 FAIL**
  (WARN: `AGENTS.md` 281 satır > 150). `-Apply` onay isteminde `NO` ile abort testi: `exit=1`,
  `configUnchanged=True`, mesaj `Aborted (no changes).` — gerçek güncelleme kullanıcı onayı ister (UNVERIFIED).
  Windows Task Scheduler görevi **`OpenCode Stack Check (Weekly)`** kayıtlı (haftalık Pazartesi 09:00,
  yalnız `-Check`); manuel tetikleme sonucu `LastTaskResult: 0`, log `~/.config/opencode/stack-check.log`.
- **MCP kullanım kanıtı:** `codebase-memory` `index_status` -> `ready` (6021 node, 14871 edge);
  `ast-grep` `find_code` -> 1 eşleşme (`apps/web/next.config.ts`); `context7` `resolve-library-id`
  (Next.js) -> `/vercel/next.js` sonucu döndü.

## Doğrulama (bu oturum)

- `node --test ~/.config/opencode/plugins/anti-loop-v2/test.mjs`: 13 pass / 0 fail.
- `opencode mcp list`: `ast-grep`, `browse`, `codebase-memory`, `context7`, `supabase` connected;
  `dart`, `mobile`, `playwright`, `serena` disabled.
- `opencode plugin list`: 6 eklenti yüklü (2 local: `anti-loop-v2`, `rtk`).
- `opencode plugin check`: 4 paket (current); hata yok.
- `opencode debug agents`: plan/build/reviewer model ve steps değerleri doğru.
- `rtk gain`: panel açılıyor (2 komut, 21/21 token, 0 tasarruf — başlangıç verisi).
- `bd setup opencode --check`: current; `bd stats`: 0 issue (yeni stealth workspace).
- Canlı anti-loop smoke: `opencode run --standalone --auto --model opencode-go/glm-5.3-flash` ->
  4. `echo anti-loop-probe` çağrısı `anti-loop-v2` tarafından engellendi (çıktı yukarıda).
- Task Scheduler `OpenCode Stack Check (Weekly)` çalıştırıldı: `LastTaskResult: 0`; log son satırı
  `Summary: 12 PASS, 1 WARN, 0 FAIL`.
- `markdownlint-cli`: `docs/ai/**/*.md` + `AGENTS.md` exit 0; `git diff --check` exit 0.
- `git status`: feature branch üzerinde commit'li (`1df11b7` + bu doğrulama commit'i); PR **#266**
  açıldı (`https://github.com/cgportakal/mindloom/pull/266`), mergeable; CI kuyruğa alındı.

## Yarım kalan / doğrulanacak

- OpenCode Desktop/CLI oturumunun yeniden başlatılması (yeni MCP/plugin/PATH/instructions tam etki).
- `maintain-stack.ps1 -Apply` mutasyon yolu kullanıcı onayı gerektirdiği için çalıştırılmadı (UNVERIFIED).
- Repo genelinde `pnpm typecheck/lint/test/build` bu altyapı işi için çalıştırılmadı (yalnızca config/docs).

## Bilinen kırıklar / açık konular

- `AGENTS.md` 281 satır (151 satır proje anayasası + 130 satır resmi Beads bloğu); bakım scripti
  >150 satır uyarısı verir. Harness kuralları şişkinliği önlemek için global instruction dosyasında.
- `serena` 2.1.0 `opencode` context'i sunmuyor; globalde `--context ide` ile disabled.
- `rtk init -g --opencode` ek olarak `~/.claude/CLAUDE.md` ve `~/.claude/RTK.md` oluşturdu; bu iki dosya
  kaldırıldı (mevcut `~/.claude/skills/` dokunulmadı). OpenCode plugin'i `plugins/rtk.ts` korunuyor.
- `tool-repair`, `glm-assist`, `omni-resilience`, `notify` gibi diğer makinedeki özel eklentiler bu
  makinede kurulu değil; bu görevin kapsamı dışında bırakıldı.
- `caveman-compress` otomatik kurulmadı (isteğe bağlı manuel araç).
- `supabase` MCP bağlı görünüyor; kullanıcı hesabına bağlı işlemler ayrıca `/mcps` oturumu gerektirebilir.

## Sıradaki ilk 3 adım

1. OpenCode'u yeniden başlat ve 3 smoke-test sorusunu sor (grafik, anti-loop, kanıt kapısı).
2. PR CI kontrollerini izle ve gerekirse düzelt; merge sonrası geçici branch'i temizle.
3. Haftalık `~/.config/opencode/stack-check.log` raporunu incele; `-Apply` gerekiyorsa yedek/geri alma ile uygula.
