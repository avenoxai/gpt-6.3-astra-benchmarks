# 08 · Forklift simülatörü

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | yaklaşık 21 dk |
| Tür | Three.js oyun |
| Çıktı | xhigh efor · 40 sn · 1080p60 · Three.js r180 · sesli |

## Ne kullandı

- Three.js r180 (MIT), esbuild 0.28.2, puppeteer-core 24.35.0, ws 8.23.2
- Poly Haven Concrete Floor, Rough Wood ve Hangar Interior, CC0
- Arka tekerden dönen araç için kendi yazdığı 120 Hz fizik (sim.mjs)
- InstancedMesh ve onBeforeCompile ile shader yamaları
- Ses: Web Audio ile kodla üretilen hidrolik ve ortam sesi, film sesi aynı ses motoruyla offline
- Fizik ve teslimat için otomatik testler (npm test)

## Sonuç

Sarı bir forklift kırmızı mavi raflı depoda paleti alıp koridordan geçiriyor, B-07 rafına bırakıp geri çekiliyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Dokular ve ortam ışığı repoda yok, indirilmesi gerekir (hepsi Poly Haven, CC0): [concrete_floor](https://polyhaven.com/a/concrete_floor) 2K (diff, nor_gl, rough), [rough_wood](https://polyhaven.com/a/rough_wood) 1K diff, [hangar_interior](https://polyhaven.com/a/hangar_interior) 1K HDR. Dosya adları `kaynak/NASIL-OYNANIR.md` ve `kaynak/src/` içinde geçtiği gibi `kaynak/assets/` altına konur.
- Bu dokuların gömüldüğü `lib/assets.js` (17 MB) ve derlenmiş `lib/depo.js` repoda yok; `npm run build` ile yeniden üretilir.
