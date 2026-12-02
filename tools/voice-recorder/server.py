#!/usr/bin/env python3
"""Local voice recording and tuning helper for Broken Genesis (not shipped with the game).

http://127.0.0.1:8095/recorder.html  record takes into recordings/<fighter>/<line>.wav
http://127.0.0.1:8095/tuner.html     tune each fighter's voice, preview, save and build game clips
"""
import http.server
import json
import os
import re
import threading
import urllib.parse

import process

HERE = os.path.dirname(os.path.abspath(__file__))
RECORDINGS = os.path.join(HERE, 'recordings')
SAFE = re.compile(r'^[a-z0-9-]+$')
lock = threading.Lock()
cache = {}


def settings_snapshot(refresh=False):
    with lock:
        if refresh or 'settings' not in cache:
            cache['settings'], cache['measured'] = process.all_settings()
            cache['auto'] = process.auto_settings(sorted(cache['settings']), process.profiles(), cache['measured'])
        return cache['settings'], cache['measured'], cache['auto']


def clean_settings(raw):
    settings = {}
    for key, default in process.DEFAULTS.items():
        if key not in raw:
            continue
        value = raw[key]
        if key == 'texture':
            settings[key] = value if value in process.TEXTURES else 'clean'
        else:
            settings[key] = round(float(value), 3)
    return settings


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=HERE, **kwargs)

    def log_message(self, *args):
        pass

    def send_json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get('Content-Length', 0))
        return json.loads(self.rfile.read(length) or b'{}') if 0 < length < 100_000 else {}

    def do_GET(self):
        if self.path == '/status':
            done = {}
            if os.path.isdir(RECORDINGS):
                for fighter in sorted(os.listdir(RECORDINGS)):
                    folder = os.path.join(RECORDINGS, fighter)
                    if os.path.isdir(folder):
                        done[fighter] = sorted(name[:-4] for name in os.listdir(folder) if name.endswith('.wav'))
            return self.send_json(done)
        if self.path == '/fighters':
            settings, measured, auto = settings_snapshot()
            saved = process.load_tuning()
            cast = {c['id']: c for c in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))}
            fighters = [{'id': f, 'name': cast.get(f, {}).get('name', f), 'kind': cast.get(f, {}).get('kind', 'male'),
                         'measured': round(measured[f]), 'settings': settings[f], 'auto': auto[f], 'saved': f in saved,
                         'lines': [l['key'] for l in cast.get(f, {}).get('lines', [])] or process.LINES}
                        for f in sorted(settings)]
            return self.send_json({'fighters': fighters, 'presets': process.PRESETS,
                                   'textures': process.TEXTURES, 'defaults': process.DEFAULTS})
        return super().do_GET()

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        if path == '/save' and self.path.startswith('/save?'):
            return self.save_take()
        data = self.read_json()
        fighter = data.get('fighter', '')
        if fighter and not SAFE.match(fighter):
            return self.send_json({'error': 'bad fighter'}, 400)
        if path == '/preview':
            line = data.get('line', '')
            raw = os.path.join(RECORDINGS, fighter, line + '.wav')
            if not SAFE.match(line) or not os.path.exists(raw):
                return self.send_json({'error': 'no take'}, 404)
            x, sr = process.load(raw)
            if not process.usable(x, sr):
                return self.send_json({'error': 'This take is silent or too noisy; re-record it.'}, 422)
            body = process.wav_bytes(process.process_take(x, sr, clean_settings(data.get('settings', {})), line), sr)
            self.send_response(200)
            self.send_header('Content-Type', 'audio/wav')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == '/tuning':
            with lock:
                tuning = process.load_tuning()
                if data.get('reset'):
                    tuning.pop(fighter, None)
                else:
                    tuning[fighter] = clean_settings(data.get('settings', {}))
                json.dump(tuning, open(process.TUNING, 'w'), indent=1, sort_keys=True)
            settings_snapshot(refresh=True)
            return self.send_json({'ok': True})
        if path == '/build':
            settings, _, _ = settings_snapshot(refresh=True)
            targets = [fighter] if fighter else sorted(settings)
            updates = {}
            for target in targets:
                updates[target], _ = process.render_fighter(target, settings[target])
            process.write_manifest(updates)
            return self.send_json({'built': targets})
        return self.send_json({'error': 'unknown'}, 404)

    def save_take(self):
        query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        fighter = query.get('fighter', [''])[0]
        line = query.get('line', [''])[0]
        if not SAFE.match(fighter) or not SAFE.match(line):
            return self.send_json({'error': 'bad request'}, 400)
        length = int(self.headers.get('Content-Length', 0))
        if length <= 44 or length > 20_000_000:
            return self.send_json({'error': 'bad size'}, 400)
        data = self.rfile.read(length)
        if data[:4] != b'RIFF' or data[8:12] != b'WAVE':
            return self.send_json({'error': 'not a wav file'}, 400)
        folder = os.path.join(RECORDINGS, fighter)
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, line + '.wav'), 'wb') as out:
            out.write(data)
        cache.clear()
        return self.send_json({'saved': f'{fighter}/{line}.wav'})


if __name__ == '__main__':
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 8095), Handler)
    print('Voice recorder: http://127.0.0.1:8095/recorder.html')
    print('Voice tuner:    http://127.0.0.1:8095/tuner.html')
    server.serve_forever()
