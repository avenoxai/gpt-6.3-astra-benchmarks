# SON VAPUR ses denetimi

Python 3, NumPy, FFmpeg ve ffprobe gerekir. İlk ses izini yerel CPU ile çözer. Bu iz stereo olmalı. Kaynak medya değişmez. Kodlama sonrası oluşabilecek farkları görmek için hem WAV'ı hem de kullanıcıya gidecek MP4'ü ölç.

## Fragman

Proje kökünde çalıştır. Örnekteki dosya adını gerçek çıkış yoluyla değiştir.

```sh
python3 tools/sonar/check.py "fragman.mp4" \
  --duration 48 --rate 48000 --cuts 6,12,22,30,37,46 \
  --range 6:12 --range 37:46 --range 46:48 \
  --max-tp -1 --strict --json qa/sonar/fragman.json
```

`--max-tp -1` örnek bir tercih. Varsayılan üst sınır 0 dBTP. Süre ve ses/görüntü sınırları için varsayılan tolerans 1 ms. Daha esnek ölçüm için örneğin `--tolerance-ms 16.667` kullanılabilir.

`--range 37:46` bölümü betimler. Örneğin yalnız motor ve rüzgar kalıyorsa RMS ile sessiz blok oranına bak. Tam sessizlik hedeflediğin bir bölüm varsa ayrıca `--quiet 43.25:43.60` ekle. Bu örnek saniyeleri kendi kurguna göre değiştir. İki seçenek de tekrarlanabilir.

Tüm zamanlar ilk çözülen ses örneğinden başlar, saniye cinsindendir. Aralığın başı dahil, bitişi hariç tutulur. Ondalık ayracı noktadır. Geçişler dosyanın içinde olmalı. Baş ve son örnekler otomatik ölçülür.

## Sonuçları okuma

| Alan | Ölçüm |
| --- | --- |
| `timeline` | Gerçek örnek sayısı, frekans, iz ve video süreleri, A/V sınır farkı. Pozitif fark sesin daha geç başladığını veya bittiğini gösterir. AAC'de kod çözücüye bağlı son paket dolgusu ayrı tutulur. |
| `pts_discontinuities` | Ses karelerinin zaman damgaları ile beklenen örnek konumu arasındaki boşluklar ve çakışmalar. Bir boşluk bulunursa sonraki PCM zamanları video zamanından sapabilir. |
| `ebu_r128` | FFmpeg ebur128 ile programın tümünde LUFS-I, LRA ve gerçek tepe, 0,1 birim çözünürlük. Sadece gerçek tepe kolunda başa ve sona 128 sessiz örnek eklenir. Bu sayede son örnek de ölçülür. Süre ve LUFS hesapları özgün uzunluğu kullanır. |
| `signal` | PCM örnek tepesi ve RMS, kanal tepeleri ve zamanları, DC, tam ölçeği aşan örnek sayısı, L/R korelasyonu, tepe/RMS farkı ve 100 ms blok RMS düzeylerinin P90 ve P10 farkı. Pozitif R−L sağın daha güçlü olduğunu gösterir. |
| `ranges` | Her aralıkta tepe, RMS, kanal dengesi, sessizlik oranı ve sessiz bölgeler. `--quiet` her iki kanalda tüm 10 ms RMS bloklarının `--silence-db` altında kalmasını ister. Varsayılan eşik −55 dBFS. Son kısa blok da hesaba katılır. |
| `silence`, `left_only_silent`, `right_only_silent` | İki kanal birlikte veya yalnız bir kanal eşik altındayken bulunan bölgeler. `--min-silence-ms` listelenecek en kısa bölgeyi seçer. Varsayılan 80 ms. Sessizlik oranı ve `--quiet` denetimi bu süreden bağımsızdır. |
| `cuts` | İstenen sınırdaki örnek adımı, ±2 ms içindeki en büyük adım ve iki yandaki 50 ms RMS farkı. `jumps_50ms` tüm kayda ayrıca 5 ms aralıklarla bakar. En az 12 dB değişen, yüksek tarafı −42 dBFS ve sessizlik eşiğinin üstündeki geçişleri listeler. Fark hesabı alt sınırı −120 dBFS. |
| `edges`, `digital_zero` | Baş ve son örnek, 20 ve 100 ms uç RMS değerleri, iki kanalda en az 4 ms süren tam sıfır bölgeleri. Sınır genliği 0,035'i aşarsa `hard_edge` işaretlenir. |
| `brief_dropouts` | 2 ms çözünürlükle, iki yanda da ses varken 6 ms ile 80 ms arasında −55 dBFS altına inen ve çevresinden en az yaklaşık 24 dB düşük kalan olası kesikler. AAC kalıntıları tam sıfır olmayabilir. |
| `possible_clicks`, `near_rail_runs` | İki örnek arasındaki fark en az 0,035 ve komşu farkların RMS değerinin 9 katından büyükse tık adayıdır. 4 ms içindeki adaylar gruplanır. Tam ölçeğin %99,99'una ulaşan en az üç ardışık örnek ayrıca listelenir. |

Konsol her gruptaki ilk 6 konumu, JSON ilk 24'ü ve toplam sayıyı verir. Tıklar adım büyüklüğüne, seviye değişimleri mutlak farka göre sıralanır. Sessizlikte tanımsız dB değerleri, yeterli veri bulunmayan LUFS ve üç saniyeden kısa kayıtlarda LRA, JSON'da `null` olur.

**Dinleme adayı ile hata kaydını ayrı değerlendir.** Bir çan veya kaşık doğal olarak hızla yükselebilir. Sessizlikler, tık adayları, ani seviye değişimleri ve sert uçlar için ilgili anı dinle. A/V zaman damgaları bir ses olayının görüntüyle sanatsal uyumunu göstermez.

`--strict` ile çıkış kodu 1, hedef süre veya örnekleme hızı uyuşmazlığı, A/V sınır ihlali, zaman damgası kopması, gerçek tepe sınırı ihlali, tam ölçeği aşan PCM örneği, baştan sona dijital sıfır veya beklenen sessizliğin bozulması anlamına gelir. Denetim ihlalleri her durumda `failures` alanına yazılır. Hatalı parametre, stereo sesin bulunamaması veya çözülemeyen dosya için kod 2'dir. Diğer durumlarda kod 0'dır.

## Yerel doğrulama

```sh
python3 -B tools/sonar/selftest.py --guide qa/guide/r4/clips/left25.wav
```

`--guide` olmadan da sentetik testler çalışır. Bu seçenek 6,5 saniyelik özgün R4 sol çan örneğini ve aynı örneğin 192 kb/s AAC sürümünü de ölçer. Kısa test medyaları otomatik temizlenir. Küçük raporlar `qa/sonar/selftest.json`, `qa/sonar/guide.json` ve `qa/sonar/guide-aac.json` altında kalır.
