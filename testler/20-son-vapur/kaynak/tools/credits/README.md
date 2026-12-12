# Tarayıcı sürümünde üçüncü taraf bildirimleri

Projenin kök dizininden, kurulu Node bağımlılıkları ile çalışır. Betik ağ bağlantısı kurmaz ve paket indirmez. Üretim derlemesini bellekte çalıştırır. Oyun koduna ve `dist` dizinine yazmaz.

## Son paketleme

Güncel üretim derlemesi hazır olduktan sonra aşağıdaki adımları çalıştır. İkinci komut üretilen tek metni dağıtıma koyar. Dağıtımda başka bir belge veya başlatıcı olacaksa bunları web kökünün dışında tut. `vite build` dizini yenilediği için yeni bir derlemeden sonra bu adımları tekrarla.

```sh
node tools/credits/index.mjs --prepare &&
cp qa/credits/THIRD-PARTY.txt dist/THIRD-PARTY.txt &&
node tools/credits/index.mjs --check
```

`--prepare` bellekte oluşturulan JS, CSS, HTML ve public klasöründen gelen iki GLB için dosya adları ile içerik özetlerini mevcut üretim çıktısı ile karşılaştırır. Uyum varsa `qa/credits/THIRD-PARTY.txt` ve `qa/credits/audit.json` oluşur. `--check` üretimi tekrarlayıp aynı karşılaştırmaya ek olarak dağıtılan metni de bayt düzeyinde sınar. Yazmaz. Her iki kipte de farklı bir web kökünü son argüman olarak verebilirsin.

Geliştirme sırasında henüz yeni bir `dist` yoksa `node tools/credits/index.mjs --inspect` yalnız bellekteki üretim grafiğini inceler ve iki QA dosyasını yeniler. Bu kip dağıtım doğrulaması yapmaz. Hatalı bir çalıştırma önceki QA dosyasını bırakabilir. Paketlemede komutları yukarıdaki gibi başarı koşuluyla bağla.

## Denetim

```sh
node tools/credits/test.mjs
```

Test kaynak metinlerinin özetlerini ve birer defa eklenmesini, aynı grafikten kararlı çıktı üretimini, eklentilerin dahil edilmesini ve araç ayrımını sınar. Değişen paket sürümü, lisans ve paket adresi, tanınmayan tarayıcı modülü, tanınmayan sanal yardımcı, harici içe aktarım, eksik veya kırpılmış bildirim, değişmiş içerik ve fazla dosya için olumsuz testler içerir. Geçici dosyalar yalnız `qa/credits` altında oluşturulur ve testin sonunda kaldırılır.

## Kaynaklar ve sınırlar

- `package.json` bağımlılıklar listesi geliştirme araçlarını da kapsıyor. Betik her üretilmiş JS parçasında, kullanılmayan kodlar elendikten sonra kalan `modules` kayıtlarını okur. `renderedLength` minyatürleştirme öncesi kod miktarıdır. İndirme boyutunu vermez. `audit.json` her modülün ait olduğu parça adını ve üretim dosyalarının SHA-256 özetlerini kaydeder.
- `three` 0.187.0, MIT. Tarayıcıya iki çekirdek dosya ve dört eklenti girer. GLTFLoader, BufferGeometryUtils, SkeletonUtils ve RoundedBoxGeometry aynı npm paketinin kapsamındadır. Lisansın tamamı `node_modules/three/LICENSE` kaynağından okunur.
- `node_modules/three/build/three.core.js` ve `node_modules/three/src/extras/lib/earcut.js` içinde Mapbox Earcut 3.0.2 kopyası açıkça belirtilmiştir. Tarayıcıya çıkan kodda `earcutLinked` işlevi kalıyorsa [etiketli ISC lisansının](https://github.com/mapbox/earcut/blob/v3.0.2/LICENSE) yerel kopyası `earcut-3.0.2.LICENSE` ayrıca dahil edilir. Kopya [ham kaynaktan](https://raw.githubusercontent.com/mapbox/earcut/v3.0.2/LICENSE) alındı. Dosya 738 bayt, SHA-256 özeti `324139c19d87af03fda38afea1590e00ca354c4159bdb2ae9e9cec070cfa46a8`.
- `vite` 8.4.2 derleme aracıdır. `vite/modulepreload-polyfill.js` tarayıcıya eklenen bir sanal modüldür. Bunun için Vite paketinin `LICENSE.md` dosyasından ana MIT metni eksiksiz alınır. Derleyiciye özgü Node paket envanteri kesme işaretinden sonraki ayrı bölümdedir. Vite'ın `modulePreloadPolyfillPlugin` işlevi Rolldown'ın `viteModulePreloadPolyfillPlugin` eklentisine yönlendirir. Aynı yardımcı için Rolldown 1.4.0 paketinin `LICENSE` metni de ek kaynak bildirimi olarak saklanır. Derleyicinin ikilisi ve sunucusu oyunda yer almaz.
- `@types/three`, `playwright-core`, `tsx`, `typescript` ve `ws` tarayıcı grafiğine girmedi. Kurulu geçişli paketlerde MPL-2.0 etiketli Lightning CSS ile platform ikilisi görüldü. Derleme araçlarında kaldılar. Bunlar `installedToolLicensesForReview` alanında ayrıca görünür.
- Kapsam bu web dağıtımının npm kaynaklı kodudur. Özgün oyun içeriğinin kaynak kaydı proje kökündeki `LICENSES.md` dosyasındadır. Betik `node_modules` paketlerinin veya geliştirme ikililerinin ayrıca dağıtılmasını, oyun koduna elle kopyalanmış kaynakları ve uzak sunucudan sonradan alınan içerikleri denetlemez. Proje için yeni bir lisans belirlemez.
- Bu araç incelenmiş sürümlere ve proje yapısına özeldir. Yeni bağımlılık, eklenti, sanal modül, Vite yapılandırması, public varlığı veya lisans değişirse inceleme ister. Kaynağı ve kullanılan bölümü doğruladıktan sonra `index.mjs` içindeki kayıtları, metin özetlerini ve testleri birlikte güncelle.
