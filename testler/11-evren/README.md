# 11 · Evren

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js etkileşimli model |
| Çıktı | 40 sn yolculuk · 1080p60 · Three.js r187 · sesli |

## Ne kullandı

- Three.js 0.187 ve esbuild; HTML içine 11 JPEG doku gömülü
- JPL Horizons API ile 8 gezegen ve Ay konumları, 8 Nisan 2024 anı (data.py)
- HYG 4.1 kataloğundan (119.626 kayıt, Astronexus, CC BY-SA 4.0) süzülmüş 14.539 kayıt
- Solar System Scope yüzey, bulut ve gece dokuları, CC BY 4.0
- Kayan orijin: çift duyarlıklı metre koordinatları kamera merkezine taşınıyor; Points ve InstancedMesh
- Ses: Python, NumPy ve SciPy ile sentezlenen 40 sn müzik, AAC 256k (score.py, mix.mjs)
- Playwright ile yolculuğun ileri ve geri yönde testi

## Sonuç

Astronot kaskından Dünya, Güneş Sistemi, Samanyolu ve kozmik ağdan gözlemlenebilir evrene uzanan etkileşimli ölçek modeli. Film sonradan alındı.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Hazır tek dosyalık sahne (30 MB) boyut sınırını aştığı için repoda yok.
- Gezegen dokuları repoda yok, indirilmesi gerekir: [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0 (2K gezegenler ve Ay, 8K Dünya gündüz ve bulut, 2K Dünya gece).
- Yıldız kataloğu repoda yok, indirilmesi gerekir: [HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg), David Nash / Astronexus, CC BY-SA 4.0 (`hyg.csv`). `catalog.py` bundan indirgenmiş yıldız verisini üretir.
- Gezegen konumları JPL Horizons çıktılarından (`kaynak/*.txt`, `kaynak/eph.json`). Yöntem ve kaynaklar `kaynak/Yontem.md` içinde.
