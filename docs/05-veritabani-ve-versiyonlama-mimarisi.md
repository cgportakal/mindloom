# 05 — Veritabanı, Git-DAG Versiyonlama ve Anlamsal Zihin Ağı Mimarisi

Bu doküman, [`supabase/migrations/`](../supabase/migrations/) dizininde yer alan üretime hazır PostgreSQL şemasının arkasındaki Baş Mimar veri modelleme kararlarını, **Git-benzeri Versiyonlama ve Senaryo Dallanması (DAG)** mekanizmasını, **Hibrit Arama (`pgvector` + Tam Metin)** yapısını ve **Çok Kiracılı (Multi-Tenant) RLS Güvenlik Modelini** açıklar.

---

## 1. Neden Bu Veri Modeli? (Mimari Karar Kayıtları — ADR)

1. **ADR-01: Neden Ayrı Tablolar Yerine Birleşik `mind_nodes` Çekirdeği?**
   - İş fikri, uygulama fikri, kitap/makale ve kişi notu ayrı tablolarda tutulsaydı; bir podcast'in `18:42` saniyesini bir iş fikrine, o iş fikrini de bir kişi notuna bağlayan **Zihin Ağı (`node_links`)** ve **Evrensel Anlamsal Arama (`node_embeddings`)** onlarca karmaşık polimorfik tablo birleştirmesi (JOIN) gerektirecekti.
   - Çözüm: Tüm zihin varlıkları ortak `mind_nodes` tablosunu paylaşır (`node_type`, `stage`, `title`, `current_content`, `metadata jsonb`); ağır ve tipe özgü alt veriler ise bire-bir/bire-çok uzantı tablolarında (`media_items`, `project_tasks`, `ai_analyses`) tutulur. Böylece hem grafik bütünlüğü %100 korunur hem de şema temiz kalır.

2. **ADR-02: Neden `UUIDv4` Yerine Zaman Sıralı `UUIDv7`?**
   - Mobil uygulama çevrimdışı (*Offline-First*) çalışırken sunucuya sormadan benzersiz ID üretebilmelidir (`bigint identity` bunu tek başına çözmez). Ancak standart rastgele `UUIDv4` (`gen_random_uuid()`) PostgreSQL B-tree indekslerinde rastgele sayfalara yazma (*page split & index bloat*) yaratarak tablo büyüdüğünde yazma hızını düşürür.
   - Çözüm: İlk 48 bitinde milisaniye zaman damgası taşıyan **RFC-9562 `UUIDv7`** (`public.uuid_generate_v7()`), hem çevrimdışı istemcide üretilebilir hem de veritabanı diskinde kronolojik sırayla dizilerek `bigint` hızına yakın indeks performansı sunar.

3. **ADR-03: Neden Git-Benzeri Dallanma (`node_branches` + `node_versions`)?**
   - Düz bir `version_number = 1, 2, 3` listesi, kullanıcı *"A Planı: Fiziksel Kafe"* ve *"B Planı: Sadece Paket Servis"* şeklinde iki alternatif stratejiyi paralel geliştirmek istediğinde yetersiz kalır.
   - Çözüm: Her fikir oluştuğunda otomatik bir `main` (`Ana Senaryo`) dalı açılır. Her versiyon (`node_versions`) kendisinden önceki `parent_version_id` kaydına işaret eder (Yönlü Çevrimsiz Graf — DAG). Kullanıcı herhangi bir versiyondan yeni bir dal (`node_branches`) açabilir; iki dalın güncel `head_version_id` içerikleri ve YZ analizleri yan yana kıyaslanabilir.

---

## 2. Varlık-İlişki (ER) Diyagramı

```mermaid
erDiagram
    PROFILES ||--o{ WORKSPACE_MEMBERS : "üye olur"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "kapsar"
    WORKSPACES ||--o{ USER_AI_CREDENTIALS : "BYOK saklar"
    WORKSPACES ||--o{ EXTERNAL_IDENTITIES : "Telegram/Bot bağlar"
    WORKSPACES ||--o{ MIND_NODES : "barındırır"

    MIND_NODES ||--o{ NODE_BRANCHES : "senaryo dalları"
    NODE_BRANCHES ||--o{ NODE_VERSIONS : "versiyon geçmişi"
    MIND_NODES ||--o{ TIMELINE_ENTRIES : "kronolojik eklemeler"
    TIMELINE_ENTRIES ||--o{ ATTACHMENTS : "ses / görsel / dosya"

    MIND_NODES ||--o{ NODE_EMBEDDINGS : "pgvector 1536d"
    MIND_NODES ||--o{ NODE_LINKS : "kaynak / hedef bağ"
    MIND_NODES ||--o{ AI_SESSIONS : "5N1K sohbetleri"
    MIND_NODES ||--o{ AI_ANALYSES : "pazar / SWOT / kurul"

    MIND_NODES ||--o| MEDIA_ITEMS : "film / kitap / makale / podcast"
    MEDIA_ITEMS ||--o{ MEDIA_HIGHLIGHTS : "alıntı & saniye damgası"

    MIND_NODES ||--o{ PROJECT_TASKS : "uygulama adımları"
    MIND_NODES ||--o{ REMINDERS : "zamanlayıcı & erteleme"
```

---

## 3. Git-DAG Versiyonlama ve Gelişim Akışı Mantığı

Bir fikrin zaman içindeki evrimi aşağıdaki gibi işler:

```mermaid
flowchart LR
    subgraph Timeline["Kronolojik Gelişim Akışı (timeline_entries)"]
        E1["Ses Kaydı #1\n(İlk Dükkan Fikri)"]
        E2["Fotoğraf #2\n(Kiralık İlanı OCR)"]
        E3["YZ Bölge Raporu #3\n(Yeldeğirmeni Analizi)"]
        E4["Metin Notu #4\n(Bulut Mutfak Fikri)"]
    end

    subgraph MainBranch["Dal: main (A Planı: Cadde Dükkanı)"]
        V1["v1: Ham Tohum"] --> V2["v2: Fotoğraf + 5N1K Sentezi"]
        V2 --> V3["v3: Cadde Mağazası Fizibilitesi"]
    end

    subgraph PivotBranch["Dal: cloud-kitchen (B Planı: Paket Servis)"]
        V2 -.->|"Dal Ayır (Branch)"| V2_B1["v1 (B): Sadece Paket Servis Konsepti"]
    end

    E1 --> V1
    E2 --> V2
    E3 --> V3
    E4 --> V2_B1
```

- **Geri Alma (Non-Destructive Rollback):** Kullanıcı `v3`'ten `v1`'e geri dönmek istediğinde sistem `v2` ve `v3` kayıtlarını **asla silmez**! Bunun yerine `v1` içeriğini kopyalayarak `v4 (Rollback to v1)` adında yeni bir tepe versiyon (`head_version_id`) oluşturur. Böylece hiçbir düşünce tarihten kazara silinmez.

---

## 4. Polimorfik `metadata JSONB` Sözleşmeleri

`mind_nodes.metadata` sütunu GIN indeksi (`jsonb_path_ops`) ile indekslenir ve kart türüne göre `packages/shared` içindeki Zod şemalarıyla doğrulanır:

### A. `business_idea` / `app_idea`
```json
{
  "completeness_score": 65,
  "location": { "city": "İstanbul", "district": "Kadıköy - Yeldeğirmeni", "country_code": "TR", "lat": 40.995, "lng": 29.028 },
  "capital_estimate": { "min": 750000, "max": 1100000, "currency": "TRY" },
  "collaboration_mode": "solo_with_hire",
  "five_w_one_h": {
    "what": "Taze günlük İtalyan makarnası al-götür noktası",
    "why": "Bölgede hızlı ama sağlıklı/nitelikli sıcak öğün açığı",
    "who": "Öğrenciler, genç profesyoneller ve turistler",
    "where": "Karakolhane Cd. çevresi 25-40m2 köşe dükkan",
    "when": "3 ay içinde prototip menü ve lokasyon doğrulaması",
    "how": "Açık mutfak ekstrüder + 4 imza sos ile 4 dakikada servis"
  }
}
```

### B. `person_note`
```json
{
  "person_name": "Selim Kaya",
  "relationship": "Üniversite arkadaşı / Gıda Tedarik Uzmanı",
  "expertise_tags": ["soğuk zincir", "endüstriyel mutfak", "ithal un"],
  "contact_handle": "@selimk"
}
```

---

## 5. Hibrit Arama ve Otomatik Zihin Ağı (`pgvector` + `tsvector`)

Kullanıcı bazen tam kelime hatırlar (*"Yeldeğirmeni"*), bazen ise sadece kavramı hatırlar (*"geçen kış düşündüğüm ayaküstü yemek işi"*). Bu nedenle `match_related_nodes` RPC fonksiyonu iki motoru birleştirir:

1. **Anlamsal Vektör Benzerliği (`node_embeddings.embedding <=> query_embedding`):** `vector(1536)` üzerinde `HNSW (m = 16, ef_construction = 64)` indeksi kullanır. Türkçe yazılmış bir not ile İngilizce kaydedilmiş bir makale arasındaki kavramsal yakınlığı yakalar.
2. **Tam Metin & Bulanık Eşleşme (`search_vector @@ websearch_to_tsquery('simple', ...)` + `pg_trgm`):** Özel isimleri, semt adlarını ve kişi adlarını tam isabetle bulur.
3. **Mahremiyet Filtresi:** Sorgu içinde `allow_ai_processing = true` ve kullanıcı kasayı açmadıysa `is_vault = false` koşulları doğrudan SQL seviyesinde uygulanır.

---

## 6. Çok Kiracılı (Multi-Tenant) RLS ve Performans Standartları

Migration dosyalarındaki tüm güvenlik politikaları Supabase'in en güncel performans ve güvenlik kurallarına göre yazılmıştır:

- **Sıfır Satır Başı Fonksiyon Yükü:** `auth.uid()` ve `private.is_workspace_member(workspace_id)` çağrıları daima `(select ...)` alt sorgusu içine alınarak PostgreSQL'in sonucu sorgu başında bir kez hesaplayıp önbelleğe alması (*InitPlan caching*) sağlanır.
- **Özel Güvenlik Şeması (`private`):** Çoklu kullanıcı/ekip üyeliği kontrolü yapan `private.is_workspace_member(uuid)` fonksiyonu `public` şeması dışında tutulur; böylece PostgREST Data API üzerinden dışarıya doğrudan RPC olarak açılmaz (`REVOKE EXECUTE FROM PUBLIC, anon, authenticated`).
- **Depolama (Storage) İzolasyonu:** Ses, görsel ve Reader/TTS dosyaları `{workspace_id}/{node_id}/...` klasör sözleşmesiyle saklanır; export arşivleri `{workspace_id}/{user_id}/...` altında tutulur. Storage RLS politikaları yalnızca workspace üyeliğine değil, parent node erişimine ve export’u üreten kullanıcıya bakar.

### 6.1. Vault Alt Varlık Erişim Kuralı (M02)

Gizli Kasa gizliliği yalnızca `mind_nodes` tablosunda uygulanamaz. Bir Vault kaydının versiyonları, timeline girdileri, ekleri, embedding’leri, AI oturumları, AI analizleri, medya kayıtları, highlight’ları ve proje görevleri aynı hassasiyeti taşır.

Bu nedenle `private` şemasında parent-node odaklı iki temel yardımcı tanımlanmıştır:

- `private.can_read_mind_node_in_workspace(node_id, workspace_id)`
- `private.can_write_mind_node_in_workspace(node_id, workspace_id)`

Her ikisi:

1. Çağıranın workspace üyesi olduğunu,
2. child kaydın `workspace_id` değeri ile parent node’un workspace değerinin eşleştiğini,
3. Vault kayıtlarında yalnızca node’u oluşturan kullanıcının erişebildiğini
doğrular.

`node_links` için kaynak ve hedef düğümün ikisi de erişilebilir olmalı; `media_highlights` için hem medya node’u hem bağlanan fikir node’u korunmalıdır. Bu kurallar `scripts/verify_sql_policy.mjs` tarafından final migration seti üzerinde otomatik denetlenir.

### 6.2. Storage Path ve Yetkilendirme Sözleşmesi (M02)

Supabase Storage’da bucket üyeliği tek başına yetkilendirme değildir. MindLoom bucket’ları için path sözleşmesi şöyledir:

- `audio-notes`, `visual-captures`, `article-snapshots`:
  ```text
  {workspace_id}/{node_id}/{filename}
  ```
- `exports`:
  ```text
  {workspace_id}/{user_id}/{filename}
  ```

Yetkilendirme yardımcıları:

- `private.can_read_storage_capture(name)`
- `private.can_write_storage_capture(name)`
- `private.can_read_storage_export(name)`
- `private.can_write_storage_export(name)`

Kurallar:

1. Capture bucket’larında dosya erişimi, path’teki `node_id` değerinin `private.can_read_mind_node_in_workspace` / `can_write_mind_node_in_workspace` kontrollerinden geçmesini gerektirir.
2. Vault’a ait bir ses/görsel/Reader dosyasını yalnızca Vault kaydını oluşturan kullanıcı okuyabilir veya yazabilir.
3. `exports` bucket’ındaki bir arşiv yalnızca path’in ikinci klasöründeki kullanıcı tarafından okunabilir; yazma için o kullanıcının workspace’te `owner/admin/editor` rolü bulunmalıdır.
4. Path sözleşmesine uymayan nesneler için erişim varsayılan olarak reddedilir.
5. Tüm MindLoom bucket’ları `public=false` kalmalıdır; migration bunu ihlal ederse hata üretir.
6. `scripts/verify_sql_policy.mjs`, `storage.objects` üzerindeki final politikaların bu yardımcıları kullandığını doğrular.

### 6.3. Entitlement, AI Ledger ve Append-Only Tarihçe (M02)

**Workspace entitlement alanları:**

- `workspaces.plan_tier`
- `workspaces.monthly_ai_credit_limit_usd`

alanları istemci tarafından yazılamaz. `authenticated` rolü workspace oluştururken yalnızca şu güvenli alanları belirtebilir:

- `owner_id`
- `name`
- `slug`
- `default_locale`
- `default_currency`
- `default_ai_enabled`

Güncellemede yalnızca `name`, `slug`, `default_locale`, `default_currency` ve `default_ai_enabled` alanları açıktır. Plan ve kredi değişiklikleri **P2-1** ile `public.apply_billing_subscription` service-only RPC’si üzerinden yapılır; `billing_subscriptions` / `billing_events` tabloları workspace üyelerine yalnızca SELECT açıktır, yazma yalnızca `service_role` ve Stripe webhook imza doğrulamasından geçen server-side akıştadır.

**AI analiz kaydı:**

`ai_analyses` tablosu hem istek kuyruğu hem kullanım defteri olarak kullanılır. `authenticated` rolü yalnızca şu istek alanlarını ekleyebilir:

- `workspace_id`
- `node_id`
- `branch_id`
- `requested_by`
- `analysis_type`

Model, token, maliyet, durum, sonuç ve hata alanları server-only’dır. `provider_model` varsayılanı `pending_worker` olur; worker tamamlandığında service role alanları güncelleştirir. İstemcinin `ai_analyses` üzerinde `UPDATE` ve `DELETE` yetkisi yoktur.

**Append-only tarihçe:**

- `node_versions`
- `timeline_entries`

tablolarında `authenticated` için `UPDATE` ve `DELETE` yoktur. Rollback ve doküman sentezi, geçmiş kaydı değiştirmek yerine yeni bir versiyon/timeline kaydı üretir. Bu, Git-benzeri “geçmiş asla silinmez” sözleşmesinin veritabanı seviyesindeki ilk uygulamasıdır. Daha ileri bir adımda DAL (data access layer) tarafında transactional command fonksiyonları ve pgTAP testleri eklenecektir.

**Capture idempotency:** `timeline_entries.client_mutation_id` ve `(node_id, client_mutation_id)` unique constraint’i, aynı capture isteğinin eşzamanlı veya yeniden denenen teslimatlarında node ile birlikte timeline kaydının da çiftlenmesini engeller.

### 6.4. Cross-Reference Bütünlük Ağı (M02)

RLS “bu satırı görebilir misin?” sorusunu yanıtlar; referans bütünlüğü ise “bu satır gerçekten aynı işaret ettiği kayda mı bağlı?” sorusunu yanıtlar. MindLoom’da ikisi birlikte zorunludur.

Composite referans hedefleri:

- `mind_nodes (id, workspace_id)`
- `node_branches (id, node_id, workspace_id)`
- `node_versions (id, node_id, workspace_id)`
- `node_versions (id, node_id, workspace_id, branch_id)`
- `timeline_entries (id, node_id, workspace_id)`
- `media_items (node_id, workspace_id)`

Bu hedefler üzerinden:

1. Bir branch, yalnızca aynı workspace’teki aynı `mind_node`a bağlanabilir.
2. Bir versiyon, yalnızca aynı node ve workspace’teki branch’e bağlanabilir.
3. Bir branch’in `head_version_id` alanı yalnızca kendi branch’indeki bir versiyonu gösterebilir.
4. `mind_nodes.active_branch_id` yalnızca aynı node’un branch’ini gösterebilir.
5. Timeline, attachment, embedding, node link, AI oturumu/analizi, medya, highlight, görev, hatırlatıcı ve webhook sonuç kayıtları workspace/node/branch/version ilişkilerinde aynı kayıt ailesine bağlanabilir.
6. `media_highlights.linked_idea_node_id` bağlanan fikir node’u ile aynı workspace’te olmak zorundadır.
7. `node_links.source_node_id` ve `target_node_id` bağlantı satırı ile aynı workspace’te olmak zorundadır.

`scripts/verify_sql_policy.mjs` final constraint setinde bu 32 bütünlük kısıtının varlığını doğrular.

### 6.5. Harici Kanal Kimlik Doğrulama (M02)

Telegram ve WhatsApp kimlikleri, kullanıcının bildiği bir `external_user_id` değerini doğrudan yazarak sahiplenilemez. Bunun yerine tek kullanımlık bir linking challenge akışı zorunludur.

`external_identity_link_challenges` tablosu şu alanları saklar:

- `workspace_id`
- `user_id`
- `channel` (`telegram` / `whatsapp`)
- `external_user_id`
- `external_username`
- `challenge_code_hash`
- `expires_at`
- `attempt_count`
- `consumed_at`

Kurallar:

1. Challenge kayıtları yalnızca server-side iş akışı tarafından oluşturulur ve doğrulanır.
2. `challenge_code_hash`, gerçek kodun Argon2id/bcrypt özetidir; düz kod veritabanına yazılmaz.
3. `authenticated` rolü challenge tablosuna insert/update/delete yapamaz.
4. Kullanıcı yalnızca kendi challenge’ının `challenge_code_hash` dışındaki metadata’sını okuyabilir.
5. Aynı workspace, kanal ve harici kimlik için tek aktif challenge olabilir.
6. Deneme sayısı en fazla 10’dur; challenge tek kullanımlıktır ve tüketildiğinde `consumed_at` yazılır.
7. `external_identities.is_verified` ve `verified_at` alanları istemciden yazılamaz.
8. İstemci yeni bir harici kimlik kaydı oluşturabilir; kayıt başlangıçta `is_verified=false` olur ve ancak challenge doğrulandıktan sonra server-side iş akışı doğrular.

Webhook, `is_verified=true` olmayan harici kimliklerden gelen mesajları yakalama kuyruğuna alabilir fakat kullanıcı verisi gibi işlemez.

### 6.6. M02 pgTAP Rol/Storage Matrisi

`supabase/tests/m02_rls_role_matrix_test.sql` dosyası, M02 güvenlik sözleşmesini 53 pgTAP assertion ile doğrular:

- Owner, public ve Vault kayıtlarını okuyabilir.
- Aynı workspace’teki viewer, public kayıtları okur ama Vault alt varlıklarını göremez.
- Viewer; branch, versiyon, timeline, attachment, embedding, node link, AI session, AI analysis, media item, highlight ve project task seviyelerinde Vault sızıntısı olmadığını doğrular.
- Editor dahi `node_versions`, `timeline_entries` ve `ai_analyses` üzerinde update/delete yapamaz.
- Workspace plan/kredi alanları ve AI ledger alanları için kolon bazlı yetkiler doğrulanır.
- Harici kimlik `is_verified` alanı ve challenge hash erişimi kısıtlıdır.
- Storage capture ve export erişimi kullanıcı rolüne göre doğrulanır.

Bu dosya `supabase test db` ile yerel Supabase stack’inde çalıştırılır. `scripts/verify_sql_policy.mjs`, dosyanın varlığını, 53 assertion’ı, `finish()`/`ROLLBACK` yapısını ve temel kapsama işaretlerini statik olarak denetler. Runtime testi, Supabase CLI ve Docker kurulumu tamamlanana kadar `NOT_RUN` olarak izlenmelidir.
