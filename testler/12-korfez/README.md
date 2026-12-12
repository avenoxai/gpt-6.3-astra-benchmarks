# 12 · Körfez · Yağmurda gece

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | kayıtta yok |
| Süre | kayıtta yok |
| Tür | Three.js oyun |
| Çıktı | Three.js r187 · tek HTML, çevrimdışı · film 40 sn 1080p60 |

## Ne kullandı

- Three.js r187, esbuild ile tek HTML'ye gömüldü, lisans dosya içinde
- Tabelalar ve yüzeyler Canvas ile çalışma anında (CanvasTexture), özel ShaderMaterial
- Sesler Web Audio ile sentez: oscillator, biquad filtre, buffer
- Dinamik kalite: kare süresine göre piksel oranı ve yağmur damlası sayısı ayarlanıyor
- Sekme gizlenince visibilitychange dinleyicisi
- Playwright çevrimdışı test betiği (check.cjs) yazıldı, ama ortak kilit dolu olduğu için hiç çalıştırılmadı; oyun tarayıcıda denenmedi
- Fizik ve tur mantığı için ayrı Node testleri (physics.cjs, logic.cjs)

## Sonuç

Körfez adlı yağmurlu şehirde tur süresine karşı sürülen, Türkçe arayüzlü tek dosyalık tarayıcı oyunu. Film sonradan, otomatik pilotla alındı.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [sahne/index.html](sahne/index.html): hazır, tek dosyalık sahne. Yerel sunucuyla açın (kök README, "Bir sahneyi açmak").
- Sürüş WASD, kamera C, başa dönmek R.
