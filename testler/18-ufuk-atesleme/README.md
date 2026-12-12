# 18 · Ufuk · Ateşleme

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | 11 dk 42 sn |
| Tür | Blender film |
| Çıktı | xhigh efor · 6 sn · 1080p30 · Blender 5.2.4 EEVEE · sesli |

## Ne kullandı

- Blender Python (bpy) ve NumPy, harici varlık yok
- EEVEE, 4 temporal örnek, kompozitörde Glare (hale) düğümleri
- Gürültü dokulu, üç katmanlı hareketli ışık zarları (shader node)
- Buhar: 64x64x64 rastgele kafesten shape key ile şekillenen dalgalar, simülasyon önbelleği yok
- 536 buz parçası tek mesh içinde
- Isı dalgası için kompozitör Displace düğümü kodda yazılmıştı ama çalışmadı (devreye girmedi); ısı alanı görüntüsü hiç oluşmadı
- Ses: zaman alanı ve Fourier bant sentezi, örnek yok; render kiralık H200 üzerinde EEVEE

## Sonuç

Gün doğumunda buzlu metal bir gövde ışık, buhar ve buz parçalarıyla yükseliyor; orta bölümde toz kamerayı kapatıyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Blender'da açmak: `blender --background --python kaynak/scene.py`. Betik Blender 5.2.4 için yazıldı; yanına `film.blend` ve `sound.wav` üretir. Render ayarı yapmaz, renderı siz alırsınız.
