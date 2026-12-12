# İZ · Bir anın içinden

**Evren.html** dosyasını çevrimdışı aç. Bir kez **Ses kapalı** düğmesine basarak sesi aç, ardından **Oynat**’ı seç. **İçeri** hareketi tersine çevirir. **Sıfırla** kaskın önüne döner. **H** ekranı temizler. Filmdeki yolculuğun süresi 40 saniyedir. Fiziksel zaman, [8 Nisan 2024 tutulması](https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/) sırasında 18.00 TDB anında sabittir.

## Ölçeği kendin dene

Konum menüsünden **Gezegenler**’i aç. Bir gezegenin ışığına çift tıkla veya menüden **Jüpiter • yakın plan** seç. Tekerlekle uzaklaş, sonra aynı noktanın büyüyüp dünyaya dönüşünü izle. **Işık izleri** düğmesi gezegen işaretlerini, yörünge kılavuzlarını ve temsili küçük cisim kuşaklarını açıp kapatır. Çaplar değişmez. **Karşılaştır** iki uzunluğu böler.

| Sayısal denetim | Sonuç |
| --- | ---: |
| Ay çapı / Dünya çapı | 0,27270 |
| Dünya–Ay merkez aralığı / Dünya çapı | 28,23563 |
| Güneş çapı / Dünya çapı | 109,19778 |
| Dünya–Güneş merkez aralığı / 1 AB | 1,001503 |
| Dünya–Güneş aralığının ışıkla geçilmesi | 499,755 sn |

## Neyi biliyoruz, neyi çizdik?

- **Konum ve boyut** · [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) geometrik vektörleri, JD 2460409,25 TDB, Güneş merkezli J2000 ekliptiği. Sekiz gezegen ve Ay için [ortalama gezegen](https://ssd.jpl.nasa.gov/planets/phys_par.html) ve [uydu yarıçapları](https://ssd.jpl.nasa.gov/sats/phys_par/) kullanıldı. Güneş için [IAU B3](https://www.iau.org/static/resolutions/IAU2015_English.pdf) nominal yarıçapı 695.700 km. Yörüngeler anlık durumdan iki cisim yaklaşımıyla çizildi. [1 AB](https://ssd.jpl.nasa.gov/astro_par.html) tam 149.597.870.700 m. Bir ışık yılı 365,25 günlük ışık yoludur.
- **Yıldızlar** · [David Nash / Astronexus, HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg) içinden 5.000 pc sınırı içinde görünen kadri en çok 6,65 olan veya 36 pc’den yakın 14.539 kayıt. Katalog dönemi konumları, mutlak kadir ve B−V indisi kullanıldı. Özdevinim uygulanmadı. HTML’deki indirgenmiş yıldız verisi [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Noktalar ışık izleridir, genişlikleri yıldız çapını vermez.
- **Uzak yapı** · [Samanyolu merkezi](https://spaceplace.nasa.gov/light-year/en/) yaklaşık 26 bin, [Andromeda](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/) 2,5 milyon, [Üçgen Gökadası](https://science.nasa.gov/asset/hubble/triangulum-galaxy-messier-33-m33/) 2,73 milyon ışık yılı ötede. Sarmal kollar, toz şeritleri, uzak gökadalar ve [kozmik ağ](https://science.nasa.gov/universe/galaxies/large-scale-structures/) tohumlu istatistiksel örneklerdir. [Yaklaşık 92 milyar ışık yılı](https://www.nasa.gov/science-research/astrophysics/how-big-is-space-we-asked-a-nasa-expert-episode-61/) çaplı küre gözlem hacminin bugünkü eş hareketli ölçeğini anlatır. Dış bakış ve parlayan sınır hayalîdir. Evrenin tamamı, genişleme ve geçmiş ışık konisi modellenmedi.
- **Sinematografi** · Metre cinsinden çift duyarlıklı referanslar önce kamera merkezine taşınır. Her katman kendi yerel biriminde GPU’ya gider. Ana sürgü logaritmik rota parametresidir. Yakın geçişlerde sayısal uzaklık ekranda adı verilen merkeze göredir. Astronot ve istasyon tasarım, yüzey yönelimleri ve gölgeler yaklaşık, pozlama ve ses sanatsaldır. [Solar System Scope](https://www.solarsystemscope.com/textures/) yüzey, bulut ve gece dokuları [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ile özel ışıklandırmaya uyarlandı. Three.js MIT lisansı HTML’ye gömülüdür.
