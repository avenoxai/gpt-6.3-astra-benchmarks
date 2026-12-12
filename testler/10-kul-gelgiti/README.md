# 10 · Kül Gelgiti

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js sahne |
| Çıktı | 40 sn · 30 fps, 720p'den büyütme · Three.js r180 · sesli |

## Ne kullandı

- Three.js 0.180, esbuild ile tek pakete derlendi (tide.js)
- Ejderha gövdesi her karede yeniden hesaplanan prosedürel ızgara yüzeyler; SkinnedMesh veya kemik yok
- Kodla üretilen gürültü ve pul dokuları (DataTexture) ve özel GLSL shader
- Sırt plakaları ve dikenler için InstancedMesh
- Ses: Python, NumPy ve SciPy ile sentezlenen 48 kHz stereo foley, katmanlı kıyı yankısı (foley.py)
- Playwright ile başsız Chrome'da 39 test karesi ve kayıt kareleri üretildi (render.cjs). Oynat, duraklat, zaman çubuğu ve yörünge sınaması betikte yazılı ama hiç çalıştırılmadı

## Sonuç

Sisli limanda kaya gibi gövdesiyle uyanıp kanat açan ve denize uçan ejderha. Film sonradan yazılımsal çizimle alındı, tarayıcıdaki halinden kaba.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
