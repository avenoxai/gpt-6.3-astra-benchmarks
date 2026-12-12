# İlk ve son sürüm için karşılaştırma şeritleri

[İki düzenin dört sahnedeki görünümü](../../qa/caption/overview.jpg)

Soldaki **İki Balık** düzeni (`balik`) tek sahne adını gösteriyor. Özellikle iki saniyelik köşk kesitinde okumak daha kolay. Sağdaki **Hat** düzeni (`hat`) durakları birlikte gösterip o anki sahneyi yıldızla işaretliyor. İki tasarımda da sürüm adlarının rengini ve boyunu eşit tuttum. Balıklar, yıldız, çizgiler ve oyun adı `src/mark.ts` içindeki özgün çizimlerden geliyor. Georgia ve Avenir Next oyunun yazı aileleri.

| Süre (sn) | 60 fps kareler | Sahne | İki Balık | Hat |
| --- | --- | --- | --- | --- |
| 0 ile 6 | 0..359 | İskele | [PNG](../../qa/caption/balik/iskele.png) | [PNG](../../qa/caption/hat/iskele.png) |
| 6 ile 8 | 360..479 | Kaptan köşkü | [PNG](../../qa/caption/balik/kosk.png) | [PNG](../../qa/caption/hat/kosk.png) |
| 8 ile 14 | 480..839 | Kemerli hat | [PNG](../../qa/caption/balik/kemer.png) | [PNG](../../qa/caption/hat/kemer.png) |
| 14 ile 20 | 840..1199 | Kavuşma | [PNG](../../qa/caption/balik/kavusma.png) | [PNG](../../qa/caption/hat/kavusma.png) |

## Yerleşim

Her RGBA PNG 3840 × 1440 piksel. Üstte 0..179 ve altta 1260..1439 satırları opak. Ortadaki 180..1259 satırları tamamen saydam. Video girişleri 1920 × 1080, 60 fps, yuv420p, sınırlı BT.709 olmalı. İlk sürüm (0, 180), son sürüm (1920, 180) konumuna gelir. İki kaydın başlangıç kareleri ve uzunlukları eşleşmeli.

`stack.ffgraph` tek bir sahnenin iki videosunu doğal boyutlarında birleştiriyor. PNG’den üst ve alt şeridi alıp yalnızca bu şeritlerin renk biçimini dönüştürüyor. Şeritleri bir kez çözüp yineliyor. Kısa video bittiğinde çıkış duruyor. Şu komut proje dizininden bir sahnenin statik kontrolünü yapar. Video dosyası üretmez.

```sh
ffmpeg -i "$ILK" -i "$SON" -framerate 60 -i qa/caption/balik/iskele.png \
  -filter_complex "$(cat tools/compare/stack.ffgraph)" \
  -map '[comparison]' -frames:v 1 -f null -
```

## Yeniden üretim ve doğrulama

```sh
node --import tsx tools/compare/render.mjs
node tools/compare/check.mjs
```

İlk komut yerel Chrome ile çevrimdışı çalışır. Tüm PNG’leri ve [saydamlık kontrollerini](../../qa/caption/mattes.json) üretir. Her PNG’nin ortasında tam 4.147.200 saydam piksel var.

İkinci komut FFmpeg ve ImageMagick kullanır. Yalnızca deneme için `qa/r3/lock-a` altındaki 768 × 432 kayıtların her iki tarafını aynı oranda 1920 × 1080 boyutuna getirir. Her sahneden eş zamanlı bir kare çifti seçer. [Piksel kontrolü](../../qa/caption/pixels.json), her düzen ve her tarafın Y, U ve V düzlemlerini son kodlamadan önce referans kareyle SHA-256 üzerinden karşılaştırır. 16 örneğin tümü eşleşti. [Süre kontrolü](../../qa/caption/clock.json), Kaptan köşkü kaydında her iki şeridin 120 kare boyunca sabit kaldığını doğrular. JPEG dosyaları görsel deneme içindir.

## Teslimde kullandığım yöntem

Proje kökünden çalıştır. 4076 ilk sürümü, 4176 son üretim derlemesini göstermeli. Yerel `v0` etiketi varsa ilk sürümün kaynakları `mkdir -p qa/cache/v0 && git archive v0 | tar -x -C qa/cache/v0` ile alınır. İlk çekim için aynı bağımlılıkları kullan. Her sahnenin ilk anına varana kadar o sürümün gerçek simülasyonunu `qa/inner.json` girdileriyle çalıştırıyorum. Yeni simülasyonun ivmelenmesi, dümen tepkisi ve yanaşma mesafesi değiştiği için yeni çiziciye ilk sürümün tam hareket durumunu veriyorum. Aynı girdinin tekrar oynatımı iki motorun fizik farkını ölçmek için kullanılmıyor. Çiftte yalnız dünya ve çizim farkı var. Ses iki görüntünün ortak zamanına göre yapılmış tek düzenleme.

```sh
node --import tsx tools/paired.mts qa/final/lock 1920
python3 -B tools/compare/release.py qa/final/lock
python3 -B tools/compare/halves.py qa/final/lock
```

`metrics.json` girdiyi, konum dizisini ve birbirine eş iki lens dizisini SHA-256 ile kaydediyor. Her iki sürümün 1.200 karesinde poz, hız, direksiyon, zaman ve iz geçmişi kontrol ediliyor. İki tarafa da 1920 × 1080 pencere veriliyor. PNG'lerin yalnız kenarları kullanılıyor. Renk aralığı, aktarım ve matris aynı kalıyor. Tek kodlama sonrası 3840 × 1440 görüntünün iki tarafını tekrar kesip 2.400 orijinal kaynak karesiyle piksel düzeyinde karşılaştırıyorum. `halves.json` sonuçları, `decoded.json` her kare, geçiş ve ses eşleşmesinin kontrolünü, `listen.json` aynı dosyanın seviye ve kuyruk raporunu içerir.
