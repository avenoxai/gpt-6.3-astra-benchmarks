# 03 · Mekanik ejderha

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js sahne |
| Çıktı | 20 sn · 1080p60 · Three.js 0.180 · sesli |

## Ne kullandı

- Three.js 0.180.0, playwright-core 1.56.1, esbuild 0.25.12
- Dişliler, göbekler, zırh plakaları ve kavisli bıçaklar kodla üretildi (workshop.js), dış model veya doku yok
- 171 güve InstancedMesh ile çiziliyor
- HDR render, derinliğe dayalı alan derinliği, halation ve baskı eğrisi (lens.js, GLSL)
- Ses ve müzik Python ile sentezlendi (NumPy, SciPy, 48 kHz stereo, sample yok)
- FFmpeg libx264 ile H.264 ve AAC kodlama, verify.py ile kare zamanı denetimi

## Sonuç

Dağlar arasında taş platformdaki mekanik ejderha doğruluyor, kanat açıp ağzından bir yıldız çıkarıyor; yıldız altın güvelere dağılıyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
- `foley.wav` (3,8 MB) repoda yok; `score.py` sesi yeniden üretir.
