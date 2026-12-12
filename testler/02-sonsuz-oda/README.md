# 02 · Sonsuz oda

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js sahne |
| Çıktı | 20 sn · 1080p60 · Three.js 0.187 · sessiz |

## Ne kullandı

- Three.js 0.187.0, esbuild 0.28.2 ile çevrimdışı açılan tek HTML (yaklaşık 6 MB)
- Playwright-core 1.66.0 ile Chrome'dan WebGL tamponunu sabit 1/60 sn adımlarla okuma
- Dolaylı ışık kendi yazdığı C++ ışın izleyiciyle önceden hesaplandı (bake.cpp, clang++, Grand Central Dispatch)
- Kelebek kanadı, oda ışığı ve son işlem için özel GLSL shader'lar
- Saat kadranı, halı, duvar kağıdı deseni ve kanatlar kodla çizildi, dış görsel veya font yok
- Her karede 12 lens örneği (alan derinliği), FFmpeg libx264 CRF 15, slow preset

## Sonuç

Kehribar ışıklı odada masadaki maketin içine iki kez giriliyor, kamera dönünce ters, mavi bir oda ve daha büyük bir kelebek görünüyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
- `kaynak/assets/` altındaki ışık ve model verisi (21 MB) repoda yok; `bake.cpp` ve `build.mjs` bunları yeniden üretir. Hazır sahne `sahne/index.html` içinde gömülü.
