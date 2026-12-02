#!/usr/bin/env python3
"""Broken Genesis Database page (local only, not shipped with the game).

    python3 tools/database/server.py      then open http://127.0.0.1:8096/tools/database/

Serves the repository without caching and saves edits straight back into the game source:
  POST /api/replace      {old, new, all}         change a text literal (skill or map name)
  POST /api/look         {fighter, edit}         character edits -> fighterLookEdits in assets/fighter-look.js
  POST /api/voice        {fighter, edit}         voice edits -> voiceEdits in assets/fighter-voices.js
  POST /api/story-edits  {edits}                 append story create/update/delete edits -> storyEdits
  POST /api/character    {fighter} | {id,delete} add, update or remove a new character -> customFighters
  POST /api/routes       {season, fighter, levels|reset}  story enemies -> storyRouteEdits
  POST /api/sprite?id=   PNG body                upload art for a new character -> assets/<id>.png
  POST /api/pose?id=&pose=  PNG body or "remove"  one pose of a new character -> assets/custom/<id>/<pose>.png
  POST /api/art?form=&pose= PNG body or "remove"  drawn pose art for any fighter
                         -> assets/art/<form>/<pose>.png and poseArt in assets/pose-art.js
  POST /api/season       {season} | {number,delete}  add, update or remove a new season -> customSeasons
  POST /api/supers       {items:[{fighter,slot,text,voice,rate}]}  render super names with macOS voices
                         -> assets/audio/voices/supers/<id>-<slot>.m4a and superClips in fighter-voices.js
  POST /api/super-preview {text,voice,rate}    render one line and return it (not saved)
  GET  /api/say-voices                         English macOS voices
  POST /api/drafts       {drafts}                saved generator drafts -> tools/database/drafts.json
"""
import glob
import http.server
import json
import subprocess
import tempfile
import os
import re
import threading
import time
import urllib.parse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SOURCES = ['index.html'] + sorted(os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(ROOT, 'assets', '*.js')))
SAFE_ID = re.compile(r'^[a-z0-9-]+$')
lock = threading.Lock()


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def write(rel, text):
    with open(os.path.join(ROOT, rel), 'w', encoding='utf-8') as f:
        f.write(text)


def literal(text, quote):
    body = text.replace('\\', '\\\\').replace(quote, '\\' + quote).replace('\n', '\\n')
    if quote == '`':
        body = body.replace('${', '\\${')
    return quote + body + quote


def bump_revisions(files):
    """Give edited scripts a new ?rev= so browsers fetch the new version."""
    page = read('index.html')
    stamp = 'qa' + time.strftime('%Y%m%d%H%M%S')
    for rel in files:
        if rel != 'index.html':
            page = re.sub(r'(' + re.escape(rel) + r')\?rev=[^"\']*', r'\1?rev=' + stamp, page)
    write('index.html', page)


def replace_text(old, new, change_all):
    if not isinstance(old, str) or not isinstance(new, str) or not old:
        return 400, {'error': 'Nothing to change.'}
    if old == new:
        return 200, {'changed': 0}
    hits = []
    for rel in SOURCES:
        text = read(rel)
        for quote in ("'", '"', '`'):
            count = text.count(literal(old, quote))
            if count:
                hits.append((rel, quote, count))
    total = sum(count for _, _, count in hits)
    if not total:
        return 404, {'error': 'This text is built by game code, so it can’t be edited here.'}
    if total > 1 and not change_all:
        return 409, {'count': total, 'files': sorted({rel for rel, _, _ in hits})}
    for rel, quote, _ in hits:
        text = read(rel)
        write(rel, text.replace(literal(old, quote), literal(new, quote)))
    bump_revisions({rel for rel, _, _ in hits})
    return 200, {'changed': total, 'files': sorted({rel for rel, _, _ in hits})}


CUSTOM = 'assets/custom-content.js'


def update_const(rel, name, change):
    """Rewrite the one-line `const name = <json>;` in rel with change(value)."""
    text = read(rel)
    match = re.compile(r'^const ' + name + r' = (.*);$', re.M).search(text)
    if not match:
        raise ValueError(name + ' line not found in ' + rel)
    value = change(json.loads(match.group(1)))
    line = 'const ' + name + ' = ' + json.dumps(value, ensure_ascii=False, separators=(',', ':')) + ';'
    write(rel, text[:match.start()] + line + text[match.end():])
    bump_revisions([rel])
    return value


def save_edit_block(rel, name, fighter, edit):
    if not SAFE_ID.match(fighter or ''):
        return 400, {'error': 'bad fighter'}

    def change(edits):
        if edit == 'reset':
            edits.pop(fighter, None)
        else:
            edits[fighter] = edit
        return dict(sorted(edits.items()))
    update_const(rel, name, change)
    return 200, {'saved': fighter}


def save_character(data):
    if data.get('delete'):
        target = data.get('id', '')
        update_const(CUSTOM, 'customFighters', lambda items: [f for f in items if f.get('id') != target])
        return 200, {'deleted': target}
    fighter = data.get('fighter') or {}
    if not SAFE_ID.match(fighter.get('id', '')) or not fighter.get('name'):
        return 400, {'error': 'A character needs a name and an id made of lowercase letters, digits and dashes.'}

    replaced = {fighter['id'], data.get('previousId') or fighter['id']}

    def change(items):
        # Update in place (keeping roster order), or add at the end for a new character.
        out, done = [], False
        for item in items:
            if item.get('id') in replaced:
                if not done:
                    out.append(fighter)
                    done = True
            else:
                out.append(item)
        return out if done else out + [fighter]
    update_const(CUSTOM, 'customFighters', change)
    return 200, {'saved': fighter['id']}


def save_routes(data):
    season, fighter = str(data.get('season', '')), data.get('fighter', '')
    if not season.isdigit() or not (fighter == '*' or SAFE_ID.match(fighter)):
        return 400, {'error': 'bad season or fighter'}
    levels = data.get('levels')

    def change(routes):
        per_season = routes.setdefault(season, {})
        if levels == 'reset' or not levels:
            per_season.pop(fighter, None)
        else:
            per_season[fighter] = {str(k): [i for i in v if SAFE_ID.match(i)] for k, v in levels.items()}
        if not per_season:
            routes.pop(season, None)
        return routes
    update_const(CUSTOM, 'storyRouteEdits', change)
    return 200, {'saved': fighter}


def save_season(data):
    if data.get('delete'):
        number = int(data.get('number', 0))
        update_const(CUSTOM, 'customSeasons', lambda items: [s for s in items if s.get('number') != number])
        return 200, {'deleted': number}
    season = data.get('season') or {}
    number = season.get('number')
    if not isinstance(number, int) or number < 5:
        return 400, {'error': 'New seasons are numbered 5 and up.'}
    if len(season.get('stages', [])) != 10 or not season.get('title'):
        return 400, {'error': 'A season needs a title and 10 stages.'}

    def change(items):
        rest = [s for s in items if s.get('number') != number]
        return sorted(rest + [season], key=lambda s: s['number'])
    update_const(CUSTOM, 'customSeasons', change)
    return 200, {'saved': number}


NOVELTY = {'Bad News', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Wobble', 'Good News', 'Jester', 'Organ',
           'Superstar', 'Trinoids', 'Whisper', 'Zarvox', 'Junior', 'Ralph', 'Fred', 'Albert', 'Kathy'}
_voices = []


def say_voices():
    """English voices of the macOS `say` command, without the novelty ones."""
    if not _voices:
        listing = subprocess.run(['say', '-v', '?'], capture_output=True, text=True).stdout
        for line in listing.splitlines():
            match = re.match(r'^(.+?)\s+(en_[A-Z]{2})\s', line)
            if match and match.group(1).strip() not in NOVELTY:
                _voices.append({'name': match.group(1).strip(), 'lang': match.group(2)})
    return _voices


def render_speech(text, voice, rate, target):
    """Speak text with a macOS voice into an AAC .m4a file."""
    if voice not in {v['name'] for v in say_voices()}:
        raise ValueError('Unknown voice ' + voice)
    rate = max(120, min(320, int(rate)))
    text = re.sub(r'[\x00-\x1f]', ' ', str(text)).strip()[:120].rstrip('.!') + '!'
    with tempfile.TemporaryDirectory() as folder:
        raw = os.path.join(folder, 'line.aiff')
        subprocess.run(['say', '-v', voice, '-r', str(rate), '-o', raw, '--', text], check=True, capture_output=True)
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', raw, target], check=True, capture_output=True)


def render_supers(data):
    items = data.get('items') or []
    folder = os.path.join(ROOT, 'assets', 'audio', 'voices', 'supers')
    os.makedirs(folder, exist_ok=True)
    done = {}
    for item in items:
        fighter, slot = item.get('fighter', ''), str(item.get('slot', ''))
        if not SAFE_ID.match(fighter) or slot not in ('1', '2'):
            raise ValueError('bad super ' + fighter + ' ' + slot)
        render_speech(item.get('text', ''), item.get('voice', ''), item.get('rate', 200), os.path.join(folder, fighter + '-' + slot + '.m4a'))
        done.setdefault(fighter, {})[slot] = {'voice': item['voice'], 'rate': int(item.get('rate', 200)),
                                             'text': item.get('text', ''), 'rev': int(time.time())}

    def change(clips):
        for fighter, slots in done.items():
            clips.setdefault(fighter, {}).update(slots)
        return dict(sorted(clips.items()))
    update_const('assets/fighter-voices.js', 'superClips', change)
    return 200, {'rendered': sum(len(v) for v in done.values())}


def save_story_edits(data):
    edits = data.get('edits')
    if not isinstance(edits, list) or not all(isinstance(e, dict) and e.get('op') in ('set', 'add', 'delete') for e in edits):
        return 400, {'error': 'bad edits'}
    value = update_const(CUSTOM, 'storyEdits', lambda current: current + edits)
    return 200, {'saved': len(edits), 'total': len(value)}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/api/say-voices':
            return self.send_json(200, say_voices())
        return super().do_GET()

    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        if self.path.startswith('/api/pose?'):
            query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            fighter, pose = query.get('id', [''])[0], query.get('pose', [''])[0]
            body = self.rfile.read(length) if 0 < length < 15_000_000 else b''
            if not SAFE_ID.match(fighter) or not SAFE_ID.match(pose):
                return self.send_json(400, {'error': 'bad pose'})
            target = os.path.join(ROOT, 'assets', 'custom', fighter, pose + '.png')
            if body == b'remove':
                if os.path.exists(target):
                    os.remove(target)
                return self.send_json(200, {'removed': pose})
            if body[:8] != b'\x89PNG\r\n\x1a\n':
                return self.send_json(400, {'error': 'Upload a PNG file.'})
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with open(target, 'wb') as out:
                out.write(body)
            return self.send_json(200, {'saved': os.path.relpath(target, ROOT)})
        if self.path.startswith('/api/art?'):
            query = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            form, pose = query.get('form', [''])[0], query.get('pose', [''])[0]
            body = self.rfile.read(length) if 0 < length < 15_000_000 else b''
            if not SAFE_ID.match(form) or not SAFE_ID.match(pose):
                return self.send_json(400, {'error': 'bad pose'})
            target = os.path.join(ROOT, 'assets', 'art', form, pose + '.png')
            removing = body == b'remove'
            if not removing and body[:8] != b'\x89PNG\r\n\x1a\n':
                return self.send_json(400, {'error': 'Upload a PNG file.'})
            with lock:
                if removing:
                    if os.path.exists(target):
                        os.remove(target)
                    for folder in (os.path.dirname(target), os.path.dirname(os.path.dirname(target))):
                        if os.path.isdir(folder) and not os.listdir(folder):
                            os.rmdir(folder)
                else:
                    os.makedirs(os.path.dirname(target), exist_ok=True)
                    with open(target, 'wb') as out:
                        out.write(body)

                def change(art):
                    poses = art.setdefault(form, {})
                    if removing:
                        poses.pop(pose, None)
                    else:
                        poses[pose] = int(time.time())
                    if not poses:
                        art.pop(form)
                    return dict(sorted(art.items()))
                update_const(os.path.join('assets', 'pose-art.js'), 'poseArt', change)
            return self.send_json(200, {'removed' if removing else 'saved': os.path.relpath(target, ROOT)})
        if self.path.startswith('/api/sprite?id='):
            fighter = self.path.split('=', 1)[1]
            body = self.rfile.read(length) if 0 < length < 15_000_000 else b''
            if not SAFE_ID.match(fighter) or body[:8] != b'\x89PNG\r\n\x1a\n':
                return self.send_json(400, {'error': 'Upload a PNG file.'})
            with open(os.path.join(ROOT, 'assets', fighter + '.png'), 'wb') as out:
                out.write(body)
            return self.send_json(200, {'saved': 'assets/' + fighter + '.png'})
        if not 0 < length < 2_000_000:
            return self.send_json(400, {'error': 'bad size'})
        data = json.loads(self.rfile.read(length))
        with lock:
            try:
                if self.path == '/api/story-edits':
                    return self.send_json(*save_story_edits(data))
                if self.path == '/api/character':
                    return self.send_json(*save_character(data))
                if self.path == '/api/supers':
                    return self.send_json(*render_supers(data))
                if self.path == '/api/super-preview':
                    with tempfile.TemporaryDirectory() as folder:
                        target = os.path.join(folder, 'preview.m4a')
                        render_speech(data.get('text', ''), data.get('voice', ''), data.get('rate', 200), target)
                        body = open(target, 'rb').read()
                    self.send_response(200)
                    self.send_header('Content-Type', 'audio/mp4')
                    self.send_header('Content-Length', str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
                if self.path == '/api/season':
                    return self.send_json(*save_season(data))
                if self.path == '/api/routes':
                    return self.send_json(*save_routes(data))
                if self.path == '/api/drafts':
                    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'drafts.json'), 'w', encoding='utf-8') as out:
                        json.dump(data.get('drafts', []), out, ensure_ascii=False, indent=1)
                    return self.send_json(200, {'saved': len(data.get('drafts', []))})
            except (ValueError, subprocess.CalledProcessError) as error:
                return self.send_json(500, {'error': str(error)})
            if self.path == '/api/replace':
                return self.send_json(*replace_text(data.get('old'), data.get('new'), bool(data.get('all'))))
            if self.path == '/api/look':
                return self.send_json(*save_edit_block('assets/fighter-look.js', 'fighterLookEdits',
                                                       data.get('fighter'), data.get('edit')))
            if self.path == '/api/voice':
                return self.send_json(*save_edit_block('assets/fighter-voices.js', 'voiceEdits',
                                                       data.get('fighter'), data.get('edit')))
        return self.send_json(404, {'error': 'unknown'})


if __name__ == '__main__':
    print('Broken Genesis Database: http://127.0.0.1:8096/tools/database/')
    http.server.ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PORT', 8096))), Handler).serve_forever()
