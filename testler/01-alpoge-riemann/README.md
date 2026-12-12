# 01 · Levent Alpöge editi

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | ultra |
| Süre | kayıtta yok |
| Tür | Kurgu (Swift + Metal) |
| Çıktı | ultra · 20 sn · 1080x1920 · 60 fps · Swift + Metal render |

## Ne kullandı

- Swift + Metal, yerel GPU render
- ImageGen: tebeşir ve forma portre
- 3 alt ajan: müzik, Levent, arşiv
- Müzik ve 62 efekt Epidemic Sound
- Açılış sesi 2014 röportajından
- MFO portreleri CC BY-SA 2.0 DE

## Sonuç

Son sürüm: Riemann sözcüğü sayfalarda sabit kalır, 2014 CNN Türk röportajıyla açılır, "Gördük." diye kapanır. Müzik Epidemic Sound.

## Dosyalar

- [kod/](kod/): modelin yazdığı kurgu, render ve ses betikleri.
- Önizleme görseli yok: editteki görüntülerin bir kısmı 2014 CNN Türk röportajından, arşiv portrelerinden (CC BY-SA 2.0 DE) ve Epidemic Sound kaynaklarından geliyor. Bunları yeniden dağıtamıyoruz.
- Kod dört sürümü kapsıyor: `kod/v1`, `kod/v2`, `kod/v4` ve videoda gösterilen `kod/epidemic`.
- Ses ve görüntü dosyaları (röportaj, Epidemic Sound müzik ve efektleri, ImageGen çizimleri, ara renderlar) repoda yok. Betikler bizim makinedeki yollara göre yazılmış, kendi başına çalışmaz.
