# Alpler · yalnız kod

60 saniye, 1920 × 1080, 60 kare/s. Bu klasörün üretim girdileri `src/` içindeki metin dosyalarıdır. Metal çalıştırılabilir dosyası, gölgelendirici ve ses sentezi bir referans klibi açmaz. Kaynak video, resim, doku, ses örneği, coğrafi veri, dış servis, model dosyası veya önceden oluşturulmuş bir sahne gerekli değildir.

## Çalıştırma

Bu sürüm Apple Silicon ve Metal için yazıldı. Derleme Command Line Tools ile gelen clang++, Foundation, Metal ve CommonCrypto kullanıyor. İlgili çalışmada Apple M5 Max, Python 3.15.2, NumPy 2.5.5, SciPy 1.18.1 ve FFmpeg/ffprobe 9.1 kullanıldı. FFmpeg libx264 ve yerleşik AAC kodlayıcıyla çalışmalı. Pillow yalnızca kod içindeki küçük görüntü kontrolü ve analiz sayfaları için, OpenCV yalnızca bağımsız hareket analizi için kullanılır.

Arşivi ayrı bir klasöre çıkarın. Aşağıdaki komutlar klasörün kökünden çalıştırılır. Mevcut Mac üzerinde özel bir çevre değişkenine gerek yok. Varsayılan kilit `~/Documents/Codex/2026-12-11/se/work/threejs-batch.lock` dosyasıdır. `gate.py` dosyayı salt okunur açar, aynı dosya tanıtıcısında `fcntl.flock(LOCK_EX)` alır ve alt süreçler bitene kadar tutar. Başka bir Mac üzerinde bu yol yoksa `ALPS_LOCK` değişkenini o bilgisayardaki mevcut ortak kilit dosyasına yönlendirin.

```sh
python3 src/screen.py first
python3 src/finish.py render
python3 src/finish.py proof
python3 src/audit.py
python3 inceleme/verify_motion.py > run/motion.json
```

1. `first` ilk sahneyi sessiz, 960 × 540, 30 fps ve 4,600 saniye olarak üretir. 138 karelik dosyanın tamamı çözülüp denetlenir.
2. `render` videoyu kısa H.264 parçalara ayırır. Plan 14 dört parçaya bölünür. Zaman koordinatı mutlak kare numarasından türetilir. Kaynak özeti aynıysa tamamlanan parçalar sonraki çağrıda korunur. `run/` yalnızca sıkıştırılmış bölümleri, ses miksini ve metin kayıtlarını tutar. Sonuç `outputs/24-alps-code-only.mp4` olur. Farklı bir sonuçla mevcut teslim dosyasının üzerine yazılmaz.
3. `proof` üretim için gereken sekiz metin dosyasını yeni bir geçici dizine kopyalar. Orada yeniden derler, yedi farklı plandan seçilmiş kareleri iki ayrı ikiliyle bellekte üretir ve ilk film üretimindeki SHA-256 değerleriyle karşılaştırır. `run/proof.json` bunu belgeler. Karşılaştırma 1920 × 1080, kanal başına 8 bit RGBA, üstten alta, sıkıştırma ve FFmpeg renk düzenlemesi öncesindedir. Farklı donanım, sürücü ve matematik kitaplıkları bit düzeyinde farklılık yaratabilir.
4. `audit` ffprobe ile bütün kareleri sayar. Video paketlerinde ardışık PTS, süreler, MP4 atom sırası ve ses kanal sayısını denetler. Ardından tüm görüntüyü ve sesi çözüp `run/audit.json` dosyasına plan bazında hareket, seviye ve özet değerlerini yazar.

Şablon görsel veya kare dizisi kullanılmaz. Görüntü Metal komut tamponundan boru üzerinden FFmpeg'e geçer. Video işlerinde iki x264 iş parçacığı ve bir ileri bakış iş parçacığı, tek filtre iş parçacığı, bir seferde bir GPU komut tamponu ve düşük CPU önceliği kullanılır. Ortak kilit, yük, bellek, GPU kullanımı ve boş disk kontrolü girişte uygulanır. Bölüm aralarında ve üretim sırasında disk yeniden kontrol edilir.

## Tekrarlanabilir çizim

İlk kontrol turunda Metal’in standart üçgen çiziminde arazi ve renk verileri aynı kaldığı halde az sayıda son piksel farklı çıktı. Ana sürümde `world.metal/cover` ve `fillCell`, üçgenleri 1/8 piksel biriminde tam sayı koordinatlarına yansıtır. Her piksel için dört ayrı örnek konumunda, katman, sıra, sütun ve üçgen sırasını taşıyan sayısal bir anahtar seçilir. Atomik maksimum alma işlemi GPU iş parçacıklarının yürütülme sırasından bağımsızdır. `terrainF` görünür üçgenin konum ve renk koordinatlarını perspektif düzeltmeli ağırlıklarla yeniden hesaplar. Ağaçların ve yapıların görünürlüğü ortak derinlik alanına göre sınanır. Film için kullanılan kaynak `src/` altındadır.

## Katmanların kaynağı

`s` sıfırdan başlayan plan numarasıdır. Gözlem tablosundaki plan numarasından bir çıkarılır. `k` arka sırttan öne doğru 0, 1, 2, 3 değerlerini alır. Her planın zaman aralığı `alps.mm/cut` ve `screen.py/CUTS` içindedir. Ortak sayısal tohum `S = 240613 + 7919 × s`. Noktasal gürültü için `world.metal/hash` tam sayı karma işlevi kullanılır. Nesne dizisi için `G = 0x572a6c81 + 1301 × s` ve `scene.hpp/Scene::rnd` doğrusal eşlenik üreteci kullanılır.

| Katman | Kod | Başlangıç ve yöntem |
|---|---|---|
| Kamera, odak, eğim, paralaks | `world.metal` • `camera, launch, span, distanceZ, world, project` | Rastgelelik yok. Süre, plan ve kare numarası. Her köşe perspektif ve derinlik sınamasından geçer. |
| Dağ, vadi, sırt geometrisi | `world.metal` • `offset, horn, massif, shape, grid, cover, fillCell, terrainF` | S, k, sıra için S + 193i + 1703k. 4096 × 1792 arazi alanlarında kıvrımlı, kırıklı piramitler ve çok ölçekli aşınım. |
| Kaya, kar dağılımı, rüzgâr, eğim | `world.metal` • `gradient, mountainColor, light` | S ve k kaydırmalı koordinatlar, iki komşuluk ölçeğiyle yüzey eğimi ve çizgisel tabakalar. |
| Arazi gölgeleri ve ortam ışığı | `world.metal` • `sun, shade, light` | Güneş yönünde 40 yükseklik örneği ve üç ölçekli yerel kapanma. Yeni tohum yok. |
| Gök, bulut, bulut gölgesi, vadi sisi | `world.metal` • `skyF, air, atmosphere, mountainColor` | S, küresel karma alanı ve plan süresi. Rüzgârla ilerleyen gürültü, irtifa ve mesafe. |
| Uzak orman, tarla, şehir, göl | `world.metal` • `woodsAt, plain, mountainColor` | S ve k, tarla hücresi, kıyı yüksekliği ve parıltı açısı. |
| Ağaç, kar yüklü dal, çıplak dal | `scene.hpp` • `make, fir, twig, bare, crown` | G. Yükseklik yüzeyine bağlı 3B gövdeler, radyal dal halkaları, küçük dallar ve ayrı kar yüzeyleri. |
| Ev, çatı, kabin hattı, çit | `scene.hpp` • `make, chalet, box, roadside` | G ve plana özgü koordinatlar. Deliksiz basit cephe hacimleri, saçak, cam, baca ve direkler. |
| Yol, lastik izleri, kar setleri | `scene.hpp` • `center, pavement, floor` ve `world.metal` • `road` | Analitik kesit ve yüzey koordinatından gürültü. Kamera yol geometrisinin içinde ilerler. |
| Akarsu, taş ve kıyı | `scene.hpp` • `roadside, pavement` ve `world.metal` • `road` | G, dünya koordinatları, dalga ve zaman. |
| Nesne ışığı ve düşen gölgeler | `alps.mm` • gölge geçişi, `world.metal` • `shadowV, shadowUV, occlusion, geoF, terrainF` | Yeni tohum yok. Güneş yönünde 3072² derinlik alanı ve karşılaştırmalı örnekleme. |
| Kuş, buz parçacığı, savrulan kar, hare ve ince gren | `world.metal` • `bird, flakes, atmosphere, expose` | Analitik kanat hareketi, hücre karması, kare numarası × 157. |
| Renk, parlama kompoziti ve kesmeler | `screen.py` • `grade` ve `finish.py` • `filters, sections, render` | BT.709 dönüşümü, renk dengesi, eğri, FFmpeg split/lut/gblur/blend ile parlak katman, açılış siyahı ve birleştirme. |
| Piyano, yaylı, bas, darbe ve rüzgâr | `music.py` • `piano, section, drum, swish, noise, hall` | NumPy PCG64 başlangıcı 910240. Frekans, üstel sönüm, zarflar, süzülmüş gürültü ve sentezlenmiş yankı. |
| Stereo miks | `finish.py` • `mixdown` | FFmpeg pan, filtreler, amix, kompresör, sınırlayıcı ve AAC. 48.000 örnek/s, kanal başına 2.880.000 örnek. |

`inceleme/` altındaki betikler yalnızca özgün gözlemin nasıl yapıldığını belgeler. Üretim dizini onları çağırmaz. İlk üç betiğin girdisi `REF` çevre değişkeniyle belirtilen 60 saniyelik kesittir. Son betik `verify_motion.py` yalnızca bitmiş filmi okur. `look.py diff` ardışık farkları, `motion.py` hareket istatistiğini, `sound.py` saniyelik frekans ve enerji özetini hesaplar.

## Önizlemeyi yeniden üretme

Paylaşılan erken önizlemenin ardından dağlar, ormanlar ve renkler geliştirildi. Ana kaynakla `first` çağrısı son sürümün ilk planını oluşturur. Erken önizlemenin sürücüsü, geometrisi ve gölgelendiricisi ayrı korunmuştur. Bu erken sürümde bazı çizim tekrarlarında birkaç piksel farklı olabiliyordu. Ham kare özeti denetimi düzeltilmiş nihai film için geçerlidir. Onları yeniden üretmek için boş bir alt klasörde aşağıdaki adımlar kullanılabilir.

```sh
mkdir -p erken/src
cp src/build.sh src/screen.py src/gate.py erken/src/
cp onizleme/alps.mm onizleme/scene.hpp onizleme/world.metal erken/src/
python3 erken/src/screen.py first
```

## Hareket ölçümü

`inceleme/verify_motion.py` 60 Hz çıktının çift numaralı karelerinden 480 × 270 çözünürlüklü gri örnekler seçer. 0,2 saniye aralıklarla takip edilen köşelerden benzerlik dönüşümünü ve üç yatay bandın medyan hareketini biriktirir. Pozitif x sağa, pozitif y aşağıya karşılık gelir. Optik akıştaki ölçek toplamı yaklaşık bir değerdir. Hızlı dönüş, kadrajdan çıkan noktalar ve sis ölçümü etkileyebilir. `audit.json` tüm kareleri, `motion.json` ise seyrek ölçümün sonuçlarını içerir.
