# 14 — AUD-PKG-14 Devir Kaydı ve Kalite Skill'leri

> **Durum:** `BLOCKED_OTHER_MACHINE` — 2026-12-28. Bu bilgisayarda `DERIN_DENETIM_RAPORU_BIRLESIK.md` bulunamadı; PKG-14 bulguları ve kabul kriterleri diğer bilgisayardaki raporda. Rapor bölümü repoya işlenmeden tahminle kod yazılmaz.

## 1. Neden burada duruyor?

- Kullanıcı 2026-12-28'de kalite skill'lerini proje düzeyinde aktifleştirmeyi ve **AUD-PKG-14** ile devam etmeyi istedi.
- `DERIN_DENETIM_RAPORU_BIRLESIK.md` repoda ve bu makinede yok; PKG-14'ün bulgu kimlikleri, etkilenen dosyalar ve kabul kriterleri bilinmiyor.
- Yol haritası sırasına göre sıradaki dilim **AUD-PERF**. PKG-14'e geçiş `docs/10` §6'da kapsam kayması olarak kaydedildi; PKG-14 raporu gelene kadar açık kalan ilk kod dilimi AUD-PERF'tir.

## 2. Diğer bilgisayarda ilk kontrol (sırayla)

- Depoyu aç ve güncelle:

```powershell
git fetch --tags --prune origin
git switch main
git pull --ff-only
git status --short --branch
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1
```

- `DERIN_DENETIM_RAPORU_BIRLESIK.md` dosyasını (veya denetim xlsx'ini) aç; **PKG-14** satırını/bölümünü bul.
- PKG-14 bilgilerini bu dosyanın §3 tablosuna veya `docs/10` §8'e yaz. Secret, kişisel not içeriği ve makineye özel mutlak yol yazma.
- Rapor bölümü repoya kalıcı olarak işlendikten sonra `docs/10` §6/§8'i güncelle, `fix/aud-pkg-14-...` branch'ini aç ve uygulamaya geç.
- Rapor bulunamazsa veya PKG-14 tanımı eksikse **kod yazma**; kullanıcıdan rapor bölümünü iste. Bu durumda sıradaki açık dilim **AUD-PERF** (`fix/aud-perf-remediation`, kaynak `docs/13-nfr-olcum-raporu.md`) uygulanır.

## 3. PKG-14 bulguları (diğer bilgisayarda doldurulacak)

| Bulgu ID | Önem | Dosya/rota | Beklenen düzeltme | Kabul kriteri |
| :--- | :--- | :--- | :--- | :--- |
| _(doldurulacak)_ | | | | |

## 4. Kalite skill'leri (proje düzeyi)

2026-12-28'de global OpenCode skill klasöründen ve GLM kalite paketinden `.opencode/skills/` altına eklendi; OpenCode proje skill'lerini otomatik keşfeder:

- DeepSeek/OpenCode: `ds-mode`, `ds-principles`, `ds-plan-loop`, `ds-verify-loop`, `ds-tdd`, `ds-review-loop`, `ds-blast-radius`, `ds-v41-guardrails`, `ds-token-economy`, `ds-ledger`
- Yardımcı: `codemap`, `verify-with-docs`, `ds-design-audit`, `ds-unslop`
- GLM kalite paketi: `glm-analyze`, `glm-debug`, `glm-plan`, `glm-quality`, `glm-report`, `glm-token`
- QA/hafıza/altyapı: `cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`
- Mevcut `mindloom-roadmap` skill'i korunur.

Toplam 25 yeni kalite skill'i + `mindloom-roadmap`.

Kullanım: kod yazmadan önce `ds-mode` + `ds-plan-loop`; doğrulamada `ds-verify-loop`; hata düzeltmede `ds-tdd`; riskli değişiklikte `ds-blast-radius`; PR öncesi `ds-review-loop` + `ds-design-audit` (UI değişimlerinde); bağlam yönetiminde `ds-token-economy` + `ds-ledger`.

Global OpenCode kurulumu (eklenti + compaction) ve proje senkronu ayrıntısı `docs/15-glm-ortami-devir-notu.md` dosyasındadır.
