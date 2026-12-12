# 17 · Son Tutulma

| | |
|---|---|
| Model | GPT-6.3 Astra, Codex |
| Efor | xhigh |
| Süre | 13 dk 34 sn |
| Tür | Blender film |
| Çıktı | xhigh efor · 6 sn · 1080p30 · Blender 5.2.4 EEVEE · sesli |

## Ne kullandı

- Blender Python (bpy) ve NumPy, harici model veya doku yok
- EEVEE, 4 temporal örnek, AgX görünümü, kompozitörde Fog Glow parlaması
- Kare kare anahtarlanan parça hiyerarşisi ve iki kemikli IK çözücü
- Flama ve toz hareketi için shape key örnekleme
- NumPy ile sentez ses: 24 sentetik koro sesi, FFT ile üretilmiş salon yankısı
- Render: kiralık H200 üzerinde EEVEE

## Sonuç

Tutulmanın önünde katedral taçlı dev bir yaratık taş şehirde doğruluyor, dibinde kırmızı pelerinli bir yolcu duruyor; render örnekleri düşük tutuldu.

![Kapak](onizleme/kapak.jpg)

## Dosyalar

- [kaynak/](kaynak/): modelin yazdığı kaynak kod.
- Blender'da açmak: `blender --background --python kaynak/scene.py`. Betik Blender 5.2.4 için yazıldı; yanına `film.blend` ve `sound.wav` üretir. Render ayarı yapmaz, renderı siz alırsınız.
- `kaynak/scene.py` modelin teslim ettiği dosya. Render alınan kopyada tek satır farklı: Glare düğümünün türü `glare_type` yerine `inputs['Type']` ile ayarlanmış. Bu satırı kimin değiştirdiği kayıtta yok.
