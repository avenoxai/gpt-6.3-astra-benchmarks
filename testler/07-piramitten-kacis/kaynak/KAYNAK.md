# Piramidin Kalbi

Oyunun bitmiş sürümü tek HTML dosyasından açılır. Bu klasör oyunu düzenlemek ve filmi yeniden üretmek içindir. Ekrandaki model ve dokular JavaScript ile üretilir. Harici görsel, model veya ses örneği kullanılmadı.

## Yerel derleme

Node.js, npm ve Google Chrome kullanıldı. Three.js, esbuild, Playwright Core ve ws sürümleri paket kilidinde kayıtlıdır. Film üretiminde ayrıca FFmpeg ve ffprobe kullanılır.

```sh
npm ci
node build.cjs
node test.cjs
```

Oluşan `Piramidin Kalbi.html` dosyasını Chrome’da aç. W ile başla. WASD veya yön tuşları hareket eder. Boşluk zıplatır. R yeniden başlatır. P kayıtlı koşuya geçer. M sesi açar ve kapatır.

## Hareket kaydı ve ses

`sim.mjs` hem oyuncu hem tekrar için aynı 120 Hz simülasyonu çalıştırır. `replay.json` her değişimde simülasyon adımını ve o andaki tuş bitlerini saklar. İleri 1, geri 2, sol 4, sağ 8 ve zıplama 16 değerini taşır. `record.mjs` bu tuşları kullanarak koşuyu oynar ve ancak başarıyla bitince kaydeder. `events.json` adım ve iniş zamanlarını tutar.

`sound.py` efektleri, stereo yankıları ve müziği üretir. Python 3, NumPy, SciPy ve FFmpeg gerektirir. Oyunun ses dosyaları pakette hazırdır. Filmin 48 kHz miksini yeniden oluşturmak için aşağıdaki komutları çalıştır.

```sh
node record.mjs
python3 sound.py
node build.cjs
```

## Çekim ve kontrol

```sh
node film.cjs
python3 verify.py
```

Tek bir Chrome sekmesinde gölgelendiriciler önceden derlenir. Her görüntü için iki fizik adımı çalıştırılır. İlk kare başlangıç durumudur. Ham RGBA verileri bir önceki aktarım onaylandıktan sonra FFmpeg’e gönderilir. Kareler diske açılmaz. Video bu klasörde zaman damgalı bir MP4 olarak oluşur. `rendition.json` ham karelerin SHA-256 özetlerini ve koşu sonucunu saklar. `verify.py` kodlanmış filmin akışlarını, benzersiz karelerini ve ses tepesini denetler. `node film.cjs --preview` hızlı önizleme üretir.

## Sahne

- `engine.js` ışık, gölge, atmosfer ve görüntü işleme
- `shape.js` üç boyutlu geometri ve kabartmalar
- `world.js` dönen oda, platformlar ve yükselen kum
- `outside.js` piramit, çöl, nehir ve şehir
- `hero.js` karakter, ters kinematik ve kumaş hareketi
- `fx.js` toz, kum, dökülen taş ve parıltılar
- `main.js` kamera, klavye ve sabit zaman adımları
- `sound.js` etkileşimli oynatım sırasında adım, iniş ve ortam sesleri

Three.js’in MIT lisansı THREE-LICENSE.txt dosyasında ve derlenmiş HTML içinde bulunur.
