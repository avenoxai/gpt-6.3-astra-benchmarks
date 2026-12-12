# Mistral 07

Mac’te **Mistral.command** dosyasına çift tıkla. Gösteri Chrome’da açılır. Yüklü değilse varsayılan tarayıcı açılır. Ses için **M** tuşuna bas. İmleci hareket ettirince oynatıcı görünür.

Klasördeki tüm dosyaları bir arada tut. Çalıştırmak için Python 3 ve WebGL 2 destekli bir tarayıcı yeterli. Paket kurulumu veya internet bağlantısı gerekmez. Terminal açık kaldığı sürece tarayıcıdan sahneyi yenileyebilirsin. Yerel sunucuyu durdurmak için Terminal’de Control+C kullan.

Finder üzerinden açılmazsa bu klasörde bir Terminal açıp `./Mistral.command` çalıştır.

## Kontroller

| Tuş veya hareket | İşlev |
| --- | --- |
| M | Sesi aç veya kapat |
| R | 40 saniyelik gösteriyi baştan oynat |
| Boşluk | Duraklat veya sürdür |
| C | Takip, profil ve önden görünüm arasında geç |
| Fareyle sürükleme | Uçağın çevresinde serbestçe dön |
| Kaydırma | Yaklaş veya uzaklaş |
| G | Geminin çevresinde serbest bakışı aç veya kapat |
| Çift tıklama | Serbest bakıştan çık |
| W / S | Serbest uçuşa gir ve yüksel veya alçal |
| A / D | Serbest uçuşa gir ve sola veya sağa dön |
| Esc | Gösteri kamerasına dön |
| F | Tam ekranı değiştir. Tarayıcı izin vermezse arayüzü gizle veya göster |
| ? | Kontrolleri göster |

Gösterideki bir ana gitmek için zaman çubuğunu sürükle. Görüntü duraklatıldığında da fareyle çevreyi inceleyebilirsin. Uçuş hareketleri kurmaca. Serbest uçuşta gemi ve su üzerinde otomatik bir yükseklik payı var.

## Sahne ve kaynaklar

Uçaklar, gemi, güverte, figürler, su, kamera hareketleri ve ses bu proje için üretildi. Gösterideki hareket her 1/60 saniyede aynı zaman çizelgesinden hesaplanır. Film kaydında deniz geometrisi, gölge ve kenar yumuşatma kalitesi yükseltilmiştir. Tüm kaynaklar yereldir.

- Three.js r180 ve beraberindeki HDRLoader ile BufferGeometryUtils, MIT lisansıyla dağıtılıyor. Lisans metni [Three-LICENSE.txt](Three-LICENSE.txt) dosyasında.
- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) gökyüzü panoramasını Greg Zaal çekti, Jarod Guest düzenledi. Poly Haven'ın [CC0 lisansı](https://polyhaven.com/license) kapsamında ortam ışığı ve yansımalar için kullanıldı.
