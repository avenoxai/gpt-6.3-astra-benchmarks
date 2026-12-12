# İspat

Görürüz filminin ikinci kurgusu için Mi minör orkestra düzenlemesi. 150 BPM. `master.wav` yalnız müziktir. Efektler ayrı kanalda `../fx/fx.wav` içinde. İki kanal beraber dinlendi, denetimde efektler -4 dB ile eklendi. Mevcut röportaj sesinin yüksekliğine göre müziği yumuşatın.

## Zaman

| Süre | Olay |
|---|---|
| 0,00 ile 4,57 | Kısıtlı bas ve düşük yaylılar, sıralı tomlarla yükseliş |
| 4,57 ile 4,80 | Tam sessizlik, 11.040 örnek |
| 4,80 | Dört sesli koro, korno ve trombon ile ilk büyük darbe |
| 8,00 | Sol majör üzerinde yükselen cevap |
| 11,20 | Oktavı açılan vokal ve yaylı koşuları |
| 14,40 | En yüksek soru, ikincil vokal cevabı |
| 16,45 | Röportajın cevabı için davul ve bas çekiliyor, yalnız uzak yankı ve ince yaylı kalıyor |
| 17,36 ile 17,60 | Tam sessizlik, 11.520 örnek |
| 17,60 | Mi minör dönüşü |
| 19,20 | Son vuruş, geri düşen bas |
| 19,835 ile 20,00 | Televizyon kapanışına yer |

## Kayıt ve kaynaklar

- `master.wav` 48.000 Hz, 32 bit PCM, stereo, 960.000 örnek, 20 saniye. -11,64 LUFS-I ve -4,27 dBTP. Her iki sessizlik de kanal başına örneklerle doğrulandı.
- `master.py` besteyi bu klasörde Python 3, SciPy, NumPy, FFmpeg ve bu Mac'teki GarageBand ile Logic seslerinden üretir. Koro için Amanda, Tom, Anastacia, Eleanor ve Cherry'nin tek tek vokal örnekleri, enstrümanlar için String Ensemble, French Horns, Trombones, Tuba Solo, SoCal akustik davul takımı ve hesaplanan bas kullanıldı. Melodi, ritim, armoni, koro dizilimi ve düzen bu kurgu için yazıldı.
- İlk 4,56 sn içinde Epidemic Sound kataloğundan Lennon Hutton'ın **DOX** parçasının daha önce indirilmiş melodisiz uyarlaması ritim zemini. Kaynak kimliği `07e2e4ec-0727-4b5a-a76a-c360d6afb20e`. `~/Projects/avenox-motion/music/DOX [s01-s05].wav` dosyasının 45. saniyesinden kesilen bölüm 74 BPM'den 75'e alındı. Önceden indirilmiş uyarlamalar yerel katalogdan geldi, güncel abonelik ve yayın kanalı ayrıca doğrulanmadı.
- Claude CLI Epidemic bağlantısını gördü. Haftalık kota dolu olduğundan yeni kayıt aratamadı. `ES/` altında yerel katalogdan 20 saniyelik üç dinleme kesiti var. DOX 45. saniye, Lennon Hutton'ın Fallout parçası 41. saniye, Christoffer Moe Ditlevsen'in Tracker parçası 7. saniye. Son iki parça filme girmedi.
- `hero.wav` ve `choir.wav` önceki bağımsız denemeler. `master.wav` işlenmiş efekt kanalıyla çakışan katmanları çıkarır ve ikinci röportaj alanını boşaltır.
