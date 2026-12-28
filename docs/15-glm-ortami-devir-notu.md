# 15 — GLM Skill/Eklenti Ortamı Devir Notu (2026-12-28)

> **Durum:** Bu not bir kod dilimi değildir. `docs/10` §6'daki sıradaki kod dilimi
> değişmez: **AUD-PKG-14** (rapor bulunursa) veya **AUD-PERF**. Bu not, 2026-12-28'de
> kullanıcı isteğiyle kurulan OpenCode skill/eklenti ortamını ve proje senkronunu
> kaydeder; repo dışı (makineye özel) kurulum ile repo içi (proje) senkronu ayrıştırır.

## 1. Repo dışı ortam (makineye özel; `~/.config/opencode`)

Bu kurulum Git'e girmez; yeni bilgisayarda opsiyoneldir ve tekrar kurulabilir:

- **Skill paketleri (40 skill):** `deepseek-stack` (29 `ds-*` skill) + 3 DeepSeek'e
  özel skill (`ds-token-economy`, `ds-effort-router`, `ds-v41-guardrails`) +
  yardımcılar (`codemap`, `verify-with-docs`) + 6 GLM skill (`glm-plan`,
  `glm-analyze`, `glm-debug`, `glm-quality`, `glm-token`, `glm-report`).
  Tüm açıklamalar Türkçe.
- **Eklentiler:**
  - `omni-resilience` — yalnız `superfree/deepseek-v4.1-flash-free` (310k) modeline
    özgü uzun oturum dayanıklılığı; diğer modelleri etkilemez.
  - `tool-repair` — bozuk araç çağrısı onarımı (okuma offset/limit varsayılanı,
    markdown-linkli yollar, string diziler, alias argüman adları, yanlış yol düzeltme).
  - `glm-assist` — yalnız GLM (`glm-*`) oturumlarında: statik `<glm_guidance>`
    sistem bölümü (rapor düzeni, araç çağrısı kuralları, keşif sınırı), boş/eksik
    zorunlu alan ve aynı girdiyle tekrarlanan çağrı uyarıları.
  - `notify` — oturum/izin/hata bildirimi (önceden kurulu).
- **Global config:** `superfree` provider (310k bağlam, `low/medium/high/max`
  varyant), `compaction` (`keep.tokens: 32000`, `buffer: 40000`,
  `background: false`), `instructions/long-session.md`.

## 2. Proje tarafı senkron (`.opencode/skills/`)

- 6 `glm-*` skill'i projeye eklendi; 14 mevcut proje kopyası (`codemap`, `ds-*`
  kümesi, `verify-with-docs`) Türkçe açıklamalı güncel sürümlerle yenilendi
  (`ds-token-economy/references` dahil).
- 5 ek proje skill'i eklendi: `cross-platform-qa`, `evidence-first-verifier`, `memory-sync`,
  `repo-map-navigator`, `stack-maintenance-audit`; toplam 25 kalite skill'i + `mindloom-roadmap`.
- `.opencode/scripts/maintain-stack.ps1`, `docs/ai/` proje hafızası ve `opencode.jsonc`
  güvenlik izinleri + `plan`/`build`/`reviewer` ajan tanımları ortam PR'ı ile kayda geçirildi.
- **Dokunulmayanlar / geri alınanlar:** `AGENTS.md` (Beads bloğu 2026-12-28'de geri alındı),
  `.beads` (kaldırıldı), `expo-sqlite`, `.omo/state.md`. `mindloom-roadmap` §8, `HANDOFF`,
  `PROJECT_STATE`, `docs/14` ve `opencode.jsonc` bu notla birlikte güncellendi.
- Proje `opencode.jsonc` kendi `compaction`/izin ayarlarını korur; global
  compaction ayarları proje oturumlarında geçersizdir.
- Global eklentiler proje oturumlarında otomatik geçerlidir; proje tarafında ek
  kurulum gerekmez.

## 3. Doğrulama

- `markdownlint` (`.markdownlint.json`, repo komut setiyle) — `PASSED`.
- `git diff --check` (boşluk hatası yok) — `PASSED`.
- Ağır kod kapıları (`pnpm lint/typecheck/test/build`, `verify:sql`,
  `export:android`) — `NOT_RUN` (yalnız doküman/skill değişikliği; CI'da
  doğrulanır). Commit/PR bu notu içeren doküman PR'ı ile yapılır; kod dilimi yok.

## 4. Diğer bilgisayarda ilk kontrol

- Repo `.opencode/skills/` altındaki skill'ler OpenCode tarafından otomatik
  keşfedilir; ek kurulum gerekmez.
- Global (repo dışı) kurulum istenirse `~/.config/opencode` altına aynı paketler
  kurulabilir; `docs/10` §6 günlüğü ve bu not referanstır. Global kurulum yokluğu
  devri engellemez.
- Global `omni-resilience` eklentisi ücretsiz DeepSeek Super Free modeline özgüdür;
  bu model OpenCode Go planında gerekmez.

## 5. Kullanım tablosu

| Görev | Skill |
|---|---|
| Her kodlama oturumu (disiplin) | `ds-mode` |
| Planlama (çok dosyalı iş) | `@glm-plan` veya `ds-plan-loop` |
| Kod/mimari analizi | `@glm-analyze` |
| Hata tespiti / kök neden | `@glm-debug` (döngüde `ds-unstick`) |
| Kod kalitesi incelemesi | `@glm-quality` (+ `ds-review-loop`) |
| Token/maliyet disiplini | `@glm-token` veya `ds-token-economy` |
| Anlaşılır rapor | `@glm-report` |
| Tanımsız repo | `codemap` |
| Hızlı değişen kütüphane/API | `verify-with-docs` |
| Web/mobil/masaüstü doğrulama | `cross-platform-qa` |
| Kanıt kapısı / doğrulanamayan işaretleme | `evidence-first-verifier` |
| Kalıcı hafıza güncelleme | `memory-sync` |
| Token tasarruflu keşif | `repo-map-navigator` |
| Altyapı sağlık denetimi | `stack-maintenance-audit` |

## 6. Kapsam notu

- Bu paket `docs/10` §4/§8'deki dilim önceliğini değiştirmez; kapsam kayması
  yoktur. Kullanımda `mindloom-roadmap` protokolü (P0→P3 sırası, kapılar) her
  zaman önceliklidir.
