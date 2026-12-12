# 14 · Kızıl toprak

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | 11 dk 32 sn |
| Tür | Blender film |
| Çıktı | xhigh efor · 6 sn · 1080p30 · Blender 5.2 EEVEE · sesli |

## Ne kullandı

- Blender 5.2 Python (bpy) ve numpy, harici model, doku ya da ses yok
- EEVEE, AgX renk. Sahne dosyası 4 temporal sample ve hareket bulanıklığı ile kuruluyor, ama yayındaki film ana oturumun H200 render betiğiyle 3 sample ve hareket bulanıklığı kapalı alındı. Slayta yalnız doğrulanan yazılmalı: 'scene.py 4 sample ve hareket bulanıklığı ayarlıyor; render betiği ikisini de değiştirdi'.
- Çakıl tek mesh: her taşın kendi hızı ve dönüşü, 94 shape key ile bake
- Toz bulutları ortak mesh verisini paylaşan kopyalar, hacim ya da simülasyon önbelleği yok
- Lastik izleri: dört ayrı iz merkezi, temas anında anahtarlanan shader ile beliriyor
- numpy ile sentezlenen beş silindirli turbo motor sesi, 48 kHz stereo, blend içine paketli
- Render ana oturumca kiralık H200 üzerinde EEVEE ile alındı

## Sonuç

Turkuaz, 38 numaralı SERRA ralli otomobili kızıl kanyonda virajı yanlayarak dönüyor, toz ve çakıl savruluyor; render örnek sayısı düşük tutuldu.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Blender'da açmak: `blender --background --python kaynak/scene.py`. Betik Blender 5.2.4 için yazıldı; yanına `film.blend` ve `sound.wav` üretir. Render ayarı yapmaz, renderı siz alırsınız.
