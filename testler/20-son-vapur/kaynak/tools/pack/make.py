"""Copy the finished Vite build into a movable macOS distribution."""

import hashlib
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote

HERE = Path(__file__).resolve().parent
LAUNCHER = 'SON-VAPUR.command'
SPEC = importlib.util.spec_from_file_location('game_server', HERE / 'serve.py')
server = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(server)


def validate_index(content, names):
    html = content.decode('utf-8')
    refs = re.findall(r"""(?:src|href)\s*=\s*['"]([^'"]+)['"]""", html, re.I)
    if not any(ref.endswith('.js') for ref in refs) or not any(ref.endswith('.css') for ref in refs):
        sys.exit('Derleme tamamlanmamış. JavaScript veya CSS bağlantısı yok.')
    for ref in refs:
        if ref.startswith('data:'):
            continue
        if not ref.startswith('/') or unquote(ref[1:].partition('?')[0]) not in names:
            sys.exit('Derlemedeki bir bağlantı yerel dosyaya karşılık gelmiyor.')


def package(destination):
    source = HERE.parents[1] / 'dist'
    if not (source / 'index.html').is_file() or source.is_symlink():
        sys.exit('dist/index.html bulunamadı. Önce üretim derlemesini tamamlayın.')
    if destination == source or source in destination.parents:
        sys.exit('Hedef dist klasörünün dışında olmalı.')
    destination.mkdir(parents=True, exist_ok=True)
    for name in (LAUNCHER, 'Oyun'):
        if os.path.lexists(destination / name):
            sys.exit('Hedefte ' + name + ' zaten var. Yeni bir klasör seçin.')
    with tempfile.TemporaryDirectory(prefix='.son-vapur-', dir=destination) as stage:
        root = Path(stage)
        game = root / 'Oyun'
        site = game / 'site'
        site.mkdir(parents=True)
        hashes = {}
        for src in sorted(source.rglob('*')):
            rel = src.relative_to(source)
            if any(p.startswith('.') for p in rel.parts) or src.suffix == '.map':
                continue
            if src.is_symlink():
                sys.exit('Derlemede bir simgesel bağlantı var. Kopyalama durdu.')
            if src.is_dir():
                continue
            if not src.is_file() or src.suffix.lower() not in server.TYPES:
                sys.exit('Desteklenmeyen dağıtım dosyası. Dosya türünü serve.py içinde tanımlayın.')
            data = src.read_bytes()
            if not data:
                sys.exit('Derlemede boş dosya var. Kopyalama durdu.')
            out = site / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(data)
            hashes[rel.as_posix()] = hashlib.sha256(data).hexdigest()
        required = {'index.html', 'whale.glb', 'tea.glb'}
        if not required.issubset(hashes):
            sys.exit('Ana sayfa veya oyun modelleri bulunamadı.')
        validate_index((site / 'index.html').read_bytes(), hashes)
        (game / 'dosyalar.json').write_text(json.dumps(hashes, indent=2) + '\n', encoding='utf-8')
        shutil.copyfile(HERE / 'serve.py', game / 'sunucu.py')
        shutil.copyfile(HERE / LAUNCHER, root / LAUNCHER)
        (root / LAUNCHER).chmod(0o755)
        server.read_files(game)
        game.rename(destination / 'Oyun')
        (root / LAUNCHER).rename(destination / LAUNCHER)
    print('Paket hazır. %d oyun dosyası doğrulandı. Açmak için ./SON-VAPUR.command' % len(hashes))


if __name__ == '__main__':
    if len(sys.argv) != 2 or not sys.argv[1].strip():
        sys.exit('Kullanım  /usr/bin/python3 -I -B tools/pack/make.py "Hedef klasör"')
    package(Path(sys.argv[1]).expanduser().resolve())
