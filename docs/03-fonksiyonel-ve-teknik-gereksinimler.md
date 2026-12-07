# 03 — Fonksiyonel ve Teknik Gereksinimler Dokümanı (SRS)

Bu doküman, **MindLoom (ZihinOS)** uygulamasının geliştirme, test ve kabul aşamalarında referans alınacak tüm **Fonksiyonel Gereksinimleri (`FR`)**, **Fonksiyonel Olmayan Kalite Gereksinimlerini (`NFR`)** ve **Dış API Entegrasyon Matrisini** tanımlar.

---

## 1. Fonksiyonel Gereksinimler (`FR`)

### 1.1. Yakalama ve Gelen Kutusu Modülü (`FR-CAP`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-CAP-01** | Kullanıcı tek bir metin alanı veya tek dokunuşlu ses kaydı butonu ile **zorunlu başlık, kategori veya etiket seçmeden** 1 saniye içinde kayıt oluşturabilmelidir. | Kritik (MVP) |
| **FR-CAP-02** | Sesli not kaydedilirken orijinal ses dosyası saklanmalı, arka planda otomatik metne (transkript) dönüştürülmeli ve hem ses hem metin zaman çizelgesinden erişilebilir olmalıdır. | Kritik (MVP) |
| **FR-CAP-03** | Fotoğraf veya ekran görüntüsü eklendiğinde görüntü üzerindeki basılı/el yazısı metinler (kitap sayfası, tabela, kartvizit, not kağıdı) OCR/Vision modeli ile çıkarılıp aranabilir metne eklenmelidir. | Yüksek (Faz 2) |
| **FR-CAP-04** | Mobil uygulama internet bağlantısı yokken (uçak modu / metro) metin, ses ve görsel yakalamalı; yerel SQLite kuyruğunda tutup bağlantı sağlandığında veri kaybı olmadan senkronize etmelidir. | Kritik (MVP) |
| **FR-CAP-05** | iOS ve Android *Paylaş (Share Sheet)* menüsünden tarayıcı linkleri, YouTube/Spotify bağlantıları, metin alıntıları ve görseller doğrudan MindLoom Gelen Kutusu'na gönderilebilmelidir. | Yüksek (Faz 2) |
| **FR-CAP-06** | Ana ekran mobil widget'ı üzerinden tek dokunuşla doğrudan ses kaydı veya hızlı metin girişi başlatılabilmelidir. | Orta (Faz 3) |
| **FR-CAP-07** | Eşleştirilmiş Telegram (ve ileriki fazda WhatsApp) botuna gönderilen ses, fotoğraf, link ve mesajlar otomatik olarak kullanıcının çalışma alanına (`workspace`) yeni düğüm olarak düşmelidir. | Yüksek (Faz 2) |
| **FR-CAP-08** | Kullanıcı Siri üzerinden (*"MindLoom'a not al..."*) başlık, klasör veya etiket seçmeden serbest metin kaydedebilmelidir. Kayıt offline-first kuyruğuna yazılmalı ve internet yoksa bile cihazda kaybolmamalıdır. | Yüksek (Faz Asistan-1) |
| **FR-CAP-09** | Android 16+ cihazlarda Gemini/AppFunctions üzerinden (*"MindLoom'a şunu kaydet..."*) serbest metin kaydı oluşturulabilmelidir. Gemini kullanılamayan cihazlarda kısayol, widget ve uygulama içi dikte yedekleri sunulmalıdır. | Yüksek (Faz Asistan-1) |
| **FR-CAP-10** | Sistem asistanı aynı komutu tekrar teslim ederse yalnızca bir kayıt oluşmalıdır. Native invocation ID ve `client_mutation_id` ile idempotent kayıt zorunludur; aynı ID farklı içerikle gelirse sessiz veri kaybı yerine hata üretilmelidir. | Kritik (Faz Asistan-1) |

---

### 1.2. Bilgi Mimarisi, Versiyonlama ve Senaryo Dallanması (`FR-VER`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-VER-01** | Her kayıt (`mind_node`), `Tohum (seed)`, `Filiz (sprout)`, `Aktif Proje (project)` ve `Arşiv (archived)` yaşam döngüsü aşamalarından birinde bulunmalı ve aşamalar arası geçiş tarihçesi izlenebilmelidir. | Kritik (MVP) |
| **FR-VER-02** | Sistem, içeriğe göre `İş Fikri`, `Uygulama Fikri`, `Medya İçeriği`, `Kişi/İlişki Notu` ve `Hızlı Düşünce` polimorfik kart şablonlarını otomatik atamalı; kullanıcı dilediğinde kart türünü değiştirebilmelidir. | Kritik (MVP) |
| **FR-VER-03** | Bir fikre sonradan eklenen her metin, ses kaydı, görsel ve YZ analizi silinmez bir **Kronolojik Gelişim Akışı (`timeline_entries`)** içinde saklanmalıdır. | Kritik (MVP) |
| **FR-VER-04** | Her fikrin en üstünde **Canlı Ana Doküman (`current_content`)** bulunmalı; yeni eklemeler yapıldığında manuel düzenleme veya *"YZ ile Ana Dokümana Sentezle"* aksiyonuyla yeni bir anlık görüntü (`node_versions`: `v1, v2, v3...`) ve değişiklik özeti (`change_summary`) oluşturulmalıdır. | Kritik (MVP) |
| **FR-VER-05** | Kullanıcı bir fikrin herhangi iki versiyonunu yan yana karşılaştırabilmeli (*Diff View*) ve istediği eski bir versiyona veri kaybetmeden geri dönebilmelidir (*Rollback as new version*). | Yüksek (Faz 2) |
| **FR-VER-06** | Kullanıcı bir fikirden yeni bir **Senaryo Dalı (`node_branches` — örn. A Planı vs B Planı)** ayırabilmeli, her dalı bağımsız geliştirip dalları yan yana kıyaslayabilmelidir. | Yüksek (Faz 2) |
| **FR-VER-07** | Yeni oluşturulan veya güncellenen her düğüm için vektör gömmesi (`embedding`) üretilmeli ve kullanıcının geçmişteki anlamsal olarak ilişkili fikirleri, kişi notları ve makaleleri otomatik olarak `node_links` tablosunda bağlanmalıdır. | Yüksek (Faz 2) |

---

### 1.3. Yapay Zeka Fikir Laboratuvarı ve Araştırma Araçları (`FR-AI`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-AI-01** | **Katman-1 Otomatik Zenginleştirici:** Yeni yakalanan her kayıtta (`allow_ai_processing = true` ise) 5 saniye içinde otomatik başlık, özet, kart türü, etiketler ve iş/proje fikriyse ilk 3-5 keşif sorusu üretilmelidir. | Kritik (MVP) |
| **FR-AI-02** | **Sokratik 5N1K Fikir Koçu:** İş veya uygulama fikirlerinde eksik kalan boyutları (*Nerede, Nasıl, Kim/Hedef Kitle, Kiminle/Ekip, Neden Şimdi, Sermaye, Gelir Modeli*) tespit ederek kullanıcıya adım adım (metin veya sesli yanıtlanabilir) sorular yöneltmelidir. | Kritik (MVP) |
| **FR-AI-03** | **Web & Bölge/Lokasyon Pazar Araştırmacısı:** Kullanıcının onayıyla web araması ve harita/işletme verilerini kullanarak; hedeflenen bölgedeki/pazardaki mevcut rakipleri, yoğunluğu, müşteri yorumlarındaki memnuniyetsizlik boşluklarını, rağbet trendlerini ve tahmini maliyet aralıklarını kaynak linkleriyle raporlamalıdır. | Yüksek (Faz 2) |
| **FR-AI-04** | **Sanal Danışma Kurulu & Şeytanın Avukatı:** Fikri aynı anda *Finansçı, Pazarlama Stratejisti, Risk/Şeytanın Avukatı ("Bu iş neden başarısız olur?") ve Hedef Müşteri* şapkalarıyla analiz edip yapılandırılmış **SWOT** ve **Yalın Kanvas (Lean Canvas)** çıktısı üretmelidir. | Yüksek (Faz 2) |
| **FR-AI-05** | **Projeye Dönüştürücü (MVP Çıkarıcı):** Olgunlaşan bir fikirden tek tıkla *"İlk 7 Günlük Doğrulama Görevleri"*, *"Kilometre Taşları"* ve *"Bütçe Kalemleri"* oluşturup `project_tasks` tablosuna aktarmalıdır. | Yüksek (Faz 2) |
| **FR-AI-06** | **Çoklu Model & BYOK Desteği:** Sistem hem merkezi AI Gateway (OpenRouter / Gemini / OpenAI) üzerinden çalışabilmeli hem de kullanıcının kendi API anahtarını şifreli olarak tanımlayıp kullanmasına izin vermelidir. | Kritik (MVP) |

---

### 1.4. Medya Okuma, Dinleme ve Kültür Kütüphanesi (`FR-MED`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-MED-01** | Kaydedilen blog/haber/makale linklerinin ana gövde metni reklamlardan arındırılarak uygulama içi **Temiz Okuma Modunda (Reader View)** açılabilmeli ve okuma yüzdesi hatırlanmalıdır. | Yüksek (Faz 2) |
| **FR-MED-02** | Reader View içindeki metinlerin altı çizilebilmeli (*Highlight*), üzerine yorum yazılabilmeli ve bu alıntılar doğrudan bir fikir düğümüyle ilişkilendirilebilmelidir. | Yüksek (Faz 2) |
| **FR-MED-03** | Kaydedilen makaleler uygulama içinde **Metinden Sese (TTS)** motoruyla arka planda sesli dinlenebilmelidir. | Orta (Faz 3) |
| **FR-MED-04** | YouTube bağlantıları, Spotify içerikleri ve Podcast RSS/ses bölümleri uygulama içinden çıkmadan **Gömülü Medya Oynatıcı** ile izlenip/dinlenebilmelidir. | Yüksek (Faz 2) |
| **FR-MED-05** | Oynatıcı çalışırken kullanıcı **"Bu Saniyeye Fikir Bağla (`mm:ss`)"** aksiyonuyla o anki zaman damgasını yakalayıp doğrudan yeni veya mevcut bir fikir kartına çift yönlü bağlayabilmelidir. | Yüksek (Faz 2) |
| **FR-MED-06** | Kullanıcı sadece film, dizi veya kitap adı girdiğinde (veya link yapıştırdığında) sistem TMDB ve Kitap API'lerinden afiş/kapak, yönetmen/yazar, yıl, özet ve puan bilgilerini otomatik çekip kütüphane kartına dönüştürmelidir. | Yüksek (Faz 2) |

---

### 1.5. Akıllı Hatırlatma ve Yeniden Yüzeye Çıkarma (`FR-REM`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-REM-01** | Kullanıcı hem tarih/saat seçiciyle hem de doğal dille (*"Bu akşam 21:00"*, *"Yarın sabah"*, *"Cumartesi öğlen"*, *"2 hafta sonra"*) saat veya gün bazlı hatırlatıcı kurabilmeli ve bildirim üzerinden tek tıkla erteleyebilmelidir (*Snooze*). | Kritik (MVP) |
| **FR-REM-02** | **Haftalık Zihin Özeti (Serendipity):** Sistem haftada bir kez unutulmuş ancak potansiyeli yüksek `Tohum` fikirleri kullanıcıya sunup *"Şimdi geliştir / Sonraya ertele / Arşivle"* hızlı karar akışı sağlamalıdır. | Orta (Faz 3) |
| **FR-REM-03** | **Mod ve Boş Zaman Asistanı:** Kullanıcı boş süresini (`10 dk`, `30 dk`, `Akşam Film Modu`) seçtiğinde sistem okuma süresi veya medya türü eşleşen en uygun kayıtları önermelidir. | Orta (Faz 3) |

---

### 1.6. Güvenlik, Mahremiyet ve SaaS Altyapısı (`FR-SEC`)

| Kod | Gereksinim Tanımı | Öncelik |
| :--- | :--- | :--- |
| **FR-SEC-01** | Veritabanındaki tüm varlıklar bir çalışma alanına (`workspace_id`) bağlı olmalı ve PostgreSQL Row Level Security (RLS) ile kiracılar arası veri sızıntısı matematiksel olarak imkansız kılınmalıdır. | Kritik (MVP) |
| **FR-SEC-02** | Kullanıcı hassas notlarını **Gizli Kasa (`is_vault = true`)** olarak işaretleyebilmeli; bu notlar biyometrik doğrulama (FaceID/TouchID) veya Kasa PIN'i girilmeden görüntülenememelidir. | Yüksek (Faz 2) |
| **FR-SEC-03** | Kullanıcı herhangi bir notta **"YZ'ye Gönderme (`allow_ai_processing = false`)"** anahtarını kapattığında, o notun metni, sesi veya görseli hiçbir harici yapay zeka API'sine iletilmemelidir. | Kritik (MVP) |
| **FR-SEC-04** | Kullanıcı tüm zihin veritabanını (versiyonlar, zaman çizelgesi, bağlantılar ve medya ekleriyle) tek tıkla standart **Markdown + JSON ZIP** arşivi olarak indirebilmelidir. | Orta (Faz 3) |
| **FR-SEC-05** | Sistem asistanı (Siri/Gemini) komutları Vault'a kayıt yapmamalı, kullanıcı oturumu doğrulanmadan harici servise veri göndermemeli ve not içeriğini log/analitik/hata izleme sistemlerine yazmamalıdır. | Kritik (Faz Asistan-1) |

---

## 2. Fonksiyonel Olmayan Gereksinimler (`NFR`)

1. **NFR-PERF-01 (Yakalama Hızı):** Mobil uygulamada uygulama ikonuna dokunulduğu andan metin yazmaya veya ses kaydına başlanabildiği ana kadar geçen süre **500 milisaniyenin altında** olmalıdır. Kaydet butonuna basıldığında yerel onay **150 ms içinde** dönmelidir.
2. **NFR-PERF-02 (Veritabanı ve Arama Gecikmesi):** 100.000+ düğüm bulunan bir veritabanında tam metin (`pg_trgm` / `tsvector`) ve anlamsal vektör (`HNSW`) birleşik araması (Hybrid Search) **P95 < 250 ms** altında yanıt vermelidir.
3. **NFR-REL-01 (Çevrimdışı Dayanıklılık):** Ağ kesintisi, tünel veya sunucu bakımı sırasında yakalanan hiçbir metin, ses veya fotoğraf kaybolmamalı; üstel geri çekilme (*exponential backoff*) ile otomatik senkronize edilmelidir.
4. **NFR-I18N-01 (Uluslararasılaştırma):** Arayüz, sistem bildirimleri ve YZ ajan çıktıları kullanıcının seçtiği dile (`tr-TR` veya `en-US`) ve yerel saat dilimine (`Europe/Istanbul` vb.) tam uyumlu çalışmalıdır.
5. **NFR-COST-01 (YZ Maliyet Tavanı):** Katman-1 otomatik zenginleştirmenin not başına ortalama API maliyeti **\$0.002 altında** tutulmalı; Katman-2 derin araştırmalarda çalışma öncesi tahmini kredi/maliyet sınırı korunmalıdır.
6. **NFR-PERF-03 (Asistan Yanıtı):** Sistem asistanı komutunda yerel kalıcı kuyruk yazımı P95 **300 ms** içinde tamamlanmalıdır. Yerel yazım tamamlanmadan "kaydedildi" yanıtı verilmemelidir. Bulut senkronizasyonu ayrı bir arka plan hedefidir ve asistan yanıtını bloklamamalıdır.
7. **NFR-REL-02 (Asistan Tekrar Teslimi):** Aynı native invocation en az 3 kez teslim edildiğinde sonuçta yalnızca bir `mind_node` bulunmalıdır. Uygulama ve cihaz yeniden başlatma senaryoları test edilmelidir.
8. **NFR-SEC-02 (Asistan Mahremiyeti):** Asistan kaynaklı metinler Vault'a yazılmamalı, loglara sızmamalı ve kullanıcı harici YZ iznini kapatmışsa MindLoom YZ servislerine gönderilmemelidir.

---

## 3. Üçüncü Parti Servis ve API Entegrasyon Matrisi

| Yetenek Alanı | Birincil Önerilen Servis | Alternatif / Yedek | Mimari Gerekçe |
| :--- | :--- | :--- | :--- |
| **YZ Model Ağ Geçidi** | **OpenRouter API** + Vercel AI SDK | Doğrudan Gemini / OpenAI / Anthropic | Tek API anahtarı ve tek SDK ile tüm modellere erişim, otomatik yedeklilik (fallback) ve kolay BYOK entegrasyonu. |
| **Sesten Yazıya (STT)** | **Deepgram Nova-3** veya **Groq Whisper Large v3 Turbo** | OpenAI Whisper API | Türkçe konuşma dilinde çok yüksek doğruluk ve 1 dakikalık sesi <1.5 saniyede çeviren ultra düşük gecikme. |
| **Görsel OCR & Anlama** | **Gemini 2.5 Flash** (Multimodal) | GPT-4o-mini Vision | Klasik OCR'dan farklı olarak hem el yazısını okur hem de tablo/kartvizit/tabela bağlamını yapılandırılmış JSON'a döker. |
| **Vektör Embedding** | **OpenAI `text-embedding-3-small`** (1536d) | Gemini `text-embedding-004` | Çok dilli (TR+EN çapraz arama: Türkçe fikirle İngilizce makaleyi eşleştirme) başarısı ve çok düşük maliyet. |
| **Web Araştırma Motoru** | **Tavily Search API** veya **Perplexity Sonar** | Serper.dev (Google Search) | LLM ajanları için temizlenmiş, kaynak URL garantili gerçek zamanlı web ve pazar verisi sağlar. |
| **Bölge & Rakip Haritası** | **Google Places API (New)** | Foursquare Places / OpenStreetMap | Belirli bir semtteki işletme yoğunluğunu, puanlarını, çalışma saatlerini ve gerçek müşteri yorumlarını çeker. |
| **Film & Dizi Verisi** | **TMDB API** | OMDb API | Türkçe afiş, özet, oyuncu/yönetmen kadrosu ve Türkiye'deki dijital yayın platformu (`JustWatch` destekli) bilgisini ücretsiz/ekonomik sunar. |
| **Kitap Verisi** | **Google Books API** + **OpenLibrary** | ISBNdb | Türkçe ve yabancı kitap kapakları, sayfa sayısı, yazar ve kategori verisi sağlar. |
| **Temiz Makale & TTS** | **`@mozilla/readability`** + **OpenAI TTS / Edge TTS** | Jina Reader (`r.jina.ai`) | Karmaşık haber/blog sitelerini reklamsız Markdown'a dönüştürür ve doğal sesle okur. |
| **Bildirim & Mesajlaşma** | **Expo Push Service** + **Web Push** + **Telegram Bot API** | WhatsApp Cloud API | Sıfır ek maliyetle hem iOS/Android hem masaüstü tarayıcı hem de mesajlaşma uygulaması üzerinden anlık hatırlatma. |
