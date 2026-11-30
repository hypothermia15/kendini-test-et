# Kendini Test Et

Çocuk ve ergen psikiyatrisi ağırlıklı bilgi yarışı. [miracbarisusta.com/kendini-test-et](https://miracbarisusta.com/kendini-test-et/) adresinde yayımlanır.

![Önizleme](og-image.png)

- 1500 soruluk havuz dokuz alana ayrılır. Her test 20 sorudur ve her alandan belirli sayıda soru çekilir; daha önce görülen sorular, havuz tükenene dek yeniden gelmez. Seçeneklerin sırası her gösterimde karışır.
- Her doğru yanıt 100 taban puan ve en çok 100 hız primi kazandırır. Hız primi ilk 3 saniyede tamdır, 30. saniyede sıfırlanır.
- Yanıttan sonra doğru seçenek, kısa açıklama ve kaynak gösterilir.
- Skorlar rumuzla herkese açık tabloya gönderilebilir (bu ay ve tüm zamanlar).

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | Üretilen sayfa; soru havuzu sayfanın içindedir. Elle düzenlenmez. |
| `test.js`, `test.css` | Test motoru ve biçim. |
| `tools/sorular_a.py` … `sorular_p.py` | Soru havuzu. Doğru yanıt her soruda ilk seçenektir. |
| `tools/secenek_duzelt.py` | Seçenek uzunluklarını dengeleyen düzeltmeler (doğru yanıt uzunluğuyla belli olmasın). |
| `tools/kaynaklar.json` | Soruların kaynakları. |
| `tools/kaynak_ek.py`, `tools/kaynak_cikar.py` | Kaynak listesini üreten yardımcılar. |
| `tools/olustur.py` | `index.html` üreticisi. |
| `olcek-puanlama/` | Yalnızca yönlendirme sayfası. Ölçek Puanlama aracı ayrı depoya taşındı: [hypothermia15/olcek-puanlama](https://github.com/hypothermia15/olcek-puanlama). |

## Soru eklemek

1. Soruyu `tools/sorular_*.py` dosyalarından birine yeni bir kimlikle ekleyin. Güncel havuz `q000`–`q1499` kimliklerini kullanır. Bu aralığın dışına çıkarken site deposundaki `netlify/functions/skor/cekirdek.mjs` doğrulamasını da güncelleyin. Kimlikler kalıcıdır; silinen sorunun kimliği yeniden kullanılmaz.
2. Kaynak öteki rehberlerin kaynakçasında yoksa `tools/kaynak_ek.py` dosyasına ekleyin ve `tools/kaynak_cikar.py` betiğini çalıştırın.
3. `python3 tools/olustur.py` ile sayfayı yeniden üretin.

Site her derlemede bu deponun son sürümünü alır.

## Skor tablosu

Skorları sitenin `/api/skor` adresindeki sunucu işlevi tutar (kaynağı site deposunda: `netlify/functions/skor/`). İşlev puanı gönderilen yanıtlardan yeniden hesaplar, rumuzu denetler ve aynı rumuzun yalnızca en iyi sonucunu saklar. Puan kuralları `test.js` ile işlevde aynı olmalıdır.

### Ünvanlar

![Ünvanlar: 1. Rutter, 2. Lewis, 3. Maudsley](gorseller/unvanlar.svg)

Tablonun ilk üç sırası, ders kitaplarının adını ünvan olarak alır ve piksel kitap rozetiyle gösterilir: 1. Rutter, 2. Lewis, 3. Maudsley. Ünvanlar "Bu ay" ve "Tüm zamanlar" tablolarında ayrı ayrı verilir. Skor gönderildiğinde ilk üçe giren kişi ünvanını kaydetme mesajında da görür. Rozetler `test.js` içinde 16×16 piksel haritasından çizilir; README görseli aynı haritadan `python3 tools/unvan_gorsel.py` ile üretilir.

Sorular ve yanıtlar tarayıcıya gönderildiği için tablo hileye karşı tam korunamaz; eğlence amaçlıdır, sınav yerine geçmez.

## Kaynaklar ve lisans

Sorular DSM-5-TR'ye, Rutter's Child and Adolescent Psychiatry and Psychology'ye (7. baskı), Lewis's Child and Adolescent Psychiatry'ye (6. baskı), IACAPAP e-Textbook'a ve Gabbard'ın Psychodynamic Psychiatry in Clinical Practice kitabına (5. baskı; bu dört kitabın soruları metinden çıkarılmış, bölüm numarasıyla kaynak gösterilmiştir), Maudsley Prescribing Guidelines'a (15. baskı), kuramcıların özgün yapıtlarına ve araştırma makalelerine dayanır. DOI ya da PubMed bağlantısı taşıyan makale künyeleri PubMed üzerinden doğrulanmıştır; kitaplar ve eski makaleler bağlantısız, yalnızca künyeyle verilir. DSM-5-TR ve Maudsley soruları kitap düzeyinde kaynak gösterir; sayfa numarası verilmemiştir. Eğitim amaçlıdır; klinik karar yerine geçmez. Lisans için `LICENSE` dosyasına bakın.

## Soru kimlikleri

Kimlikler `q000`–`q999` aralığını doldurduktan sonra dört haneyle sürer (`q1000`…). Lewis soruları taranmış kitabın OCR metninden çıkarılmıştır.

---

## About (English)

**Kendini Test Et** is a browser-based Turkish self-assessment quiz weighted towards child and adolescent psychiatry (1,500 verified questions across 9 clinical domains drawn from DSM-5-TR, Rutter, Lewis, IACAPAP, Gabbard, and Maudsley). Each session draws 20 non-repeating questions with accuracy + speed scoring, immediate explanations, and PubMed/DOI references. Created by Assoc. Prof. Miraç Barış Usta (Ondokuz Mayıs University). Live site: [miracbarisusta.com/kendini-test-et](https://miracbarisusta.com/kendini-test-et/).
