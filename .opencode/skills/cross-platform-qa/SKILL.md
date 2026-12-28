---
name: cross-platform-qa
description: "Web, mobil ve masaüstü doğrulama protokolü: web'de typecheck+lint+test+Playwright MCP (desktop/mobil viewport, console ve ağ hataları); mobilde platform build+test+mobile-mcp/emülatör smoke (Expo/RN, Flutter/Dart, Kotlin/Swift); masaüstünde derleme+paketleme+native test + Electron/Tauri/Qt/Rust/C# süreç ve log kontrolü."
---

# Cross-Platform QA

Her platform için gerçek komut çalıştır; çalıştırılamayanı `NOT_RUN` / `BLOCKED_DEVICE_REQUIRED` olarak raporla.

## Web

1. `pnpm typecheck`, `pnpm lint`, `pnpm test` (varsa `pnpm build`) çalıştır.
2. Playwright MCP'yi proje bazında etkinleştir (`docs/ai/mcp-profiles/playwright.jsonc`).
3. Desktop viewport (örn. 1440x900) ve mobil viewport (örn. 390x844) için:
   - Sayfayı aç, kritik kullanıcı akışını çalıştır.
   - Console error ve failed network request'leri topla.
   - Ekran görüntüsü/çıktı kanıtını raporla.
4. Rapor: komut, exit code, viewport, tarayıcı, console/ağ hata listesi.

## Mobil

- Stack'i belirle: Expo/React Native, Flutter/Dart, native Kotlin, native Swift.
- Build/test: ilgili `pnpm`/`flutter test`/`gradlew`/`xcodebuild` komutunu çalıştır.
- Cihaz/emülatör: `@mobilenext/mobile-mcp@latest` (eski `maestro-mcp` kullanma) veya adb/emülatör smoke testi.
- Expo: Metro/Expo Go veya development build üzerinde açılış + kritik ekran smoke.
- Flutter: Flutter/Dart SDK varsa `dart mcp-server` profilini kullan; `flutter test` + emülatör smoke.
- iOS/Xcode yoksa `BLOCKED_DEVICE_REQUIRED` yaz.

## Masaüstü

- Electron: build + Playwright (veya Electron smoke) + main/renderer console & IPC hata logları.
- Tauri: `cargo test` + frontend test + `tauri build` (veya `cargo check`).
- Qt/.NET/Rust/C#: ilgili build + unit test + uygulama açılış/console/IPC log kontrolü.

## Rapor tablosu

| Platform | Kontrol | Komut/Araç | Exit/Sonuç | Kanıt | Durum |
| --- | --- | --- | --- | --- | --- |
| web | typecheck | pnpm typecheck | 0 | ... | VERIFIED |
| web | mobil viewport | Playwright MCP | ... | console 0 hata | VERIFIED |
| mobil | emülatör smoke | mobile-mcp/adb | - | emülatör kapalı | BLOCKED_DEVICE_REQUIRED |
