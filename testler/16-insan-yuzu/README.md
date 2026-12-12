# 16 · İnsan yüzü

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | 14 dk 35 sn |
| Tür | Blender film |
| Çıktı | xhigh efor · 6 sn · 1080p30 · Blender 5.2 EEVEE · sesli |

## Ne kullandı

- Koddan üretilen tek parça yüz mesh'i (56.664 vertex), tarama ya da fotoğraf yok
- Yüzde shape key'ler: göz kırpma, ara kapak pozu, gülümseme
- Göz küresi ve korneada bakış için ayrı shape key'ler (uzak, objektif)
- Saç, kaş, sakal ve kirpik telleri mesh olarak; saç telleri tek başına 290.400 vertex (ayrıca saç tabanı 'Chevelure | assise' 24.017 vertex)
- Kafa, nefes ve kamera her karede anahtarlanmış, driver yok
- numpy ile sentezlenen müzik: bronz, tel ve dalga sesi, 48 kHz stereo

## Sonuç

Koyu yeşil fonda balıkçı yakalı, kısa koyu saçlı bir adamın portresi; kamera profile dönüp geri geliyor, gülümsemeyle bitiyor. Yüz stilize.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Blender'da açmak: `blender --background --python kaynak/scene.py`. Betik Blender 5.2.4 için yazıldı; yanına `film.blend` ve `sound.wav` üretir. Render ayarı yapmaz, renderı siz alırsınız.
- `kaynak/scene.py` oturumun ilk teslimi, `kaynak/scene_v2.py` ikinci sürüm. Filmin renderı `scene_v2.py` ile alındı; ikinci sürümün neden ve kimin isteğiyle yazıldığı kayıtta yok.
