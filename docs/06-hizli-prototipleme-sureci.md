# 06 — Hızlı Prototipleme Süreci: 14 Günde Fikirden Canlı (Online) Ürüne

Klasik yazılım projelerinin en büyük hatası; aylarca kapalı kapılar ardında tüm özellikleri bitirmeye çalışıp hiçbir zaman canlıya çıkamamaktır. **MindLoom (ZihinOS)** için kurguladığımız Baş Mimar Hızlı Prototipleme Süreci, **"Dikey Kesit (Vertical Slice) ve 3. Günde Online"** ilkesine dayanır:

> **Temel Kural:** Veritabanı şeması ilk günden nihai SaaS kalitesinde (`supabase/migrations/`) kurulur; arayüz ve yapay zeka yetenekleri ise **4 ardışık fazda** her faz sonunda gerçek telefonunuzda ve web'de kullanabileceğiniz şekilde canlıya alınır.

---

## 1. Dört Fazlı Hızlı Prototipleme Yol Haritası

```mermaid
flowchart LR
    P1["Faz P1 (Gün 1-3)\nÇekirdek Omurga &\nİlk Online Yakalama"] --> P2["Faz P2 (Gün 4-7)\nKatman-1 YZ, Timeline &\nVersiyon Zaman Makinesi"]
    P2 --> P3["Faz P3 (Gün 8-11)\nYZ Fikir Laboratuvarı &\nA/B Senaryo Dallanması"]
    P3 --> P4["Faz P4 (Gün 12-14)\nMedya Odası, Share Sheet,\nTelegram & Gizli Kasa"]
```

---

## 2. Fazların Gün Gün Uygulama Planı

### 🚀 Faz P1 (Gün 1–3): Çekirdek Omurga ve "İlk Canlı Online Yayın"

**Amaç:** 3. günün akşamında sokakta yürürken telefonunuzdan veya bilgisayardan sesli/yazılı fikir kaydedip canlı veritabanında görmek ve uygulamayı günlük hayatınızda hemen kullanmaya başlamak!

- **Gün 1 — Canlı Veritabanı ve Monorepo Kurulumu:**
  - Supabase Cloud projesi açılır; `supabase/migrations/` altındaki 6 migration dosyası `supabase db push` ile canlıya basılır.
  - `pnpm` + `Turborepo` yapısı (`apps/web`, `apps/mobile`, `packages/shared`, `packages/db`, `packages/ai`) ayağa kaldırılır.
  - `supabase gen types typescript` ile uçtan uca tip güvenliği bağlanır.
- **Gün 2 — Kimlik Doğrulama ve Web Hızlı Atölye İskeleti:**
  - Supabase Auth (E-posta Sihirli Bağlantı / Google Girişi) hem Web hem Mobil için bağlanır; ilk girişte otomatik kişisel `Workspace` oluşur.
  - Next.js Web arayüzünde `Ctrl+K` Hızlı Yakalama çubuğu, `Tohum -> Filiz -> Proje` listesi ve temel kart detay görünümü kodlanır; **Vercel** üzerine canlı domain ile bağlanır.
- **Gün 3 — Mobil Sıfır Sürtünmeli Yakalama & Offline Kuyruk:**
  - Expo React Native uygulamasında `<500ms` açılan **Mikrofon + Hızlı Metin + Kamera** ekranı ve `expo-sqlite` çevrimdışı senkronizasyon kuyruğu kurulur.
  - **EAS Build (Development/Internal Distribution)** ile uygulama gerçek telefonunuza yüklenir.
- **✅ Faz P1 Doğrulama ("Bitti" Kriteri):** Telefon uçak modundayken kaydedilen sesli ve yazılı bir fikir, uçak modu kapatıldığında 3 saniye içinde canlı web ekranında görünüyorsa Faz P1 tamamlanmıştır!

---

### 🧠 Faz P2 (Gün 4–7): Katman-1 YZ Zenginleştirme, Canlı Doküman ve Zaman Makinesi

**Amaç:** Yakalanan ham notların kendi kendine akıllanması, eski notlarla bağ kurması ve versiyonlanarak büyümesi.

- **Gün 4 — Katman-1 Otomatik Zenginleştirme İşçisi:**
  - Ses dosyaları için Deepgram / Groq Whisper transkripsiyonu, fotoğraflar için Gemini Flash Vision OCR bağlanır.
  - **Ajan 1** devreye girer: Ham nottan otomatik başlık, akıllı kart şablonu (`İş Fikri`, `Medya`, `Kişi`, `Hızlı Düşünce`), etiketler ve iş fikriyse ilk 3 Sokratik soru üretilir.
- **Gün 5 — Kronolojik Gelişim Akışı (Timeline) ve Versiyon Zaman Makinesi:**
  - Kart detayında üstte **Canlı Ana Doküman (`TipTap`)**, altta **Kronolojik Gelişim Akışı (`timeline_entries`)** ayrımı yapılır.
  - **Ajan 5 (Sentezleyici)** ile yeni eklenen ses/görsel/notların ana dokümana birleştirilip `v2, v3...` versiyonu üretmesi ve iki versiyon arasındaki farkın (*Diff View*) gösterilmesi sağlanır.
- **Gün 6 — `pgvector` Otomatik Zihin Ağı ve Hibrit Arama:**
  - Her düğüm için 1536 boyutlu embedding üretilip `match_related_nodes` RPC ile geçmişteki ilgili notlarla otomatik bağ (`node_links`) kurulur; Web sağ panelinde interaktif **Zihin Ağı (`React Flow`)** açılır.
- **Gün 7 — Doğal Dilli Hatırlatıcılar (`Sonra Hatırlat`):**
  - *"Bu akşam 21:00'de hatırlat"* veya hızlı erteleme (*Snooze*) seçicisi ile Expo Push + Web Push bildirim altyapısı devreye alınır.
- **✅ Faz P2 Doğrulama Kriteri:** Sesle bırakılan bir not otomatik yazıya dökülüp başlık alıyor, içindeki hatırlatma zamanı alarma dönüşüyor ve yeni ses eklendiğinde `v1 -> v2` farkı yan yana izlenebiliyorsa Faz P2 tamamlanmıştır.

---

### 🔬 Faz P3 (Gün 8–11): Yapay Zeka Fikir Laboratuvarı ve A/B Senaryo Dallanması

**Amaç:** Uygulamayı bir not defterinden çıkarıp gerçek bir **Yapay Zeka İş Ortağına (AI Co-founder)** dönüştürmek.

- **Gün 8 — Sokratik 5N1K Fikir Koçu (Ajan 2):**
  - Fikrin eksik boyutlarını hesaplayan olgunluk çubuğu (`%0 -> %100`) ve tıklamalı/sesli interaktif röportaj arayüzü tamamlanır.
- **Gün 9 — Otonom Web ve Bölge/Lokasyon Pazar Araştırmacısı (Ajan 3):**
  - Tavily Web Search + Google Places API araçları bağlanır. *"Şurada şu iş yerini açmak istiyorum"* notunda bölgedeki rakipleri, müşteri yorumlarındaki şikayet boşluklarını ve tahmini sermaye kalemlerini kaynak linkleriyle çıkaran asenkron görev (`Trigger.dev` / Edge Worker) devreye alınır.
- **Gün 10 — Sanal Danışma Kurulu, SWOT & Yalın Kanvas (Ajan 4):**
  - Finansçı, Pazarlamacı, Şeytanın Avukatı ve Müşteri şapkalarıyla eleştirel analiz + görsel SWOT/Lean Canvas kartları ve tek tıkla **Aktif Proje Görevlerine (`project_tasks`)** dönüştürme özelliği eklenir.
- **Gün 11 — A/B Senaryo Dallanması (`node_branches`):**
  - Herhangi bir versiyondan yeni senaryo dalı (*örn. Cadde Dükkanı vs Bulut Mutfak*) açma ve iki dalı yan yana kıyaslama ekranı tamamlanır.
- **✅ Faz P3 Doğrulama Kriteri:** Gerçek bir iş yeri açma fikri girildiğinde sistem bölge/rakip raporunu kaynaklarıyla çıkarıyor, Şeytanın Avukatı riskleri buluyor ve alternatif senaryo dalı açılıp görev listesine dönüştürülebiliyorsa Faz P3 tamamlanmıştır.

---

### 🎧 Faz P4 (Gün 12–14): Medya Okuma/Dinleme Odası, Paylaşım Kanalları ve Gizli Kasa

**Amaç:** Kullanıcının tüm kültür/medya dünyasını uygulama içinde tüketebilmesi ve her kanaldan yakalama yapabilmesi.

- **Gün 12 — Medya Kütüphanesi ve Temiz Okuma Modu (Reader View + TTS):**
  - TMDB (film/dizi) ve Google Books/OpenLibrary (kitap) otomatik zengin kart entegrasyonları tamamlanır.
  - Web makaleleri için `@mozilla/readability` temiz okuma ekranı, satır altı çizme (`media_highlights`) ve **TTS Sesli Okuma** eklenir.
- **Gün 13 — Gömülü Medya Oynatıcı ve Zaman Damgalı Fikir Çapası:**
  - YouTube, Spotify ve Podcast RSS oynatıcısı + gezinirken altta kalan *Mini-Player* + **"⚡ Bu Saniyeye Fikir Bağla (`mm:ss`)"** akışı kodlanır.
  - *"Şu an 15 dk boşum"* Mod Asistanı ve Haftalık Serendipity özeti bağlanır.
- **Gün 14 — Mobil Share Sheet, Telegram Botu, Gizli Kasa ve Veri Dışa Aktarma:**
  - `expo-share-intent` ile diğer uygulamalardan tek tıkla içerik paylaşımı ve Telegram Bot webhook köprüsü açılır.
  - FaceID/PIN korumalı **Gizli Kasa (`is_vault`)**, BYOK API anahtar yönetim ekranı ve `Markdown + JSON ZIP` dışa aktarma tamamlanır.

---

## 3. Sistem Asistanı Fazları (M04–M07)

Sesli asistan, 14 günlük çekirdek prototipin yerine geçmez; capture omurgası sağlamlaştıktan sonra aşağıdaki ayrı fazlarla eklenir. Ayrıntılı sözleşme [`docs/08-mobil-asistan-yakalama-mimarisi.md`](./08-mobil-asistan-yakalama-mimarisi.md) içinde tanımlıdır.

| Faz | Hedef | Kapsam | Kabul kriteri |
| :--- | :--- | :--- | :--- |
| **M04** | Android AppFunctions | `createMindNote(text)` fonksiyonu, offline kuyruk, invocation dedupe, kısayol/widget yedekleri | Android 16+ cihazda offline ve tekrar teslim testleri geçer |
| **M05** | Gemini uçtan uca | Connected Apps Platform, internal test track, Türkçe örnek komutlar | Gerçek Gemini komutu cihazda bir node üretir |
| **M06** | iOS Siri | `SaveMindNoteIntent`, Türkçe/İngilizce shortcut ifadeleri, pending invocation işleyicisi, EAS Build | iPhone varsa fiziksel test; yoksa `BLOCKED_DEVICE_REQUIRED` olarak raporlanır |
| **M07** | Tam arka plan | Native kalıcı kuyruk ve uygulama açılmadan kayıt | Uygulama kapalıyken kayıt kalıcı; cihaz yeniden başlatınca kaybolmuyor |

Bu fazların tamamında asistan, mevcut offline capture kuyruğunu kullanır. Ayrı bir kayıt veri yolu veya sunucu sözleşmesi tanımlanmaz.

---

## 4. Hızlı Prototiplemede Kaçınılması Gereken 5 Mimari Tuzak

1. **Tuzak 1 — Erken Aşamada Özel (Custom) Rich-Text Motoru Yazmak:** Sıfırdan metin editörü yazmak haftalar yutar; Web'de hazır `TipTap` Markdown uzantısını, mobilde hafif Markdown/zengin metin bileşenini kullanın.
2. **Tuzak 2 — Uzun YZ Görevlerini Normal HTTP İsteğinde Bekletmek:** Bölge araştırması 25 saniye sürdüğünde Vercel/mobil bağlantı zaman aşımına (`timeout`) düşer. İlk günden `ai_analyses` tablosuna `'queued'` yazıp arka plan işçisi + Supabase Realtime kullanın.
3. **Tuzak 3 — Telifli Medyayı İndirmeye Çalışmak:** YouTube videosunu veya Spotify şarkısını sunucuya indirmek hem yasal hem teknik engeldir; resmi gömülü oynatıcı API'lerini (`IFrame / Embed SDK`) kullanarak saniye bilgisini yasal ve sıfır depolama maliyetiyle okuyun.
4. **Tuzak 4 — Tasarım Mükemmeliyetçiliği Yüzünden Sahaya Çıkmayı Ertelemek:** Faz P1 bittiği (3. gün) andan itibaren kendi gerçek fikirlerinizi uygulamaya girmeye başlayın. En iyi UX iyileştirmeleri kendi gerçek kullanımınızdan doğacaktır (*Dogfooding*).
5. **Tuzak 5 — Abonelik/Ödeme Ekranlarını İlk Gün Kodlamak:** Veritabanında `workspaces.plan_tier` sütunu hazırdır; ancak Stripe/Iyzico ödeme ekranlarını dış kullanıcılara açacağınız güne bırakın, ilk 14 günü %100 çekirdek zihin deneyimine odaklayın.
