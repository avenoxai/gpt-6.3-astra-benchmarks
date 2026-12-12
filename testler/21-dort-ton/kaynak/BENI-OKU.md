# Dört Ton

Dört oyuncu aynı soruyu soruyor. Whisper’ın yazıcısından dört eş satır çıkıyor. Claude’un gözü sesleri ayıramıyor. Gemini Neon’un plağı döndüğünde renkler geri geliyor. Kurgu masasında aynı deneyi bu kez izleyici yapıyor.

## Düzenleme

Bu klasörü Terminal’de aç. Önizleme için `npm run dev`, denetim için `npm run check`, tam çıktı için `npm run render` çalıştır. Node.js, FFmpeg ve ffprobe gerekir. İlk açılışta npm, yerel önbellekte yoksa HyperFrames 0.10.31’i getirir. Fontlar, markalar, animasyon motoru ve ses klasöre dahildir. Paylaşılan depoya bağlantı gerekmiyor.

`bash render.sh ../Dort-Ton-v2.mp4` ile farklı ad verebilirsin. Var olan dosyaların üzerine yazılmaz. Özgün sesi koruyan adım bu betikte. HyperFrames’in kendi dışa aktarımı ardından betik, görüntüyü doğrudan kaynak AAC ile birleştirir. Dosyayı bağımsız sınamak için `python3 dogrula.py ../Dort-Ton-v2.mp4` çalıştır.

| Değişiklik | Dosya |
|---|---|
| Süre, beş ana katman, kapanış yazısı, ses bağlantısı | `index.html` |
| Kamera, kelime vuruşları, iris, kurgu şeridi ve son yazının hareketi | `compositions/zaman.js` |
| Renkler, tram, yazı çizimi ve dalga biçimi | `compositions/kalem.js` |
| Dört oyuncunun çizimleri ve yüz hareketleri | `compositions/oyuncular.js` |
| Soru ve mikrofon | `compositions/mikrofon.js` |
| Yazıcı, okuyan göz, pikap ve dört hızlı kesme | `compositions/baski.js` |
| Siyah beyaz montajın renklenmesi | `compositions/kurgu.js` |
| Klaket, film şeridi, kulaklık ve final | `compositions/final.js` |
| Başlık boyutları ve dikey kitin renkleri | `compositions/film.css` |
| Okunabilir deşifre | `desifre.srt` |
| Zaman çizgisinin kullandığı Türkçe sözcükler ve yaklaşık başlangıç ile bitiş saniyeleri | `assets/kelimeler.js` |
| 10 ms aralıklı ses enerjisi, salt görsel hareket için | `assets/genlik.js` |

## Ses ve kaynak

İlk ve son sessizlikler korunur. `assets/kayit.m4a` kaynak dosyanın birebir kopyasıdır. Tüm deşifreyi ayrıca SRT olarak verdim. Filmde çizimlere eşlik eden seçili sözler ve özgün başlıklar var. SRT düzenlemesi görüntüyü değiştirmez.

Deşifre, cihazda iki MLX Whisper large-v3-turbo geçişi, ses dalgası ve dinleme ile kontrol edildi. İlk dört sorudaki duraklar ile dördüncü sorudan önceki gülüş ayrıca işaretlendi. Söyleyişte birleşen bazı ekler okunabilir Türkçe için açıldı. Özellikle 24,65 saniyedeki ifade “Dördünü de doğru biliyor” olarak yazıldı.

## Yerel bileşenler

AVX 1.5.1 `AVX.ready` ile tek bir duraklatılmış GSAP zaman çizgisi kuruyor. `AVX.pin` her karede çizim işlevlerini sürüyor. `AVX.punch` ve `AVX.shake` mikrofon ve kurgu ekranına hareket veriyor. `AVX.shots`, `AVX.pop` ve `AVX.draw` kapanıştaki yazıyı ve alt çizgiyi yönetiyor. Dikey kit 1.1.0 içindeki `DK.stage`, `DK.words`, `DK.t`, `SX.kur`, `kelime-vurusu`, `iris-gecis` ve `kurgu-seridi` doğrudan yerel kopyalardan çalışıyor. Claude ve Gemini simgeleri Avenox’un logo arşivinden. Dört oyuncu bu film için kodla çizildi.

Bu proje deneme amaçlı yerel bir kurgudur. Klaket ve kesme hareketleri yalnızca görseldir. Render betiği ses eklemez, zamanını ve seviyesini değiştirmez. Yayınlama adımı yoktur.
