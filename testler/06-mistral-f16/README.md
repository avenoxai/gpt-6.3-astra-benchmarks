# 06 · Mistral · F-16

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | yaklaşık 23 dk |
| Tür | Three.js sahne |
| Çıktı | xhigh efor · 40 sn · 1080p60 · Three.js r180 · sesli |

## Ne kullandı

- Three.js r180, HDRLoader ve BufferGeometryUtils (MIT)
- Poly Haven Kloppenheim 06 gökyüzü HDR'si, CC0, ortam ışığı ve yansıma için
- Uçaklar, gemi, güverte traktörü ve su kodla üretildi (planes.js, ship.js, ocean.js)
- Deniz, buhar ve atmosfer için özel ShaderMaterial
- Ses: Python, NumPy ve SciPy ile prosedürel stereo ses, kayıt örneği yok
- Render: Chrome içinde ANGLE Metal, Apple M5 Max, kareler FFmpeg'e akıtıldı

## Sonuç

Gösteri boyalı bir F-16, güvertesinde F-14 ve F/A-18'ler olan uçak gemisinin yanından geçiyor; sahne Chrome'da serbest uçuşla da açılıyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Gökyüzü HDR dosyası repoda yok, indirilmesi gerekir: Poly Haven, [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky), CC0, 4K HDR (4096 x 2048). `kaynak/assets/sky.hdr` adıyla koyun.
- `kaynak/src/` içindeki Three.js r180 dosyaları ve eklentileri MIT lisanslı, lisans metni `kaynak/Three-LICENSE.txt`.
