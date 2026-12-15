---
name: mindloom-roadmap
description: MindLoom (ZihinOS) deposunda her türlü geliştirme, planlama veya devir işinde kullanılır — sıradaki dilimi seçmek, faz sırasına sadık kalmak, doğrulama kapılarını uygulamak ve katman durum haritasını güncellemek için. MindLoom, ZihinOS, fikir yakalama, roadmap, dilim, slice, handoff anahtar kelimelerinde yüklenmelidir.
---

# MindLoom Roadmap — Oturum Protokolü

Bu skill, MindLoom'un **tek doğruluk kaynağı yol haritasına** sadık geliştirmeyi garanti eder.

## 1. Doğruluk kaynağı zinciri (bu sırayla oku)

1. **Master yol haritası:** `docs/10-master-yol-haritasi.md`
2. `AGENTS.md` — değiştirilemez mimari/güvenlik çerçevesi.
3. `PROJECT_STATE.md` — canlı devir: aktif milestone, branch, PR, doğrulama tablosu.
4. `HANDOFF.md` + `scripts/handoff-open.ps1` / `handoff-close.ps1` — açılış/kapanış prosedürü.

Çelişki görürsen (örn. harita FAZ 1 diyor, state başka söylüyor): **kodu yazmadan önce kullanıcıya rapor et**, hizala, sonra devam et.

## 2. Oturum açılışı

```powershell
git status --short --branch
git fetch --tags origin
git switch main
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1   # cihaz varsa -Device
```

- `main` CI `PASSED` değilse yeni dilim **başlanmaz**.
- Kirli çalışma ağacında sahibi bilinmeyen değişikliğe dokunma; raporla.

## 3. Dilim seçimi kuralı

1. Master haritada **aktif FAZ'ın ilk işaretsiz maddesi** seçilir.
2. 2026-12-15 itibarıyla aktif dilim: **FAZ 3e — Projeye dönüştürücü (FR-AI-05): MVP çıkarıcı, ilk 7 günlük doğrulama görevleri/kilometre taşları/bütçe kalemleri, `ai_analyses` (`action_plan_mvp`) ve `project_tasks` aktarımı**. FAZ 1, FAZ 2, FAZ 3a, FAZ 3b, FAZ 3c ve FAZ 3d tamamlandı.
3. Sıradaki FAZ maddesiyle eşleşmeyen bir iş istenirse: master haritanın **"Kapsam Kayması Mekanizması"** bölümüne (a) gerekçe, (b) ertelenen maddenin yeni FAZ'i yazılır — **yazılmadan PR merge edilmez**.
4. Kapsam büyüyorsa kır → mini dilim. Her dilim kısa ömürlü feature branch'te.

## 4. Dilim yaşam döngüsü (değişmez kapılar)

1. Uygulama: TypeScript `any` yok; i18n `tr`+`en` çift dil; DB değişikliğinde migration + RLS disiplini (UUIDv7 PK, her tabloda RLS, `(select auth.uid())` subquery, `USING`+`WITH CHECK`, FK indeksleri) + **pgTAP**.
2. Doğrulama — hepsi **PASSED** ya da açıkça **NOT_RUN** (asla varsayılan PASSED yazma):
   - `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build`
   - `node scripts/verify_sql_policy.mjs` (SQL/RLS değişince zorunlu)
   - Docker varsa `pnpm supabase:reset` + `pnpm supabase:test` + smoke
   - `npx markdownlint-cli` (docs değişince)
3. Kapanış:
   - `PROJECT_STATE.md` + master haritadaki FR matrisi / katman haritası / zaman çizelgesi / FAZ işaretlerini güncelle.
   - `verify-handoff.ps1` hatasız geçmeli; `git status --porcelain` boş olmalı.
   - PR aç → **CI tamamen yeşil olmadan merge yok** → squash merge → branch sil → `main` çek → gerekirse `handoff/...` tag.
   - Oturum biterse `handoff-close.ps1` (Supabase/Metro/web kapatılır).

## 5. Yasaklar (özet — tam liste `AGENTS.md`)

- `main`'e doğrudan push; force push; `git reset --hard`; `git clean -fd`; onaysız `branch -D`.
- Secret / service key / not içeriği → Git veya devir dosyalarına yazmak.
- Uydurma ilerleme yüzdesi veya doğrulanmamış `PASSED`.
- Production DB'yi herhangi bir geliştirme/test adımında kullanmak.

## 6. Aktif dilim kabul kriterleri (FAZ 3e hazırlığı)

- FAZ 3a Sokratik koç (tamamlandı, PR #133): `ai_sessions`, `socratic_qa` timeline, onaylı doküman sürümü, `socratic_coach` maliyet satırı.
- FAZ 3b AI sentez (tamamlandı, PR #135): diff önizleme + onay, `ai_synthesis` sürümü, `change_summary`, `document_synthesis` maliyet satırı.
- FAZ 3c pazar araştırmacısı (tamamlandı, PR #140): Tavily/Google Places araçları + stub modu, kaynak URL doğrulamalı rapor, `location_market_research` defteri.
- FAZ 3d danışma kurulu/SWOT/Lean Canvas (tamamlandı, PR #142): 4 persona, SWOT, 9 kutulu Lean Canvas, 3 risk/pivot, `advisory_board_swot` defteri, pivotun senaryo dalına dönüşmesi.
- FAZ 3e projeye dönüştürücü: kullanıcı tetiklemeli MVP çıkarıcı; ilk 7 günlük doğrulama görevleri, kilometre taşları ve bütçe kalemleri; `assertAiAllowed` + `ai_analyses` (`action_plan_mvp`), onay sonrası `project_tasks` atomik aktarımı, Zod şemalı çıktı, TR/EN UI.
- Cihaz e2e kaydı `PROJECT_STATE.md`'e işlenir (cihaz yoksa `NOT_RUN`).

## 7. Dilim kapanışında bu skill'in güncellenmesi

Master haritada FAZ maddesi ✅ olduğunda:
- Bölüm 6 FR matrisi, Bölüm 3 katman haritası, Bölüm 5 zaman çizelgesi, Bölüm 7 FAZ işaretleri güncellenir.
- Bu SKILL.md'nin "Dilim seçimi kuralı" bölümündeki **aktif FAZ işareti** yenisiyle değiştirilir.
- Repo'ya taşındıysa değişiklikler PR üzerinden gider (diğer makine aynı kaynağı okur).
