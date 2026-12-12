"""Offline, loopback-only show player. Accept single range requests for audio scrubbing."""

import re
from pathlib import Path
from subprocess import run
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
import webbrowser

base = Path(__file__).resolve().parent

class Assets(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        name = unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
        target = (base / name).resolve()
        if (base not in target.parents or not target.is_file() or
            target.suffix not in ('.js', '.html', '.m4a', '.wav', '.hdr')):
            self.send_error(404)
            return
        total = target.stat().st_size
        start, stop = 0, total - 1
        interval = re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
        if interval:
            start = int(interval[1])
            if interval[2]:
                stop = min(stop, int(interval[2]))
            if start > stop:
                self.send_error(416)
                return
        self.send_response(206 if interval else 200)
        if interval:
            self.send_header('Content-Range', f'bytes {start}-{stop}/{total}')
        types = {'.js':'text/javascript', '.wav':'audio/wav','.m4a':'audio/mp4','.html':'text/html; charset=utf-8'}
        self.send_header('Content-Type', types.get(target.suffix,'application/octet-stream'))
        self.send_header('Content-Length', str(stop-start+1))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Cache-Control','no-cache')
        self.end_headers()
        if self.command != 'HEAD':
            try:
                with target.open('rb') as data:
                    data.seek(start)
                    while start <= stop:
                        part = data.read(min(stop-start+1,262144))
                        if not part:
                            break
                        self.wfile.write(part)
                        start += len(part)
            except (ConnectionResetError, BrokenPipeError):
                pass

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Assets) as httpd:
        url = f'http://127.0.0.1:{httpd.server_port}/'
        print(f'\nMISTRAL 07    {url}\n\nSesi açmak için M, yardım için ? tuşuna bas.\nSunucuyu kapatmak için bu pencerede Control+C kullan.\n',flush=True)
        if '--test' not in sys.argv:
            opened = False
            if sys.platform == 'darwin' and Path('/Applications/Google Chrome.app').is_dir():
                opened = run(['/usr/bin/open','-a','Google Chrome',url]).returncode == 0
            if not opened:
                webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
