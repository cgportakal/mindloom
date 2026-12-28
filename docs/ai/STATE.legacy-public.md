# AI Project State

Last updated: 2026-12-28

## Aktif hedef

GLM-5.3-Flash (plan/inceleme) + DeepSeek V4.1 Flash-1214 (build) için kanıta dayalı, düşük token'lı,
döngü önleyen ve kalıcı hafızalı OpenCode mühendislik altyapısını bu makinede kurmak ve doğrulamak.

## Tamamlananlar (kanıtlı)

- **Ortam:** Windows 11 Pro x64, PowerShell 5.1; OpenCode `v2.6.7`; Node `v26.13.1`, git `2.56.1`, winget `v1.30.320`.
- **Model kimlikleri (`opencode models`):** `opencode-go/glm-5.3-flash` (GLM-5.3-Flash) ve
  `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash-1214). `opencode-go/glm-5.3` da mevcut.
- **Kurulan CLI/araçlar:** `codebase-memory-mcp 0.13.0` (auto_index=true, limit 50000),
  `ast-grep 0.51.4`, `ast-grep-server` (`sg-mcp v0.1.0` uv tool), `uv 0.14.0`, `rtk 1.4.0`,
  `serena-agent 2.1.0`.
- **MCP (`opencode mcp list`):** `browse`, `context7`, `codebase-memory`, `ast-grep` = connected;
  `serena`, `playwright`, `mobile`, `dart` = disabled; `supabase` = needs authentication (önceden vardı).
- **Eklentiler (`opencode plugin list`):** `superpowers` (`522986d`, pin `#v7.1.0`),
  `rtk` (local), `anti-loop-v2` (local), `tool-repair`, `glm-assist`, `omni-resilience`, `notify`;
  `opencode-beads 0.9.0` global olarak kurulu, proje Beads kurulumu yok.
  - `opencode-anti-loop@0.2.2` V1 API nedeniyle V2'de yüklenmiyor; yerine `anti-loop-v2` yazıldı ve
    `node --test` ile 8/8 test geçti.
- **RTK:** `rtk gain` paneli çalışıyor (1 komut, 168 -> 68 token, %59.5 tasarruf); `rtk hook opencode` çıktısı `{}`.
- **Superpowers skill'leri yüklendi:** `brainstorming`, `writing-plans`, `systematic-debugging`,
  `verification-before-completion`, `using-git-worktrees` (oturumda listelendi).
- **Özel skill'ler yüklendi:** `evidence-first-verifier`, `repo-map-navigator`, `cross-platform-qa`,
  `memory-sync`, `stack-maintenance-audit` (`.opencode/skills/*/SKILL.md`).
- **Kod grafiği:** Bu repo için endeks `ready` (5959 node, 14774 edge, `indexed_at=2026-12-28T08:29:50Z`);
  `search_graph("verify_sql")` 2 sonuç döndürdü (`scripts/verify_sql_policy.mjs`). `ast-grep` MCP `find_code`
  `eslint.config.mjs` içinde 1 eşleşme döndürdü; `context7` `resolve-library-id` Next.js sonucu döndürdü.
- **Ajan/izin config'i:** `opencode.jsonc` ve global `opencode.json` içinde `plan` (GLM-5.3-Flash, steps 20,
  edit deny + docs/ai ask), `build` (DeepSeek V4.1 Flash, steps 100), `reviewer` (GLM-5.3-Flash, subagent,
  salt okunur) ve güvenlik izinleri (`.env` deny, `*.pem`/`*.key`/`*secrets*` ask, yıkıcı komut ask/deny,
  `skill *@sha256:*` ask) tanımlı.
- **Global kurallar:** `~/.config/opencode/instructions/harness-rules.md` yazıldı ve `instructions` listesine eklendi.
- **Beads:** Deneme 2026-12-28'de kullanıcı kararıyla geri alındı; `AGENTS.md` Beads bloğu ve `.beads`
  klasörü kaldırıldı. Global `bd`/plugin kurulumu makineye özel; proje bunlara bağımlı değil.
- **Hafıza şablonları:** `docs/ai/AGENTS.template.md`, `docs/ai/STATE.md`, `docs/ai/DECISIONS.md`,
  `docs/ai/FAILED_ATTEMPTS.md`, `docs/ai/mcp-profiles/*`.
- **Bakım scripti:** `.opencode/scripts/maintain-stack.ps1 -Check` -> `12 PASS, 2 WARN, 0 FAIL`
  (WARN: `mcp-supabase` OAuth ve o ölçümdeki `AGENTS.md` 281 satır; Beads bloğu sonradan geri alındı).
  `-Apply` onay isteminde abort testi yapıldı (değişiklik yok).
- **Ajan doğrulaması:** `opencode api get /api/agent` çıktısı `build.model = opencode-go/deepseek-v4.1-flash`
  (`steps: 100`), `plan.model = opencode-go/glm-5.3-flash` (`steps: 20`, edit deny + docs/ai ask),
  `reviewer.model = opencode-go/glm-5.3-flash` (`steps: 12`, subagent, edit/shell deny + git allow) gösterdi.
- **Anti-loop gerçek smoke:** `opencode run --standalone --auto --model opencode-go/glm-5.3-flash` ile aynı
  `echo anti-loop-probe` komutu 3 kez çağrıldı; 3. çağrı
  `anti-loop: "echo anti-loop-probe" already ran 2 time(s) without a file change...` hatasıyla engellendi.
- **Lint/format:** Yeni tüm markdown dosyaları + `AGENTS.md` için `npx markdownlint-cli` exit 0;
  `git diff --check` exit 0; iki config JSON parse OK.
- **Sunucu PATH düzeltmesi:** OpenCode servisi winget kurulumundan önce açıldığı için `rtk.exe`
  `~/.local/bin` altına kopyalandı; bakım scripti `-Apply` sırasında bu kopyaları tazeler.

## Yarım kalan / doğrulanacak

- `maintain-stack.ps1 -Apply` mutasyon yolu kullanıcı onayı gerektirdiği için çalıştırılmadı (UNVERIFIED).
- Task Scheduler haftalık `-Check` kaydı kullanıcı onayı olmadan eklenmedi.
- Repo genelinde `pnpm typecheck/lint/test` bu altyapı işi için çalıştırılmadı (yalnızca config/docs değişti).
- `.serena/project.yml` yerel olarak üretildi; `.git/info/exclude` içine `.serena/` eklendi (commit dışı).

## Bilinen kırıklar / açık konular

- `AGENTS.md` Beads bloğu geri alındı (151 satır); yeni kurallar ayrı global instruction dosyasında.
- `supabase` MCP OAuth bekliyor (kullanıcı `/mcps` ile giriş yapmalı; bu görev kapsamı dışında).
- `tool-repair` tek elemanlı string dizilerini scalar'a çevirebiliyor (`aspects:["overview"]` denemesinde görüldü); düzeltilmedi.
- `serena` 2.1.0'da `opencode` context'i yok; `ide` context'i kullanılıyor ve globalde disabled.
- RTK OpenCode hook'u Windows'ta `ls` komutunu `rtk ls`'e çeviriyor; makinede `ls.exe` olmadığından
  `rtk: Failed to resolve 'ls' via PATH` hatası oluşuyor. `git status` gibi allowlist'li komutlar izin
  sonucunu değiştirmemek için bilinçli olarak yeniden yazılmıyor. `rtk gain` / manuel `rtk git status` çalışıyor.
- `rtk init -g --opencode` `~/.claude/` dosyaları oluşturdu; bu makinede önceden yoktu ve kaldırıldı.

## Sıradaki ilk 3 adım

1. Haftalık `-Check` görevi için Task Scheduler komutunu kullanıcı onayıyla kaydet (gözetimsiz `-Apply` yok).
2. Kullanıcı gerektiğinde `-Apply` çalıştırıp yedek/geri alma akışını gerçek bir güncellemede doğrula.
3. Ortam dosyaları (`opencode.jsonc`, `.opencode/scripts/maintain-stack.ps1`, 5 skill, `docs/ai/`) PR #261 ile kayda geçirildi (`1531df7`, `handoff/opencode-env`).
