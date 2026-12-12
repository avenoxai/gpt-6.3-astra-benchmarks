# Son Vapur | Bulut İskelesi

Saat 23.50. İki Balık İskelesi'nden son kez kalkıyorsun. Bulutun içinde yolu kaybedersen makineyi kıs ve düdüğü çal. Kulaklıkla sağdan ve soldan gelen çanları daha kolay ayırt edebilirsin.

## İlk sefer

Mac'te **SON-VAPUR.command** dosyasını çift tıkla. **Oyun** klasörü başlatıcının yanında kalsın. Tarayıcı açılınca **Sefere başla** ile çay bardağından başla. Dönüşte **Dümene geç** ile açılışı atlayabilirsin. Açılış sırasında Enter veya boşluk da aynı işi yapar.

Hazır paket için internet veya npm gerekmez. Başlatıcı, Mac'teki `/usr/bin/python3` ile yalnız bu makinede çalışan yerel bir sunucu açar. İlk adres `http://127.0.0.1:48774/`. Bu adres doluysa Terminal'de görünen adresi kullan. Tarayıcı varsayılanınla açılır. Oyun Chrome'da WebGL 2 ve donanım hızlandırması ile denendi. Oyundan çıkınca sekmeyi kapat, Terminal'e dön ve Control+C ile sunucuyu durdur.

| Tuş | İşlev |
| --- | --- |
| W veya ↑ | İleri makine |
| S veya ↓ | Yavaşla, basılı tutarsan geri çık |
| A, D veya ←, → | Dümen |
| Space | Düdük. İkinci çağrı için altı saniye bekle |
| C | Kaptan köşkü ve takip kamerası |
| Fare | Sürükle ve etrafa bak. Çift tıkla ve bakışı sıfırla |
| R | Güvenli noktaya dön |
| Esc | Duraklat veya devam et |
| F | Tam ekran |
| H | Göstergeleri ve ipuçlarını aç veya kapat |
| Enter | Biletten sonra yeni sefer. Kavşakta diğer hattın ipucu gelir |
| P | Menüde veya molada son tamamlanan seferin kaydını aç |

Sesi sağ üstteki sürgüden ayarla. **Sinematik** tarayıcı penceresinin CSS piksel ölçüsünde çalışır. Retina ekranda bu değer panelin fiziksel piksel sayısından düşük olabilir. **Dengeli** 16∶9 görüntüyü en çok 1600 × 900 pikselde çizer. Göstergeler tam boyda kalır. Takılma yaşarsan önce Dengeli'yi seç. Yüksek GPU kullanan başka işler açıksa kare süreleri değişebilir.

## Seyir defteri

- Sol taraftaki altın fenerler dar kemerli kanala, sağdaki turkuaz fenerler uzun dış hatta çıkar. Yolu kavşakta dümenle sen seçersin. Akıntıyı bulmak için balık tulumlarına ve fener dizilerine bak.
- Siste tiz çan yakındaki güvenli geçidi, pes çan uzaktaki iskeleyi gösterir. Fareyle başka yöne baksan bile sesi teknenin burnuna göre dinle.
- Yanaşırken iskele sağında kalsın. Gazı erkenden bırak. Gövdeyi kıyıya paralel tut, hızı 5 knot'ın altına indir. Geri sekersen önce ileri tuşunu bırak. Yavaşça tekrar dene.
- Son sefer ve ayarlar aynı tarayıcıda, aynı yerel adreste saklanır. Gizli pencere kapanınca kayıt kaybolabilir.

## Kaynakla çalışmak

Hazır paketi Terminal'den açmak için teslim klasöründe `./SON-VAPUR.command` çalıştır. Kaynağı değiştirmek için proje dizininde aşağıdaki komutu kullan. İlk kurulumda npm paketlerine erişim gerekebilir.

```sh
npm ci && npm run dev -- --host 127.0.0.1
```

Üretim ve testler için `npm test && npm run build` çalıştır. Yerel üretim önizlemesi `npm run preview -- --host 127.0.0.1 --port 4176 --strictPort` ile başlar. Bu proje Node.js 26.14.0 ile doğrulandı. Blender kaynakları `art/models`, yerel oyun modelleri `public`, oyun `src`, çekim ve test araçları `tools` altında.

Varlıkların kaynakları LICENSES.md içinde. Dağıtılan bağımlılıkların bildirimleri THIRD-PARTY.txt dosyasında. QUALITY.md yedi kalite turunu tarih, ölçüm ve görüntü kanıtlarıyla kaydeder.

## Teslim klasöründe

**final** içinde SON-VAPUR-4K60.mp4 (48 saniye), KESINTISIZ-SEFER.mp4 (4 dakika 25 saniye) ve ILK-VE-SON.mp4 (20 saniye) var. **4K** altındaki altı PNG oyun kamerasıyla çekildi. **01-kurgu** içinde QUALITY.md, bağlantılı deneme dosyaları, qa/r7/results.md, iki performans grafiği ve Denetim klasörü var. **KAYNAK.zip** oyun ve üretim kaynaklarını, **materyal/v0.zip** dondurulmuş ilk sürümü içerir. Günlüğün tüm bağlantıları için teslim klasöründeki kopyayı veya yerel proje dizinini kullan.

Test sürücüsü gerçek tarayıcıya tuş ve fare olayları gönderdi. Kesintisiz sefer, bu kaydın tam 60 Hz ile oyunun kendi kamerasından yeniden çizilmiş halidir. Menü ve yükleme süresi yok. Açılış, bütün sürüş, göstergeler ve son bilet var. Canlı performans süreleri video dosyasından ölçülmedi.

Karşılaştırmanın iki yanında aynı ilk seferin tuş kaydı, gövde hareketi, zamanları, kamera ve lensi var. Dümen ve sürüklenme fiziği değiştiği için yeni çiziciye ilk sürümün hareket durumları veriliyor. İki taraf ilk sürümün özgün 16∶9 oranını koruyor. Tek ses düzenlemesi iki görüntüye eşlik ediyor.

## Tekrar üretim

Yerel kaynaktaki v0 etiketi d9f8860, yedinci tur 2a45184. Çekim için yerel Chrome, WebCodecs, FFmpeg ve ImageMagick kullanıldı. Ek denetimler Python, NumPy, SciPy ve OpenCV gerektirir. Makinede oyun için gereken kurulu fontlar küçük dizgi farkları yaratabilir.

Üretim önizlemesi 4176 üzerinde açıkken `bash tools/release.sh trailer` ile F kurgusunu, `bash tools/release.sh trip` ile oynanışı, `bash tools/release.sh photos` ile kareleri yeniden üretebilirsin. Karşılaştırma için ilk kaynak ağacının `qa/cache/v0/src` altında olması ve ilk sürümün 4076 üzerinde çalışması gerekir. Ardından `bash tools/release.sh comparison` çalışır. Test aşamaları `trailer-test`, `trip-test`, `comparison-test`. Bunlar aynı çalışma dosyalarını yeniden yazar. Denemeleri ayrı bir kopyada yap.
