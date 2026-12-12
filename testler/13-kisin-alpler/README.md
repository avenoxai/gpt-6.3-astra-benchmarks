# 13 · Kışın Alpler

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | max |
| Süre | yaklaşık 49 dk |
| Tür | Kod (Metal + FFmpeg) |
| Çıktı | max efor · 60 sn · 1080p60 · Apple Metal · sesli |

## Ne kullandı

- Apple Metal shader'ı world.metal (828 satır): yükseklik, eğime göre kar, derinlik sınamalı çizim
- Objective-C++ çalıştırıcı alps.mm, clang++ ile derlendi; src/ altındaki 9 kaynak dosya toplam 1.867 satır (üretim için kopyalanan 8 dosya 1.805 satır)
- FFmpeg: 22 bölümü birleştirme, renk, kontrast, kendi parlak bölgelerinden bloom ve siyah giriş
- Müzik ve efektler NumPy ve SciPy ile sıfırdan sentez (music.py): piyano harmonikleri, yaylı katmanlar, davul, rüzgar
- Analiz betikleri (inceleme/) üretim kodundan ayrı. Modelin raporuna göre referanstan kesme zamanları, yaklaşık kamera hareketi, ışık, renk, kompozisyon ve ses ritmi aktarıldı; kare, akış vektörü, maske, geometri veya piksel dizisi üretim koduna gitmedi
- Temiz, medyasız dizinde yeniden derleme ve 7 karenin SHA-256 karşılaştırması

## Sonuç

19 planlık 60 sn Alpler filmi; sis, su ve kar gölgelendirmeyle temsil edildi, kamera sarsıntısı ve kuşun uçuşu bire bir izlenmedi.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Modele referans olarak verilen drone videosu repoda yok. Başkasının görüntüsü; Taha videoda da telif yüzünden göstermedi.
- Kod macOS ve Apple Metal için yazıldı (`src/alps.mm`, `src/world.metal`). Kurulum `kaynak/README.md` içinde.
