# Avenox Zoo | Punch’ın anısına

12 Aralık 2026. Bir dakikalık Three.js kısa filmi.

**İzleme** için `Avenox-Zoo-Punch.mp4` dosyasını açın. Tarayıcıda gerçek zamanlı izlemek için `Punch.html` dosyasını açıp görüntüye tıklayın. Boşluk tuşu da başlatır ve duraklatır. HTML müziği içerir ve internet bağlantısı gerektirmez. MP4 her cihazda aynı kamera zamanlamasını korur.

**Yeniden üretim** için Node, Chrome, FFmpeg ve Python ile NumPy kullanıldı. Proje klasöründe `npm install` çalıştırın. Kaynakta hazır müzik `score/master.wav` içindedir. Çekim için boş bir çalışma kopyasında aşağıdaki komutları kullanın. Önceki çıktılar korunur.

```sh
mkdir -p review takes
zsh sequence.sh arrival:0,6 savannah:6,11 lagoon:11,16 arena:16,23 roar:23,30 clash:30,37 release:37,44 home:44,52 hug:52,60
zsh finish.sh
python3 check.py
node offline-check.mjs
```

Çekim ve arşiv notları `KURGU-NOTU.md` içinde. Beste ve yerel enstrüman ayrıntıları için `score/README.md` dosyasına bakın.
