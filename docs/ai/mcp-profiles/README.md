# On-Demand MCP Profiles

Ağır MCP sunucuları global `~/.config/opencode/opencode.json` içinde `"disabled": true` durumdadır.
Bir projede gerektiğinde ilgili şablonu proje kökündeki `opencode.jsonc` veya `.opencode/opencode.jsonc`
dosyasına ekleyip `"disabled": true` satırını kaldırın (ya da `false` yapın).

Proje config'i aynı isimli sunucu nesnesini tamamen değiştirir; gerekli tüm alanları kopyaladığınızdan emin olun.

| Profil | Ne zaman | Şablon |
| --- | --- | --- |
| Web | Typecheck/lint/test sonrası gerçek tarayıcı doğrulaması | `playwright.jsonc` |
| Mobil | Android/iOS emülatör/cihaz smoke testi | `mobile.jsonc` |
| Flutter/Dart | Flutter SDK tespit edilirse | `flutter.jsonc` |
| Masaüstü | Electron/Tauri/Qt/Rust/C# (genellikle MCP'siz) | `desktop.jsonc` |
| Serena / LSP | Büyük tipli TS/Kotlin/Swift/Dart/Rust/Python/C# repolarında sembolik gezinme | `serena.jsonc` |

## Kontroller

- Node 20+ gerekli: bu makinede `node v26.13.0` doğrulandı (Playwright/Mobile MCP `engines.node >= 20`).
- Android: `adb` ve emülatör PATH'te olmalı (Android SDK `platform-tools` + `emulator`).
- iOS/Xcode bu Windows makinede yok; iOS kabul testi `BLOCKED_DEVICE_REQUIRED` olarak raporlanır.
- `@mobilenext/mobile-mcp@latest` kullanın (eski `maestro-mcp` kullanmayın).
- Windows'ta `npx` spawn edilemezse Node tam yolu (`node.exe` + `npx-cli.js`) ile çalıştırın.
- Serena 2.1.0 `opencode` context'i sunmaz; `--context ide --project-from-cwd` kullanın.
- Şema token maliyeti için yalnızca o görevde gereken sunucuyu açın; iş bitince tekrar `disabled: true` yapın.
