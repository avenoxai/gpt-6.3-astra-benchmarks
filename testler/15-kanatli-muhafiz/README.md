# 15 · Kanatlı muhafız

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | 13 dk 4 sn |
| Tür | Blender film |
| Çıktı | xhigh efor · 6 sn · 1080p30 · Blender 5.2 EEVEE · sesli |

## Ne kullandı

- Blender Armature: 216 kemik, 5 kemik koleksiyonu (gövde, el ve ayak, kanat, tüy, kumaş)
- Vertex grup ağırlıkları ve Armature modifier ile deri deformasyonu
- Tüy, atkı ve eteğin gecikmesi elle gecikmeli FK anahtarları, kumaş simülasyonu yok
- Blender 5 katmanlı Action API, 30 fps'te bake edilmiş kuaterniyon anahtarlar
- Kod içinde 11 karede deri hatası ve ayak kayması testi
- numpy ile sentezlenen 48 kHz stereo müzik, blend içine paketli
- Render ana oturumca kiralık H200 üzerinde EEVEE ile alındı

## Sonuç

Kırmızı atkılı, akbaba başlı, turkuaz kanatlı muhafız karlı dağlarda gözlemevi tepesinden sıçrıyor, yükselip iniyor; iskelet ayrı videoda.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Blender'da açmak: `blender --background --python kaynak/scene.py`. Betik Blender 5.2.4 için yazıldı; yanına `film.blend` ve `sound.wav` üretir. Render ayarı yapmaz, renderı siz alırsınız.
