# The Ashen Tide

## İzleme

Arşivi açıp outputs/index.html dosyasını WebGL 2 destekleyen bir tarayıcıda açın. Dosyalar yerel olarak çalışır. Sesi başlatmak için oynat düğmesine basın. Film kamerası, sekiz planı tek bir üç boyutlu sahnede izler.

## İnceleme

- Boşluk tuşu oynatır ve duraklatır.
- Zaman çubuğu 2.400 karenin her birine erişim sağlar. Sol ve sağ oklar birer kare ilerletir. Shift ile birlikte birer saniye atlar.
- O tuşuyla film ve serbest yörünge arasında geçiş yapabilirsiniz. Gövde, Baş ve Pençe düğmeleri seçtiğiniz bölgeyi uçuş boyunca takip eder.
- Sol tuşla sürükleyerek döndürün. Tekerlekle yakınlaşın. Sağ tuşla sürükleyerek bakış merkezini taşıyın.
- M sesi açıp kapatır. F tam ekranı açıp kapatır.

## Sahne

| Zaman | Plan |
| --- | --- |
| 00.00 | Liman ve ilk nefes |
| 05.75 | Kanatların açılışı |
| 11.75 | Göz ve martı |
| 15.75 | Çağrı |
| 20.00 | Pençeler ve ağırlık aktarımı |
| 23.75 | Sıçrayış ve ilk kanat vuruşu |
| 29.00 | Açıkta dönüş |
| 34.25 | Denize çıkış |

## Kaynak

Kaynak modüller work klasöründe. base.js sahneyi ve geometri yardımcılarını, light.js yüzey malzemelerini ve görüntü işlemlerini içerir. skull.js, spine.js ve limbs.js yaratığın biçimini ve hareketini tanımlar. coast.js kıyıyı, film.js kamerayı ve parçacıkları yönetir. viewer.js ve controls.js tarayıcı etkileşimlerini içerir.

İzleyiciyi yeniden derlemek için work klasöründe Node.js ile aşağıdaki komutları çalıştırın.

~~~sh
npm ci
bash build.sh
~~~

Sesin sentez kodu foley.py dosyasındadır. Python, NumPy ve SciPy ile çalıştırıldığında 48 kHz stereo sound.wav dosyasını oluşturur. İzleyici için hazırlanan AAC kopyası outputs/coast.m4a içindedir. Hazır izleyici için bu işlemler gerekmez.

Gerçek zamanlı oynatmanın hızı cihazın grafik işlemcisine bağlıdır. Sabit kare hızında izlemek için MP4 sürümünü kullanın.

Three.js lisansı outputs/THREE-LICENSE.txt dosyasındadır.
