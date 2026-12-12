# 05 · Kara delik

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | yaklaşık 26 dk |
| Tür | Three.js sahne |
| Çıktı | xhigh efor · 40 sn · 1080p60 · Three.js 0.187 · sesli |

## Ne kullandı

- Three.js 0.187 ve esbuild ile tek dosyalık çevrimdışı HTML (Sinir.html)
- Kendi GLSL shader'ı lens.frag: her ışın kendi yörünge düzleminde izleniyor
- Schwarzschild ışık yolları, u'' = 3u² - u denklemi Runge-Kutta 4 ile (geo.js)
- Gökyüzünde 107.000 yıldız noktası, her biri için iki mercek görüntüsü (stars.js)
- puppeteer-core ile Chrome (ANGLE Metal), kareler ara dosya olmadan FFmpeg'e aktarıldı
- Dokular tohumlu gürültüyle (matter.py), ses Python ile sentezlendi (score.py); hazır görüntü veya ses kaydı yok
- Teknik dayanak: Bruneton'un dönmeyen kara delik render makalesi (arXiv 2010.08735)

## Sonuç

Diskin arka tarafı gölgenin üstünde ve altında ark olarak bükülüyor, yıldızlar gölge çevresinde çoğalıyor; kara delik dönmüyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Hazır tek dosyalık sahne (27,5 MB) boyut sınırını aştığı için repoda yok. Dokular (`flow.png`, `firmament.png`, `island.png`) ve ses de yok; hepsini kaynak klasördeki `matter.py` ve `score.py` üretiyor. Sahneyi kurma adımları `kaynak/README.md` içinde.
