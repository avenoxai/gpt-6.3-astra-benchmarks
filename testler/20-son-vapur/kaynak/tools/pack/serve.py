"""Son Vapur. Read the published files once and serve only those byte strings."""

import errno
import hashlib
import json
import re
import signal
import subprocess
import sys
import unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

IP = '127.0.0.1'
PORT = 48774
TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
    '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
    '.woff2': 'font/woff2', '.woff': 'font/woff',
}
POLICY = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
          "connect-src 'self' blob: data:; img-src 'self' blob: data:; "
          "media-src 'self' blob: data:; font-src 'self' data:; worker-src 'self' blob:; "
          "base-uri 'none'; frame-ancestors 'none'; form-action 'none'")


def read_files(folder):
    files = {}
    hashes = json.loads((folder / 'dosyalar.json').read_text(encoding='utf-8'))
    root = folder / 'site'
    if root.is_symlink() or not isinstance(hashes, dict) or 'index.html' not in hashes:
        raise ValueError
    for key, checksum in hashes.items():
        if not isinstance(key, str) or any(not p or p.startswith('.') for p in key.split('/')):
            raise ValueError
        path = root / key
        if not path.is_file() or path.resolve() != path:
            raise ValueError
        content = path.read_bytes()
        if hashlib.sha256(content).hexdigest() != checksum:
            raise ValueError
        # Only content-hashed Vite JS and CSS use a long-lived private cache.
        hashed = re.fullmatch(r'assets/[^/]+-[A-Za-z0-9_-]{8,}\.(?:m?js|css)', key)
        cache = 'private, max-age=31536000, immutable' if hashed else 'no-store'
        name = unicodedata.normalize('NFC', '/' + key)
        if name in files:
            raise ValueError
        files[name] = content, TYPES[path.suffix.lower()], cache
    files['/'] = files['/index.html']
    return files


class Game(BaseHTTPRequestHandler):
    timeout = 8

    def log_message(self, *args):
        pass

    def send_error(self, code, *args, **kwargs):
        self.send_response_only(code)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', '0')
        self.send_header('Connection', 'close')
        self.end_headers()
        self.close_connection = True

    def do_GET(self):
        if self.headers.get_all('Host') != [self.server.authority]:
            return self.send_error(403)
        name = unicodedata.normalize('NFC', unquote(self.path.partition('?')[0]))
        item = self.server.files.get(name)
        if not item:
            return self.send_error(404)
        content, mime, cache = item
        self.send_response_only(200)
        self.send_header('Date', self.date_time_string())
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', cache)
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', POLICY)
        self.send_header('Connection', 'close')
        self.end_headers()
        if self.command == 'GET':
            self.wfile.write(content)

    do_HEAD = do_GET


class Local(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 16

    # HTTPServer's default bind resolves the hostname. No DNS is needed here.
    def server_bind(self):
        from socketserver import TCPServer
        TCPServer.server_bind(self)
        self.authority = '%s:%d' % self.server_address

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            print('Bir dosya iletilemedi. Tarayıcı sayfasını yenileyin.', file=sys.stderr)


def connect():
    try:
        return Local((IP, PORT), Game)
    except OSError as problem:
        if problem.errno != errno.EADDRINUSE:
            raise
        # Let the kernel bind an unused port. Never open or contact its occupant.
        return Local((IP, 0), Game)


def run():
    if sys.argv[1:] not in ([], ['--no-open']):
        sys.exit('Kullanım  ./SON-VAPUR.command [--no-open]')
    try:
        files = read_files(Path(__file__).resolve().parent)
    except (KeyError, ValueError, OSError):
        sys.exit('Paket eksik veya değiştirilmiş. Oyunu tam klasörden yeniden açın.')
    try:
        server = connect()
    except OSError:
        sys.exit('Bu bilgisayarda oyuna yerel bağlantı açılamadı.')
    with server:
        server.files = files
        url = 'http://' + server.authority + '/'
        print('SON VAPUR  ·  Bulut İskelesi')
        if server.server_address[1] != PORT:
            print('Ana bağlantı meşgul. Bu oturumun ses ayarı ve sefer kaydı ayrı tutulur.')
        print(url)
        print('Oynarken bu pencere açık kalsın. Bitirmek için burada Control + C tuşlarına basın.')
        if not sys.argv[1:]:
            try:
                subprocess.run(['/usr/bin/open', url], check=True, timeout=6,
                               stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except (subprocess.SubprocessError, OSError):
                print('Üstteki adresi tarayıcınızda açın.')
        server.serve_forever()


def stop(*args):
    raise KeyboardInterrupt


if __name__ == '__main__':
    for name in (signal.SIGINT, signal.SIGHUP, signal.SIGTERM):
        signal.signal(name, stop)
    try:
        run()
    except KeyboardInterrupt:
        try:
            print('\nSon Vapur kapandı.')
        except OSError:
            pass
