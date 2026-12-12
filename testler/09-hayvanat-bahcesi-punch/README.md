# 09 · Hayvanat bahçesi · Punch

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | ultra |
| Süre | yaklaşık 16 dk |
| Tür | Three.js sahne |
| Çıktı | ultra efor · 60 sn · 1080p60 · Three.js 0.187 · sesli |

## Ne kullandı

- Three.js 0.187 ile özgün 3B hayvanlar ve park; yaklaşık 1.950 satır JS, Python ve kabuk kodu (score/compose.py dahil 1.946; onsuz 1.648)
- playwright-core ile başsız Chrome (ANGLE Metal), sabit adımlı kareler FFmpeg libx264'e aktarıldı
- Kayıt 5 ile 8 saniyelik 9 bölüm halinde (6, 5, 5, 7, 7, 7, 7, 8, 8 sn) ayrı süreçlerde alındı (sequence.sh, capture.mjs)
- Müzik: GarageBand ve Logic enstrümanları (flüt, korno, trombon, yaylılar, Steinway piyano)
- Doğa ve hayvan sesleri, davullar ve çarpışma efektleri NumPy ve SciPy ile kodla sentezlendi
- Punch bilgisi için Ichikawa Belediyesi belgeleri ve AP haberi; tarihler anma kartında
- check.py ile 3.600 zaman damgası, karanlık ve donuk kare denetimi

## Sonuç

Park kapısına dalışla açılan, zürafa ve flamingolardan goril ile aslan kapışmasına, son 16 sn'de Punch'a ve anma kartına varan 60 sn Three.js filmi.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
- Müzik ana kaydı (`score/master.wav`, 17 MB) repoda yok; `score/compose.py` ile üretildi. Hazır sahnede sıkıştırılmış hali gömülü.
