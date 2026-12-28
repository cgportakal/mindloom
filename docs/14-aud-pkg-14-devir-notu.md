# 14 — AUD-PKG-14 Devir Kaydı ve Kalite Skill'leri

> **Durum:** ✅ TAMAMLANDI — 2026-12-29. AUD-PKG-14 (ARC-2 + ARC-3 + ARC-4 + ARC-6 + ARC-7) bu makinedeki denetim raporundan çıkarılarak uygulandı; PR #264, kod commit `746c5a2`, merge `3a9ecb7`; 725 Vitest (web 420, mobile 149, shared 33, ai 114, db 5, ui 4) + 69 node:test, `lint`/`typecheck`/`test`/`build` ve `verify:sql`/`verify:production 13/13` PASSED.

## 1. Kapsam ve sonuç

- `DERIN_DENETIM_RAPORU_BIRLESIK.md` PKG-14 bulguları bu makinede mevcuttu; önceki `BLOCKED_OTHER_MACHINE` kaydı kaldırıldı.
- Supabase MCP `generate_typescript_types` çıktısından 24 tablo, görünüm ve fonksiyon içeren `packages/db/src/database.types.ts` üretildi; web ve mobil Supabase istemcileri `SupabaseClient<Database>` ile tiplendi; cast envanteri 46'dan 41'e indirildi.
- Web/mobil ortak `formatMoney` ve `entryTypeLabel` yardımcıları `packages/shared` altına taşındı; `packages/ui-tokens` CSS değişken köprüsü eklendi ve `globals.css` kök token bloğu kaldırıldı.
- `packages/ai` içindeki `gateway.ts`, `prompts.ts` ve `providers/stub.ts` alan/ajan modüllerine ayrıldı; dışa açık export yüzeyi korundu; `google.ts` yorum mojibake temizlendi.

## 2. PKG-14 bulguları ve uygulama sonucu

| Bulgu ID | Önem | Dosya/rota | Uygulanan düzeltme | Kanıt |
| :--- | :--- | :--- | :--- | :--- |
| ARC-2 | YÜKSEK | `packages/db`, web/mobil Supabase istemcileri | `Database` tipleri (24 tablo, view, function, relationship), `SupabaseClient<Database>`, cast azaltma (46 → 41) | `pnpm typecheck` PASSED; 725 Vitest |
| ARC-3 | ORTA | `packages/shared`, web/mobil panel ve fikir ekranları | `formatMoney`, `entryTypeLabel`/`entryTypeLabelKey` ortak pakete taşındı; kopyalar kaldırıldı | shared format-labels 5 test; tüm testler PASSED |
| ARC-4 | ORTA | `packages/ui-tokens`, `apps/web/src/app/layout.tsx`, `globals.css` | `buildTokenCss()` köprüsü, `:root` token tablosu layout'a taşındı, globals kök blok kaldırıldı | ui-tokens css testi; build PASSED |
| ARC-6 | DÜŞÜK | `packages/ai/src/gateway.ts`, `prompts.ts`, `providers/stub.ts` | Ajan/sağlayıcı başına modül ayrımı + facade re-export; davranış değişmedi | AI 114 test PASSED |
| ARC-7 | DÜŞÜK | `packages/ai/src/providers/google.ts` | Latin-1 mojibake yorumlar UTF-8'e normalize edildi | AI testleri + build PASSED |

## 3. Kalite skill'leri (proje düzeyi)

2026-12-28'de global OpenCode skill klasöründen ve GLM kalite paketinden `.opencode/skills/` altına eklendi; OpenCode proje skill'lerini otomatik keşfeder:

- DeepSeek/OpenCode: `ds-mode`, `ds-principles`, `ds-plan-loop`, `ds-verify-loop`, `ds-tdd`, `ds-review-loop`, `ds-blast-radius`, `ds-v41-guardrails`, `ds-token-economy`, `ds-ledger`
- Yardımcı: `codemap`, `verify-with-docs`, `ds-design-audit`, `ds-unslop`
- GLM kalite paketi: `glm-analyze`, `glm-debug`, `glm-plan`, `glm-quality`, `glm-report`, `glm-token`
- QA/hafıza/altyapı: `cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`
- Mevcut `mindloom-roadmap` skill'i korunur.

Toplam 25 yeni kalite skill'i + `mindloom-roadmap`.

Kullanım: kod yazmadan önce `ds-mode` + `ds-plan-loop`; doğrulamada `ds-verify-loop`; hata düzeltmede `ds-tdd`; riskli değişiklikte `ds-blast-radius`; PR öncesi `ds-review-loop` + `ds-design-audit` (UI değişimlerinde); bağlam yönetiminde `ds-token-economy` + `ds-ledger`.

Global OpenCode kurulumu (eklenti + compaction) ve proje senkronu ayrıntısı `docs/15-glm-ortami-devir-notu.md` dosyasındadır.
