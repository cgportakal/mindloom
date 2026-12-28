---
name: repo-map-navigator
description: "Token tasarruflu keşif protokolü: önce codebase-memory-mcp grafiği, sonra ast-grep (text) yapısal arama, gerekirse LSP/serena sembolü ve en son dar satır aralıklı read. Build/dist/node_modules/.dart_tool/Pods/target gibi üretilmiş dizinleri asla okumaz."
---

# Repo Map Navigator

Herhangi bir kod keşfinde bu sırayı uygula; grep/read döngüsüne girmeden önce grafiği sorgula.

## Keşif sırası

1. **Grafik (codebase-memory-mcp)**
   - `search_graph` ile sembol/dosya bul (`name_pattern`, `query`, `file_pattern`).
   - `trace_path` ile çağıran/çağrılan zincirini izle.
   - `get_code_snippet` ile yalnızca ilgili sembolün kaynağını al.
   - `detect_changes` ile `git diff` -> etkilenen sembolleri haritala.
   - `get_architecture` ile modül sınırlarını ve giriş noktalarını gör.
   - Endeks tazeliğini `index_status` ile kontrol et; eskiyse `index_repository` çağır.
2. **Yapısal AST (ast-grep)**
   - MCP: `find_code` / `find_code_by_rule` çağrılarında `output_format: "text"` kullan (JSON'dan ~%75 daha az token).
   - CLI: `ast-grep run --pattern '<desen>' --lang <dil> <klasör>`; çok geniş çıktıyı `Select-Object`/`head` ile sınırla.
   - Belirsiz desende önce `dump_syntax_tree` ile AST'yi doğrula.
3. **Sembol/LSP (serena)**
   - Yalnızca proje bazında etkinleştirilmişse (`docs/ai/mcp-profiles/`) kullan; büyük tipli repolarda tanıma/goto-definition için tercih et.
4. **Dar okuma**
   - `read` çağrısında her zaman belirli `offset` + `limit` kullan.
   - Bir dosyayı aynı oturumda ikinci kez baştan okuma.

## Okuma yasakları

Bu dizinleri arama/okumaya dahil etme: `node_modules`, `dist`, `build`, `coverage`, `.turbo`, `.expo`,
`.next`, `.dart_tool`, `.git`, `Pods`, `target`, `vendor`, üretilmiş lock/asset çıktıları.

## Çıktı kuralı

- Bulguları `dosya:satır` ve mümkünse `qualified_name` ile raporla.
- Grafik sonucu boşsa önce deseni/taramayı doğrula (`list_projects`, `index_status`), sonra ast-grep'e düş.
- Grafikte olmayan bir dosyayı iddia etmeden önce `check_index_coverage` veya doğrudan dar `read` ile kanıtla.
