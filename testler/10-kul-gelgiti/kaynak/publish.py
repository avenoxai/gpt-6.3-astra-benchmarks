from finish import *
source=Path('master.mp4')
out=Path('../outputs/The Ashen Tide.mp4')
target=Path('~/Desktop/ThreeJS-Renders')
target.mkdir(exist_ok=True,parents=True)
probe=json.loads(Path('verified.json').read_text())
assert probe['quality']['sha256']==digest(source)
def save(path):
    try:os.link(source,path)
    except OSError as e:
        if path.exists():raise FileExistsError
        with open(path,'xb') as file,open(source,'rb') as src:shutil.copyfileobj(src,file,1<<20)
    assert digest(path)==probe['quality']['sha256']
save(out)
for i in range(1,1000):
    suffix=f'-v{i:02d}' if i>1 else ''
    path=target/f'23-the-ashen-tide{suffix}.mp4'
    try:save(path)
    except FileExistsError:continue
    break
else:raise FileExistsError
print(path,report(path)['format'])
Path('receipt.txt').write_text(str(path)+'\n'+digest(path))
