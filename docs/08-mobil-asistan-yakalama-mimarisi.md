# 08 — Mobil Asistan Yakalama Mimarisi (Siri ve Gemini)

Bu doküman, **MindLoom (ZihinOS)** uygulamasına telefon üzerindeki sistem asistanları üzerinden sıfır sürtünmeli fikir yakalama yeteneği kazandıran mimariyi tanımlar:

> *"Hey Siri, MindLoom'a not al: Yeldeğirmeni'nde taze makarna dükkânı açmayı düşünüyorum."*
>
> *"Hey Google, MindLoom'a şunu kaydet: abonelik kutusu fikrini Selim'le konuş."*

Asistan entegrasyonu ayrı bir kayıt sistemi kurmaz. Tüm sistem asistanı komutları, mobil uygulamanın mevcut **offline-first capture kuyruğuna** giriş yapar ve aynı idempotent senkronizasyon yolunu izler.

---

## 1. Temel İlkeler

1. **Zero-Friction İlkesi Asistan İçin de Geçerlidir:** Asistan komutunda kullanıcıdan başlık, klasör, etiket veya kart türü istenmez. Yalnızca serbest metin kabul edilir.
2. **Aşamalı Arka Plan (Staged Background):** İlk sürüm, asistan komutuyla kısa süreliğine uygulamanın hızlı yakalama ekranını açar ve kullanıcıya ek onay sormadan kaydeder. Tam arka plan sürümü ikinci aşamada gelir.
3. **Offline-First Garantisi:** İnternet yoksa bile kayıt önce cihazda kalıcı kuyruğa yazılır. Kuyruk yazımı tamamlanmadan başarı mesajı verilmez.
4. **Idempotency:** Sistem asistanı aynı komutu birden fazla teslim edebilir. Native invocation ID ve `client_mutation_id` sayesinde tek komut yalnızca bir `mind_node` üretir.
5. **Mahremiyet:** Asistan komutları Vault'a kayıt yapmaz, not içeriği loglara yazılmaz ve kullanıcı oturumu doğrulanmadan harici servise gönderilmez.
6. **Tek Veri Sözleşmesi:** Siri, Gemini, widget ve uygulama içi dikte aynı `AssistantCapturePayload` şemasını paylaşır.

---

## 2. Genel Akış

```mermaid
flowchart TB
    Siri["🎙️ Siri / App Intents (iOS)"] --> Adapter["Native Assistant Adapter"]
    Gemini["🎙️ Gemini / AppFunctions (Android 16+)"] --> Adapter
    Fallback["📱 Kısayol, Widget veya Uygulama İçi Dikte"] --> Adapter

    Adapter --> Payload["AssistantCapturePayload\n(invocationId, text, captureSource)"]
    Payload --> LocalQueue["Kalıcı Offline Capture Kuyruğu"]
    LocalQueue --> Sync["Idempotent Sync Engine"]
    Sync --> Nodes[("mind_nodes")]
    Sync --> Timeline[("timeline_entries")]
    Nodes --> Layer1["Katman-1 YZ Zenginleştirme"]
    Timeline --> Layer1
```

### `AssistantCapturePayload`

```json
{
  "invocationId": "uuid",
  "clientMutationId": "uuid",
  "text": "Kullanıcının söylediği serbest metin",
  "captureSource": "ios_assistant | android_assistant | assistant_fallback",
  "capturedAt": "2026-12-08T10:30:00.000Z",
  "locale": "tr",
  "payloadHash": "sha256"
}
```

- `text` boş olamaz.
- `invocationId`, sistem asistanının ürettiği native invocation kimliğidir.
- `payloadHash`, aynı invocation ID ile farklı içerik gelmesi hâlinde sessiz veri kaybını engellemek için kullanılır.
- `captureSource`, analitik ve izlenebilirlik için ayrı tutulur; kullanıcıdan görünür form doldurması istenmez.

---

## 3. iOS: Siri ve `expo-app-intents`

MindLoom mobil uygulaması Expo tabanlı olduğu için iOS tarafında **`expo-app-intents`** paketi kullanılır. Bu paket, Apple’ın App Intents altyapısını Expo development build’lerine bağlar.

### Sürümlilik ve sınırlar

- `expo-app-intents` **alpha** aşamasındadır; API değişebilir. Bu nedenle sürüm lockfile ile sabitlenir.
- Expo Go’da çalışmaz; **development build** gereklidir.
- App Intent tanımları Swift’te yazılır ve native build gerektirir.
- Native invocation kuyruğu en fazla 100 kayıt tutar; kuyruk düzenli boşaltılmalıdır.
- Invocation teslimatı **at-least-once**tir; işleyici idempotent olmalıdır.
- Geliştirme makineleri Windows olduğu için iOS build’leri yerel Xcode yerine **EAS Build** ile yapılır.
- Şu an fiziksel iPhone ve Apple Developer Program hesabı yoktur; kod tamamlanabilir ama Siri kabul testi `BLOCKED_DEVICE_REQUIRED` olarak izlenir.

### İlk sürüm davranışı

1. Kullanıcı Siri’ye “MindLoom’a not al” der.
2. Sistem, `SaveMindNoteIntent` çağrılır.
3. Intent, serbest metin parametresini native kuyruğa kaydeder ve uygulamayı açar.
4. Uygulama, pending invocation’ı alır, yerel SQLite kuyruğuna atomik şekilde yazar.
5. Native invocation yalnızca yerel yazım tamamlandıktan sonra acknowledge edilir.
6. Kullanıcıya ek form gösterilmez; arayüz “Cihaza kaydedildi” durumunu gösterir.
7. İnternet varsa arka planda Supabase senkronizasyonu başlar; yoksa kayıt cihazda bekler.

Swift tarafındaki erken yanıt şu şekilde olmalıdır:

```text
MindLoom açılıyor.
```

“Kaydedildi” yanıtı ancak yerel kalıcı yazım tamamlandıktan sonra döndürülür. `dispatch()` çağrısının tek başına kayıt tamamlandı anlamına gelmediği unutulmamalıdır.

### İkinci aşama: tam arka plan

- Uygulama açılmadan doğrudan native kalıcı kuyruğa yazma.
- Kuyruğun şifreli yerel depolanması ve native acknowledgement kuralları.
- Uygulama açıldığında JavaScript tarafına devir.
- Yerel yazım başarısızsa kullanıcıya “Kaydedilemedi” yanıtının verilmesi.

Tam arka plan sürümü, native kalıcı yazım doğrulanmadan aktif edilemez.

---

## 4. Android: Gemini AppFunctions ve Yedekler

Android 16+ hedefinde **AppFunctions / Android MCP** kullanılır. Gemini, kullanıcı isteğini uygulamanın sunduğu `createMindNote` fonksiyonuna yönlendirir.

### Ana fonksiyon sözleşmesi

```kotlin
/**
 * Creates a MindLoom quick-thought note from free text.
 *
 * @param text The user's dictated note text. Must be non-empty.
 * @return The local capture receipt containing the queue item ID and state.
 */
suspend fun createMindNote(
    text: String,
): CaptureReceipt
```

- Fonksiyon yalnızca serbest metin alır.
- Başlık, klasör veya kart türü parametresi içermez.
- Kayıt Vault moduna alınmaz.
- Dönüş değeri, sunucuya yazıldığını değil **yerel kuyruk durumunu** açıklar:
  - `SAVED_LOCALLY`
  - `SYNCING`
  - `SYNC_FAILED_RETRYABLE`
- Kalıcı yerel yazım tamamlanmadan başarı dönmez.
- Offline senaryoda Gemini’ye verilen yanıt “cihaza kaydedildi” şeklindedir; bulut eşitlemesi ayrıca bildirilir.

### Gemini Connected Apps ön koşulları

Gerçek Gemini entegrasyonu için:

1. Google Play hesabı ve uygulama kaydı,
2. Connected Apps Platform developer preview erişimi,
3. Android MCP connected app tanımı,
4. Internal testing track,
5. Play ve Connected Apps tarafında aynı tester listesi,
6. Privacy Policy ve Terms URL’leri

gerekir. Bu ön koşullar tamamlanana kadar testler iki ayrı düzeyde raporlanır:

- `ADB_FUNCTION_TEST_PASSED`: fonksiyon doğrudan çağrılarak doğrulandı.
- `GEMINI_E2E_PASSED`: gerçek Gemini komutu uçtan uca doğrulandı.

İkincisi yoksa “Gemini entegrasyonu tamamlandı” denemez.

### Yedek yakalama yolları

AppFunctions veya Gemini kullanılamayan cihazlarda:

- ana ekran hızlı kayıt kısayolu,
- mikrofon/widget,
- uygulama içi konuşarak yazma,
- quick-capture deep link

kullanılır. Eski custom App Actions serbest metin için yalnızca `en-US` desteklediğinden Türkçe komutların ana garantisi olarak kullanılmaz.

**Widget yedeği (FR-CAP-06):** Android ana ekran widget'ı (`MindLoomCaptureWidget`) iki butonla `mindloom://capture?mode=voice` ve `mindloom://capture?mode=text` deep link'ini açar; uygulama oturum hazırsa ses kaydını doğrudan başlatır veya metin alanına odaklanıp klavyeyi açar. Kayıt mevcut `capture_queue` + idempotent sync yolunu kullanır; Vault'a yazmaz, not içeriğini loglamaz. iOS SwiftUI widget layout'u hazırdır; cihaz kabulü `BLOCKED_DEVICE_REQUIRED`.

---

## 5. Yetkilendirme, Offline ve Çakışma Kuralları

1. Kullanıcı oturumu yoksa asistan metni güvenli yerel kuyrukta bekler; anonim olarak harici servise gönderilmez.
2. Varsayılan hedef, kullanıcının seçtiği kişisel workspace’idir. Her komutta workspace seçimi sorulmaz.
3. Aynı `invocationId` tekrar geldiğinde:
   - içerik hash’ı aynıysa ikinci kayıt oluşturulmaz,
   - içerik hash’ı farklıysa hata kaydı üretilir ve sessizce yok sayılmaz.
4. Sync motoru `ON CONFLICT DO NOTHING` veya eşdeğer idempotent bir sunucu sözleşmesi kullanır.
5. Yerel kuyruk yazımı, native invocation acknowledge işlemiyle aynı işlem bütünlüğüne yakın olacak şekilde tasarlanır.
6. Ağ hatasında veri silinmez; exponential backoff ile yeniden denenir.
7. Kuyruk kalıcı yazımı doğrulanmadan asistan “başarılı” demez.

---

## 6. Mahremiyet ve Güvenlik Sınırları

- Asistan komutuyla Vault (`is_vault=true`) kaydı oluşturulmaz.
- Not içeriği native log, analytics, crash report veya CI çıktısına yazılmaz.
- Kuyruk yerelde şifrelenmelidir; köklü/jailbreak yapılmış cihaz riskleri dokümante edilmelidir.
- Sistem asistanının kendi konuşma tanıma servisi metni işleyebilir. Bu, MindLoom’un harici YZ bayrağından ayrı bir platform gizliliği gerçeğidir ve kullanıcı ayarlarında açıkça belirtilir.
- `allow_ai_processing=false` olan workspace veya kullanıcı tercihinde asistan metni yine kaydedilir, ancak harici MindLoom YZ servislerine gönderilmez.
- Asistan invocation’ları yalnızca kayıt oluşturma izniyle sınırlandırılır; okuma, silme veya ayar değiştirme fonksiyonu ilk sürümde açılmaz.

---

## 7. Kabul Testleri

### iOS

- [ ] Siri komutu, uygulamayı açmadan test edildiğinde pending invocation oluşuyor.
- [ ] Uygulama açıldığında pending invocation tam olarak bir kez işleniyor.
- [ ] İnternet kapalıyken kayıt yerel kuyrukta kalıyor.
- [ ] Telefon yeniden başlatıldıktan sonra kayıt kaybolmuyor.
- [ ] Aynı invocation ID tekrar teslim edildiğinde ikinci node oluşmuyor.
- [ ] Boş metin hâlinde node oluşmuyor ve kullanıcı bilgilendiriliyor.
- [ ] Vault’a asistan kaydı yapılmıyor.
- [ ] Fiziksel iPhone üzerinde Türkçe Siri komutu doğrulandı. *(Şu an blokeli)*

### Android

- [ ] Android 16+ cihazda `createMindNote` AppFunction doğrudan çağrılıyor.
- [ ] Offline senaryoda yerel kuyruk kaydı oluşuyor.
- [ ] Aynı invocation tekrarında ikinci node oluşmuyor.
- [ ] Kısayol/widget yedek akışı çalışıyor.
- [ ] ADB testi geçti.
- [ ] Gemini Connected Apps uçtan uca testi geçildi. *(Play/preview ön koşulu)*

### Ortak

- [ ] `AssistantCapturePayload` Zod şemasıyla doğrulanıyor.
- [ ] Sync motoru `client_mutation_id` ile idempotent çalışıyor.
- [ ] Not içeriği log ve hata izleme sistemine sızmıyor.
- [ ] Katman-1 YZ yalnızca `allow_ai_processing=true` kayıtlarda çalışıyor.
- [ ] Asistan kaynaklı kayıtlar `capture_source` alanında izlenebiliyor.

---

## 8. Milestone Planı

| Milestone | Kapsam | Çıkış kriteri |
| :--- | :--- | :--- |
| **M04** | Ortak capture sözleşmesi ve Android AppFunctions | Android cihazda offline/idempotency testleri geçiyor |
| **M05** | Gemini Connected Apps yayını | Gerçek Gemini komutu uçtan uca çalışıyor |
| **M06** | iOS App Intents | Kod/build hazır; cihaz yoksa kabul testi blokeli kalıyor |
| **M07** | Tam arka plan native kuyruk | Uygulama kapalıyken kalıcı kayıt ve yeniden başlatma testleri geçiyor |
