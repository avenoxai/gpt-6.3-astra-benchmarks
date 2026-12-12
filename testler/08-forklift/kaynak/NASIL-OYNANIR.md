# DEPO · B-07

Klasördeki **index.html** dosyasını Chrome’da aç. İnternet, sunucu ve kurulum gerekmiyor. İlk tuşa bastığında ses açılır. Oyun tek bir teslimat üzerine kurulu. Depodaki diğer paletler sabit engel.

## Bir tur

1. Başlangıçta çatallar paletle aynı hizada. **W** ile ilerle. Son metrede **Shift** basılı tut. Sol alttaki harita yaklaşınca çatal girişlerini büyütür. İki çatal da girdikten sonra **E** ile yaklaşık 40 cm kaldır. **F** aynı işlemi hidrolikle yapar.
2. Haritadaki sarı kesikli hattı izle. Arka tekerlekler yön verdiği için kuyruk dönüşün dışına açılır. Koridorun ortasına geldiğinde sağa geçip **B-07** işaretine paralel hizalan. Üst kamera için **O** tuşuna bas.
3. Rafa birkaç metre kala dur. **X** ile direği dikleştir. Çatalı **2,10 m** seviyesine kaldır. Yanaşırken paletin merkezini iki sarı çizginin ortasına getir. Hedef merkezden en fazla **11,5 cm** sapma ve **4,5°** altında açı.
4. **Q** ile çatalları **1,96 m** seviyesine indir. Yük 1,91 m yüksekliğindeki rafa oturunca düz şekilde geri git. Görev ancak çatallar paletten çıkınca tamamlanır.

| Tuş | İşlev |
|---|---|
| W / S veya ↑ / ↓ | İleri / geri |
| A / D veya ← / → | Sola / sağa dön |
| Shift | Hassas hız ve hidrolik |
| Boşluk | Fren |
| E / Q | Çatalı kaldır / indir |
| T / Y / X | Geri eğ / öne eğ / dikleştir |
| F | Bulunduğun aşamaya uygun çatal yüksekliğine git |
| C | Kabin ve takip kamerası arasında geç |
| V | Çatal girişini veya yükü yandan izle |
| O | Üst kamera |
| Fareyle sürükle / tekerlek / çift tık | Etrafına bak / takip mesafesini değiştir / bakışı ortala |
| P | Örnek teslimatı canlı sahnede izle veya sürüşe dön |
| H / M / R | Tuş yardımını gizle / sesi kapat / yeniden başla |

**F** ile yükseklik ayarlanırken araç frenler. Bu işlev aracı yönlendirmez. Paletin altına girmeden kaldıramazsın. Yükü zemine bırakmak için direği dikleştir ve **Q** ile çatalı 5–6 cm’ye indir. Geri çıktığında palet bıraktığın yerde kalır.

## Dosyalar

Oynamak için `index.html` ve `lib` klasörünü bir arada tut. `src` oyun ve sahne kaynaklarını, `assets` yerel malzemeleri, `film` tekrar sürücüsünü kullanan render ve test araçlarını içerir.

Kaynak kodunu değiştirmek istersen bu klasörde Node.js ile `npm ci`, ardından `npm run build` çalıştır. Fizik ve teslimat testleri için `npm test` yeterli.

### Filmi tekrar üretmek

Film dışa aktarımı uzak Linux GPU için yapılandırıldı. Chromium veya Chrome, Vulkan destekli GPU, Node.js 22 ve FFmpeg gerektirir. Proje kökündeki REMOTE_RENDER.md dosyasındaki kurulumu kullan.

```sh
mkdir -p render
node film/audio.mjs render/job.f32
node film/render.mjs render
```

Sürücü her saniye 120 sabit simülasyon adımı kullanır. Her iki adımda bir 1920 × 1080 kareyi WebGL’den alır. Kareleri tek sıra halinde FFmpeg’e gönderir. Kodlayıcı hazır olmadan sıradaki kareyi istemez. Tamamlanan `render/master.mp4` dosyasının yanında ham karelerin SHA-1 özetleri bulunur. Mevcut dosyanın üzerine yazılmaz. `--preview` seçeneği 640 × 360, 12 fps hareket kontrolü içindir.

### Malzemeler ve lisanslar

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) MIT lisansıyla kullanıldı. Lisans metni `lib/THREE-LICENSE.txt` dosyasındadır.
- [Concrete Floor](https://polyhaven.com/a/concrete_floor) — eye-candy.xyz. Betonun renk, normal ve pürüzlülük haritaları.
- [Rough Wood](https://polyhaven.com/a/rough_wood) — Rob Tuytel. Palet ahşabının renk haritası.
- [Hangar Interior](https://polyhaven.com/a/hangar_interior) — Dimitrios Savva ve Jarod Guest. Ortam aydınlatması ve malzeme yansımaları.

Poly Haven malzemeleri [CC0](https://polyhaven.com/license) kapsamında kullanıldı. Ortam haritası arka plan olarak çizilmez. Araç, depo, yükleme alanı, ambalajlar ve sesler bu simülasyon için kodla üretildi.
