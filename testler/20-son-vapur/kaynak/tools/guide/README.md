# Son Vapur ses testi

Bu araç fizik, rota, ses çerçevesi ve miks kodunu proje kaynaklarından doğrudan içe aktarır. Çalışırken yalnızca 127.0.0.1:14877 üzerinden geçici Vite ve Chrome açar. Vite önbelleği qa/guide/.vite içinde kalır. Üretim derlemesi kullanılmaz.

Proje kökünde her yeni miks için yeni bir etiket seç. İki rota kaydında da kullanılan sürüş sürümünün geçerli olması gerekir.

```sh
inner=qa/r4/lab-c/coast-inner-8.json
outer=qa/r4/lab-c/coast-outer-8.json
EXTRA=1 node tools/guide/run.mjs yeni-esik "$inner" "$outer"
node tools/guide/run.mjs yeni "$inner" "$outer"
node tools/guide/samples.mjs yeni yeni-esik
node tools/guide/check.mjs yeni yeni-esik
node tools/guide/panel.mjs yeni yeni-esik
```

Son satırdan sonra qa/guide/yeni/listen.html dosyasını doğrudan açabilirsin. Sesleri kendi klasörlerinde tut. Çalma sırası karışık, cevaplar yalnızca ölçümü açtığında veya bir yön seçtiğinde görünür. Herhangi bir seçim kaydedilmez.

## Yöntem

- Her miks 48.000 Hz, iki kanal, 32 bit kayan nokta örneklerden oluşur. Bir fizik adımı 800 örnektir. Sesler tarayıcının OfflineAudioContext ortamında aynı zaman çizelgesinde çalınır.
- Normal rota kayıtları baştan itibaren kesintisiz hesaplanır. Test klipleri o kayıttan kesilir. Temas ve yanaşma deneylerinde ayrı bir kısa miks alınır. Aynı dümen kaydı korunur, düdüğün zamanı kontrollü değiştirilir.
- Yön ölçümü çan olayından 20 ile 120 ms sonraki iki kanalın kareli ortalamalarının karekökünü kullanır. Sağ eksi sol farkı 20 log10(R/L) olarak hesaplanır. Artı sağ, eksi sol. 0,5 dB içi yalnız sınıflandırma için merkez sayılır. 1 dB altı zayıf farkları işaretlemek için kullanılır. İkisi de dinleyici için işitme eşiği iddiası taşımaz.
- Çan ya da düdük hariç tutularak birer kontrol miksi daha alınır. Aynı örnekte tam miks ile kontrol farkı 0,0001 değerine ilk ulaştığında ses başlar. Çan farkı dosyaları bu çıkarma sonucunu herhangi bir ses yükseltmesi olmadan içerir. Bu çıkarma zaman ölçümüdür. İşlenmiş miksin doğrusal olmadığı durumlarda sonuç tek başına kuru ses sayılamaz.
- samples.mjs, ses başlangıçlarını ikinci bir yöntemle arar. Ortadaki çanın ilk 1.472 örneğiyle tam miksin her iki kanalında eşleşme arar ve darbe başlangıcını ilk türevle hassaslaştırır. Girdi saatine veya yön değerine bakmadan yaptığı ölçümün hatası sonradan kontrol sinyaliyle karşılaştırılır. Çarpışmanın örttüğü çanda bu bulucu geç eşleşebilir. Doğrudan fark ölçümüne öncelik ver.
- Kontrol konumlarında gemi sis içinde s=1278 noktasında hareketsizdir. Yerel rota hedefi eski sürümde 45 m ilerideki merkezdir. Yeni sürümde 45 eksi sis yoğunluğunun 21 katı kadar ilerideki güvenli hattır. Fiziksel fener src/port/pier.ts içindeki iskele ekseninden ve lamba konumundan gelir. x=5,45 ve s=1680 kullanılır. Bu iki hedef farklı olabilir.
- check.mjs ölçümleri JSON ve CSV olarak üretir. STRICT=1 ayarı tüm denemeler geçmediğinde sıfırdan farklı çıkış kodu verir. Çan fiziği veya ses olayı yapısı değişirse hedef ve olay okuma işlevlerini gözden geçir. Düdükten sonra yavrunun yanıt vermesi beklenen noktalar rota çanı sayımına girmez.
