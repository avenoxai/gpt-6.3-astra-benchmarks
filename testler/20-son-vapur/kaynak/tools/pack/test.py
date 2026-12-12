"""Run on macOS from the project root. Never launches Finder or a user browser."""

import errno
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import runpy
import signal
import socket
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from time import monotonic
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
QA = ROOT / 'qa' / 'pack'
IP = '127.0.0.1'
PREFERRED = 48774
NAME = 'SON-VAPUR.command'
ENV = {'PATH': '/usr/bin:/bin', 'LANG': 'C', 'LC_ALL': 'C'}
RUN = ['/usr/bin/python3', '-I', '-B', HERE / 'make.py']
result = {'listeners': [], 'stops': []}


@contextmanager
def live(folder, how, via_shell=False):
    cmd = [str(folder / NAME)] if not via_shell else ['/bin/sh', './' + NAME]
    proc = subprocess.Popen(cmd + ['--no-open'], cwd=folder if via_shell else '/',
                            env=ENV, start_new_session=True,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            encoding='utf-8')
    try:
        data = [proc.stdout.readline().strip() for i in range(3)]
        url = next((s for s in data if s.startswith('http://')), '')
        assert re.fullmatch(r'http://127\.0\.0\.1:[0-9]+/', url), data
        port = int(url.rstrip('/').split(':')[-1])
        assert (port != PREFERRED) == any('meşgul' in line for line in data)
        ls = subprocess.check_output(['/usr/sbin/lsof', '-nP', '-a', '-p', str(proc.pid),
                                      '-iTCP', '-sTCP:LISTEN', '-Fn'], text=True)
        sockets = [s[1:] for s in ls.splitlines() if s.startswith('n')]
        assert sockets == [IP + ':' + str(port)]
        result['listeners'].append(sockets[0])
        yield port
    finally:
        started = monotonic()
        if proc.poll() is None:
            proc.send_signal(how)
            try:
                lines = proc.communicate(timeout=3)[0]
            finally:
                if proc.poll() is None:
                    proc.kill()
                    proc.wait()
            assert proc.returncode == 0, (proc.returncode, lines)
            assert 'kapandı' in lines and 'Traceback' not in lines
            took = int((monotonic() - started) * 1000)
            result['stops'].append({'how': how.name, 'ms': took})
            probe = socket.socket()
            probe.settimeout(.2)
            try:
                assert probe.connect_ex((IP, port)) != 0
            finally:
                probe.close()


def request(port, path='/', method='GET', code=200, host=None):
    client = http.client.HTTPConnection(IP, port, timeout=3)
    try:
        client.request(method, path, headers={'Host': host} if host else {})
        reply = client.getresponse()
        data = reply.read()
        assert reply.status == code, (reply.status, path)
        return reply.headers, data
    finally:
        client.close()


def verify_http(folder, port):
    hashes = json.loads((folder / 'Oyun/dosyalar.json').read_text())
    types = {'.glb': 'model/gltf-binary', '.js': 'text/javascript',
             '.css': 'text/css', '.html': 'text/html', '.txt': 'text/plain'}
    docs = []
    for name, digest in hashes.items():
        headers, data = request(port, '/' + name + '?x=1')
        head, none = request(port, '/' + name, 'HEAD')
        assert head['Content-Length'] == headers['Content-Length'] == str(len(data))
        assert not none and head['Content-Type'] == headers['Content-Type']
        assert hashlib.sha256(data).hexdigest() == digest
        assert 'nosniff' == headers['X-Content-Type-Options']
        assert headers['Date'] and head['Date']
        assert headers['Cross-Origin-Resource-Policy'] == 'same-origin'
        assert 'frame-ancestors' in headers['Content-Security-Policy']
        ext = Path(name).suffix
        if ext in types:
            assert headers.get_content_type() == types[ext]
        if ext in ['.html', '.glb']:
            assert headers['Cache-Control'] == 'no-store'
        if name.startswith('assets/') and ext in ['.js', '.css']:
            assert 'immutable' in headers['Cache-Control']
        docs.append({'name': name, 'type': headers['Content-Type'],
                     'cache': headers['Cache-Control'], 'bytes':len(data), 'sha256':digest})
    assert request(port)[1] == request(port, '/index.html')[1]
    request(port, host='invalid.test', code=403)
    request(port, method='POST', code=501)
    for path in ['/Oyun/', '/assets/', '/sunucu.py', '/dosyalar.json', '/test.txt', '/absent']:
        request(port, path, code=404)
    result['http'] = docs
    result['only_game_files'] = True


def mock_open(folder):
    # Exercise the exact auto-open branch without launching an application.
    game = runpy.run_path(str(folder / 'Oyun/sunucu.py'))
    captured = []
    def fake_open(cmd, **kwargs):
        captured.append(cmd)
    def server_ready(server):
        assert captured == [['/usr/bin/open', 'http://' + server.authority + '/']]
        assert server.server_address[1] != PREFERRED
    with patch.object(sys, 'argv', ['test']), patch.object(subprocess, 'run', fake_open), \
            patch.object(game['Local'], 'serve_forever', server_ready), patch('builtins.print'):
        game['run']()
    assert len(captured) == 1
    result['open_argument_matched_own_listener'] = True


def exercise():
    QA.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='kopya-', dir=QA) as tmp:
        target = Path(tmp) / "Şile'nin Bulut İskelesi  •  Çay (7) & Bilet"
        target.mkdir()
        (target / 'test.txt').write_text('sentinel')
        subprocess.run(RUN + [target], cwd=ROOT, check=True)
        assert os.access(target / NAME, os.X_OK)
        assert (target / 'test.txt').read_text() == 'sentinel'
        existing = subprocess.run(RUN + [target], cwd=ROOT, capture_output=True)
        assert existing.returncode != 0
        result['existing_protected'] = True
        # Rename and use a working directory unrelated to the location of the launcher.
        folder = target.rename(Path(tmp) / "Kıyıdan Göğe  ‘Şehir’  &  Güneş (2) %")
        with live(folder, signal.SIGINT) as port:
            verify_http(folder, port)
            with live(folder, signal.SIGHUP, True) as other:
                assert other != port
                assert request(other)[1] == request(port)[1]
                mock_open(folder)
                result['collision_handled'] = True
            request(port)
            subprocess.run(['node', HERE / 'web.mjs', 'http://%s:%s/' % (IP, port)],
                           cwd=ROOT, check=True, timeout=46)
        with live(folder, signal.SIGTERM) as again:
            if port == PREFERRED:
                assert again == port
            request(again)
            result['restart_same_port'] = again == port
            # Closing a window with an unfinished connection must not leave a server.
            idle = socket.create_connection((IP, again), timeout=1)
            idle.sendall(b'GET / HTTP/1.1\r\n')
        idle.close()
        result['pending_request_closed'] = True
        with socket.socket() as guard:
            guard.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                guard.bind((IP, PREFERRED))
            except OSError as err:
                if err.errno != errno.EADDRINUSE:
                    raise
                # The preferred port already belongs to an unrelated service.
                # Never contact it, including from this test.
                result['occupied_port_untouched'] = 'skipped'
            else:
                guard.listen(1)
                guard.settimeout(.1)
                with live(folder, signal.SIGINT) as spare:
                    assert spare != PREFERRED
                    request(spare)
                    try:
                        guard.accept()
                        raise AssertionError('Another service was contacted')
                    except socket.timeout:
                        result['occupied_port_untouched'] = True
        # Change only this disposable test copy.
        temp_index = folder / 'Oyun/site/index.html'
        temp_index.write_bytes(temp_index.read_bytes() + b'!')
        failure = subprocess.run([folder / NAME, '--no-open'], cwd='/', env=ENV,
                                 capture_output=True, timeout=4)
        assert failure.returncode != 0 and 'değiştirilmiş' in failure.stderr.decode()
        result['changed_asset_rejected'] = True
        result['web'] = json.loads((QA / 'web.json').read_text())
    (QA / 'test.json').write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
    print('Pack checks passed', result['listeners'], result['stops'])


if __name__ == '__main__':
    exercise()
