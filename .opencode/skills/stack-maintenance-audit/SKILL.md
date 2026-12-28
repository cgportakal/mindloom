---
name: stack-maintenance-audit
description: "OpenCode altyapısının (eklenti, MCP, skill, CLI) güvenli güncelleme ve sağlık denetimi: önce salt okunur --check, sürüm notu/diff inceleme, ~/.config/opencode yedeği, --apply onayı, smoke test ve geri alma (rollback) prosedürü."
---

# Stack Maintenance Audit

Gözetimsiz otomatik güncelleme yapma. Varsayılan davranış her zaman salt okunur denetimdir.

## 1. Salt okunur denetim (varsayılan)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .opencode/scripts/maintain-stack.ps1 -Check
```

Raporlananlar: `opencode --version`, `opencode plugin check`, `opencode mcp list`, `rtk --version` ve `rtk gain`,
`ast-grep --version`, `codebase-memory-mcp` sürüm/sağlık, `bd setup opencode --check`, superpowers uzak commit farkı,
`docs/ai/STATE.md` güncelliği ve `AGENTS.md` satır sayısı (>150 uyarı).

## 2. Güncelleme öncesi inceleme

- `opencode plugin check` çıktısındaki her paket için sürüm notlarını ve diff'i oku.
- Pinli paketler (`superpowers#v7.1.0`, `opencode-beads@0.9.0`) `plugin update` ile kendiliğinden değişmez; pin değişikliği bilinçli yap.
- Unpinned/ranged paketler OpenCode tarafından başlangıçta ve 24 saatte bir kontrol edilir; yeni sürüm yüklenemezse önceki sürüm korunur.
- Bir MCP/skill güncellemesi yeni araç şeması veya izin istiyorsa kullanıcıdan onay al.

## 3. Uygulama (yalnızca açık onayla)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .opencode/scripts/maintain-stack.ps1 -Apply
```

`-Apply` önce `~/.config/opencode` dizininin zaman damgalı yedeğini alır, sonra güncellemeleri dener ve smoke testleri koşar.

## 4. Smoke testler

- `opencode plugin list` beklenen kimlikleri gösteriyor mu?
- `opencode mcp list` beklenen sunucuları `connected`/`disabled` gösteriyor mu?
- `node --test ~/.config/opencode/plugins/anti-loop-v2/test.mjs` geçiyor mu?
- `rtk gain` paneli açılıyor mu? `ast-grep --version` ve `codebase-memory-mcp --version` dönüyor mu?
- `bd setup opencode --check` geçiyor mu?

## 5. Geri alma (rollback)

Bir smoke test düşerse `-Apply` çıktısında yazan yedek yolu ile geri dön:

```powershell
Copy-Item "<backup>\*" "$env:USERPROFILE\.config\opencode\" -Recurse -Force
opencode service restart
```

Gerekirse `uv tool install serena-agent@<önceki>` / `winget install --id rtk-ai.rtk --version <önceki>` gibi önceki sürüme sabitlenir.
