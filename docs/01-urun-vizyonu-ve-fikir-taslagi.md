# 01 — Ürün Vizyonu ve Fikir Taslağı: MindLoom (ZihinOS)

## 1. Yönetici Özeti ve Çözdüğümüz Temel Problem

İnsan zihni en parlak fikirlerini masa başında klasör düzenlerken değil; yolda yürürken, duşta, bir podcast'in 14. dakikasını dinlerken, bir sokaktan geçerken veya bir arkadaşıyla sohbet ederken üretir. Ancak mevcut dijital araçlar bu doğal düşünce akışına **düşmandır**:

1. **Yakalama Sürtünmesi (Capture Friction):** Geleneksel not uygulamaları (Notion, Evernote, klasör tabanlı sistemler) kullanıcıdan daha fikri yazmadan *"Hangi sayfaya ekleyeyim? Başlığı ne olsun? Hangi etiketi seçeyim?"* kararlarını ister. Bu 15 saniyelik bilişsel yük yüzünden kullanıcı *"Sonra yazarım"* der ve o fikir sonsuza dek kaybolur.
2. **Ölü Not Mezarlığı (Note Graveyard):** Hızlı not uygulamaları (Apple Notes, Google Keep, WhatsApp'ta kendine mesaj atma) yakalamayı kolaylaştırır ama yakalanan düşünceler binlerce satır arasında çürür; ne geçmiş versiyonları izlenebilir, ne birbirleriyle bağlantı kurar, ne de olgunlaşıp somut bir projeye dönüşür.
3. **Pasif Saklama vs Aktif Geliştirme:** Hiçbir klasik not uygulaması, kullanıcı *"Kadıköy Moda'da butik bir foccacia fırını açmak istiyorum"* diye not aldığında ona bir iş ortağı gibi dönüp *"Sermaye hedefin ne? O bölgede son 1 yılda açılan benzer mekanların müşteri şikayetleri neler? Gel bunu A ve B senaryosu olarak iki koldan inceleyelim"* demez.
4. **Parçalanmış Zihin Dünyası:** Kişinin iş fikirleri bir yerde, insanlarla ilgili aldığı notlar başka yerde, izlemek istediği filmler, okuyacağı makaleler ve dinleyeceği podcast'ler bambaşka uygulamalardadır. Oysa okunan bir makale veya dinlenen bir podcast, yeni bir iş fikrinin doğrudan hammaddesidir.

### MindLoom (ZihinOS) Vizyonu
**MindLoom**, kullanıcının hem telefonda hem web'de **tüm zihin dünyasını taşıyan, şekillendiren ve anlamlandıran yaşayan bir zihin işletim sistemidir**. Kullanıcıyı yavaşlatmak yerine hızlandırır:
- Yakalarken **0 saniye sürtünme** (ses, metin, görsel, link, paylaşım menüsü, bot),
- Düzenlerken **sıfır manuel klasörleme** (otomatik kart şablonları ve vektör tabanlı zihin ağı),
- Geliştirirken **Git-benzeri zaman makinesi ve senaryo dallanması** (`v1 -> v2 -> Pivot Dalı`),
- Büyütürken **yapay zeka araştırma ajanları** (Sokratik 5N1K Koçu, Web/Bölge Pazar Araştırmacısı, Sanal Danışma Kurulu),
- Tüketirken **entegre okuma ve dinleme odası** (Reader View, TTS, gömülü oynatıcı ve saniye damgalı fikir bağlama).

---

## 2. Marka ve Ürün Kimliği Alternatifleri

Teknik paketlerde ve kod tabanında **`mindloom`** anahtar adı kullanılırken, küresel SaaS lansmanında ve Türkiye pazarında kullanılabilecek kimlik önerileri:

| Kod / Marka Adı | Anlamı ve Çağrışımı | Uygunluk |
| :--- | :--- | :--- |
| **MindLoom** *(Önerilen)* | *Zihin Tezgahı / Dokuması* — Dağınık düşünce ipliklerini birbirine bağlayıp somut bir ürüne/projeye dokuyan mekanizma. | Küresel SaaS (`.ai` / `.app`) + TR |
| **ZihinOS** | *Zihin İşletim Sistemi* — Türkçe arayüzde alt başlık veya yerel marka kimliği olarak güçlü ve net karşılık. | Türkiye Pazarı / Yerel Kimlik |
| **Noesis** | Antik Yunancada *"saf kavrayış, düşüncenin sezgiyle bilgiye dönüşmesi"*. | Premium Global Bilgi Aracı |

---

## 3. Çekirdek Ürün Paradigmaları

### 3.1. Evrimsel Fikir Döngüsü (`Tohum -> Filiz -> Proje -> Arşiv`)

MindLoom'da düşünceler statik birer dosya değil, büyüyen canlı organizmalardır:

```mermaid
stateDiagram-v2
    [*] --> Tohum: 1 Saniyede Yakalama (Ses / Metin / Link / Görsel)
    Tohum --> Filiz: Detaylandırma, 5N1K Soruları veya Yeni Medya Ekleme
    Tohum --> Arsiv: Tek Tıkla Erteleme / Vazgeçme
    Filiz --> Filiz: Yeni Versiyon (v2, v3), Senaryo Dallanması (A/B Planı) & YZ Araştırması
    Filiz --> AktifProje: "Hayata Geçir" (MVP Görevleri, Bütçe ve Takvim Üretimi)
    AktifProje --> Arsiv: Tamamlandı / Deneyim Raporu
    Arsiv --> Filiz: Haftalık Zihin Özeti (Serendipity) ile Yeniden Canlandırma
```

1. **🌱 Tohum (`seed`):** Sokakta yürürken kaydedilen 8 saniyelik bir ses kaydı, paylaşılan bir makale linki veya tek cümlelik ham düşünce. Arka planda Katman-1 YZ tarafından otomatik başlıklandırılır, kart türü belirlenir ve eski düşüncelerle anlamsal bağı kurulur.
2. **🌿 Filiz (`sprout`):** Üzerine düşünülmeye başlanmış fikir. Kronolojik zaman çizelgesine yeni sesler, fotoğraflar, çizimler eklenir; Sokratik Koç soruları yanıtlanır, Bölge/Pazar araştırması yapılır ve `v1, v2, v3` versiyonlarıyla olgunlaşır.
3. **🌳 Aktif Proje (`project`):** Fikir doğrulandığında tek tuşla projeye dönüşür. YZ, o ana kadarki tüm araştırmayı sentezleyerek *"İlk 7 Günlük Doğrulama Adımları, Tahmini Sermaye Kalemleri ve Görev Listesi"* çıkarır.
4. **📦 Arşiv (`archived`):** Asla silinmez (kullanıcı açıkça silmedikçe). Neden rafa kaldırıldığı not edilir; aylar sonra benzer bir fikir yakalandığında `pgvector` zihin ağı *"Geçen yıl şu fikri rafa kaldırmıştın, yeni notunla %91 örtüşüyor!"* diyerek hafızayı tazeler.

---

### 3.2. Dört Akıllı Polimorfik Kart Türü

Kullanıcı not tutarken şablon seçmez; sistem notun doğasını anlayıp uygun **Akıllı Kart Arayüzünü** giydirir (kullanıcı isterse tek tıkla değiştirebilir):

| Kart Türü | Otomatik Tanıma Örneği | Kartın Özel Alanları ve Yetenekleri |
| :--- | :--- | :--- |
| **🚀 İş & Uygulama Fikri** (`business_idea` / `app_idea`) | *"Beşiktaş'ta sağlıklı kase (bowl) dükkanı açmak"* veya *"Kira sözleşmesi analiz eden mobil uygulama"* | 5N1K olgunluk çubuğu, Hedef Lokasyon/Pazar, Tahmini Sermaye Aralığı, A/B Senaryo Dalları, Bölge/Rakip Araştırma Sekmesi, SWOT & Lean Canvas, Sanal Danışma Kurulu. |
| **🎬 Medya & Kültür** (`media_item`) | *"Dune Part Two izle"*, Spotify/YouTube linki, blog makalesi URL'i, *"Atomik Alışkanlıklar kitabı"* | Otomatik afiş/kapak, yönetmen/yazar, IMDb/puan, yayın platformu; makaleler için **Reader View + TTS Sesli Okuma**; video/podcast için **Gömülü Oynatıcı + Zaman Damgalı Fikir Çapası (`14:20`)**; Durum (`Listede`, `Tüketiliyor`, `Tamamlandı`). |
| **🤝 İnsanlar & İlişki Notu** (`person_note`) | *"Selim'le konuştuğumuz lojistik yazılımı fikri, kendisi tedarik zinciri uzmanı"* | Kişi etiketi, uzmanlık/bağlam özeti, o kişiyle bağlantılı tüm fikirler ve önerdiği kitap/filmler listesi. |
| **⚡ Hızlı Düşünce & Günlük** (`quick_thought`) | Kişisel farkındalık, alıntı, yapılacak kısa iş, fotoğraf/ekran görüntüsü notu | Temiz zengin metin + ses/görsel galeri + hızlı hatırlatıcı + anlamsal bağlantılar. |

---

### 3.3. Canlı Ana Doküman + Gelişim Akışı + Senaryo Dallanması

Klasik uygulamalarda bir nota 2 hafta sonra yeni bir ses kaydı eklediğinizde not uzayıp karmaşıklaşır. MindLoom'da her fikir iki katmandan oluşur:

1. **Üst/Ana Katman — Canlı Sentez Dokümanı (Living Canvas):** Fikrin o anki **en temiz, en yapılandırılmış güncel halidir** (`Versiyon v4`).
2. **Alt/Yan Katman — Kronolojik Gelişim Günlüğü (Evolution Timeline):** Fikrin ilk doğduğu saniyeden itibaren eklenen her ses kaydı (orijinal sesi + transkripti), çekilen her dükkan fotoğrafı (OCR çıktısıyla), yapılan her YZ araştırması ve alınan her kısa not zaman damgasıyla aşağı doğru akar. Kullanıcı *"Yeni Eklemeleri Ana Dokümana Sentezle"* dediğinde YZ `v5` versiyonunu oluşturur ve `v4 -> v5` arasında neyin değiştiğini tek cümleyle özetler.
3. **Senaryo Dallanması (Pivot / Branching):** Kullanıcı bir noktada kararsız kaldığında *"Dal Ayır (Create Branch)"* diyerek fikri iki paralel evrene bölebilir:
   - `Ana Dal (A Planı)`: *Fiziksel Cadde Mağazası (Yüksek kira, yaya trafiği odaklı)*
   - `Alternatif Dal (B Planı)`: *Bulut Mutfak / Sadece Paket Servis (Düşük sermaye, kurye platformu odaklı)*
   İki dalın bütçesi, riskleri ve YZ analizleri yan yana karşılaştırma (*Side-by-Side Compare*) ekranında kıyaslanabilir.

---

## 4. Uçtan Uca Örnek Kullanıcı Yolculukları

### Senaryo A: "Şurada Şu İş Yerini Açmak İstiyorum" (Fikirden Fizibiliteye)

1. **Saniye 0 (Sokakta Yürürken Yakalama):** Kullanıcı Kadıköy Yel değirmeni'nde yürürken boş bir köşe dükkan görür. Telefonunu çıkarır, MindLoom widget'ındaki mikrofon ikonuna basar, dükkanın fotoğrafını çeker ve 12 saniye konuşur: *"Yeldeğirmeni Karakolhane Caddesi yakınında küçük bir dükkan gördüm, burada sadece taze İtalyan makarnası yapan al-götür (takeaway) konseptli bir yer açsak nasıl olur? Sonra akşam bana hatırlat."* Uygulamayı kapatır.
2. **Saniye 3 (Arka Plan Katman-1 Zenginleştirme):**
   - Ses metne çevrilir, dükkan camındaki *"Kiralık"* ilan fotoğrafından telefon numarası ve metrekare bilgisi OCR ile okunur.
   - Kart türü `İş Fikri (business_idea)`, aşaması `Tohum (seed)` olarak atanır.
   - Doğal dildeki *"akşam bana hatırlat"* ifadesi yakalanır ve aynı gün `20:30` için mobil/web bildirimi kurulur.
   - Sistem `pgvector` ile tarama yapar ve kullanıcının 4 ay önce kaydettiği *"Avrupa'daki sokak lezzeti trendleri"* makalesini otomatik olarak bu fikre bağlar!
   - Katman-1 modeli fikrin altına 5 başlangıç sorusu hazırlar: *(1. Hedef başlangıç sermayesi tavanın nedir? 2. Tek başına mı yoksa aşçı bir ortakla mı düşünüyorsun? 3. Hedef kitle öğrenciler/turistler mi yoksa beyaz yakalılar mı? ...)*
3. **Akşam 20:30 (Web Fikir Atölyesinde Geliştirme):** Kullanıcı bilgisayarda bildirime tıklar ve 3 sütunlu **Fikir Atölyesi** açılır:
   - **Sokratik 5N1K Seansı:** Kullanıcı 2 dakikada YZ Koçunun sorularını tıklar veya sesli yanıtlar (*"Bütçem 900.000 TL, tek başımayım ama usta istihdam edeceğim"*). Fikir `Filiz (sprout)` aşamasına ve `v2` versiyonuna yükselir.
   - **Bölge & Pazar Araştırma Ajanı (Tek Tıkla):** Kullanıcı *"Bölge ve Rakip Analizi Yap"* butonuna basar. Ajan web ve harita verilerini tarayarak rapor sunar:
     - *Yeldeğirmeni bölgesinde 800m yarıçapta kaç kafe/restoran ve kaç makarna odaklı işletme var?*
     - *Mevcut rakiplerin Google yorumlarındaki en sık şikayetler neler? (Örn. "Porsiyonlar küçük", "Akşam 8'den sonra kapalı", "Fiyatlar öğrenciye yüksek").*
     - *900.000 TL bütçenin endüstriyel makarna ekstrüderi, havalandırma ruhsatı, depozito ve ilk 3 ay işletme sermayesi karşısındaki yeterlilik analizi.*
   - **Sanal Danışma Kurulu & Şeytanın Avukatı:** Finansçı, Gıda İşletmecisi ve Şeytanın Avukatı perspektifleri fikri eleştirir (*"Taze makarnada hamur firesi ve öğle-akşam dışı ölü saat riski yüksektir; akşamları pişmemiş taze makarna + sos paketi satışı eklenmeli"*).
   - **A/B Senaryo Dalı:** Kullanıcı bu öneriyle `B Planı: Takeaway + Eve Taze Makarna/Sos Marketi` dalını açar ve ilk 7 günlük saha doğrulama görevlerini (`project_tasks`) oluşturur!

---

### Senaryo B: Podcast Dinlerken ve Makale Okurken Fikir Üretimi

1. Kullanıcı X'te (Twitter) gördüğü uzun bir İngilizce teknoloji makalesini **iOS/Android Paylaş Menüsü** ile tek dokunuşta MindLoom'a gönderir.
2. Sabah işe giderken kulaklığını takar, MindLoom'un *"Şu an 15 dk vaktim var"* modunu açar; sistem o makaleyi önerir ve **TTS (Sesli Okuma)** ile doğal bir sesle okumaya başlar.
3. Öğleden sonra kaydettiği bir girişimcilik podcast'ini MindLoom'un **Gömülü Medya Oynatıcısında** dinlerken `18:42` saniyesinde konuşmacının bahsettiği bir abonelik modeli kafasında şimşek çaktırır.
4. Oynatıcının altındaki **"⚡ Bu Saniyeye Fikir Bağla (18:42)"** butonuna basıp 5 saniye sesli not alır. Yeni oluşan uygulama fikri kartı, o podcast'in tam `18:42` saniyesine çift yönlü bağlanır; aylar sonra fikri açtığında tek tıkla ilham aldığı o cümleyi tekrar dinleyebilir!

---

## 5. Kişisel Başlangıçtan Küresel SaaS'a Geçiş Modeli

Uygulama ilk günden itibaren çok kiracılı (`workspaces` + `workspace_members`) mimaride çalışacağı için dış kullanıcılara açıldığında hiçbir veritabanı göçü (migration) gerektirmeden üç kademeli ticari modele geçebilir:

1. **Ücretsiz / Başlangıç Paketi (Free / BYOK):** Sınırsız hızlı yakalama, temel versiyon geçmişi, medya okuma listesi ve **BYOK (Kendi OpenRouter / Gemini / OpenAI API Anahtarını Bağla)** ile kendi maliyetiyle YZ kullanımı.
2. **MindLoom Pro (Bireysel Üretkenlik & Yaratıcılar):** Platform dahilinde aylık YZ kredisi (otomatik ses transkripsiyonu, OCR, Sokratik Koç, 20 derin bölge/pazar araştırması), sınırsız senaryo dallanması, Telegram/WhatsApp bot köprüsü ve haftalık zihin özeti.
3. **MindLoom Studio / Kurucu Ekip (İleriki Faz):** Ortaklarla paylaşılan belirli `Workspace` veya proje dalları (Gizli Kasa tamamen kişiye özel kalırken, seçilen bir iş fikri dalını ortağınla birlikte geliştirebilme).
