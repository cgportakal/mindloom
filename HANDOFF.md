# HANDOFF — Makineler Arası Açma/Kapama Playbook’u

Bu dosya, MindLoom’u bir bilgisayarda **açan** ve diğer bilgisayara **devreden** ajanın
izleyeceği tek prosedürdür. Durum bilgisi burada tutulmaz.

> **Tek kural:** Canlı durum `PROJECT_STATE.md`, kalıcı kurallar `AGENTS.md`, prosedür bu dosyadır.
> Ajan önce `AGENTS.md` ve `PROJECT_STATE.md` dosyalarını okur; sonra bu playbook’u uygular.

---

## 0. Hızlı komutlar

```powershell
# Açılış (Supabase + env + testler)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1

# Açılış + fiziksel cihaz (adb reverse + Expo Go kontrolü)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1 -Device

# Kapanış (tüm kapılar + verify-handoff + Supabase stop)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-close.ps1
```

---

## 1. Ajan sözleşmesi

1. Önce `AGENTS.md`, `README.md` ve `PROJECT_STATE.md` dosyalarını oku.
2. `PROJECT_STATE.md` içindeki aktif milestone, branch, Issue/PR ve doğrulama tablosunu esas al.
3. Git geçmişi ile state dosyası çelişiyorsa **işe başlamadan** dur ve raporla.
4. `PROJECT_STATE.md` içine secret, kişisel not içeriği veya makineye özel mutlak yol yazma.
5. Force push, `git reset --hard`, `git clean -fd` ve `main`’e doğrudan push yasaktır.
6. Kapılar geçmeden PR merge etme; doğrulanmayan kontrolü `NOT_RUN` yaz.

---

## 2. AÇILIŞ (yeni oturum / yeni bilgisayar)

### 2.1 Otomatik açılış

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1
```

Betik sırasıyla:

- Git, GitHub CLI oturumu, Node.js ve pnpm ön koşullarını kontrol eder.
- Çalışma ağacı kirliyse durur ve raporlar.
- `git fetch --tags origin` ve güvenliyse `git pull --ff-only` uygular.
- `pnpm install --frozen-lockfile` çalıştırır.
- Yerel Supabase’i başlatır; `apps/web/.env.local` ve `apps/mobile/.env.local`
  dosyalarını yerel publishable anahtarla otomatik oluşturur (varsa korur).
- `pnpm exec supabase test db` ve schema smoke kontrolünü çalıştırır.

Bayraklar:

| Bayrak | Etki |
|---|---|
| `-SkipSupabase` | Supabase başlatma ve pgTAP testlerini atlar. |
| `-SkipTests` | Supabase testlerini atlar. |
| `-ForceEnv` | Var olan `.env.local` dosyalarını yeniden yazar. |
| `-Device` | `adb` + cihaz yetkisi + `adb reverse` adımlarını da çalıştırır. |

### 2.2 Ajanın devamı

1. `PROJECT_STATE.md` özetini oku: milestone, branch, Issue/PR, sıradaki atomik adım.
2. Açık Issue/PR varsa GitHub’dan doğrula.
3. Yeni iş için kısa ömürlü feature branch aç; `main` üzerinde çalışma.
4. İşe başlamadan önce kısa bir durum özeti ver.
5. **PKG-14 bekliyorsa:** `docs/14-aud-pkg-14-devir-notu.md` §2 kontrol listesini uygula; rapor bölümü repoya işlenmeden PKG-14 kodu yazma. Rapor yoksa sıradaki açık dilim AUD-PERF'tir.
6. **Skill/eklenti ortamı:** proje `.opencode/skills/` altında 25 kalite skill'i (`ds-*`, `codemap`, `verify-with-docs`, `glm-*`, `cross-platform-qa`, `evidence-first-verifier`, `memory-sync`, `repo-map-navigator`, `stack-maintenance-audit`) + `mindloom-roadmap` vardır; görev tipine göre `@glm-plan`, `@glm-analyze`, `@glm-debug`, `@glm-quality`, `@glm-token`, `@glm-report` kullanılır. Global eklentiler (`glm-assist`, `tool-repair`, `omni-resilience`) makineye özel `~/.config/opencode` kurulumudur ve repodan gelmez; ayrıntı `docs/15-glm-ortami-devir-notu.md`.

### 2.3 Cihaz açılışı

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-open.ps1 -Device
```

- Cihaz `unauthorized` ise telefonda **Allow USB debugging** onayı istenir.
- Cihaz yoksa betik `DEVICE_NOT_CONNECTED` ile durur; repo/Supabase açılışı etkilenmez.
- `adb reverse tcp:54321/54324/8081` kurulur.
- Metro ayrıca başlatılır:

```powershell
pnpm --filter @mindloom/mobile exec expo start --localhost --port 8081
```

---

## 3. KAPANIŞ (diğer bilgisayara devir)

### 3.1 Otomatik kapanış

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/handoff-close.ps1
```

Betik sırasıyla:

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
  `pnpm --filter @mindloom/mobile export:android`, `pnpm verify:sql`,
  Markdown lint ve `git diff --check` kapılarını çalıştırır.
- Çalışma ağacı temizse `scripts/verify-handoff.ps1` çalıştırır.
- Supabase’i `--no-backup` ile durdurur (`-KeepSupabase` ile açık bırakılabilir).
- Kapanış checklist’ini yazdırır.

Bayraklar:

| Bayrak | Etki |
|---|---|
| `-SkipTests` | Ağır test/build kapılarını atlar; yalnızca hızlı kontroller. |
| `-SkipMarkdown` | Markdown lint’i atlar. |
| `-KeepSupabase` | Supabase’i durdurmaz. |

### 3.2 Ajanın kapanış sırası

1. Tüm diff’i gözden geçir (`git status`, `git diff`, `git diff --cached`).
2. `PROJECT_STATE.md` güncelle:
   - durum, milestone, branch, Issue/PR,
   - tamamlanan işler,
   - doğrulama tablosu (`PASSED` / `NOT_RUN`),
   - sıradaki en fazla 3 atomik adım,
   - blokajlar ve yeni makine gereksinimleri.
3. Mantıklı atomik commit’lere böl ve feature branch’i push et.
4. `scripts/verify-handoff.ps1` hatasız geçmeden devri kapatma.
5. PR aç; CI 6/6 yeşil olmadan merge etme.
6. Merge sonrası feature branch’i sil ve `main`’i çek.
7. Gerekliyse devir etiketi oluştur (`handoff/...`) ve push et.
8. `git status --porcelain` boş değilse devir hazır değildir.

### 3.3 Kapama sonrası

- Supabase, Metro ve web dev sunucuları kapalı olmalı.
- Cihaz bağlantısı kesilebilir; kabul testi sonuçları state dosyasına işlenmiş olmalı.
- Yeni bilgisayar yalnızca GitHub’dan devam eder; dosya kopyalanmaz.

---

## 4. Karar matrisi

| Durum | Ajan ne yapar? |
|---|---|
| Çalışma ağacı kirli | Açılış betiği durur. Değişiklikleri incele; sahibi bilinmeyeni silme. |
| `main` ile `origin/main` ayrık | `pull --ff-only` denemesi başarısızsa zorlamaz; kullanıcıya raporlar. |
| `.env.local` eksik | Açılış betiği yerel Supabase anahtarlarıyla oluşturur; `-ForceEnv` ile yeniler. |
| Docker kapalı | Supabase adımları atlanır veya hata verir; CI sonuçları kullanılır. |
| CI kırmızı | Merge yok. `gh pr checks` ile işi bul, düzelt, yeniden çalıştır. |
| `verify-handoff` başarısız | Devir hazır değil; state/commit/push eksiklerini gider. |
| Cihaz yok / yetkisiz | `-Device` adımı durur; repo işine devam edilir, cihaz testi `NOT_RUN`. |
| S21 / Android 15 | Gemini AppFunctions (Android 16+) kapsam dışı; M05 blokeli. |
| iPhone yok | Siri kabul testi `BLOCKED_DEVICE_REQUIRED`. |

---

## 5. Dosya haritası

| Dosya | Rol |
|---|---|
| `AGENTS.md` | Bağlayıcı mimari ve güvenlik kuralları. |
| `PROJECT_STATE.md` | Canlı durum ve devir kaydı. |
| `HANDOFF.md` | Bu playbook. |
| `docs/09-yeni-bilgisayar-devir-rehberi.md` | İnsan odaklı kurulum ve sorun giderme rehberi. |
| `docs/15-glm-ortami-devir-notu.md` | Skill/eklenti ortamı devir notu (repo dışı global kurulum + proje senkronu). |
| `scripts/handoff-open.ps1` | Açılış otomasyonu. |
| `scripts/handoff-close.ps1` | Kapanış otomasyonu. |
| `scripts/session-start.ps1` | Durum ve branch özeti. |
| `scripts/verify-handoff.ps1` | Devir kapısı. |

---

## 6. Yasaklar

- `main` dalına doğrudan push.
- Force push, `git reset --hard`, `git clean -fd`, `git branch -D` (kullanıcı onayı olmadan).
- Secret, service role anahtarı, kişisel not içeriği veya makineye özel mutlak yolu Git’e eklemek.
- CI yeşil olmadan merge etmek.
- Doppler/`.env.local` dosyalarını commit etmek.
