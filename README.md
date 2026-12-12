# GPT-6.3 Astra testleri

GPT-6.3 Astra videosunda gösterdiğim testlerin sonuçları: modelin yazdığı kodlar, hazır sahneler ve ayarlar. Hepsi 11 ve 12 Aralık 2026'da, Codex'te GPT-6.3 Astra ile yapıldı.

Video: [GPT-6.3 Astra Baya İyi Olmuş](https://www.youtube.com/watch?v=wNthLgTE8xk)

Kanal: YouTube [@avenoxai](https://www.youtube.com/@avenoxai)

## Nasıl okunur

- `testler/` altında her test kendi klasöründe. Klasörde `README.md` (efor, süre, ne kullandı, sonuç), modelin yazdığı kod (`kaynak/` ya da `kod/`) ve varsa `onizleme/kapak.jpg` var.
- Bazı testlerde hazır, tek dosyalık sahne de var (`sahne/index.html`). Son Vapur'da derlenmiş oyun `oyun/` altında.
- Efor ve süre, sunumda gösterdiğim kayıtlardan (Codex oturum kayıtları). Kayıtta olmayanı "kayıtta yok" diye bıraktım.

## Testler

Sıra videodaki sırayla aynı.

| # | Test | Tür | Efor | Süre |
|---|---|---|---|---|
| 01 | [Levent Alpöge editi](testler/01-alpoge-riemann/) | Kurgu (Swift + Metal) | ultra | kayıtta yok |
| 02 | [Sonsuz oda](testler/02-sonsuz-oda/) | Three.js sahne | kayıtta yok | kayıtta yok |
| 03 | [Mekanik ejderha](testler/03-mekanik-ejderha/) | Three.js sahne | kayıtta yok | kayıtta yok |
| 04 | [Kozmik göz](testler/04-kozmik-goz/) | Three.js sahne | kayıtta yok | kayıtta yok |
| 05 | [Kara delik](testler/05-kara-delik/) | Three.js sahne | xhigh | yaklaşık 26 dk |
| 06 | [Mistral · F-16](testler/06-mistral-f16/) | Three.js sahne | xhigh | yaklaşık 23 dk |
| 07 | [Piramitten kaçış](testler/07-piramitten-kacis/) | Three.js oyun | xhigh | yaklaşık 24 dk |
| 08 | [Forklift simülatörü](testler/08-forklift/) | Three.js oyun | xhigh | yaklaşık 21 dk |
| 09 | [Hayvanat bahçesi · Punch](testler/09-hayvanat-bahcesi-punch/) | Three.js sahne | ultra | yaklaşık 16 dk |
| 10 | [Kül Gelgiti](testler/10-kul-gelgiti/) | Three.js sahne | kayıtta yok | kayıtta yok |
| 11 | [Evren](testler/11-evren/) | Three.js etkileşimli model | kayıtta yok | kayıtta yok |
| 12 | [Körfez · Yağmurda gece](testler/12-korfez/) | Three.js oyun | kayıtta yok | kayıtta yok |
| 13 | [Kışın Alpler](testler/13-kisin-alpler/) | Kod (Metal + FFmpeg) | max | yaklaşık 49 dk |
| 14 | [Kızıl toprak](testler/14-kizil-toprak/) | Blender film | xhigh | 11 dk 32 sn |
| 15 | [Kanatlı muhafız](testler/15-kanatli-muhafiz/) | Blender film | xhigh | 13 dk 4 sn |
| 16 | [İnsan yüzü](testler/16-insan-yuzu/) | Blender film | xhigh | 14 dk 35 sn |
| 17 | [Son Tutulma](testler/17-son-tutulma/) | Blender film | xhigh | 13 dk 34 sn |
| 18 | [Ufuk · Ateşleme](testler/18-ufuk-atesleme/) | Blender film | xhigh | 11 dk 42 sn |
| 19 | [Beyond the Render](testler/19-beyond-the-render/) | Blender film | ultra | 8 sa |
| 20 | [Son Vapur · Bulut İskelesi](testler/20-son-vapur/) | Three.js oyun + fragman | ultra | 4 sa 15 dk |
| | [Hoverboard oyunu](https://github.com/avenoxai/subway-game) (X'te paylaştığım) | Three.js oyun | kayıtta yok | 19 dk (X gönderisi) |
| 21 | [Dört Ton](testler/21-dort-ton/) | HyperFrames video | xhigh | kayıtta yok |
| 22 | [Claude Duet açılışı](testler/22-claude-duet-acilis/) | Kurgu (FFmpeg) | ultra (oturum kaydı) | 22 dk (oturum kaydı, 16.16 ile 16.39 arası) |

Hoverboard oyununun kodu ve promptu zaten ayrı bir repoda: [avenoxai/subway-game](https://github.com/avenoxai/subway-game). Burada tekrar koymadım.

## Nasıl çalıştırıldı

- Model GPT-6.3 Astra, Codex üzerinde. Her test kendi oturumunda, kendi klasöründe koştu.
- Three.js ve Blender testlerinin çoğu 11 ve 12 Aralık gecesi canlı yayın sırasında koştu.
- Three.js testlerinde model hem etkileşimli sahneyi hem de aynı sahneden filmi kendisi aldı. Kül Gelgiti, Evren ve Körfez'in filmleri sonradan alındı; Chrome açılmadığı için yazılımsal çizimle (SwiftShader) çekildi, tarayıcıdaki halleri daha temiz olabilir.
- Blender filmlerinde (14 ile 18 arası) oturum yalnız `scene.py` yazdı, Blender'ı hiç çalıştırmadı. Renderı ana oturum kiralık bir H200 üzerinde EEVEE ile aldı. Yayında bekleme kısalsın diye render örnekleri düşük tutuldu.
- Beyond the Render ve Son Vapur goal olarak verildi ve saatlerce kendi başına çalıştı: Beyond the Render 8 saat, Son Vapur 4 saat 15 dakika.
- Maliyet ve token kullanımı kayıtlarda yok, o yüzden tabloda yok.

## Bir sahneyi açmak

```bash
git clone https://github.com/avenoxai/gpt-6.3-astra-benchmarks.git
cd gpt-6.3-astra-benchmarks
python3 -m http.server 8765
# tarayıcıda örnek: http://127.0.0.1:8765/testler/02-sonsuz-oda/sahne/
```

Hazır sahneler: Sonsuz oda, Mekanik ejderha, Kozmik göz, Piramitten kaçış, Hayvanat bahçesi, Kül Gelgiti ve Körfez (`sahne/`). Chrome önerilir, sahneler WebGL 2 istiyor. Dosyayı doğrudan açmak yerine yerel sunucu üzerinden açın.

Son Vapur oyunu dosyalarını kök adresten istiyor, o yüzden kendi klasörünü ayrı sunun:

```bash
python3 -m http.server 8766 --directory testler/20-son-vapur/oyun
# tarayıcıda: http://127.0.0.1:8766/
```

Blender filmleri için: `blender --background --python testler/14-kizil-toprak/kaynak/scene.py`. Betik çalıştığı klasöre `film.blend` ve `sound.wav` yazar, o yüzden önce `scene.py` dosyasını boş bir klasöre kopyalayın. Blender 5.2.4 için yazıldı.

Diğer testlerde kaynak kod var ama hazır sahne yok (boyut ya da üçüncü taraf dosyalar yüzünden). Her klasörün README'si neyin eksik olduğunu ve nereden indirileceğini yazıyor. Kaynak klasörlerdeki betiklerin bir kısmı bizim makinedeki yollara göre yazılmış.

## Repoda olmayanlar

- **Filmler.** MP4 ve render dosyaları yok, yalnız kod. Testlerin çoğunda küçük bir kapak görseli var. Filmlerin hepsi videoda.
- **Üçüncü taraf dosyalar.** HDR gökyüzü ve dokular (Poly Haven, CC0), gezegen dokuları (Solar System Scope, CC BY 4.0), yıldız kataloğu (HYG 4.1, CC BY-SA 4.0), müzik ve efekt örnekleri (Epidemic Sound, VSCO 2 CE, OpenGameArt), arşiv görüntüleri, yazı tipleri. Gereken yerde testin README'si kaynağını yazıyor, indirilmesi gerekir.
- **Kışın Alpler'in referans videosu.** Başkasının drone görüntüsü, videoda da göstermedim.
- **Levent Alpöge editinin görüntü ve sesleri.** 2014 CNN Türk röportajı, arşiv portreleri ve Epidemic Sound kaynakları. Yalnız modelin yazdığı kurgu betikleri var.
- **Dört Ton'un çalışması için gereken Avenox Motion motoru** ve dikey kit. Yalnız modelin yazdığı kompozisyon dosyaları var.
- **Claude Duet açılışının kaynak videosu** ve deneme kurguları. Yalnız modelin yazdığı kurgu betikleri var.
- Ağır ve türetilmiş dosyalar: Blender projeleri (`.blend`), 8 MB üstü hazır sahneler (Kara delik, Mistral F-16, Evren), betiklerin yeniden ürettiği dokular ve sesler, ara kareler, kalite kontrol görüntüleri, oturum kayıtları.
- Videoda gösterdiğim X örnekleri (OpenAI ve başka hesaplar) benim işim değil, burada yok.

## Lisans

Kod MIT lisanslı ([LICENSE](LICENSE)). Üçüncü taraf materyal bu reponun parçası değil, lisansa dahil değil. Hazır sahnelerin içinde gelen Three.js MIT lisanslıdır, lisans metni sahnelerin içinde ve kaynak klasörlerdeki `THREE-LICENSE.txt` dosyalarında.

---

**English, short:** GPT-6.3 Astra tests from my video (11 to 12 December 2026, Codex). Twenty-two tests: Three.js scenes and games, Blender films written as a single Python file, two long autonomous goals (an 8-hour Blender short film and a 4-hour game with a trailer), and three video edits. Every folder has the code the model wrote and a small cover image where available. Some scenes are ready to open through a local server. Videos and third-party assets are not included.
