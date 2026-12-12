# Dört sahnede gerçek çizim yükü

Proje kökünde yerel üretim sunucusu açıkken çalıştırılır. Varsayılan adres `http://127.0.0.1:4176/`. Sunucu değişirse `URL` ortam değişkeni ile başka bir yerel QA sunucusu seçilebilir.

```sh
BUDGET_MS=10000 REPS=7 node tools/hot/run.mjs r7
node tools/hot/groups.mjs qa/hot/r7
python3 -B tools/hot/compare.py qa/hot/paired qa/hot/r7
```

Her denemeye ayrı bir klasör adı verilir. Yukarıdaki işlemler yalnız ilk satırda Chrome açar. Kısa süreli denemelerde zaman aşımı `BUDGET_MS` her tarayıcı çalışması için ayrı uygulanır. `REPS` her kadrajdaki tekrar sayısıdır. Varsayılan çözünürlük 1920×1080. `IMAGES=0` seçilirse PNG kaydı ve son satırdaki kıyas yapılamaz.

- `full.json` her gerçek WebGL çağrısını, malzemeyi, sahne grubunu, çizim geçişini ve ham süreleri kaydeder. Three.js sayaçları ile tarayıcıdaki gönderilmiş üçgen ve nokta sayıları ayrıca çapraz denetlenir.
- `summary.json` içindeki `hiddenTris`, uygulamanın son sayaç sıfırlamasından önceki yansıma, kırılma ve gölge geçişleridir. Bu sayı sahnede görünmeyen geometri anlamına gelmez.
- `groups.json` her grubun geçişlere göre katkısı ile en düşük, ortanca ve en yüksek süreleri içerir. `cpu` çizim komutlarının gönderimine, `complete` tek piksel okuyarak eşitleme dahil geçen zamana, `gpu` desteklenen tarayıcılarda WebGL sorgusuna aittir. Süreler milisaniyedir. Çizim sayımı ve PNG kaydı zaman ölçümünün dışındadır.
- `delta.json` yalnız aynı oynatım, aynı kamera ve aynı çözünürlükteki pozları karşılaştırır. İki PNG arasındaki en büyük mutlak RGB kanal farkı piksel başına raporlanır. `above8`, bu farkı 8/255 üstünde olan piksel sayısıdır.
- Aynı poz art arda çizilir. Oyun sırasında ölçülen kare hızı ve giriş gecikmesi ayrı değerlendirilmelidir. Paylaşılan GPU kısa ölçümlerde yüksek değişkenlik gösterdi. Sadece üçgen sayısından FPS çıkarılamaz.

## Deneme için WebGL çağrılarını atlama

İsteğe bağlı bu adım aynı uygulama derlemesi açıkken yapılır. Yeni sekmede açılan yerel WebGL bağlamındaki çizim sırasını kayıttaki komutlarla doğrular. Sıra değişirse deney durur. Sahne nesneleri ve dosyalar değişmez. Gölgelerin önceki kareden yansımaya geçmesi nedeniyle görüntü iki kez çizilir.

```sh
BUDGET_MS=15000 REPS=7 node tools/hot/ablate.mjs r7
python3 -B tools/hot/diff.py qa/hot/r7
node tools/hot/pairs.mjs r7
node tools/hot/range.mjs r7macro
```

`variants/difference.json` içinde `below` alt şehri, `under` alt şehirle birlikte hacimsel sisi, `minor` ufak vapur parçalarının gölge çizimlerini, `mirror` köşkteki çay yansımasını atlar. `macro` açılışta ana kamera ve cam arka planı için çay ve vapuru bırakır, iskele gölgesini ve aynadaki şehri korur. `pick` bu deneylerden her sahne için seçilen bileşimdir. Kayıpları karşılaştırmadan öneri olarak kullanılmamalıdır.

`detail.png` içinde solda kontrol, sağda deneme var. Satırlar sırasıyla çay makrosunda `pick`, köşkte `mirror`, kemerde `under`, anne balinada `below`. Sayısal farklar tam çözünürlüklü kayıpsız PNG üzerinde hesaplanır. Son komut açılıştaki kamera hareketinin farklı zamanlarında sınırı ayrıca ölçer. `range.json` bitleri 1 makro elemesi, 2 aynada alt şehir ve sis elemesi, 4 vapur dışı gölge elemesi anlamına gelir. `control.changed` sıfır olmalıdır.
