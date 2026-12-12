# Son Vapur son ses kontrolü

Öncelik, aralıklı eşleştirmelerin arasında kaybolan bir kanalı ya da kesik bir son notayı bulmak. `check.py`, ilk stereo ses izini yerel FFmpeg ile çözer. Son iki saniye dahil kayıt boyunca her milisaniyede iki kanalı ayrı değerlendirir. Görüntüyü çözmez. Ses dosyalarına yazmaz.

## Üç teslim videosu

Proje kökünde çalıştır. Ortam değişkenleri gerçek çekim dosyalarının yollarıdır. `FILM_WAV` son fragmanın tüm ses katmanlarını, geçişini ve son sönüşünü içeren `mix.wav` dosyasıdır. `OYUN_WAV` kesintisiz oynanışın aynı uzunluktaki, son işlemden geçmiş kaynak miksidir. `CB_MP4` son karşılaştırma videosudur. `tools/compare/release.py` içindeki kaynak değişmediyse karşılaştırma komutundaki WAV yolu aynen geçerlidir.

```sh
qc=tools/listener/release
python3 -B "$qc/check.py" "$FILM_MP4" --reference "$FILM_WAV" --strict --json > "$qc/final-film.json"
python3 -B "$qc/check.py" "$OYUN_MP4" --reference "$OYUN_WAV" --strict --json > "$qc/final-oyun.json"
python3 -B "$qc/check.py" "$CB_MP4" --reference qa/r5/pair-b/score.wav --strict --json > "$qc/final-karsilastirma.json"
```

Her komut kendi çıkış durumunu verir. Başarı 0, `--strict` ile dinlenecek bulgu 1, geçersiz girdi veya çözülemeyen ses 2. `--json` kaldırılırsa terminalde kısa rapor görünür. Uyarıların sayısı `review_count`, ilk 30 uyarının ayrıntıları `review` alanında. Bir kusur birden fazla uyarıya yol açabilir. Süreler ilk ses örneğinden itibaren saniye cinsinden, örnek numaraları sıfırdan başlar. Kaynak WAV yoksa `--reference` seçeneğini çıkar. Bu durumda yerel mono uyumu, tık ve son sönüş denetlenir. Kaynakla hizalama, kanal kaybı ve polarite karşılaştırması çalışmaz.

Kaynak ve teslim ilk ses izlerinde 48 kHz stereo, aynı başlangıç ve aynı örnek sayısı gerekir. Kodlayıcı sonuna eklenen yarım AAC paketi bildirilmiş sürenin dışında kalıyorsa atlanır. İki kanala aynı sabit kazanç uygulanabilir. Her türlü farklı kırpma, dinamik işlem, sıkıştırma, geçiş, sönüş ve yeniden örnekleme kaynak WAV'a önceden yansıtılmalıdır. Betik sesleri kaydırarak eşleştirmez.

## Bu turdaki gerçek kontroller

```sh
python3 -B tools/listener/release/check.py qa/r6/E/film.mp4 --reference qa/r6/E/mix.wav --strict
python3 -B tools/listener/release/check.py qa/r5/pair-b/score.wav --strict
python3 -B tools/listener/release/test.py
```

| Sinyal | Son 20 ms sol ve sağ RMS, dBFS | En yüksek aktif 100 ms mono kaybı | Sonuç |
|---|---|---|---|
| [R6/E fragman](film-E.json), 48 saniye | −103,90 ve −112,63 | 3,12 dB | 0 uyarı |
| [R5/pair-b kaynak müzik](score-B.json), 20 saniye | −63,88 ve −61,52 | 2,63 dB | 0 uyarı |
| [R5/pair-b geçici AAC ses denemesi](pair-audio-probe.json) | −58,88 ve −56,52 | 2,62 dB | 0 uyarı |
| [Kurgu öncesi kesintisiz ses kaynağı](source-only.json), 218,13 saniye | −30,98 ve −29,71 | 2,63 dB | Ham kayıt iki kanalda canlı kesiliyor |

- R6/E'de 2.304.000 örnek/kanal tarandı. Kaynağa göre ortak kazanç +3,496 dB. Etkin 10 ms pencerelerinde en düşük eşleşme sol 0,962945, sağ 0,963883. 45,81 ile 45,94 arasındaki sağ kanal sessizlik işareti düşük seviyeli doğal sönüşle örtüşüyor. İlk 50 milisaniyede sol −50,97, sağ −58,24 dBFS, kanal korelasyonu yaklaşık 0,87. Kaynağa göre kopma saptanmadı.
- R5 kısa müzikte 960.000 örnek/kanal tarandı. Karşılaştırma betiğindeki +5 dB ve 320 kbit/sn AAC ayarlarıyla ayrıca 799.213 baytlık geçici, yalnız ses içeren bir MP4 üretildi ve silindi. Ölçülen ortak kazanç +4,993 dB, en düşük pencere eşleşmesi sol 0,955030 ve sağ 0,961208. Bu deneme teslim videosunun ayrıca denetlenmesi gereğini ortadan kaldırmaz.
- Ham `qa/r5/pair-b/score-full.wav` içinde son örnekler sol −25,22 ve sağ −23,90 dBFS. Bu dosya montaj malzemesidir. Teslimde kullanılan 20 saniyelik `score.wav` sönerek bitiyor. Ham kayıtta 161,109958 saniyede güçlü bir geçici vuruş var. `soft` olayının +0,476 saniyedeki ikinci vuruşuna denk geliyor. Fragmandaki eş olay ile ilk 5 ms ikinci fark korelasyonları sol 0,982 ve sağ 0,996. Enerji birkaç milisaniyeye yayıldığından tek örneklik tık olarak işaretlenmiyor.
- [On regresyon testi](test.log) geçti. [Geçici kusur kopyasına](faults.json) 5. saniyede 12 ms sol kanal kesintisi, 8. saniyede 100 ms sağ kanal polarite değişimi, 948001. örnekte sağa 0,02 ekleme ve 19,80'de iki kanalı kapatma uygulandı. Dördü de bulundu. Mevcut Sonar testi 8. saniyedeki sıçramayı ve sonda dijital sessizliği raporlamış olsa da tüm kayıt korelasyonu 0,760378, katı kontrol sonucu 0 kaldı. Ek denetim 1 verdi. Orijinal dosyalar değişmedi.

## Ölçümün sınırları

1. Kaynak karşılaştırması sessiz bölümleri dışarıda tutarak 50 ms pencerelerden ortak kazancı kestirir. Beş milisaniyelik enerji karşılaştırmasında kaynak −64 dBFS üzerinde ve teslim kaybı 14 dB'den büyükse üç ardışık ölçüm aranır. Bu sayede zayıf bir AAC girişinde birkaç milisaniyelik doğal kayıp tek başına hata sayılmaz. En kötü kısa değer raporda kalır. Polarite için iki tarafın da −52 dBFS üzerinde olduğu 10 ms pencerelerde sıfır gecikmeli dalga benzerliğine bakılır. −0,75 altı ters polarite, 0,60 altında art arda altı pencere uyumsuzluk için işaretlenir. Sol ve sağ kazanç farkında 1,5 dB sınırı kullanılır.
2. Mono kaybı, iki kanalın ortalamasının gücünü kanal güçlerinin ortalamasıyla karşılaştırır. En az 16 ardışık 20 ms pencerede RMS −45 dBFS üzerindeyken 8 dB'den büyük kayıp uyarı oluşturur. Yalnız bir kanalda çalan temiz bir ses yaklaşık 3 dB kaybeder. 100 ms sonuçları da bilgi için verilir.
3. Son örnek −55 dBFS veya son iki milisaniye −52 dBFS üzerine çıkarsa uç kontrolü işaret verir. Sona sessizlik eklenmiş olsa da her kanalda −76 dBFS üzerindeki son bölüm bulunur. O noktaya kadarki son 3 ve 8 ms RMS sırasıyla −52 ve −46 dBFS üzerindeyse ani son susturma işaretlenir.
4. Tık için her örneğin iki komşusunun ortalamasından sapması ölçülür. −42 dBFS üzerindeki sapma aynı milisaniyede RMS'i 11,5 dB, iki yandaki onar milisaniyelik çevreyi 22 dB aşmalı. Beş milisaniyelik toplam ikinci fark enerjisinin sekizde biri tek örnekte toplanmışsa olası tık sayılır. Kaşık ve çan gibi kısa, kasıtlı vuruşların da bu eşiklere yaklaşabileceğini dikkate al.

Eşikler bu projedeki dinleme önceliklerini belirler. Uyarıda belirtilen zamanın iki yanındaki sesi kaynakla karşılaştır. Örnek zamanları, görüntüyle eşleme, LUFS ve gerçek tepe için mevcut `tools/check-master.py` ve `tools/sonar/check.py` denetimlerini de çalıştır. Sessiz ve çok kısa bozukluklar gözden kaçabilir.
