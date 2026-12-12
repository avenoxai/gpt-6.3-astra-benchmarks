# 04 · Kozmik göz

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js sahne |
| Çıktı | 20 sn · 1080p60 · Three.js 0.187 · sessiz |

## Ne kullandı

- Three.js 0.187.0, playwright-core 1.66.0, esbuild 0.28.2
- Galaksi diski, gezegen, halkalar ve göz özel GLSL shader'larla çizildi (eye.glsl 238 satır)
- Tohumlu yıldız parçacıkları: 53.500 ve 122.000 noktalık iki THREE.Points bulutu
- Kayıtlı imleç hareketi ve simüle tıklama ile otomatik etkileşim (choreography.js)
- Piksel başına 4 örnek, Chrome WebGL okuması, FFmpeg libx264 CRF 14

## Sonuç

Kamera halkalı gezegen ve galaksiden geri çekiliyor, galaksi dev bir gözün bebeğinde kalıyor; göz kırpıp kameraya kilitleniyor.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
