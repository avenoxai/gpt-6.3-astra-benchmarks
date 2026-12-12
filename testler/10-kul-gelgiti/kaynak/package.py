from pathlib import Path
import base64,zipfile,json,shutil
out=Path('../outputs')
html=(out/'index.html').read_text()
bundle=(out/'tide.js').read_text().replace('</script>','<\\/script>')
audio=base64.b64encode((out/'coast.m4a').read_bytes()).decode('ascii')
license=(out/'THREE-LICENSE.txt').read_text()
full=html.replace('<script src="tide.js"></script>','<script>\n/*\n'+license+'\n*/\n'+bundle+'\n</script>').replace('src="coast.m4a"','src="data:audio/mp4;base64,'+audio+'"')
(out/'The Ashen Tide.html').write_text(full)
files=['base.js','light.js','skull.js','spine.js','limbs.js','coast.js','film.js','viewer.js','controls.js','package.json','package-lock.json','foley.py','index.html','build.sh']
with zipfile.ZipFile(out/'The Ashen Tide - Kaynak.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in files:z.write(f,'work/'+f)
    for f in ['index.html','tide.js','coast.m4a','THREE-LICENSE.txt']:z.write(out/f,'outputs/'+f)
    z.write('notes.md','OKU.md')
with zipfile.ZipFile(out/'The Ashen Tide - Kaynak.zip') as z:assert z.testzip()==None

