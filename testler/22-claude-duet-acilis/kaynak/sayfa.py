from pathlib import Path
import json,base64
base=Path(__file__).resolve().parents[1];folder=base/'karsilastir'
key=json.loads((folder/'cevap.json').read_text())
page=(base/'01-kurgu/izle.html').read_text()
for label,code in [('X','a'),('Y','b')]:
    page=page.replace(f'___{label}___',base64.b64encode((folder/f'_parcalar/{code}0.mp4').read_bytes()).decode()).replace('___ORIG___' if key[label]=='A' else '___NEXT___',label)
assert '___' not in page
(base/'Izle.html').write_text(page)
