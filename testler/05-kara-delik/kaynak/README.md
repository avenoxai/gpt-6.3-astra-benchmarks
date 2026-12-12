# Sınır

Kırk saniyelik tek kamera yolculuğu ve etkileşimli Three.js sahnesi. Hazır Sinir.html dosyasını Chrome’a sürükleyip **Yolculuğu başlat** düğmesine bas. İnternet veya yerel sunucu gerekmez. Donanım hızlandırma ve WebGL 2 gerekir. Filmle aynı kadraj için 16∶9 bir pencere kullan.

## İzlerken

- Soluk mavi girdabı izle. Yaklaşık 23,4 saniyede ve son saniyede uzak taraftaki aynı kaynak hem üstte hem altta görünür. O anlarda duraklatıp kamerayı biraz yukarı sürükleyerek görüntülerin nasıl ayrıldığını inceleyebilirsin.
- **Boşluk** oynatır veya duraklatır. Zaman çizgisiyle istediğin ana geç. Ok tuşları, bir kaydırıcı seçili değilse bir saniye ileri veya geri götürür.
- Sürükleme ve **Yörünge** ile **Eğim** kaydırıcıları gözlemciyi hareket ettirir. Eğim, diskin normaline göre ölçülür. Tekerlek veya izleme dörtgeni görüş açısını değiştirir. **R** kamera rotasına döner.
- **M** sesi, **H** denetimleri, **F** tam ekranı açıp kapatır. Hareket sırasında denetimler kendiliğinden gizlenir. İmleci hareket ettirmen yeterli. Oynatmaya yeniden bastığında yolculuk başa döner.

## Sahnenin yapısı

**geo.js** dönmeyen bir kara delik için Schwarzschild ışık yollarını hesaplar. Geometrik birimlerde u = 1/r için u″ = 3u² − u denklemi dördüncü dereceden Runge–Kutta ile çözülür. Tablo kritik çarpma parametresi 3√3 M yakınında daha sık örneklenir. Gözlemci uzaklığı her karede güncellenir. Filmde 25 M’den 60 M’ye çıkar. Hareket eden bakış noktası her anda sabit duran yerel bir gözlemci gibi ele alınır.

**lens.frag** her görüş ışınını kendi yörünge düzleminde izler. Diskle en fazla üç kesişimi örnekler. Yakın katman için üç yükseklik örneği kullanır. Mavi girdap 9,3 M yarıçapında tek bir açısal koordinatla tanımlanır. Çoklu görüntüler, bu tek kaynağın farklı ışık yollarından örneklenmesiyle oluşur. İçte kalan yüksek dereceli görüntülerin enerjisi sıkıştırılır. Piksel genişliğine göre süzülen analitik bir çizgi ince foton halkasını destekler.

**stars.js** gökyüzündeki 107.000 noktanın iki olası görüntüsü için ışık tablosunun kaçış dalını tersine çevirir. Galaksi ve uzak gaz bulutları sonsuzdaki yön alanında örneklenir. Işık önce mercekten geçtiği için bu yön kameradan çıkan ışının başlangıç yönünden farklıdır. Nokta büyüklükleri ve parlaklıkları, titreşimi sınırlamak için sınırlandırılır.

**scene.js** sonlu uzaklıktaki gözlemcinin konumunu, disk saatini, HDR ışımayı ve filmin pozlamasını yönetir. Kameranın hareketi kesintisizdir. İki hizalanmayı görünür kılmak için disk saati kademeli olarak yavaşlar. Tarayıcıda tek örnekle çalışır. Filmde her karenin ilk yüzde 42’sine yayılmış dört alt örnek hem zaman hem piksel konumu bakımından farklıdır. 60 Hz zaman çizgisinin her karesi bağımsız olarak hesaplanır.

**matter.py** akış, gökyüzü ve sarmal galaksi dokularını tohumlu gürültü ve yıldız dağılımlarından üretir. **score.py** aynı hareket eğrilerini kullanarak stereo sesi sentezler. Film ve uygulama aynı ses tasarımının ayrı AAC kodlamalarını kullanır. Hazır görüntü, video veya ses kaydı kullanılmadı.

## Fiziksel sınırlar

Bu bir görselleştirme. Diskin yapısı, diferansiyel dönme ve yerel girdaplar üzerinden modellenir. Plazmanın manyetik alanı ve akışkan dinamiği çözülmez. Yörünge kaynaklı yönlü Doppler etkisi, zaman genişlemesi ve kütleçekimsel kırmızıya kayma sıcaklık ve parlaklıkla yaklaşık eşlenir. Mavi renk girdabın izlenebilmesi için bilinçli olarak vurgulandı. Kara deliğin dönüşü, hareketli kameraya özgü hız etkileri ve farklı ışık yollarının yolculuk süreleri arasındaki fark hesaba katılmaz.

Yöntem için teknik okuma olarak Éric Bruneton’un [Real-time High-Quality Rendering of Non-Rotating Black Holes](https://arxiv.org/abs/2010.08735) makalesinden yararlanıldı. Proje kendi ışın tablosunu, shader kodunu ve görsel kaynaklarını kullanır. Three.js lisansı hem HTML’de hem THREE-LICENSE.txt içinde bulunur.

## Kaynaktan çalıştırma

Bu kaynak klasöründe Node.js 22 ve npm ile aşağıdaki komutları çalıştır. Hazır HTML’yi kullanırken bu adımlara ihtiyaç yoktur.

```sh
npm ci
npm test
npm run bundle
node check-ui.mjs Sinir.html
```

Test, yerel Chrome’u çevrimdışı çalıştırır. Işın testi seçili 21 çarpma parametresinde taranan toplam açıyı bağımsız sayısal integralle karşılaştırır. Bu örneklerde en yüksek mutlak fark 0,000099 radyandan küçüktür. Bu sınır, tüm görüntüye veya kritik değere keyfi ölçüde yakın ışınlara genellenemez.

Film için macOS üzerinde Google Chrome, FFmpeg’in libx264 ve AAC kodlayıcıları, Python 3, NumPy, SciPy ve Pillow gerekir. Dokular ve tarayıcı sesi arşivde hazırdır. Yeni bir kaynak kopyasında şu adımlar ses ana dosyasını ve filmi üretir.

```sh
sh sound.sh
sh film.sh yeni-film.mp4
python3 verify.py yeni-film.mp4 60
```

Dokuları da baştan üretmek istersen önce `python3 matter.py`, sonra `python3 matter.py sky` çalıştır. Film komutu yerel bağlantı üzerinden tek kareyi FFmpeg’e gönderir, aktarım onayını bekler ve sonraki kareye geçer. Ara kare dosyaları oluşturmaz. Hedef dosya zaten varsa FFmpeg üzerine yazmaz.
