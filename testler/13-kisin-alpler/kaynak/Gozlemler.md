# Alpler • ilk dakika

Yalnızca verilen 60 saniyelik H.264 kesiti inceledim. 1.800 görüntü karesi 30 Hz, stereo ses 48 kHz. Yeniden kurgu sıfır tabanlı 60 Hz kare numaraları kullanıyor. Başlangıç dâhil, bitiş hariç. Sütunlardaki saniyeler gösterim için binde bire yuvarlandı. Kesme yerleri kare numaralarıyla kesin.

Ardışık görüntülerin 128 × 72 örneklerinde ortalama mutlak farkı ölçtüm. Büyük sıçramaları görsel okumayla ayırdım. 480 × 270 kopyalarda klasik Lucas–Kanade nokta takibiyle üst, orta ve alt bölgenin hareketini kontrol ettim. Bu ölçümlerden sadece genel hareket ve zamanlama kararlarını kullandım. Herhangi bir kare, akış vektörü, maske, geometri veya piksel dizisi üretim koduna gitmedi.

| Plan | Saniye | İlk kare | Görüntüdeki hareket, ışık ve derinlik |
|---|---|---:|---|
| Giriş | 0,000–0,433 | 0 | Siyah. Ses boşluktan yükselmeye başlıyor. |
| 01 | 0,433–5,033 | 26 | Berrak mavi, sol üçte sivri karlı kütle, alt vadide sis. Kamera sağa dönerken sırtlar yaklaşık %9 sola geçiyor. Koyu bir kuş gökyüzünü aşıyor. |
| 02 | 5,033–7,467 | 302 | Yüksek beyaz duvar, ortada derin vadi, altta iki sıcak renkli orman sınırı. Hafif geri çekilme. |
| 03 | 7,467–9,900 | 448 | Açık bulut tavanı, birkaç sıra kurşuni ve buz mavisi dişli zirve. İki yakın sırt arasında boşluk. Yavaş yaklaşma. |
| 04 | 9,900–14,833 | 594 | Güneşli yüksek bakış. Solda dik yamaç, ortada bölünmüş beyaz tarlalar, evler ve alt kenarda orman gölgesi. İleri ve hafif yukarı hareket. |
| 05 | 14,833–17,367 | 890 | Süt beyazı gök, uzakta sık şehir ve nehir, yakın karlı çanakta kabin hattı. Yumuşak yaklaşma. |
| 06 | 17,367–19,767 | 1042 | Yamaçtan dönen ezilmiş kar yolu, sağda ağaç ve dik set, solda küçük yapı. İnsan göz hizasında ileri hareket. |
| 07 | 19,767–22,400 | 1186 | Yakında kayak yüzeyi, soldaki ormanlı omuz sağa çevrilen kamerayla hızla sola kayıyor. Yatay bulutlar. |
| 08 | 22,400–27,267 | 1344 | Güneşli karlı çayır, rengi ısınan ağaç adaları, derin V biçiminde vadi. Alt bandın sağa hareketi yaklaşık 52 piksel, üst bandın 2 pikselden az. |
| 09 | 27,267–29,767 | 1636 | Mavi sıradağlar, arada beyaz sis denizi. Hafif ileri hareket. |
| 10 | 29,767–32,200 | 1786 | Koyu bulut ile gölgeli vadi arasında sıcak güneş şeridi. Yavaş sağa pan. |
| 11 | 32,200–34,733 | 1932 | İki yandan çıplak dallar ve iğne yapraklılar, ortada soğuk sivri doruklar. Hafif yaklaşma. |
| 12 | 34,733–37,133 | 2084 | Aşağıya doğru uzun odaklı bakış, beyaz tarlalarda ahşap ev kümeleri ve uzun gölgeler. Alt kenarda ağaçlar. |
| 13 | 37,133–39,600 | 2228 | Kar yüklü ladin kümeleri ön planda. Arkada pus ve ormanlı dağ. Geri çekilme. |
| 14 | 39,600–49,500 | 2376 | Kesintisiz en uzun plan. Kamera önce gölgeli sık ormanın üstünde. 43–44,5 s civarında hızla geriye ve yukarı çıkıp eğimini değiştiriyor. Beyaz açıklık, uzun gölgeler, koyu göl ve uzak sıradağlar ortaya çıkıyor. Sonunda hareket yavaşlıyor. |
| 15 | 49,500–52,000 | 2970 | Çitler arasında ilerleme. Solda çatısı karla kaplı kulübe ve dallar, sağda büyük ev, arkada mavi göl havzası. |
| 16 | 52,000–54,467 | 3120 | İki yanda karlı dallar olan dar orman koridoru. Sol üstte güneş, yolda mavi gölge. Yakında hızlı optik genişleme. |
| 17 | 54,467–57,067 | 3268 | Açık yamaç yolu, sağda parlak kar duvarı ve tek ağaç, solda göl havzası. İleri hareket. |
| 18 | 57,067–59,567 | 3424 | Kameranın neredeyse durduğu yakın kayalık sırt. Arkadan gelen ışıkta kar, toz ve sis savruluyor. |
| 19 | 59,567–60,000 | 3574 | Bulutla kapanmış dar vadi, iki karlı kıyı ve akan su. Yalnızca 26 çıktı karesi. |

## Ses

Dinleme ve 16 kHz mono analiz kopyasındaki kısa süreli enerji ile spektral tepe ölçümleri aşağıdaki genel kararları verdi. Üretim 48 kHz stereo. Analiz için bellekte açılan dalga biçimi üretimden ayrı tutuldu.

| Aralık | Duyulan yapı | Sentez kararı |
|---|---|---|
| 0–2,47 s | Uzakta duyulan uzun ses, yükselen nefes | Yavaş açılan salınımlar ve süzülmüş gürültü |
| 2,47–22,3 s | Yaklaşık 97 BPM, kırık piyano akorları, ilk vurguda reverb | Re, La, Si minör ve Sol çevresinde yeni arpej ve üç telli modal piyano |
| 22,3–42,0 s | Derin darbe, 37–62 Hz dolayında bas ve belirginleşen yaylılar | Sinüs bas, hafif detone yaylı grupları ve mekan kuyruğu |
| 42,0–44,5 s | Enerjinin geri çekilmesi, hızlanan yükseliş | Seviye zarfı ve frekansı değişen hava sesi |
| 44,5–60,0 s | Büyük vurgu, ritmik yaylılar, tekrarlanan güçlü davullar | Perdesi düşen zar titreşimi, filtrelenmiş gürültü, kısa yaylar ve geniş stereo alan |

Kaynaktaki ekran yazısı ve logo tümüyle dışarıda bırakıldı. Özgün üretimde coğrafi bir konum verisi kullanılmadı.
