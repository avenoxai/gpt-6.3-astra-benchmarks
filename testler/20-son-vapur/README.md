# 20 · Son Vapur · Bulut İskelesi

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | ultra |
| Süre | 4 sa 15 dk |
| Tür | Three.js oyun + fragman |
| Çıktı | ultra efor · fragman 48 sn 2160p60 · Three.js 0.187 |

## Ne kullandı

- Three.js 0.187.0, TypeScript, Vite
- 21 parçalı çay modeli (cam, kaşık, yaldız ve tabak dahil)
- 48 kHz Web Audio sentezi; dış ses örneği veya müzik yok
- Playwright Core ile gerçek tarayıcıya tuş ve fare olayları gönderen test sürücüsü
- Sabit adımlı simülasyon, WebCodecs ve FFmpeg ile kare kare çekim
- Python, NumPy, SciPy ve OpenCV ile film ve görüntü denetimi
- Referans video yalnız ritim ve kamera incelemesi için, aktarım yok

## Sonuç

Bulutlarda vapur sürülen tarayıcı oyunu, 48 sn fragman ve ilk ile son sürümü yan yana gösteren 20 sn video; bir ölçümdeki takılmanın nedeni açık.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- [oyun/](oyun/): derlenmiş, oynanabilir sürüm. Dosyaları kök adresten istediği için bu klasörü ayrı sunun: `python3 -m http.server 8766 --directory testler/20-son-vapur/oyun`, sonra `http://127.0.0.1:8766/`.
- `oyun/` derlenmiş, oynanabilir sürüm. `kaynak/` oyunun kaynak kodu (TypeScript, Vite), Blender betikleri ve fragman araçları.
- Kalite turlarının ekran görüntüleri ve denetim çıktıları (`qa/`), Blender dosyaları ve 4K fragman repoda yok.
