# Alpler • yapım ve doğrulama

Bu 60 saniyelik deneyde dağlar, bitki örtüsü, yerleşim, göl, akarsu, gökyüzü, parçacıklar, kamera, müzik ve efektler kodla üretildi. Tek gözlem girdisi verilen bir dakikalık MP4 oldu. Analizden kurgu zamanları, yaklaşık kamera hareketi, ışık, renk, kompozisyon ve sesin ritmik yapısı aktarıldı. Üretim sırasında görsel model, haricî medya, önceden hazırlanmış doku, coğrafi veri veya ses örneği kullanılmadı.

## Sonuç

| Denetim | Değer |
|---|---|
| Dosya | `24-alps-code-only.mp4` • 143,1 MB |
| Görüntü | H.264, 1920 × 1080, 60/1 fps, yuv420p, BT.709 |
| Kurgu | 26 siyah giriş karesi ve 19 plan, toplam 3.600 kare |
| Süre | 60,000 s. Ses ve görüntü 0,000 s'de başlıyor |
| Ses | AAC, 48 kHz, stereo, kanal başına 2.880.000 örnek |
| Zaman damgaları | 1/60.000 s tabanında kare başına 1000 adım. Atlanan veya yinelenen zaman damgası yok |
| Hızlı başlatma | `moov` 32. baytta ve `mdat` 97124. baytta |
| Dosya özeti | Aşağıdaki SHA-256 değeri tüm MP4 dosyasını kapsıyor |

`8620066dad35c1f86ecf6dfed7b141dd447eaeddf443cd2b37163f25060582d0`

## Görüntü ve hareket

Metal, her planın yüksekliklerini ve eğimden hesaplanan kar dağılımını bellekte oluşturur. Perspektif dönüşümünden geçen yüzeyler ve dallar derinlik sınamasıyla çizilir. Kamera konumu 60 Hz'de hesaplanır. FFmpeg 22 sıkıştırılmış bölümü kare sınırlarında birleştirir. Renk dengesi ve kontrast, aydınlık bölgelerin ayrılıp bulanıklaştırılarak yeniden bindirilmesi, göl açılışındaki pozlama ve siyah giriş aynı akışta yapılır.

Tüm video çözüldü. Kesmeler ve başlangıç siyahı dışında 320 × 180 gri örneklerde birbirinin aynısı olan ardışık kare çifti bulunmadı. Gren piksel farkı üretebildiği için hareket ayrıca köşe takibiyle ölçüldü. 22,400–27,267 s arasındaki planda 480 × 270 ölçümünde üst banttaki yatay hareket 8,51 piksel, alt bantta 37,73 pikseldi. Yakın ve uzak tabakaların farklı kayması kamera hareketine eşlik ediyor.

Aynı çözünürlükte açılışın yatay kayması kaynakta yaklaşık −43,6 piksel, üretilen filmde −45,4 piksel. 19,767 s’de başlayan panoramada sırasıyla −131,0 ve −134,82 piksel. Çayırda kaynağın üst ve alt bantları yaklaşık 1,6 ve 52,1 piksel ilerledi. Üretilen planda yakın ve uzak bantlar arasındaki fark daha küçük. 17,367 ve 49,500 s’deki yol planlarında ileri hareket korunurken kadrajın yatay kayması yön değiştirdi. Orman koridorundaki yaklaşma kaynakta daha yavaş.

## Ses

Piyano tellerinin harmonikleri, birbirinden çok az farklı frekanslara ayarlanan yaylı katmanları, frekansı alçalan davul sesi, rüzgâr ve yankı sıfırdan sentezlendi. FFmpeg üç stereo grubu ayırdı, süzdü, miksledi ve sınırladı. Filmden çözülen sesin örnek tepe değeri -0,446 dBFS, RMS seviyesi -14,714 dBFS. 43. ve 45. saniye başlangıçlı birer saniyelik pencerelerin seviyeleri sırasıyla -30,542 ve -11,127 dBFS. Kaynaktaki büyük açılma bu farkla yeniden yorumlandı.

## Temiz dizin

İlk denetimde bazı arazi pikselleri eşleşmedi. Bu sürüm teslimden çıkarıldı. Tam sayı koordinatları ve her alt pikselde sabit üçgen seçimi kullanan yeni kodla filmin tamamı tekrar üretildi.

Yedi plan için son film üretilirken FFmpeg'e gönderilmeden önce 8 bit RGBA verisi üzerinden SHA-256 alındı. Üretim dosyaları tek tek kopyalandı ve yeni, medyasız bir dizinde bağımsız derleme yapıldı. Aynı kareler bu dizinden yeniden üretildi. Yedi karenin her biri ilk üretimde, ana programın tekrarında ve temiz derlemede bire bir eşleşti. Bu test aynı Mac ve yazılım ortamı için geçerli.

| Kare | Zaman | SHA-256 başlangıcı | Üç üretim |
|---:|---:|---|---|
| 122 | 2,033 s | `e68c9da20bf946f07946` | Eşit |
| 648 | 10,8 s | `fe1eb2c7d89d7c55d2bd` | Eşit |
| 1471 | 24,517 s | `6dc29892d47ee3b42a57` | Eşit |
| 2111 | 35,183 s | `40f1d38336bd95a474ab` | Eşit |
| 2689 | 44,817 s | `23d2bf423476a39d14a1` | Eşit |
| 3185 | 53,083 s | `35f1a4a11af1f4412708` | Eşit |
| 3523 | 58,717 s | `b485b08a3f893fdc5eb7` | Eşit |

Tam özetler, akış bilgileri, zaman ölçümleri ve hareket kayıtları `Alpler-kanit.json` dosyasında. Kaynak arşivinde gözlem betikleri ile üretim kodu ayrı klasörlerde.

## Referansla görülen farklar

- İlk dakikanın kesme zamanları ve genel plan dizisi korundu. Silüetler, vadilerin yerleşimi, binalar ve yollar özgün. Kameranın küçük sarsıntıları ve kuşun uçuşu bire bir izlenmedi.
- Yüksek dağ ve vadi planlarında kayalıklar ile kar lekelerinin biçimi değişiyor. Orman, köy ve yol yakınlarında dalların, çatıların ve kar setlerinin geometrik yapısı seçiliyor. Uzak şehir ve göl kıyısı daha az ayrıntılı.
- Gölün göründüğü anda kameranın eğimi ve hızı yaklaşık. Kıyı çizgisi bazı yerlerde fazla düzgün görünüyor. Sis, su yansımaları ve savrulan kar matematiksel gölgelendirme ile temsil edildi. Işığın ve akışkanların tam fiziksel benzetimi yapılmadı.
- Müzik yaklaşık 97 BPM çevresinde özgün bir düzenleme. Enstrüman tınıları, vuruşlar ve miks kaynak kayıttan farklı. Filmde yazı, arayüz ve filigran yok.
- Erken önizleme ilk çalışan sürümü belgeliyor. Son filmde sırt profili, kar tutuşu, ağaçlar, göl ve renkler yeniden işlendi.
