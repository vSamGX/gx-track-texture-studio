"""Tries the Linux and Mac download the way a user would: python3 tools/check_unix.py <download.tar.gz>. Runs on Linux or Mac, with stand-ins for the game, Dolphin and the image editor (no game files)."""
import functools, http.server, json, os, re, shutil, signal, subprocess, sys, tarfile, tempfile, threading, time, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import unix_package
MAC = sys.platform == 'darwin'; N = unix_package.N; TAR = os.path.abspath(sys.argv[1]); T = os.path.realpath(tempfile.mkdtemp()); PORT = 8390; bad = []; HERE = os.path.join(T, 'my tracks', N)
def check(name, ok, more=''):
    print('ok  ' if ok else 'BAD ', name, '' if ok else more, flush=True)
    if not ok: bad.append(name); print('::error::%s: %s' % (name, str(more).replace('\n', ' | ')[-900:]), flush=True)
def ask(m, path, body=None):
    if body is not None and not isinstance(body, bytes): body = json.dumps(body).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:%d%s' % (PORT, path), data=body, method=m, headers={'X-Studio': '1'}), timeout=60) as r: b = r.read(); return r.status, b
    except urllib.error.HTTPError as e: return e.code, e.read()
J = lambda r: json.loads(r[1])
def script(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f: f.write('#!/bin/sh\n' + text)
    os.chmod(path, 0o755)
BIN = os.path.join(T, 'bin'); LOG = lambda n: os.path.join(T, n + '.log'); ENV = {**os.environ, 'PORT': str(PORT), 'PATH': BIN + os.pathsep + os.environ['PATH'], 'GXTTS_WINDOW': '1', 'HOME': os.path.join(T, 'home')}
note = lambda n: 'printf "%%s\\n" "$@" >> "%s"\n' % LOG(n)
got = lambda n: open(LOG(n)).read().splitlines() if os.path.isfile(LOG(n)) else []
os.makedirs(ENV['HOME']); START = 'Start Track Studio.' + ('command' if MAC else 'sh')
def start():
    p = subprocess.Popen([os.path.join(HERE, START), '--no-browser'], cwd='/', env=ENV, stdin=subprocess.DEVNULL, stdout=open(LOG('studio'), 'a'), stderr=subprocess.STDOUT, start_new_session=True)
    for _ in range(80):
        time.sleep(.25)
        try: return p, J(ask('GET', '/api/hello'))
        except OSError: pass
    return p, {}
def stop(p):
    try: os.killpg(p.pid, signal.SIGHUP)  # what closing the window does
    except OSError: pass
    try: p.wait(10); return True
    except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); return False
# the download
os.makedirs(os.path.dirname(HERE)); r = subprocess.run(['tar', '-xzf', TAR, '-C', os.path.dirname(HERE)]); check('unpacks', r.returncode == 0 and os.access(os.path.join(HERE, START), os.X_OK), 'launcher is not a program')
# stand-ins
app = os.path.join(ENV['HOME'], 'Applications', 'Dolphin.app'); dol = os.path.join(app, 'Contents', 'MacOS', 'Dolphin') if MAC else os.path.join(BIN, 'dolphin-emu'); script(dol, note('dolphin') + 'trap "echo ended >> \'%s\'; exit" TERM\nsleep 60 & wait\n' % LOG('dolphin'))
script(os.path.join(ENV['HOME'], 'Applications', 'Krita-9.AppImage') if not MAC else os.path.join(T, 'editor'), note('editor'))
if not MAC: script(os.path.join(BIN, 'xdg-open'), note('open')); script(os.path.join(BIN, 'zenity'), note('zenity') + 'cat "%s"\n' % os.path.join(T, 'chosen'))
game = os.path.join(T, 'My Game', 'files')
for f, b in (('files/stage/st01.tpl.lz', b'x' * 64), ('sys/main.dol', b'd' * 64), ('sys/boot.bin', b'GFZE01' + bytes(0x43a))):
    q = os.path.join(T, 'My Game', *f.split('/')); os.makedirs(os.path.dirname(q), exist_ok=True); open(q, 'wb').write(b)
# starting, the page and its files
p, h = start(); check('starts', h.get('os') == ('mac' if MAC else 'linux'), h or got('studio'))
if not h: sys.exit(1)
page = ask('GET', '/')[1].decode(); files = set(re.findall(r'(?:src|href)="([\w./-]+)"', page)) | {'catalog.json', 'worker.js', 'modelfit.js'}
miss = [f for f in files if ask('GET', '/' + f)[0] != 200]; check('page files (%d)' % len(files), len(files) > 20 and not miss, miss)
for path in ('settings', 'editors', 'edits', 'projects', 'mods', 'models', 'custom', 'dolphin', 'piconet', 'update', 'iso'): r = ask('GET', '/api/' + path); check('answers ' + path, r[0] == 200, r)
# the game
r = ask('PUT', '/api/settings', {'game': game}); check('takes the game', r[0] == 200 and J(r).get('found') is True, r)
r = ask('GET', '/game/stage/st01.tpl.lz'); check('reads the game', r == (200, b'x' * 64), r)
if not MAC:
    open(os.path.join(T, 'chosen'), 'w').write(game + '\n'); r = ask('POST', '/api/game/pick', {'folder': True}); check('window for choosing', r[0] == 200 and J(r)['path'] == game and '--directory' in got('zenity'), (r, got('zenity')))
else:
    sys.path.insert(0, HERE); import server
    for k in ('folder', 'iso', 'exe'): r = subprocess.run(['osacompile', *server.mac_script('Choose "this" one', k), '-o', os.path.join(T, k + '.scpt')], capture_output=True); check('window for choosing: ' + k, r.returncode == 0, r.stderr)
# Dolphin
D = J(ask('GET', '/api/dolphin')); check('finds Dolphin', D['path'] == (app if MAC else dol) and D['boot'], D)
ask('PUT', '/test/stage/st01.gma.lz', b'track')
def play():
    r = ask('POST', '/api/dolphin/run', {'name': 'Test'}); return r[0] == 200 and got('dolphin')[-1:] == [os.path.join(HERE, 'test', 'test.json')], (r, got('dolphin'))
check('starts Dolphin', *play()); check('starts it again, closing the first', play()[0] and 'ended' in got('dolphin'), got('dolphin'))
mod = json.load(open(os.path.join(HERE, 'test', 'test.json'))); check('gives Dolphin the game', os.path.isfile(mod['base-file']) and os.path.isfile(mod['riivolution']['patches'][0]['xml']), mod)
# image editor and folders
pic = os.path.join(HERE, 'edits', 'st01', '000.png'); os.makedirs(os.path.dirname(pic)); open(pic, 'wb').write(b'png'); E = J(ask('GET', '/api/editors'))['list']; print([e['name'] for e in E])
ed = os.path.join(T, 'editor') if MAC else next((e['path'] for e in E if e['name'] == 'Krita' and 'home' in e['path']), ''); ask('PUT', '/api/settings', {'editor': ed}); r = ask('POST', '/api/open', {'edit': 'st01/000'}); time.sleep(1); check('opens a picture in the editor', bool(ed) and r[0] == 200 and got('editor') == [pic], (ed, r, got('editor')))
if not MAC:
    ask('PUT', '/api/settings', {'editor': ''}); ask('POST', '/api/open', {'edit': 'st01/000'}); ask('POST', '/api/open', {'folder': 'export'}); time.sleep(1); check('opens pictures and folders', got('open') == [pic, os.path.join(HERE, 'export')], got('open'))
else: r = ask('POST', '/api/open', {'folder': 'export'}); check('opens a folder', r[0] == 200, r)
# the page in a real browser
chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' if MAC else shutil.which('google-chrome') or shutil.which('chromium')
if chrome and os.path.isfile(chrome):
    try: r = subprocess.run([chrome, '--headless=new', '--no-sandbox', '--no-first-run', '--enable-unsafe-swiftshader', '--user-data-dir=' + os.path.join(T, 'chrome'), '--virtual-time-budget=8000', '--dump-dom', 'http://127.0.0.1:%d/' % PORT], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=90); dom = r.stdout.decode('utf8', 'replace'); check('page runs in Chrome', re.search(r'id="ver"[^>]*>v[\d.]+<', dom) and len(dom) > len(page), (len(page), len(dom), r.stderr[-500:]))
    except subprocess.TimeoutExpired: print('Chrome took too long here, not counted')
# closing and starting again right away, on the same address
check('stops with its window', stop(p)); p, h = start(); check('starts again at once', bool(h), got('studio')[-6:]); stop(p)
# an update, from a stand-in for GitHub
ver = re.search(r"VERSION='([\d.]+)'", open(os.path.join(HERE, 'app', 'version.js'), encoding='utf8').read()).group(1); new = os.path.join(T, 'new', N); os.makedirs(os.path.join(T, 'web')); shutil.copytree(HERE, new, ignore=shutil.ignore_patterns('edits', 'test', 'export', 'settings.json', '__pycache__'))
v = os.path.join(new, 'app', 'version.js'); s = open(v, encoding='utf8').read().replace(ver, '99.0.1'); open(v, 'w', encoding='utf8').write(s); pack = os.path.join(T, 'web', 'x-Linux-Mac.tar.gz'); unix_package.build(new, pack)
import hashlib
url = 'http://127.0.0.1:8389/'; A = {'browser_download_url': url + 'x-Linux-Mac.tar.gz', 'name': 'x-Linux-Mac.tar.gz', 'size': os.path.getsize(pack), 'digest': 'sha256:' + hashlib.sha256(open(pack, 'rb').read()).hexdigest()}
json.dump({'tag_name': 'v99.0.1', 'body': 'New', 'assets': [{'name': 'a.zip', 'browser_download_url': url + 'a.zip', 'size': 1}, A]}, open(os.path.join(T, 'web', 'latest'), 'w'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1', 8389), functools.partial(Q, directory=os.path.join(T, 'web'))).serve_forever, daemon=True).start()
q = os.path.join(HERE, 'server.py'); s = open(q, encoding='utf8').read(); s2 = re.sub(r"FEED = '[^']+'", "FEED = '%slatest'" % url, s).replace("SITES = re.compile(r'https://(", "SITES = re.compile(r'http://127|https://("); check('stand-in for GitHub', s2.count('8389') == 1 and s2.count('http://127|') == 1); open(q, 'w', encoding='utf8').write(s2)
p, h = start(); r = ask('GET', '/api/update/now'); check('sees the update', (J(r).get('new') or {}).get('v') == '99.0.1', r); ask('POST', '/api/update', {}); now = {}
for _ in range(60):
    time.sleep(.5)
    try: now = J(ask('GET', '/api/hello'))
    except OSError: continue
    if now.get('pid') != h.get('pid'): break
check('updates itself', now.get('v') == '99.0.1' and now['pid'] != h.get('pid'), (now, got('studio')[-6:])); check('keeps the work and the launcher', open(pic, 'rb').read() == b'png' and os.access(os.path.join(HERE, START), os.X_OK) and J(ask('GET', '/api/settings'))['found'])
check('stops after an update', stop(p)); time.sleep(.5)
try: ask('GET', '/api/hello'); check('nothing stays running', False)
except OSError: check('nothing stays running', True)
subprocess.run(['pkill', '-f', dol]); shutil.rmtree(T, ignore_errors=True); print(len(bad), 'problems'); sys.exit(bool(bad))
