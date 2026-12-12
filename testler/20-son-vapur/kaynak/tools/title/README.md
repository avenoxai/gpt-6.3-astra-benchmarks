# Son Vapur son kartı

Her kart 2 saniye, 120 kare ve 60 fps. Fragmanın 46. saniyesine yerleşir. Ses içermez. İlk ışık vurgusu 0,06 saniyede, ikinci vurgu 0,77 saniyede hesaplanır. En yakın yerel kareler 4 ve 46, fragman kareleri 2764 ve 2806.

| Seçim | Hareket | Kontrol kaydı |
|---|---|---|
| `yaldiz` | Altın üst çizgi merkezden açılır. İnce bir ışık ikinci notayla balıklara geri döner. | [720p, 60 fps](../../qa/title/yaldiz.mp4) |
| `yakamoz` | Sedef yazının altındaki iki turkuaz çizgi notalarla dalgalanır. | [720p, 60 fps](../../qa/title/yakamoz.mp4) |

[Karşılaştırma](../../qa/title/compare.jpg) iki kartın 4, 12, 28, 46, 68 ve 119. karelerini gösterir. Yaldız üstteki iki sıradadır. Oyunun açılışındaki renkleri ve işaretin yerini koruduğu için Yaldız'ı öneriyorum.

## Yerel üretim

Proje kökünden çalışır. Mevcut Chrome, Playwright, tsx ve FFmpeg kurulumlarını kullanır. Sunucu açmaz. Geçici tarayıcı bağlamı çevrimdışıdır.

```sh
# Kayıpsız 3840 × 2160 PNG dizisi, 000.png ile 119.png
node --import tsx tools/title/render.mjs yaldiz 3840 qa/title/title4k png

# Ara kare yazmadan PNG akışını H.264 videoya kodla
node --import tsx tools/title/render.mjs yaldiz 3840 qa/title/title4k mp4

# Altı örnek kare
node --import tsx tools/title/render.mjs yakamoz 1280 qa/title/b-scout sample
```

`png` ve `mp4` seçeneklerinde her kare tarayıcıda istenen doğal boyutta yeniden çizilir. İlki sıralı kare dosyalarını, ikincisi tek bir sessiz videoyu üretir. İkisi de kare özetlerini JSON dosyasına yazar. Tam UHD PNG dizisinin beklenen disk kullanımı yaklaşık 1,54 GB.

## JavaScript

Node giriş noktasını `node --import tsx` ile çalıştırın.

```js
import {frames} from './tools/title/render.mjs'
import {writeFile} from 'node:fs/promises'

const report = await frames({
  variant: 'yaldiz',
  width: 3840,
  async write(n, png) {
    await writeFile('qa/title/' + String(n).padStart(3, '0') + '.png', png)
  }
})
```

`frames` isteğe bağlı `indices` dizisini verilen sırada işler. Atlanırsa 0 ile 119 arasındaki bütün kareleri üretir. Her `write` çağrısının bitmesini bekler. Doğrudan tarayıcıdaki çizim için `makeCard(canvas, insignia(), 'yaldiz')` çağrısı bir `draw(frame)` işlevi döndürür. Canvas boyutunu önce ayarlayın.

## Kaynak ve kontrol

Harfler, iki balık ve merkez yıldızı [oyunun özgün işaretinden](../../src/mark.ts) alınan SVG yol verileridir. Yaldız üst çizgiyi de aynı kaynaktan alır. Yakamoz aynı ince uçları sabitleyip aradaki eğriyi zamana göre yeniden çizer. Başlık konumu ve harf çizgileri sabittir. Dış font, görsel veya görüntü büyütme yoktur.

```sh
node --import tsx tools/title/render.mjs yaldiz 1280 qa/title/yaldiz mp4
node --import tsx tools/title/render.mjs yakamoz 1280 qa/title/yakamoz mp4
node --import tsx tools/title/verify.mjs
```

[Doğrulama](../../qa/title/check.json) iki 720p kayıtta da 120 farklı ham çizim ve video çözüldükten sonra 120 farklı parlaklık karesi buldu. Her kart için yedi UHD örneği bellekte kontrol edildi. 4 ve 119. kareler farklı sıralarda aynı SHA-256 özetini verdi. Tam UHD kayıt montaj aşamasına bırakıldı.
