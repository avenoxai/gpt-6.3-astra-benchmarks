# 07 · Piramitten kaçış

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | yaklaşık 24 dk |
| Tür | Three.js oyun |
| Çıktı | xhigh efor · 40 sn · 1080p60 · Three.js 0.180 · sesli |

## Ne kullandı

- Three.js 0.180, esbuild, Playwright Core ve ws
- Karakter için ters kinematik ve kumaş hareketi (hero.js)
- Oyun ve film için aynı 120 Hz sabit adımlı simülasyon (sim.mjs)
- Toz, kum ve ışık için özel ShaderMaterial (engine.js, fx.js)
- Ses: Python, NumPy ve SciPy ile sentez ve konvolüsyon yankısı, örnek kullanılmadı
- Tüm model ve dokular JavaScript ile üretildi, harici görsel yok

## Sonuç

Kırmızı pelerinli bir kaşif güneş diskini alıp dönen oda ve yükselen kumla yukarı çıkıyor, piramidin dış yüzünden kayıyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
- Ses dosyaları (`bed.m4a`, `steps.m4a`) kaynak klasörde yok, `sound.py` üretiyor; hazır oyunda gömülü.
