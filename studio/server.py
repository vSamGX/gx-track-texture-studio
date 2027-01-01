"""GX Track Texture Studio - local server (Python standard library only).
Reads your game (its ISO, or a folder it was extracted to), never writes to it. Everything it writes stays next to this file:
originals/ (untouched copies), styles/ (the new skies, roads and environments), edits/ (your PNGs), projects/ (swaps and transparency), saves/ (named saves), mods/ (mod files, one zip per mod),
reverted/ (edits you reverted), thumbs/ (small pictures of the tracks), packs/ (mod packs you made), export/ (files for the game), piconet/ (the tracks you raced in Piconet), models/ (3D models you imported), test/ (the last test build for Dolphin)."""
import glob, http.server, io, json, os, re, shutil, signal, struct, subprocess, sys, tarfile, tempfile, threading, time, urllib.parse, urllib.request, webbrowser, zipfile, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); PORT = int(os.environ.get('PORT') or 8377)
SET = os.path.join(HERE, 'settings.json'); DEF = {'game': '', 'editor': '', 'piconet': '', 'dolphin': '', 'update': 'tell'}
BASE = r'(?:st\d{2,3}|bg_[a-z_]+)'; STEM = r'(?:st\d{2,3}@' + BASE + r'|st\d{2,3}|bg_[a-z_]+)'; LOCK = threading.RLock(); MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'}
# Windows, Mac, or Linux and everything like it
WIN = os.name == 'nt'; MAC = sys.platform == 'darwin'; OS = 'win' if WIN else 'mac' if MAC else 'linux'
if MAC and os.path.isfile('/etc/ssl/cert.pem'): os.environ.setdefault('SSL_CERT_FILE', '/etc/ssl/cert.pem')  # Python from python.org has no certificates of its own there
def there(f):
    """A program that can be started. On a Mac that can also be an app, which is a folder."""
    return bool(f) and (os.path.isfile(f) or MAC and f.lower().endswith('.app') and os.path.isdir(f))
def inside(app):
    """The program in a Mac app, or the program itself."""
    L = sorted(glob.glob(os.path.join(glob.escape(app), 'Contents', 'MacOS', '*'))) if app.lower().endswith('.app') else []
    name = os.path.splitext(os.path.basename(app))[0].lower(); return next((f for f in L if os.path.basename(f).lower() == name), L[0] if L else app)
def away(a, **k):
    """Starts another program that does not write into the Studio's window and does not close with it."""
    return subprocess.Popen(a, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True, **k)
def show_file(f):
    """Opens a file or folder with its normal program."""
    if WIN: return os.startfile(f)
    tool = 'open' if MAC else shutil.which('xdg-open')
    if not tool: raise ValueError('Your desktop has no xdg-open, so the Studio cannot open this. It is here: ' + f)
    away([tool, f])
PACKED = ['/var/lib/flatpak/exports/bin', os.path.expanduser('~/.local/share/flatpak/exports/bin'), '/snap/bin']  # where Flatpak and Snap put the programs they installed
def programs(names, apps=()):
    """Programs on a Mac (by app name) or on Linux (by command, also from Flatpak and Snap, and AppImages in the usual places)."""
    if MAC: return [f for d in ('/Applications', os.path.expanduser('~/Applications')) for a in apps for f in sorted(glob.glob(os.path.join(d, a)) + glob.glob(os.path.join(d, '*', a)))]
    out = []
    for n in names:
        if n.endswith('.AppImage'):
            for d in ('~', '~/Applications', '~/Desktop', '~/Downloads', '~/.local/bin', '/opt'): out += sorted(glob.glob(os.path.join(os.path.expanduser(d), n)))
        else: out += [f for f in [shutil.which(n), *(os.path.join(d, n) for d in PACKED)] if f and os.path.isfile(f)]
    return out
# A second set of work files, for making an ISO with mods in it while the user's own tracks stay as they are. The page opens at /scratch/ and sees those instead.
WORK = threading.local(); APART = {'edits', 'projects', 'saves', 'reverted', 'export', 'test', 'thumbs'}
def P(*a):
    if a and getattr(WORK, 'on', False) and (a[0] in APART or a[0] == 'models' and len(a) > 1 and not os.path.exists(os.path.join(HERE, *a[:2]))): return os.path.join(HERE, 'iso', 'work', *a)
    return os.path.join(HERE, *a)
def settings():
    s = dict(DEF)
    try: s.update(json.load(open(SET, encoding='utf-8')))
    except (OSError, ValueError): pass
    return s
# image editors: name, program files to look for, and where they are usually installed
KNOWN = [('Photoshop', ['Photoshop.exe'], [r'Adobe\Adobe Photoshop*\Photoshop.exe']), ('GIMP', ['gimp-3.exe', 'gimp-3.*.exe', 'gimp-2.*.exe'], [r'GIMP *\bin\gimp-[0-9].exe', r'GIMP *\bin\gimp-[0-9].[0-9]*.exe']),
    ('Paint.NET', ['paintdotnet.exe', 'PaintDotNet.exe'], [r'paint.net\paintdotnet.exe']), ('Krita', ['krita.exe'], [r'Krita*\bin\krita.exe']), ('Clip Studio Paint', ['CLIPStudioPaint.exe'], [r'CELSYS\CLIP STUDIO*\CLIP STUDIO PAINT\CLIPStudioPaint.exe']),
    ('Affinity', ['Affinity.exe'], [r'Affinity\Affinity\Affinity.exe']), ('Affinity Photo', ['Photo.exe'], [r'Affinity\Photo*\Photo.exe']), ('Aseprite', ['Aseprite.exe'], [r'Aseprite\Aseprite.exe', r'Steam\steamapps\common\Aseprite\Aseprite.exe']),
    ('PaintTool SAI', ['sai2.exe', 'sai.exe'], []), ('MediBang Paint', ['MediBangPaintPro.exe'], [r'Medibang\MediBang Paint Pro\MediBangPaintPro.exe']), ('FireAlpaca', ['FireAlpaca.exe'], [r'FireAlpaca\FireAlpaca*\FireAlpaca.exe']),
    ('PaintShop Pro', ['Corel PaintShop Pro.exe'], [r'Corel\Corel PaintShop Pro*\Corel PaintShop Pro.exe']), ('Inkscape', ['inkscape.exe'], [r'Inkscape\bin\inkscape.exe'])]
# the same for Linux (commands) and Mac (apps)
OTHERS = [('GIMP', ['gimp', 'org.gimp.GIMP', 'GIMP*.AppImage'], ['GIMP*.app']), ('Krita', ['krita', 'org.kde.krita', '[kK]rita*.AppImage'], ['krita.app']), ('Photoshop', [], ['Adobe Photoshop*.app']), ('Affinity', [], ['Affinity.app']), ('Affinity Photo', [], ['Affinity Photo*.app']), ('Pixelmator Pro', [], ['Pixelmator Pro.app']),
    ('Clip Studio Paint', [], ['CLIP STUDIO PAINT.app']), ('Acorn', [], ['Acorn.app']), ('Aseprite', ['aseprite'], ['Aseprite.app']), ('KolourPaint', ['kolourpaint', 'org.kde.kolourpaint'], []), ('Pinta', ['pinta', 'com.github.PintaProject.Pinta'], ['Pinta.app']), ('Drawing', ['drawing', 'com.github.maoschanz.drawing'], []), ('MyPaint', ['mypaint', 'org.mypaint.MyPaint'], []), ('mtPaint', ['mtpaint'], []), ('Inkscape', ['inkscape', 'org.inkscape.Inkscape'], ['Inkscape.app']), ('Preview', [], [])]
def registered():
    """Programs Windows knows by file name."""
    out = {}
    try: import winreg as w
    except ImportError: return out
    def val(root, key):
        try: return str(w.QueryValue(root, key))
        except OSError: return ''
    for root in (w.HKEY_CURRENT_USER, w.HKEY_LOCAL_MACHINE):
        for base, subs in ((r'SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths', ['']), (r'SOFTWARE\Classes\Applications', [r'\shell\edit\command', r'\shell\open\command'])):
            try:
                with w.OpenKey(root, base) as k: names = [w.EnumKey(k, i) for i in range(w.QueryInfoKey(k)[0])]
            except OSError: continue
            for n in names:
                for s in subs:
                    v = val(root, base + '\\' + n + s); q = re.match(r'\s*"([^"]+)"', v) or re.match(r'\s*(.+?\.exe)', v, re.I); f = q and os.path.expandvars(q[1])
                    if f and os.path.isfile(f): out.setdefault(n.lower(), f)
    return out
def editors():
    """Image editors on this computer: [{name, path}]. Paint comes first, then those found, then programs you added."""
    import fnmatch
    if not WIN:
        out = [{'name': 'Your usual program for PNG files', 'path': ''}]; seen = set(); L = [(n, f) for n, c, a in OTHERS for f in programs(c, a)]; s = settings()
        if MAC and os.path.isdir('/System/Applications/Preview.app'): L.append(('Preview', '/System/Applications/Preview.app'))
        for n, f in L + [(os.path.splitext(os.path.basename(f))[0], f) for f in dict.fromkeys([*s.get('added', []), s['editor']]) if there(f)]:
            k = os.path.realpath(f) if not os.path.realpath(f).endswith(('/snap', '/flatpak')) else f
            if k not in seen: seen.add(k); out.append({'name': n, 'path': f})
        names = [e['name'] for e in out]; return [{**e, 'name': e['name'] + ' (' + os.path.basename(e['path']) + ')'} if names.count(e['name']) > 1 else e for e in out]
    reg = registered(); roots = [r for r in dict.fromkeys(os.environ.get(k) for k in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA')) if r]; roots += [os.path.join(r, 'Programs') for r in roots[-1:]]; out = [{'name': 'Paint', 'path': ''}]; seen = set()
    def add(name, f):
        k = os.path.normcase(os.path.realpath(f))
        if k in seen or name == 'GIMP' and re.search('console', f, re.I): return
        seen.add(k); out.append({'name': name, 'path': os.path.normpath(f)})
    for name, exes, places in KNOWN:
        hit = [f for n, f in reg.items() if any(fnmatch.fnmatch(n, e.lower()) for e in exes)] + [f for r in roots for p in places for f in sorted(glob.glob(os.path.join(r, p)))]
        for f in hit: add(name, f)
    s = settings()
    for f in [*s.get('added', []), s['editor']]:
        if f and f != 'windows' and os.path.basename(f).lower() != 'mspaint.exe' and os.path.isfile(f): add(os.path.splitext(os.path.basename(f))[0], f)
    names = [e['name'] for e in out]
    for e in out:
        if names.count(e['name']) > 1:  # two versions of one program
            q = re.search(re.escape(e['name']) + r'\s+((?:CC |CS)?\d[\w.]*)', e['path'], re.I) or re.search(r'-(\d[\d.]*)\.exe$', e['path']); e['name'] += ' ' + (q[1] if q else '(' + os.path.basename(os.path.dirname(e['path'])) + ')')
    return out + [{'name': 'Windows default for PNG files', 'path': 'windows'}]
PICKING = threading.Lock()
def mac_script(title, kind):
    q = lambda x: '"' + x.replace('\\', '\\\\').replace('"', '\\"') + '"'
    what = 'choose folder with prompt ' + q(title) if kind == 'folder' else 'choose file with prompt ' + q(title) + (' default location (POSIX file "/Applications")' if kind == 'exe' else '')
    return [x for l in ('try', 'activate', 'return POSIX path of (' + what + ')', 'on error number -128', 'return ""', 'end try') for x in ('-e', l)]
def pick_other(title, kind):
    """The same on Mac (its own window) and Linux (GNOME's or KDE's window, or Python's when neither is there)."""
    def ask(a):
        r = subprocess.run(a, stdout=subprocess.PIPE, stderr=subprocess.PIPE); return r.returncode, r.stdout.decode('utf-8', 'replace').rstrip('\n')
    home = os.path.expanduser('~'); no = 'The window for choosing could not be opened. Paste the path instead.'
    if MAC:
        r = subprocess.run(['osascript', *mac_script(title, kind)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if r.returncode: raise RuntimeError(no)
        f = r.stdout.decode('utf-8', 'replace').strip('\n'); return os.path.normpath(f) if f else ''
    zen, kde = shutil.which('zenity') or shutil.which('qarma'), shutil.which('kdialog'); ends = {'zip': ['*.zip'], 'iso': ['*.iso', '*.gcm', '*.ciso', '*.gcz', '*.rvz', '*.ISO', '*.GCM']}.get(kind)
    ways = []
    if zen: ways.append([zen, '--file-selection', '--title=' + title, *(['--directory'] if kind == 'folder' else []), *(['--file-filter=' + ' '.join(ends), '--file-filter=*'] if ends else [])])
    if kde: ways.append([kde, '--title', title, *(['--getexistingdirectory', home] if kind == 'folder' else ['--getopenfilename', '/usr/bin' if kind == 'exe' else home, *([' '.join(ends)] if ends else [])])])
    if kde and 'KDE' in os.environ.get('XDG_CURRENT_DESKTOP', '').upper(): ways.reverse()
    code = "import tkinter as t,sys\nfrom tkinter import filedialog as d\nr=t.Tk();r.withdraw();r.update()\nf=d.askdirectory(parent=r,title=sys.argv[1]) if sys.argv[2]=='folder' else d.askopenfilename(parent=r,title=sys.argv[1])\nprint(f or '')"
    ways.append([sys.executable, '-I', '-c', code, title, kind])
    for a in ways:
        rc, f = ask(a)
        if rc == 0 and f: return os.path.normpath(f)
        if rc == 0 or rc == 1 and a is not ways[-1]: return ''  # closed without choosing
    raise RuntimeError(no)
def pick(title='Choose your image editor', kind='exe'):
    """The normal Windows window for choosing a program, a disc image or a folder."""
    if not WIN: return pick_other(title, kind)
    code = """import tkinter as t,sys
from tkinter import filedialog as d
title,kind,at=sys.argv[1:4]
r=t.Tk();r.withdraw();r.attributes('-topmost',True);r.update()
if kind=='folder': f=d.askdirectory(parent=r,title=title,mustexist=True,**({'initialdir':at} if at else {}))
else: f=d.askopenfilename(parent=r,title=title,filetypes=[('Programs','*.exe')] if kind=='exe' else [('Mods','*.zip')] if kind=='zip' else [('GameCube disc images','*.iso *.gcm *.ciso *.gcz *.rvz'),('All files','*.*')],**({'initialdir':at} if at else {}))
sys.stdout.buffer.write(f.encode() if f else b'')"""
    r = subprocess.run([re.sub(r'pythonw\.exe$', 'python.exe', sys.executable, flags=re.I), '-I', '-c', code, title, kind, (os.environ.get('ProgramFiles') or '/') if kind == 'exe' else ''], capture_output=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if r.returncode: raise RuntimeError('The window for choosing could not be opened. Paste the path instead.')
    return os.path.normpath(r.stdout.decode()) if r.stdout else ''
# ---------- Piconet, the native PC version of the game (its test build can load a track from a folder)
RACING = threading.Lock()
def piconet():
    """The Piconet program with the track tool beside it, or ''."""
    ok = lambda f: bool(f) and os.path.isfile(f) and os.path.isfile(os.path.join(os.path.dirname(f), 'tools', 'piconet-track.py'))
    f = settings()['piconet']
    if ok(f): return f
    if not WIN: return ''  # there is only a Windows version of it
    home = os.path.expanduser('~'); hits = []
    for d in ('Documents', 'Downloads', 'Desktop', os.path.join('OneDrive', 'Documents'), os.path.join('OneDrive', 'Desktop')):
        for deep in ('', '*', r'*\*', r'*\*\*', r'*\*\*\*'): hits += [f for f in glob.glob(os.path.join(glob.escape(os.path.join(home, d)), deep, 'piconet-native.exe')) if ok(f)]
    return os.path.normpath(max(hits, key=os.path.getmtime)) if hits else ''
def track_tool(exe, *a, wait=60):
    r = subprocess.run([re.sub(r'pythonw\.exe$', 'python.exe', sys.executable, flags=re.I), '-I', os.path.join(os.path.dirname(exe), 'tools', 'piconet-track.py'), *a], capture_output=True, timeout=wait, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try: return json.loads(r.stdout.decode('utf-8', 'replace').strip().splitlines()[-1])
    except (ValueError, IndexError): return {'ok': False, 'reason': 'Failed', 'detail': r.stderr.decode('utf-8', 'replace').strip()[-300:]}
def running(exe):
    r = subprocess.run(['tasklist', '/FI', 'IMAGENAME eq ' + os.path.basename(exe), '/NH'], capture_output=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return b'piconet' in r.stdout.lower()
def race(exe, folder, laps, cpu):
    a = ['--laps', str(laps), '--cpu', str(cpu)]; again = running(exe)
    if again and not track_tool(exe, 'state').get('ok'):
        raise ValueError('Piconet is already open, but it was not started from the Studio. Close it, then press Race in Piconet again.')
    test = os.environ.get('PICONET_TEST')  # a data folder: hidden and silent, for trying the button without touching your own Piconet
    r = track_tool(exe, 'open', folder, *a, wait=330) if again else track_tool(exe, 'start', *(['--hidden', '--mute', '--data', test] if test else ['--user-data']), '--track', folder, *a, wait=330)
    if not r.get('ok'): raise ValueError('Piconet could not race this track: ' + ' - '.join(x for x in (str(r.get('reason') or ''), str(r.get('detail') or '')) if x))
    return {'again': again, 'name': (r.get('racing') or {}).get('name')}
# ---------- Dolphin: a test build is laid over the game while it runs, so the game itself is never copied or changed
FLAT = 'org.DolphinEmu.dolphin-emu'  # its name on Flathub, also on the Steam Deck
def dolphins():
    """Every Dolphin on this computer, newest first."""
    if not WIN: return list(dict.fromkeys(programs(['dolphin-emu', FLAT, 'dolphin-emu-qt', '[dD]olphin*.AppImage'], ['Dolphin*.app', 'dolphin-emu.app'])))
    home = os.path.expanduser('~'); hits = []; env = os.environ.get
    for d in [*(os.path.join(home, x) for x in ('Desktop', 'Downloads', 'Documents')), *(env(k) for k in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA') if env(k)), *(c + ':\\' for c in 'CDEFG' if os.path.isdir(c + ':\\'))]:
        for deep in ('Dolphin*', r'*\Dolphin*', r'dolphin*\*'): hits += glob.glob(os.path.join(glob.escape(d), deep, 'Dolphin.exe'))
    hits += [f for n, f in registered().items() if n == 'dolphin.exe']; out = {}
    for f in hits: out.setdefault(os.path.normcase(os.path.realpath(f)), os.path.normpath(f))
    return sorted(out.values(), key=lambda f: -os.path.getmtime(f))
DOLPHINS = []
def dolphin():
    f = settings()['dolphin']
    if there(f): return f
    if not any(there(x) for x in DOLPHINS): DOLPHINS[:] = dolphins()
    return next((x for x in DOLPHINS if there(x)), '')
def bootable(game):
    """What Dolphin can start: the disc image, or main.dol of a complete extracted game."""
    if os.path.isfile(game): return game
    up = os.path.dirname(os.path.normpath(game)); f = os.path.join(up, 'sys', 'main.dol')
    if os.path.isfile(f) and os.path.isfile(os.path.join(up, 'sys', 'boot.bin')): return f
    for f in sorted(glob.glob(os.path.join(glob.escape(up), '*.*'))):  # an ISO beside the extracted folder
        if re.search(r'\.(iso|gcm|ciso|gcz)$', f, re.I):
            try:
                if disc(f).id == 'GFZE01': return f
            except (ValueError, OSError, zlib.error, struct.error): pass
    return ''
def make_pack(j):
    """One zip that Dolphin can play as it is: the changed files and the list (a Riivolution XML) that lays them over the game while it runs."""
    name = ' '.join(re.sub(r'[^A-Za-z0-9 ._+()-]', ' ', str(j.get('name') or '')).split()).strip('. ')[:50] or 'My tracks'; slug = 'gxtts_' + (re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_') or 'tracks')
    esc = lambda s: ''.join('&#%d;' % ord(c) if c in '<>&"' or ord(c) > 126 else c for c in s); root = P('packs', 'new'); files = sorted(os.path.relpath(os.path.join(r, f), root).replace(os.sep, '/') for r, _, fs in os.walk(root) for f in fs)
    if not files: raise ValueError('The mod pack is empty. Try again.')
    xml = '<wiidisc version="1">\n<id game="GFZE"/>\n<options><section name="%s"><option name="%s" default="1"><choice name="On"><patch id="%s"/></choice></option></section></options>\n<patch id="%s">\n%s</patch>\n</wiidisc>\n' % (esc(name), 'Tracks', slug, slug, ''.join('<file disc="/%s" external="/%s/files/%s" resize="true" create="true"/>\n' % (f, slug, f) for f in files))
    line = lambda k, n: ' '.join(str(j.get(k) or '').split())[:n]; tracks = [' '.join(str(t).split())[:120] for t in j.get('tracks') or []][:60]
    txt = [name, '=' * len(name), '', *(['By ' + line('author', 60), ''] if line('author', 60) else []), *([line('notes', 600), ''] if line('notes', 600) else []), 'Tracks:', *('  - ' + t for t in tracks), '',
        'You need your own copy of F-Zero GX, US version (GFZE01), and Dolphin 5.0-15407 or newer.', '', 'HOW TO PLAY', '1. Unzip everything into a new folder.', '2. In Dolphin, right-click F-Zero GX in the game list and choose "Start with Riivolution Patches..."', '3. Click "Open Riivolution XML..." and choose riivolution/%s.xml from the unzipped folder.' % slug, '4. Click Start. Nothing in your copy of the game is changed.', '',
        'WITHOUT DOLPHIN\'S PATCHES', 'With an extracted game, copy everything inside %s/files into its files folder. Keep a copy of the originals, and copy all files: they belong together.' % slug, '', 'Made with GX Track Texture Studio. A fan-made mod, not made or approved by Nintendo.', '']
    out = P('packs', name + '.zip'); b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('README.txt', '\r\n'.join(txt)); z.writestr('riivolution/%s.xml' % slug, xml)
        for f in files: z.write(os.path.join(root, *f.split('/')), '%s/files/%s' % (slug, f))
    write(out, b.getvalue()); shutil.rmtree(root, ignore_errors=True); return {'name': name + '.zip', 'files': len(files), 'bytes': len(b.getvalue()), 'xml': slug + '.xml'}
TESTS = {}
def dolphin_test(exe, name):
    game = bootable(settings()['game']); files = [os.path.relpath(os.path.join(r, f), P('test', 'files')).replace(os.sep, '/') for r, _, fs in os.walk(P('test', 'files')) for f in fs]
    if not game: raise ValueError('Dolphin needs the whole game to start it. In Settings, choose your F-Zero GX disc image (ISO).')
    if not files: raise ValueError('The test build is empty. Try again.')
    old = TESTS.get('run')
    if old and old.poll() is None:  # only ever the Dolphin this button opened
        if WIN: subprocess.run(['taskkill', '/PID', str(old.pid)], capture_output=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        else:
            try: os.killpg(old.pid, signal.SIGTERM)
            except OSError: pass
        try: old.wait(8)
        except subprocess.TimeoutExpired: raise ValueError('Close the Dolphin window of the last test first, then try again.')
    xml = '<wiidisc version="1"><id game="GFZ"/><options><section name="GX Track Texture Studio"><option name="Test build" default="1"><choice name="On"><patch id="t"/></choice></option></section></options><patch id="t">%s</patch></wiidisc>' % ''.join('<file disc="/%s" external="/files/%s" resize="true" create="true"/>' % (f, f) for f in sorted(files))
    write(P('test', 'test.xml'), xml.encode())
    mod = {'type': 'dolphin-game-mod-descriptor', 'version': 1, 'base-file': game.replace(os.sep, '/'), 'display-name': name, 'riivolution': {'patches': [{'xml': P('test', 'test.xml').replace(os.sep, '/'), 'root': P('test').replace(os.sep, '/'), 'options': [{'section-name': 'GX Track Texture Studio', 'option-name': 'Test build', 'choice': 1}]}]}}
    write(P('test', 'test.json'), json.dumps(mod, indent=1).encode()); test = os.environ.get('DOLPHIN_TEST')  # a user folder, for trying the button without touching your own Dolphin
    a = [*(['-u', test] if test else []), '-b', '-C', 'Dolphin.Interface.ConfirmStop=False', '-e', P('test', 'test.json')]
    if WIN: p = subprocess.Popen([exe, *a], cwd=os.path.dirname(exe))
    elif os.path.basename(exe) == FLAT and shutil.which('flatpak'): p = away(['flatpak', 'run', '--filesystem=' + P('test') + ':ro', '--filesystem=' + os.path.dirname(os.path.dirname(game) if game.endswith('main.dol') else game) + ':ro', FLAT, *a])  # a Flatpak only sees the folders it is given
    else: p = away([inside(exe), *a])
    TESTS['run'] = p
    time.sleep(2.5)
    if p.poll() is not None: raise ValueError('Dolphin closed right away. Update Dolphin (version 5.0-15407 or newer is needed), or choose another Dolphin.')
    return {'files': len(files), 'pid': p.pid}
# ---------- your game: a disc image (ISO) or the folder it was extracted to
class Disc:
    """Reads single files out of a GameCube disc image: .iso/.gcm, .ciso or .gcz."""
    def __init__(self, path):
        self.f = open(path, 'rb'); self.lock = threading.Lock(); m = self.f.read(4); self.kind = 'iso'
        if m in (b'RVZ\x01', b'WIA\x01'): raise ValueError('This is a compressed disc image (RVZ or WIA), which the Studio cannot read. In Dolphin, right-click the game, choose Convert File, pick ISO, and choose the new file here.')
        if m == b'CISO':
            self.kind = 'ciso'; self.block = struct.unpack('<I', self.f.read(4))[0]; used = self.f.read(0x7ff8); self.map = []; n = 0
            for u in used: self.map.append(n if u else None); n += bool(u)
        elif m == b'\x01\xc0\x0b\xb1':
            self.kind = 'gcz'; _, self.zsize, self.size, self.block, n = struct.unpack('<IQQII', self.f.read(28)); self.ptr = struct.unpack('<%dQ' % n, self.f.read(8 * n)); self.base = 32 + 12 * n; self.last = (None, b'')
        head = self.read(0, 0x440)
        if len(head) < 0x440 or head[0x1c:0x20] != b'\xc2\x33\x9f\x3d': raise ValueError('That file is not a GameCube disc image.')
        self.id = head[:6].decode('ascii', 'replace')
        if not self.id.startswith('GFZ'): raise ValueError('That disc is another game (%s), not F-Zero GX.' % self.id)
        off, size = struct.unpack('>II', head[0x424:0x42c]); t = self.read(off, size); n = struct.unpack('>I', t[8:12])[0]; names = t[12 * n:]; self.files = {}; stack = [(n, '')]
        for i in range(1, n):
            while i >= stack[-1][0]: stack.pop()
            a, b, c = struct.unpack('>III', t[12 * i:12 * i + 12]); q = a & 0xffffff; name = stack[-1][1] + names[q:names.index(b'\0', q)].decode('shift_jis', 'replace')
            if a >> 24: stack.append((c, name + '/'))
            else: self.files[name.lower()] = (b, c)
    def read(self, off, n):
        with self.lock:
            if self.kind == 'iso': self.f.seek(off); return self.f.read(n)
            out = b''
            while n > 0:
                i, o = divmod(off, self.block); k = min(n, self.block - o); b = self.part(i, o, k)
                if len(b) != k: break
                out += b; off += k; n -= k
            return out
    def part(self, i, o, k):
        if self.kind == 'ciso':
            q = self.map[i] if i < len(self.map) else None
            if q is None: return bytes(k)
            self.f.seek(0x8000 + q * self.block + o); return self.f.read(k)
        if i >= len(self.ptr): return b''
        if self.last[0] != i:
            a = self.ptr[i]; raw = a >> 63; a &= (1 << 63) - 1; e = (self.ptr[i + 1] & ((1 << 63) - 1)) if i + 1 < len(self.ptr) else self.zsize
            self.f.seek(self.base + a); b = self.f.read(e - a); self.last = (i, b if raw else zlib.decompress(b))
        return self.last[1][o:o + k]
    def get(self, name):
        q = self.files.get(name.lower())
        if not q: return None
        b = self.read(*q)
        if len(b) != q[1]: raise ValueError('The disc image is incomplete: ' + name + ' could not be read.')
        return b
DISCS = {}
def disc(path):
    st = os.stat(path); k = (path, st.st_mtime_ns, st.st_size)
    with LOCK:
        if k not in DISCS:
            d = Disc(path); DISCS.clear(); DISCS[k] = d
        return DISCS[k]
def game_file(game, name):
    """One file of the game as bytes, or None."""
    if not game: return None
    if os.path.isfile(game): return disc(game).get(name)
    f = os.path.join(game, *name.split('/'))
    if not os.path.isfile(f): return None
    with open(f, 'rb') as g: return g.read()
PROOF = 'stage/st01.tpl.lz'
# ---------- a whole game disc (ISO) with the ticked tracks and mods in it. The game it starts from is only read; the result is always a new file
class Base:
    """What an ISO starts from: a disc image, or an extracted game with its sys folder. files: name -> (offset, size) in the order of the disc's own list."""
    def __init__(self, path):
        self.path = path; self.disc = None if os.path.isdir(path) else Disc(path)
        if self.disc: h = self.disc.read(0, 0x440); rd = self.disc.read
        else:
            up = os.path.dirname(os.path.normpath(path)); S = {}
            for n in ('boot.bin', 'bi2.bin', 'apploader.img', 'main.dol', 'fst.bin'):
                q = os.path.join(up, 'sys', n)
                if not os.path.isfile(q): raise ValueError('This extracted game has no sys folder with ' + n + ', so no ISO can be made from it. Choose your ISO instead.')
                with open(q, 'rb') as g: S[n] = g.read()
            h = S['boot.bin'][:0x440]; self.sys = S; rd = None
        self.head = h; self.id = h[:6].decode('ascii', 'replace')
        if not self.id.startswith('GFZ'): raise ValueError('That disc is another game, not F-Zero GX.')
        self.dol, self.fst, size, self.fstmax = struct.unpack('>4I', h[0x420:0x430]); t = rd(self.fst, size) if rd else self.sys['fst.bin']
        n = struct.unpack('>I', t[8:12])[0]; names = t[12 * n:]; self.files = {}; self.dirs = {''}; stack = [(n, '')]
        for i in range(1, n):
            while i >= stack[-1][0]: stack.pop()
            a, b, c = struct.unpack('>III', t[12 * i:12 * i + 12]); q = a & 0xffffff; name = stack[-1][1] + names[q:names.index(b'\0', q)].decode('shift_jis')
            if a >> 24: stack.append((c, name + '/')); self.dirs.add(name)
            else: self.files[name] = (b, c)
        self.size = max(1459978240, os.path.getsize(path) if self.disc and self.disc.kind == 'iso' else 0, max(a + b for a, b in self.files.values())); self.low = {k.lower(): k for k in self.files}; self.ldirs = {k.lower(): k for k in self.dirs}; self.more = {}
        if not self.disc:  # files somebody changed or added in the extracted folder come along
            for r, _, fs in os.walk(path):
                for x in fs:
                    q = os.path.join(r, x); k = os.path.relpath(q, path).replace(os.sep, '/'); s = os.path.getsize(q); o = self.low.get(k.lower())
                    if o is None or self.files[o][1] != s: self.more[o or k] = (s, lambda q=q: open(q, 'rb').read())
def mod_files(path, base):
    """The game files inside somebody's mod (a zip or a folder), whatever way it is packed -> ({name in the game: (size, read)}, notes). Nothing else in it is used."""
    out = {}; notes = []; z = None
    if os.path.isdir(path): L = {os.path.relpath(os.path.join(r, f), path).replace(os.sep, '/'): (os.path.getsize(os.path.join(r, f)), lambda q=os.path.join(r, f): open(q, 'rb').read()) for r, _, fs in os.walk(path) for f in fs}
    else:
        try: z = zipfile.ZipFile(path)
        except (zipfile.BadZipFile, OSError): raise ValueError('That file is not a zip, or it is damaged. Unpack other kinds of archives first and choose the folder.')
        L = {i.filename.replace('\\', '/'): (i.file_size, lambda i=i: z.read(i)) for i in z.infolist() if not i.is_dir()}
    if len(L) > 20000: raise ValueError('That holds too many files to be a mod. Choose the mod’s own folder.')
    low = {k.lower().lstrip('/'): k for k in L}
    def put(name, k):
        name = name.strip('/'); d = name.rsplit('/', 1)[0] if '/' in name else ''
        if name.lower() in ('sys/main.dol', 'main.dol') or '..' in name.split('/') or not re.fullmatch(r'[\w ./()+&!@#$%\'=,;~-]{1,120}', name): return
        if d.lower() in base.ldirs: out[base.low.get(name.lower()) or (base.ldirs[d.lower()] + '/' if d else '') + name.rsplit('/', 1)[-1]] = L[k]
    xmls = [k for k in L if re.search(r'(^|/)riivolution/[^/]+\.xml$', k, re.I)]
    for x in xmls:
        import xml.etree.ElementTree as ET
        b = L[x][1]() if L[x][0] < 2000000 else b''
        if not b or b'<!DOCTYPE' in b or b'<!ENTITY' in b: continue
        try: t = ET.fromstring(b)
        except ET.ParseError: notes.append('The list in ' + x.rsplit('/', 1)[-1] + ' could not be read.'); continue
        g = t.find('id'); up = x[:x.lower().rindex('riivolution/')]; on = set(); opts = t.findall('.//option')
        if g is not None and not base.id.startswith((g.get('game') or 'GFZ')[:4]): notes.append('This mod is for another version of the game (' + str(g.get('game'))[:6] + ').')
        for o in opts:  # as Riivolution would: each option at its own default, or its first choice
            C = o.findall('choice'); n = int(o.get('default') or 0) if (o.get('default') or '0').isdigit() else 0; c = C[(n or 1) - 1] if C and (n or 1) <= len(C) else None
            if c is not None: on |= {p.get('id') for p in c.findall('patch')}
            if len(C) > 1: notes.append('“' + str(o.get('name'))[:40] + '” has several choices; “' + str(c.get('name') if c is not None else '')[:40] + '” is used.')
        for p in t.findall('patch'):
            if on and p.get('id') not in on: continue
            root = (p.get('root') or t.get('root') or '').strip('/'); at = lambda e: re.sub('/+', '/', up + ('' if e.startswith('/') else root + '/') + e.strip('/')).lstrip('/').lower()
            if p.find('memory') is not None: notes.append('It also changes the running game’s memory. That part cannot go into an ISO.')
            for e in p.findall('folder'):
                a = at(e.get('external') or ''); d = (e.get('disc') or '/').strip('/')
                for k in [k for k in low if k.startswith(a + '/')]:
                    r = k[len(a) + 1:]
                    if e.get('recursive') == 'false' and '/' in r: continue
                    put((d + '/' if d else '') + r, low[k])
            for e in p.findall('file'):
                k = low.get(at(e.get('external') or ''))
                if k and e.get('disc'): put(e.get('disc'), k)
    if not out:  # plain files: the longest end of each path that is a place in the game. Everything has to hang on the same folder
        for k in sorted(L):
            q = k.split('/')
            for i in range(len(q)):
                n = '/'.join(q[i:])
                if n.lower() in base.low or i < len(q) - 1 and '/'.join(q[i:-1]).lower() in base.ldirs and q[i].lower() in {x.split('/')[0] for x in base.ldirs if x} and re.search(r'\.(lz|tpl|gma|bin|rel|adx|ahx|str|sfd|arc|dat|txt|gmo)$|/COLI_COURSE\d\d$', n, re.I): put(n, k); break
    if not out: raise ValueError('No files of F-Zero GX were found in it.')
    if len(out) > 300:  # a whole game with changes in it: only what differs counts
        for k in [k for k in out if k in base.files and base.files[k][1] == out[k][0]]:
            if out[k][1]() == (base.disc.read(*base.files[k]) if base.disc else open(os.path.join(base.path, *k.split('/')), 'rb').read()): del out[k]
        if not out: raise ValueError('That is the unchanged game: nothing in it differs from yours.')
    if any(re.search(r'(^|/)main\.dol$', k, re.I) for k in L): notes.append('Its main.dol (the game’s main program) is left out.')
    return out, notes
TRACKF = re.compile(r'(?:stage/(?:st|selst|coli_course)|bg/t)(\d\d)\b', re.I)
def on_top(new, add):
    """Puts one mod over what is there. A track comes whole from one mod: the shape of one with the pictures of another would be a mess."""
    T = {m.group(1) for m in map(TRACKF.match, add) if m}
    for k in [k for k in new if (m := TRACKF.match(k)) and m.group(1) in T]: del new[k]
    new.update(add)
def lay_out(base, new):
    """Where every file goes. Files that did not change stay where they are; bigger ones move to free space."""
    F = dict(base.files); order = sorted(F.items(), key=lambda x: x[1]); nxt = {}; at = {}; free = []
    for (k, (o, s)), q in zip(order, order[1:] + [('', (base.size, 0))]): nxt[k] = q[1][0]
    tree = {}
    for k in [*F, *(k for k in new if k not in F)]:
        d = tree; q = k.split('/')
        for x in q[:-1]: d = d.setdefault(x, {})
        d[q[-1]] = k
    ent = []; names = bytearray(); first = order[0][1][0]
    def walk(d, up):
        for n, k in d.items():
            i = len(ent) + 1; q = len(names); names.extend(n.encode('shift_jis') + b'\0')
            if isinstance(k, dict): ent.append([1, q, up, 0]); walk(k, i); ent[i - 1][3] = len(ent) + 1
            else: ent.append([0, q, k, 0])
    walk(tree, 0); size = 12 * (len(ent) + 1) + len(names); start = base.fst + size + 0x7ff & ~0x7ff
    if start > first: raise ValueError('The list of files has grown too long for this disc.')
    free.append([start, first]); big = []
    for k, (s, _) in new.items():
        if k in F and s <= nxt[k] - F[k][0]: at[k] = (F[k][0], s)
        else:
            if k in F: free.append([F[k][0], nxt[k]])
            big.append((s, k))
    free.sort(); m = []
    for a, b in free:
        if m and a <= m[-1][1]: m[-1][1] = max(m[-1][1], b)
        else: m.append([a, b])
    end = base.size
    for s, k in sorted(big, reverse=True):
        fit = min((r for r in m if r[1] - (r[0] + 31 & ~31) >= s), key=lambda r: r[1] - r[0], default=None)
        if fit: a = fit[0] + 31 & ~31; fit[0] = a + s
        else: a = end + 0x7fff & ~0x7fff; end = a + s
        at[k] = (a, s)
    where = lambda k: at.get(k) or F[k]; t = bytearray(struct.pack('>III', 0x1000000, 0, len(ent) + 1))
    for d, q, a, b in ent: t += struct.pack('>III', d << 24 | q, *((a, b) if d else where(a)))
    return bytes(t + names), at, end + 0x7fff & ~0x7fff if end > base.size else base.size
JOB = {'state': 'idle'}
def iso_make(base_path, target, overlays, work):
    """Runs in its own thread; JOB tells the page how far it is."""
    part = target + '.part'
    try:
        JOB.update(state='run', step='Reading your game', done=0, target=target); B = Base(base_path); new = dict(B.more)
        for p in overlays: on_top(new, mod_files(p, B)[0])
        mine = {}
        for r, _, fs in os.walk(work):  # the tracks made here go last: they hold the race program for all of them
            for f in fs: q = os.path.join(r, f); k = os.path.relpath(q, work).replace(os.sep, '/'); mine[B.low.get(k.lower(), k)] = (os.path.getsize(q), lambda q=q: open(q, 'rb').read())
        on_top(new, mine); fst, at, size = lay_out(B, new); need = shutil.disk_usage(os.path.dirname(target)).free
        if need < size + 50000000: raise ValueError('There is not enough room on that drive: an ISO takes %.1f GB.' % (size / 1e9))
        head = bytearray(B.head); struct.pack_into('>II', head, 0x428, len(fst), max(len(fst), B.fstmax)); JOB.update(step='Writing the ISO'); total = size + sum(s for s, _ in new.values()); done = 0
        with open(part, 'xb') as o:
            if B.disc:
                for a in range(0, B.size, 1 << 22):
                    if JOB.get('stop'): raise InterruptedError
                    b = B.disc.read(a, min(1 << 22, B.size - a)); o.seek(a); o.write(b); done += 1 << 22; JOB['done'] = min(.93, done / total)
            else:
                o.write(B.head); o.seek(0x440); o.write(B.sys['bi2.bin']); o.seek(0x2440); o.write(B.sys['apploader.img']); o.seek(B.dol); o.write(B.sys['main.dol'])
                for k, (a, s) in B.files.items():
                    if JOB.get('stop'): raise InterruptedError
                    if k in new: continue
                    with open(os.path.join(base_path, *k.split('/')), 'rb') as g: b = g.read()
                    o.seek(a); o.write(b); done += s; JOB['done'] = min(.93, done / total)
            o.truncate(size); o.seek(0); o.write(head); o.seek(B.fst); o.write(fst)
            for k, (s, rd) in new.items():
                b = rd()
                if len(b) != s: raise ValueError(k + ' changed while the ISO was being made. Try again.')
                o.seek(at[k][0]); o.write(b); done += s
            o.flush(); os.fsync(o.fileno())
        JOB.update(step='Checking the ISO', done=.94); D = Disc(part); names = [k for k in B.files if k not in new]
        if len(D.files) != len(names) + len(new): raise ValueError('The check of the finished ISO failed.')
        try:
            for i, k in enumerate([*new, *names[::9]]):
                w = new[k][1]() if k in new else B.disc.read(*B.files[k]) if B.disc else open(os.path.join(base_path, *k.split('/')), 'rb').read()
                if D.get(k) != w: raise ValueError('The check of the finished ISO failed at ' + k + '.')
                JOB['done'] = .94 + .06 * i / (len(new) + len(names) / 9)
        finally: D.f.close()
        os.rename(part, target)  # never over a file that is there
        JOB.update(state='done', done=1, bytes=size, changed=len(new), over=size > 1459978240, id=B.id)
    except InterruptedError: JOB.update(state='idle', step='')
    except Exception as e: JOB.update(state='error', error='There is already a file with that name. Choose another name.' if isinstance(e, FileExistsError) else str(e))
    finally:
        if JOB['state'] != 'done' and os.path.isfile(part):
            try: os.remove(part)
            except OSError: pass
def iso_bases():
    """Where an ISO can start from: the game in the settings and the disc images beside it."""
    g = settings()['game']; out = []; up = g if os.path.isdir(g) else os.path.dirname(g)
    for f in [*([g] if os.path.isfile(g) else []), *sorted(q for d in dict.fromkeys((up, os.path.dirname(os.path.normpath(up)))) for q in glob.glob(os.path.join(glob.escape(d), '*.*')) if re.search(r'\.(iso|gcm|ciso|gcz)$', q, re.I)), *([g] if os.path.isdir(g) else [])]:
        try:
            if os.path.isdir(f):
                if os.path.isfile(os.path.join(os.path.dirname(os.path.normpath(f)), 'sys', 'fst.bin')): out.append({'path': f, 'id': region(f), 'folder': True})
            elif not any(x['path'].lower() == f.lower() for x in out): out.append({'path': f, 'id': disc(f).id})
        except (OSError, ValueError, zlib.error, struct.error): pass
    return out
def find_game(given):
    """What the user chose -> the disc image or 'files' folder to use. Raises ValueError with the reason when it is neither."""
    g = os.path.normpath(os.path.expanduser(os.path.expandvars(given.strip().strip('"').strip()))) if given.strip().strip('"').strip() else ''
    if not g: raise ValueError('Choose your game first.')
    if os.path.isfile(g) and not (os.path.getsize(g) < 0x8000 or re.search(r'\.(lz|tpl|gma|rel|bin|dol)$', g, re.I)):
        if disc(g).get(PROOF) is None: raise ValueError('That disc image has no track files in it.')
        return g
    if not os.path.exists(g): raise ValueError('There is nothing at that place: ' + g)
    at = g if os.path.isdir(g) else os.path.dirname(g)
    for d in (at, os.path.join(at, 'files'), os.path.join(at, 'root'), os.path.join(at, 'DATA', 'files'), os.path.dirname(at), os.path.join(os.path.dirname(at), 'files')):  # also when a folder next to the right one was picked
        if os.path.isfile(os.path.join(d, *PROOF.split('/'))): return d
    for f in sorted(glob.glob(os.path.join(glob.escape(at), '*'))):  # the folder that holds the ISO
        if re.search(r'\.(iso|gcm|ciso|gcz)$', f, re.I):
            try:
                if disc(f).get(PROOF) is not None: return f
            except (ValueError, OSError, zlib.error, struct.error): pass
    raise ValueError('No F-Zero GX was found in that folder. Choose the game’s ISO, or the extracted folder that has “stage” and “bg” inside.')
def found(game):
    try: return game_file(game, PROOF) is not None if game and os.path.isfile(game) else bool(game) and os.path.isfile(os.path.join(game, *PROOF.split('/')))
    except (ValueError, OSError, zlib.error, struct.error): return False
def region(game):
    """The game's code, such as GFZE01 (US), from the disc image or the sys folder beside 'files'; '' when unknown."""
    try:
        if os.path.isfile(game): return disc(game).id
        with open(os.path.join(os.path.dirname(os.path.normpath(game)), 'sys', 'boot.bin'), 'rb') as f: b = f.read(6).decode('ascii', 'replace')
        return b if b.startswith('GFZ') else ''
    except (ValueError, OSError, zlib.error, struct.error): return ''
def original(kind, name):
    """Copy a game file into originals/ the first time it is used, so 'original' stays original even after you copy an export into the game."""
    own = re.fullmatch(r'(?:st|COLI_COURSE)([56]\d|2\d\d)(?:\.\w+)*', name)
    if own: return P('custom', own[1], name) if os.path.isfile(P('custom', own[1], name)) else None
    own = re.fullmatch(r'bg_[a-z_]+_mod_([a-t]|[b-c][a-z])\.((?:gma|tpl)\.lz)', name)  # a custom track's own background
    if own:
        f = P('custom', str(next((n for n in CUSTOMS if letters(n) == own[1]), 0)), 'bg.' + own[2]); return f if os.path.isfile(f) else None
    dst = P('originals', kind, name)
    if not os.path.exists(dst):
        b = game_file(settings()['game'], (kind + '/' if kind else '') + name)
        if b is None: return None
        os.makedirs(os.path.dirname(dst), exist_ok=True); tmp = dst + '.%d.tmp' % threading.get_ident()
        with open(tmp, 'wb') as f: f.write(b); f.flush(); os.fsync(f.fileno())
        os.replace(tmp, dst)
    return dst
def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True); tmp = '%s.%d.tmp' % (path, threading.get_ident())
    with open(tmp, 'wb') as f: f.write(data); f.flush(); os.fsync(f.fileno())  # on the disk before it takes the old one's place: a power cut leaves the old file, never an empty one
    for i in range(10):  # a virus scanner or a second save can hold the file for a moment
        try: return os.replace(tmp, path)
        except PermissionError:
            if i == 9: raise
            time.sleep(.05)
def edits():
    out = {}
    for d in (os.listdir(P('edits')) if os.path.isdir(P('edits')) else []):
        if not re.fullmatch(STEM, d): continue
        for f in os.listdir(P('edits', d)):
            if re.fullmatch(r'\d{3}\.png', f):
                try: s = os.stat(P('edits', d, f)); out[d + '/' + f[:-4]] = '%d-%d' % (s.st_mtime_ns // 1000000, s.st_size)
                except OSError: pass
    return out
ID = r'(?:auto|h?\d{10,16})'; KEEP = 15  # h... = made by itself while working, the last 15 of each track
def aside(path, name):
    os.makedirs(P('reverted'), exist_ok=True); os.replace(path, P('reverted', name))
def parts(st, bg):
    """Every file that makes up the current state of one track: edited pictures and swap/transparency settings."""
    own = lambda s: s in (st, bg) or s.startswith(st + '@'); out = []
    for k in edits():
        d, i = k.split('/')
        if own(d): out.append('edits/%s/%s.png' % (d, i))
    for f in (os.listdir(P('projects')) if os.path.isdir(P('projects')) else []):
        if f.endswith('.json') and own(f[:-5]): out.append('projects/' + f)
    return sorted(out)
CUSTOMS = [*range(50, 70), *range(200, 250)]
def letters(n): return chr(47 + n) if n < 200 else chr(98 + (n - 200) // 26) + chr(97 + (n - 200) % 26)
def own_bg(st):
    """The name one track's own background edits are kept under, so they never show on the venue's other tracks."""
    n = int(st[2:]); return 'bg_custom_' + letters(n) if n >= 50 else 'bg_own_' + chr(97 + n // 10) + chr(97 + n % 10)
def projects():
    out = {}
    for f in (os.listdir(P('projects')) if os.path.isdir(P('projects')) else []):
        if f.endswith('.json') and re.fullmatch(STEM, f[:-5]):
            try:
                with open(P('projects', f), encoding='utf8') as g: out[f[:-5]] = json.load(g)
            except (OSError, ValueError): pass
    return out
def split_bg():
    """Once: background edits used to be shared by a venue. Every track gets its own copy, so all look as before; the shared ones stay where they are."""
    mark = P('edits', 'each track has its own.txt')
    if os.path.exists(mark): return
    with open(P('app', 'catalog.json'), encoding='utf8') as f: C = json.load(f)['courses']
    for c in C:
        a, b = c['bg'], own_bg('st' + c['n'])
        for f in glob.glob(P('edits', a, '*.png')):
            q = P('edits', b, os.path.basename(f))
            if not os.path.exists(q): os.makedirs(os.path.dirname(q), exist_ok=True); shutil.copy2(f, q)
        if os.path.isfile(P('projects', a + '.json')) and not os.path.exists(P('projects', b + '.json')): shutil.copy2(P('projects', a + '.json'), P('projects', b + '.json'))
    write(mark, b'The folders bg_own_.. hold the background pictures of one track each. The older folders named after a venue (bg_fir, bg_mut, ...) are no longer used; they were copied and kept.\r\n')
def pack(st, bg, name):
    b = io.BytesIO(); L = parts(st, bg)
    with zipfile.ZipFile(b, 'w') as z:
        z.writestr('save.json', json.dumps({'name': name, 'track': st, 'background': bg, 'when': time.time(), 'edits': sum(x.startswith('edits/') for x in L)}))
        for f in L: z.write(P(*f.split('/')), f)
        for m in used_models(st + '.json'):  # imported models travel with the save
            for x in ('model.gma.lz', 'model.tpl.lz', 'info.json'):
                if os.path.isfile(P('models', m, x)): z.write(P('models', m, x), 'models/%s/%s' % (m, x))
    return b.getvalue()
def clear(st, bg):
    for f in parts(st, bg): aside(P(*f.split('/')), '%s_%d.%s' % (os.path.splitext(f)[0].split('/', 1)[1].replace('/', '_'), time.time_ns() // 1000000, f.rsplit('.', 1)[1]))
def saves(st):
    out = []
    for f in (os.listdir(P('saves', st)) if os.path.isdir(P('saves', st)) else []):
        if not re.fullmatch(ID + r'\.zip', f): continue
        try:
            with zipfile.ZipFile(P('saves', st, f)) as z: out.append({**json.loads(z.read('save.json')), 'id': f[:-4], **({'auto': True} if f[0] in 'ah' else {})})
        except (OSError, KeyError, ValueError, zipfile.BadZipFile): out.append({'id': f[:-4], 'name': f, 'bad': True, 'when': 0, 'edits': 0})
    return sorted(out, key=lambda x: -x['when'])
MODEL = r'bg_my_[a-z]{8}'; MFILES = r'model\.(?:gma|tpl)\.lz|info\.json'
def models():
    """Models the user imported, one folder each in models/, with the tracks that use them."""
    out = []; use = {}
    for f in (os.listdir(P('projects')) if os.path.isdir(P('projects')) else []):
        if re.fullmatch(r'st\d{2,3}\.json', f):
            for m in used_models(f): use.setdefault(m, []).append(f[2:4])
    for d in (os.listdir(P('models')) if os.path.isdir(P('models')) else []):
        if not re.fullmatch(MODEL, d) or not all(os.path.isfile(P('models', d, x)) for x in ('model.gma.lz', 'model.tpl.lz', 'info.json')): continue
        try:
            with open(P('models', d, 'info.json'), encoding='utf8') as f: j = json.load(f)
            if isinstance(j, dict): out.append({**j, 'id': d, 'used': sorted(use.get(d, []))})
        except (OSError, ValueError): pass
    return sorted(out, key=lambda x: -(x.get('when') or 0))
def used_models(f):
    try:
        with open(P('projects', f), encoding='utf8') as g: o = json.load(g).get('objs') or {}
        return {e['file'] for e in o.values() if isinstance(e, dict) and re.fullmatch(MODEL, str(e.get('file')))}
    except (OSError, ValueError, AttributeError): return set()
def blender():
    """Blender, when it is installed: it opens the formats the page cannot read."""
    L = []
    if not WIN: return next((inside(f) for f in programs(['blender', 'org.blender.Blender'], ['Blender*.app'])), None)
    for r in dict.fromkeys(os.environ.get(k) for k in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA')):
        if r: L += glob.glob(os.path.join(r, 'Blender Foundation', 'Blender*', 'blender.exe')) + glob.glob(os.path.join(r, 'Programs', 'Blender*', 'blender.exe')) + glob.glob(os.path.join(r, 'Steam', 'steamapps', 'common', 'Blender', 'blender.exe'))
    f = registered().get('blender.exe') or shutil.which('blender')
    if f and os.path.basename(f).lower() == 'blender.exe': L.append(f)
    ver = lambda f: [int(x) for x in re.findall(r'\d+', os.path.basename(os.path.dirname(f)))] or [0]
    return max(L, key=ver) if L else None
BLEND = r"""
import bpy, sys
src, dst = sys.argv[-2:]; e = src.rsplit('.', 1)[1].lower(); O = bpy.ops
if e == 'blend': O.wm.open_mainfile(filepath=src, use_scripts=False)
else:
    O.wm.read_factory_settings(use_empty=True)
    ways = {'usd': ['wm.usd_import'], 'abc': ['wm.alembic_import'], 'x3d': ['import_scene.x3d'], 'glb': ['import_scene.gltf'], 'fbx': ['wm.fbx_import', 'import_scene.fbx'], 'dae': ['wm.collada_import'], 'svg': ['import_curve.svg']}
    k = {'usda': 'usd', 'usdc': 'usd', 'usdz': 'usd', 'wrl': 'x3d', 'gltf': 'glb', 'vrm': 'glb'}.get(e, e); done = False
    if k == 'x3d':
        import addon_utils
        for a in ('io_scene_x3d', 'bl_ext.blender_org.web3d_x3d_vrml2_format'):
            try: addon_utils.enable(a)
            except Exception: pass
    for w in ways.get(k, []):
        try:
            a, b = w.split('.'); getattr(getattr(O, a), b)(filepath=src); done = True; break
        except Exception as x: print('WAY', w, x)
    if not done: print('NOWAY'); sys.exit(3)
O.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True, export_animations=False)
"""
def convert(d, name):
    exe = blender()
    if not exe: raise ValueError('Blender was not found.')
    src, dst = os.path.join(d, name), os.path.join(d, 'out', 'model.glb'); os.makedirs(os.path.dirname(dst), exist_ok=True)
    try: q = subprocess.run([exe, '--background', '--factory-startup', '--disable-autoexec', '--python-expr', BLEND, '--', src, dst], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=240, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0), cwd=d)  # no window; scripts inside the file do not run
    except subprocess.TimeoutExpired: raise ValueError('Blender took too long with this file.')
    if not os.path.isfile(dst): raise ValueError('Blender could not open this file either.' if b'NOWAY' not in q.stdout else 'Your version of Blender cannot open this kind of file.')
    with open(dst, 'rb') as f: return f.read()
CONVERT = threading.Lock()
def customs():
    """Imported tracks. Each has its own folder custom/50 to custom/69, then custom/200 to custom/249; one without info.json was never finished."""
    out = []
    for n in CUSTOMS:
        try:
            with open(P('custom', str(n), 'info.json'), encoding='utf8') as f: j = json.load(f)
            if all(os.path.isfile(P('custom', str(n), x % n)) for x in ('st%d.gma.lz', 'st%d.tpl.lz', 'COLI_COURSE%d.lz')): out.append({**j, 'n': str(n)})
        except (OSError, ValueError): pass
    return out
def custom_parts(n):
    n = str(n); out = [('custom', n)] if os.path.isdir(P('custom', n)) else []
    for k in ('edits', 'projects', 'saves'):
        for f in (os.listdir(P(k)) if os.path.isdir(P(k)) else []):
            if re.match(r'(?:st%s(?![0-9])|bg_custom_%s(?![a-z_]))' % (n, letters(int(n))), f): out.append((k, f))
    return out
def custom_info(old, j):
    new = {k: j[k] for k in ('n', 'name', 'slot', 'bg', 'tex', 'on', 'back', 'backtex', 'author') if k in j}
    if 'slot' in new and new['slot'] != old.get('slot'): new['on'] = False
    r = {**old, **new}
    if not isinstance(r.get('name'), str) or not r['name'].strip() or not re.fullmatch(r'(?:0[1-9]|[12]\d|3[0-6])', str(r.get('slot'))) or not re.fullmatch(BG, str(r.get('bg'))) or not isinstance(r.get('tex'), dict) or not isinstance(r.get('back', False), bool) or not isinstance(r.get('backtex', {}), dict): raise ValueError('bad custom track')
    r['name'] = r['name'][:80]; r['author'] = str(r.get('author') or '').strip()[:60]; return r
TRACK = r'st\d{2,3}'; BG = r'bg_[a-z_]+'
MENU = r'bmp_e/(?:stg/bmp_stg_[a-z]{3}\.tpl|sstg/bmp_sstg_sto\d\d\.tpl|bmp_view\.tpl\.lz)'; MADE = r'bmp_e/(?:stg/gxs_stg_\d\d\.tpl|sstg/bmp_sstg_sto\d\d\.tpl|gxs_view_\d\d\.tpl\.lz)|fze\.sel\.rel'
OUTS = r'stage/(?:st\d\d\.(?:tpl|gma)|selst\d\d\.gma|COLI_COURSE\d\d)\.lz|bg/(?:t\d\d|bg_[a-z_]+)\.(?:tpl|gma)\.lz|enemy_line/line__\.bin|' + MADE
def mod_info(z):
    j = json.loads(z.read('save.json')); T = j.get('tracks') or [{'track': j.get('track'), 'bg': j.get('background')}]
    T = [{'track': t['track'], 'bg': t['bg']} for t in T if re.fullmatch(TRACK, str(t.get('track'))) and re.fullmatch(BG, str(t.get('bg')))]
    if not T: raise ValueError('no tracks')
    return {'name': str(j.get('name') or 'Unnamed')[:80], 'tracks': T, 'edits': sum(n.startswith('edits/') for n in z.namelist())}
def mods():
    out = []
    for f in (os.listdir(P('mods')) if os.path.isdir(P('mods')) else []):
        if not f.endswith('.zip'): continue
        try:
            with zipfile.ZipFile(P('mods', f)) as z: out.append({**mod_info(z), 'file': f})
        except (OSError, KeyError, ValueError, TypeError, AttributeError, zipfile.BadZipFile): pass
    return out
def entries(z, st, bg, src=None):
    """One track's files in a save or mod. src: the name its background edits have in there (older files used one name for the whole venue)."""
    out = {}
    for n in z.namelist():
        k = re.fullmatch('(?:edits/(' + STEM + r')/\d{3}\.png|projects/(' + STEM + r')\.json)', n)
        s = k and (k[1] or k[2])
        if k and s == src != bg: out[n.replace('/' + s, '/' + bg, 1)] = z.read(n)
        elif k and (s in (st, bg) or s.startswith(st + '@')): out[n] = z.read(n)
        q = re.fullmatch('models/(' + MODEL + ')/(?:' + MFILES + ')', n)
        if q and not os.path.isfile(P('models', q[1], 'info.json')): out[n] = z.read(n)
    return out
def scratch(items):
    """items: [{n: track, mod: file in mods/ or None for the user's own}]. Copies only; nothing of the user's is changed."""
    root = os.path.join(HERE, 'iso', 'work'); shutil.rmtree(root, ignore_errors=True); os.makedirs(root, exist_ok=True); M = {m['file']: m for m in mods()}; WORK.on = False; put = {}
    for i in items:
        st = 'st' + i['n']; bg = own_bg(st)
        if not re.fullmatch(r'st\d{2,3}', st): raise ValueError('bad track')
        if i.get('mod'):
            m = M.get(i['mod']); t = m and next((t for t in m['tracks'] if t['track'] == st), None)
            if not t: raise ValueError('That mod no longer holds this track.')
            with zipfile.ZipFile(P('mods', m['file'])) as z: put.update(entries(z, st, bg, t['bg']))
        else:
            for f in parts(st, bg):
                with open(P(*f.split('/')), 'rb') as g: put[f] = g.read()
    for n, b in put.items(): write(os.path.join(root, *n.split('/')), b)
    write(os.path.join(root, 'slots.json'), json.dumps({i['n']: i['slot'] for i in items if i.get('slot') and i['slot'] != i['n'] and re.fullmatch(r'0[1-9]|[12]\d|3[0-6]', str(i['slot']))}).encode())
    write(os.path.join(root, 'edits', 'each track has its own.txt'), b'copy')
# ---------- newer versions of the Studio itself, from its own GitHub page. Without internet nothing happens and everything else works
FEED = 'https://api.github.com/repos/vSamGX/gx-track-texture-studio/releases/latest'; UPD = {'at': 0, 'new': None, 'ok': None}; UPJ = {'state': 'idle'}; AGAIN = [False]
SITES = re.compile(r'https://(github\.com/vSamGX/|(objects|release-assets)\.githubusercontent\.com/)')
def version():
    try: return re.search(r"VERSION='([\d.]+)'", open(os.path.join(HERE, 'app', 'version.js'), encoding='utf8').read()).group(1)
    except (OSError, AttributeError): return '0'
nums = lambda v: [int(x) for x in re.findall(r'\d+', v)][:4]
def newer(force=False):
    """Asks GitHub which version is the latest, at most every three hours. Sends nothing about the user or the PC."""
    if force or time.time() - UPD['at'] > 10800:
        UPD['at'] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(FEED, headers={'User-Agent': 'gx-track-texture-studio', 'Accept': 'application/vnd.github+json'}), timeout=6) as r: j = json.loads(r.read(2000000))
            a = next(x for x in j['assets'] if x['name'].endswith('.zip' if WIN else '.tar.gz')); UPD.update(ok=True, new={'v': j['tag_name'].lstrip('v'), 'notes': str(j.get('body') or '')[:20000], 'url': a['browser_download_url'], 'size': int(a['size']), 'sum': str(a.get('digest') or '')})
        except Exception: UPD['ok'] = False
    n = UPD['new']; return {'now': version(), 'ok': UPD['ok'], 'new': {k: n[k] for k in ('v', 'notes', 'size')} if n and nums(n['v']) > nums(version()) else None}
class Parcel:
    """The download: a zip for Windows, a tar.gz for Mac and Linux."""
    def __init__(self, f):
        self.z = zipfile.ZipFile(f) if f.endswith('.zip') else tarfile.open(f, 'r:gz')
        self.names = [i for i in self.z.namelist() if not i.endswith('/')] if f.endswith('.zip') else [i.name for i in self.z.getmembers() if i.isfile()]
        self.read = self.z.read if f.endswith('.zip') else lambda n: self.z.extractfile(n).read()
    def __enter__(self): return self
    def __exit__(self, *a): self.z.close()
def put_back():
    old = os.path.join(HERE, 'update', 'old')
    try:
        with open(os.path.join(HERE, 'update', 'list.json'), encoding='utf8') as g: L = json.load(g)
    except (OSError, ValueError): return
    for n, had in L:
        a = os.path.join(HERE, *n.split('/')); b = os.path.join(old, *n.split('/'))
        try:
            if had and os.path.exists(b): os.makedirs(os.path.dirname(a), exist_ok=True); os.replace(b, a)
            elif not had and os.path.exists(a): os.remove(a)
        except OSError: pass
def update():
    """Downloads the new version, checks it, and swaps the program's own files. Tracks, mods, settings and everything else in the folder are never touched."""
    import hashlib
    try:
        n = UPD['new']; root = os.path.join(HERE, 'update'); shutil.rmtree(root, ignore_errors=True); os.makedirs(root, exist_ok=True); z = os.path.join(root, 'new.zip' if WIN else 'new.tar.gz'); h = hashlib.sha256(); got = 0
        if not SITES.match(n['url']): raise ValueError('The download is not where it should be.')
        with urllib.request.urlopen(urllib.request.Request(n['url'], headers={'User-Agent': 'gx-track-texture-studio'}), timeout=20) as r, open(z, 'wb') as o:
            if not SITES.match(r.geturl()): raise ValueError('The download is not where it should be.')
            while b := r.read(1 << 18):
                o.write(b); h.update(b); got += len(b); UPJ['done'] = .9 * min(1, got / n['size'])
                if got > n['size']: break
        if got != n['size'] or not n['sum'].startswith('sha256:') or h.hexdigest() != n['sum'][7:]: raise ValueError('The download did not arrive in one piece. Try again.')
        UPJ.update(step='Putting it in place'); L = []; pre = 'GX Track Texture Studio/'; py = os.path.isdir(os.path.join(HERE, 'python')); ok = re.compile(r'(app/[\w.-]+|styles/bg_gxs_[\w.-]+|server\.py|Start Track Studio\.(?:bat|sh|command)|READ ME\.txt|VERSION\.txt|python/[\w./ +-]+)')
        with Parcel(z) as q:
            names = q.names; F = {i[len(pre):] for i in names if i.startswith(pre)}
            if not {'server.py', 'app/index.html', 'app/version.js', 'app/app.js'} <= F or nums(re.search(rb"VERSION='([\d.]+)'", q.read(pre + 'app/version.js')).group(1).decode()) != nums(n['v']): raise ValueError('The download is not what it should be.')
            todo = {}
            for i in F:
                if not ok.fullmatch(i) or '..' in i or i.startswith('python/') and not py: continue
                b = q.read(pre + i); a = os.path.join(HERE, *i.split('/'))
                if os.path.isfile(a) and os.path.getsize(a) == len(b) and open(a, 'rb').read() == b: continue
                write(os.path.join(root, 'new', *i.split('/')), b); todo[i] = os.path.isfile(a)
        gone = ['app/' + i for i in os.listdir(os.path.join(HERE, 'app')) if 'app/' + i not in F and os.path.isfile(os.path.join(HERE, 'app', i))]
        L = [[i, had] for i, had in todo.items()] + [[i, True] for i in gone]; write(os.path.join(root, 'list.json'), json.dumps(L).encode())
        try:
            for i, had in L:
                a = os.path.join(HERE, *i.split('/')); o = os.path.join(root, 'old', *i.split('/'))
                if had: os.makedirs(os.path.dirname(o), exist_ok=True); os.replace(a, o)
                if i in todo: os.makedirs(os.path.dirname(a), exist_ok=True); os.replace(os.path.join(root, 'new', *i.split('/')), a)
                if i in todo and i.endswith(('.sh', '.command')): os.chmod(a, 0o755)
        except OSError as e: put_back(); raise ValueError('A file of the Studio could not be replaced (' + str(e.strerror) + '), so nothing was changed.')
        os.remove(z); UPJ.update(state='done', done=1, step='Starting again'); AGAIN[0] = True; time.sleep(1); SRV[0].shutdown()
    except Exception as e: UPJ.update(state='error', error=str(e) if isinstance(e, ValueError) else 'The update could not be downloaded. Check your internet connection and try again.')
SRV = [None]
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def send(self, code, body=b'', mime='application/json'):
        if not isinstance(body, bytes): body = json.dumps(body).encode()
        self.send_response(code); self.send_header('Content-Type', mime); self.send_header('Content-Length', str(len(body))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)
    def ok(self, change=False):  # only this computer's own page may talk to the server
        host = (self.headers.get('Host') or '').rsplit(':', 1)[0]
        return host in ('127.0.0.1', 'localhost') and (not change or self.headers.get('X-Studio') == '1')
    def body(self): return self.rfile.read(int(self.headers.get('Content-Length') or 0))
    def handle_any(self, m):
        path = urllib.parse.unquote(urllib.parse.urlparse(self.path).path); data = self.body() if m != 'GET' else b''
        if not self.ok(m != 'GET'): return self.send(403, {'error': 'refused'})
        WORK.on = path.startswith('/scratch/')
        if WORK.on:
            path = path[8:]
            if m == 'GET' and path in ('/', '/index.html'): return self.send(200, open(P('app', 'index.html'), encoding='utf8').read().replace('<script src="icons.js">', '<script>{const s={...localStorage},k={getItem:n=>s[n]??null,setItem:(n,v)=>{s[n]=String(v)},removeItem:n=>{delete s[n]}};for(const n in k)Object.defineProperty(s,n,{value:k[n]});Object.defineProperty(window,"localStorage",{value:s})}window.SCRATCH=true</script><script src="icons.js">', 1).encode(), MIME['.html'])
            if m == 'PUT' and path.startswith('/isofile/') and re.fullmatch(OUTS, path[9:]): write(os.path.join(HERE, 'iso', 'work', 'files', *path[9:].split('/')), data); return self.send(200, {})
            if m != 'GET' and re.match(r'/api/(settings|favorites|custom|models|mods|piconet|dolphin|open|iso|pack|update)', path): return self.send(400, {'error': 'Not while an ISO is being made.'})
        if m == 'GET':
            if path == '/': path = '/index.html'
            if path == '/api/hello': return self.send(200, {'app': 'gx-track-studio', 'os': OS, 'at': HERE, 'v': version(), 'pid': os.getpid()})
            if path == '/api/settings': s = settings(); s['found'] = found(s['game']); s['region'] = region(s['game']); return self.send(200, s)
            if path == '/api/editors': return self.send(200, {'list': editors(), 'now': settings()['editor']})
            if path == '/api/edits': return self.send(200, edits())
            if path == '/api/favorites': return self.send(200, open(P('favorites.json'), 'rb').read() if os.path.isfile(P('favorites.json')) else {})
            q = re.fullmatch('/projects/(' + STEM + r')\.json', path)
            if q: f = P('projects', q[1] + '.json'); return self.send(200, open(f, 'rb').read() if os.path.isfile(f) else {})
            q = re.fullmatch(r'/api/saves/(st\d{2,3})', path)
            if q: return self.send(200, saves(q[1]))
            if path == '/api/projects': return self.send(200, projects())
            if path == '/api/iso':
                L = [{'path': q, 'name': os.path.basename(q)[:-4]} for q in sorted(glob.glob(P('packs', '*.zip')))]; return self.send(200, {'bases': iso_bases(), 'packs': L, 'to': settings().get('isoTo') or os.path.join(os.path.expanduser('~'), 'Documents')})
            if path in ('/api/update', '/api/update/now'): return self.send(200, newer(path.endswith('now')) if path.endswith('now') or settings()['update'] != 'off' else {'now': version(), 'ok': None, 'new': None})
            if path == '/api/update/status': return self.send(200, UPJ)
            if path == '/api/iso/status': return self.send(200, JOB)
            if path == '/api/mods': return self.send(200, mods())
            if path == '/api/models': return self.send(200, models())
            if path == '/api/blender': return self.send(200, {'found': bool(blender())})
            if path == '/api/custom':
                L = customs()
                if WORK.on:  # each stands where the ISO wants it
                    with open(os.path.join(HERE, 'iso', 'work', 'slots.json')) as f: S = json.load(f)
                    L = [{**c, 'slot': S.get(c['n'], c['slot']), 'on': c['n'] in S} for c in L]
                return self.send(200, L)
            if path == '/api/dolphin':
                g = settings()['game']; f = dolphin(); return self.send(200, {'path': f, 'all': [x for x in dict.fromkeys([*DOLPHINS, f]) if x], 'boot': bool(found(g) and bootable(g)), 'os': OS})
            if path == '/api/piconet':
                f = piconet(); return self.send(200, {'path': f, 'open': bool(f) and running(f), 'os': OS})
            q = re.fullmatch(r'/game/(stage|bg)/(' + BASE + r'\.(?:gma|tpl)\.lz|selst\d\d\.gma\.lz|COLI_COURSE\d{2,3}\.lz)', path)
            if q:
                m_ = re.fullmatch('(' + MODEL + r')\.((?:gma|tpl)\.lz)', q[2])
                if m_:
                    f = P('models', m_[1], 'model.' + m_[2]); return self.send(200, open(f, 'rb').read(), 'application/octet-stream') if os.path.isfile(f) else self.send(404, {'error': 'That imported model is no longer there.'})
                f = P('styles', q[2]) if q[2].startswith('bg_gxs_') and os.path.isfile(P('styles', q[2])) else original(*q.groups()); return self.send(200, open(f, 'rb').read(), 'application/octet-stream') if f else self.send(404, {'error': 'File not found in the game: ' + '/'.join(q.groups())})
            if path == '/game/enemy_line/line__.bin':
                f = original('enemy_line', 'line__.bin'); return self.send(200, open(f, 'rb').read(), 'application/octet-stream') if f else self.send(404, {'error': 'File not found in the game: enemy_line/line__.bin'})
            q = re.fullmatch('/game/(?:(' + MENU + ')|(fze\\.sel\\.rel))', path)
            if q:
                k = path[6:]; f = original(*(k.rsplit('/', 1) if '/' in k else ('', k))); return self.send(200, open(f, 'rb').read(), 'application/octet-stream') if f else self.send(404, {'error': 'File not found in the game: ' + k})
            if path == '/api/thumbs': return self.send(200, {f[:-4]: int(os.stat(P('thumbs', f)).st_mtime) for f in (os.listdir(P('thumbs')) if os.path.isdir(P('thumbs')) else []) if re.fullmatch(r'(?:[tm]\d{2,3}|x\d+_[A-Za-z0-9_]{1,40})\.jpg', f)})
            q = re.fullmatch(r'/thumbs/((?:[tm]\d{2,3}|x\d+_[A-Za-z0-9_]{1,40}))\.jpg', path)
            if q: f = P('thumbs', q[1] + '.jpg'); return self.send(200, open(f, 'rb').read(), 'image/jpeg') if os.path.isfile(f) else self.send(404, {'error': 'no picture yet'})
            if path == '/api/exported': return self.send(200, sorted(os.path.relpath(os.path.join(r, f), P('export')).replace(os.sep, '/') for r, _, fs in os.walk(P('export')) for f in fs))
            q = re.fullmatch('/edits/(' + STEM + r')/(\d{3})\.png', path)
            if q and os.path.isfile(P('edits', q[1], q[2] + '.png')): return self.send(200, open(P('edits', q[1], q[2] + '.png'), 'rb').read(), 'image/png')
            if re.fullmatch(r'/[\w-]+\.(html|js|json|css|png|jpg|ico|woff2|txt)', path) and os.path.isfile(P('app', path[1:])): return self.send(200, open(P('app', path[1:]), 'rb').read(), MIME[os.path.splitext(path)[1]])
            return self.send(404, {'error': 'not found'})
        q = re.fullmatch('/edits/(' + STEM + r')/(\d{3})\.png', path)
        if q:
            f = P('edits', q[1], q[2] + '.png')
            if m == 'PUT':
                if data[:4] != b'\x89PNG': return self.send(400, {'error': 'not a PNG'})
                write(f, data); return self.send(200, {'stamp': edits().get(q[1] + '/' + q[2])})
            if m == 'DELETE':  # moved aside, not destroyed
                if not os.path.exists(f): return self.send(200, {'undo': None})
                k = '%s_%s_%d.png' % (q[1], q[2], time.time_ns() // 1000000); os.makedirs(P('reverted'), exist_ok=True); os.replace(f, P('reverted', k)); return self.send(200, {'undo': k})
        if m == 'POST' and path == '/api/undo':
            k = json.loads(data)['undo']; q = re.fullmatch('(' + STEM + r')_(\d{3})_\d+\.png', k)
            if not q or not os.path.isfile(P('reverted', k)): return self.send(404, {'error': 'nothing to restore'})
            os.makedirs(P('edits', q[1]), exist_ok=True); os.replace(P('reverted', k), P('edits', q[1], q[2] + '.png')); return self.send(200, {})
        q = re.fullmatch('/projects/(' + STEM + r')\.json', path)
        if m == 'PUT' and q:
            if not isinstance(json.loads(data), dict): return self.send(400, {'error': 'bad settings'})
            write(P('projects', q[1] + '.json'), data); return self.send(200, {})
        q = re.fullmatch(r'/thumbs/((?:[tm]\d{2,3}|x\d+_[A-Za-z0-9_]{1,40}))\.jpg', path)
        if m == 'PUT' and q:
            if data[:2] != b'\xff\xd8' or len(data) > 700000: return self.send(400, {'error': 'not a picture'})
            write(P('thumbs', q[1] + '.jpg'), data); return self.send(200, {})
        q = re.fullmatch(r'/api/saves/(save|open|clear|delete|history)', path)
        if m == 'POST' and q:
            j = json.loads(data); st, i = j.get('track', ''), str(j.get('id') or '')
            if not re.fullmatch(r'st\d{2,3}', st) or (i and not re.fullmatch(ID, i)): return self.send(400, {'error': 'bad request'})
            bg = own_bg(st)
            with LOCK:
                if q[1] == 'history':
                    if parts(st, bg): write(P('saves', st, 'h%d.zip' % (time.time_ns() // 1000000)), pack(st, bg, str(j.get('name') or 'While working')[:80]))
                    for s in [s for s in saves(st) if s['id'][0] == 'h'][KEEP:]: os.remove(P('saves', st, s['id'] + '.zip'))
                    return self.send(200, {})
                if q[1] == 'save':
                    name = str(j.get('name', '')).strip()[:80]
                    if not name: return self.send(400, {'error': 'Give the save a name first.'})
                    new = pack(st, bg, name)
                    for s in saves(st):
                        if not s.get('auto') and s['name'].lower() == name.lower(): aside(P('saves', st, s['id'] + '.zip'), 'save_%s_%s.zip' % (st, s['id']))
                    write(P('saves', st, '%d.zip' % (time.time_ns() // 1000000)), new); return self.send(200, saves(st))
                f = P('saves', st, i + '.zip')
                if q[1] != 'clear' and not (i and os.path.isfile(f)): return self.send(404, {'error': 'That save no longer exists.'})
                if q[1] == 'delete': aside(f, 'save_%s_%s_%d.zip' % (st, i, time.time_ns() // 1000000)); return self.send(200, saves(st))
                put = {}
                if q[1] == 'open':
                    try:
                        with zipfile.ZipFile(f) as z: put = entries(z, st, bg, str(json.loads(z.read('save.json')).get('background')))
                    except (zipfile.BadZipFile, OSError, KeyError, ValueError, AttributeError): return self.send(400, {'error': 'That save file is damaged, so nothing was changed.'})
                write(P('saves', st, 'auto.zip'), pack(st, bg, j.get('label') or 'Before the last change')); clear(st, bg)
                for n, b in put.items(): write(P(*n.split('/')), b)
                return self.send(200, {})
        if m == 'PUT' and path == '/api/mods':  # a mod or save file picked in the page: kept in mods/
            try:
                with zipfile.ZipFile(io.BytesIO(data)) as z: i = mod_info(z); bad = z.testzip()
                if bad: raise ValueError(bad)
            except (KeyError, ValueError, TypeError, AttributeError, zipfile.BadZipFile): return self.send(400, {'error': 'That is not a GX Track Texture Studio mod or save file.'})
            i['file'] = (re.sub(r'[^\w ()+-]+', '', i['name'].replace('/', '-')).strip() or 'mod') + '.zip'; f = P('mods', i['file'])
            with LOCK:
                old = None
                if os.path.isfile(f):
                    with open(f, 'rb') as g: old = g.read()
                if old != data:
                    if old is not None: aside(f, 'mod_%d.zip' % (time.time_ns() // 1000000))
                    write(f, data)
            return self.send(200, i)
        if m == 'POST' and path == '/api/update':
            if JOB['state'] == 'run': return self.send(400, {'error': 'An ISO is being made. Update when it is ready.'})
            if UPJ['state'] in ('run', 'done'): return self.send(200, {})
            if not newer()['new']: return self.send(400, {'error': 'There is no newer version.'})
            UPJ.clear(); UPJ.update(state='run', step='Downloading', done=0); threading.Thread(target=update, daemon=True).start(); return self.send(200, {})
        if m == 'POST' and path == '/api/iso/pick':
            k = json.loads(data).get('kind'); f = pick({'base': 'Choose the F-Zero GX disc image to start from', 'zip': 'Choose a mod (zip)', 'folder': 'Choose the folder of a mod', 'to': 'Choose where the ISO is saved'}[k], 'zip' if k == 'zip' else 'iso' if k == 'base' else 'folder'); return self.send(200, {'path': f})
        if m == 'POST' and path == '/api/iso/look':  # what is inside a mod, before it is used
            j = json.loads(data)
            try:
                if j.get('kind') == 'base': return self.send(200, {'id': Base(find_game(j['path'])).id, 'path': find_game(j['path'])})
                F, notes = mod_files(j['path'], Base(j['base'])); nn = sorted({x[1] for x in (re.search(r'(?:COLI_COURSE|stage/st)(\d\d)', k) for k in F) if x}); return self.send(200, {'files': len(F), 'bytes': sum(s for s, _ in F.values()), 'tracks': nn, 'program': 'enemy_line/line__.bin' in F, 'names': sorted(F), 'notes': notes, 'name': re.sub(r'\.zip$', '', os.path.basename(os.path.normpath(j['path'])), flags=re.I)})
            except (ValueError, OSError, KeyError, zipfile.BadZipFile, zlib.error, struct.error) as e: return self.send(400, {'error': str(e)})
        if m == 'POST' and path == '/api/iso/prepare':
            if JOB['state'] == 'run': return self.send(400, {'error': 'An ISO is being made already.'})
            with LOCK: scratch(json.loads(data)['items'])
            return self.send(200, {})
        if m == 'POST' and path == '/api/iso/stop': JOB['stop'] = True; return self.send(200, {})
        if m == 'POST' and path == '/api/iso/make':
            j = json.loads(data); d = os.path.normpath(str(j.get('folder') or '')); name = ' '.join(re.sub(r'[^\w ()+.&-]', ' ', str(j.get('name') or '')).split()).strip('. ')[:80] or 'F-Zero GX modded'
            if not os.path.isdir(d): return self.send(400, {'error': 'That folder does not exist: ' + d})
            t = os.path.join(d, name + '.iso'); n = 2
            while os.path.exists(t) or os.path.exists(t + '.part'): t = os.path.join(d, '%s (%d).iso' % (name, n)); n += 1
            with LOCK:
                if JOB['state'] == 'run': return self.send(400, {'error': 'An ISO is being made already.'})
                JOB.clear(); JOB.update(state='run', step='Starting', done=0); s = settings(); s['isoTo'] = d; write(SET, json.dumps(s, indent=1).encode())
            threading.Thread(target=iso_make, args=(j['base'], t, [str(x) for x in j.get('mods') or []], os.path.join(HERE, 'iso', 'work', 'files')), daemon=True).start(); return self.send(200, {'target': t})
        if m == 'POST' and path == '/api/iso/show':
            f = JOB.get('target')
            if JOB['state'] == 'done' and f and os.path.isfile(f): subprocess.Popen(['explorer', '/select,', os.path.normpath(f)]) if WIN else away(['open', '-R', f]) if MAC else show_file(os.path.dirname(f))
            return self.send(200, {})
        if m == 'POST' and path == '/api/mods/open':
            i = next((x for x in mods() if x['file'] == json.loads(data).get('file')), None)
            if not i: return self.send(404, {'error': 'That mod file no longer exists.'})
            with LOCK:
                put = {}
                try:
                    with zipfile.ZipFile(P('mods', i['file'])) as z:
                        for t in i['tracks']: put.update(entries(z, t['track'], own_bg(t['track']), t['bg']))
                except (zipfile.BadZipFile, OSError): return self.send(400, {'error': 'That mod file is damaged, so nothing was changed.'})
                old = [(t, pack(t['track'], own_bg(t['track']), 'Before opening the mod ' + i['name'])) for t in i['tracks']]  # all first: tracks can share a background
                for t, b in old: write(P('saves', t['track'], 'auto.zip'), b)
                for t in i['tracks']: clear(t['track'], own_bg(t['track']))
                for n, b in put.items(): write(P(*n.split('/')), b)
            return self.send(200, {})
        q = re.fullmatch(r'/export/bg/(t\d\d\.(?:tpl|gma)\.lz)', path)
        if m == 'PUT' and q: write(P('export', 'bg', q[1]), data); return self.send(200, {'bytes': len(data)})
        if m == 'DELETE' and q:  # a track that no longer needs its own background file
            if os.path.isfile(P('export', 'bg', q[1])): os.remove(P('export', 'bg', q[1]))
            return self.send(200, {})
        q = re.fullmatch(r'/export/(stage|bg)/(' + BASE + r'\.(?:tpl|gma)\.lz|selst\d\d\.gma\.lz|COLI_COURSE\d{2,3}\.lz)', path)
        if m == 'PUT' and q: write(P('export', *q.groups()), data); return self.send(200, {'bytes': len(data)})
        if m == 'PUT' and path == '/export/enemy_line/line__.bin': write(P('export', 'enemy_line', 'line__.bin'), data); return self.send(200, {'bytes': len(data)})
        if m == 'PUT' and re.fullmatch('/export/(?:' + MADE + ')', path): write(P('export', *path[8:].split('/')), data); return self.send(200, {'bytes': len(data)})
        if m == 'POST' and path == '/api/editors/pick':
            if not PICKING.acquire(blocking=False): return self.send(400, {'error': 'The window for choosing a program is already open. It may be behind the browser.'})
            try: f = pick()
            finally: PICKING.release()
            if not f: return self.send(200, {'path': None})
            if not there(f) or not (f.lower().endswith('.exe') if WIN else f.lower().endswith('.app') or os.access(f, os.X_OK)): return self.send(400, {'error': 'That is not a program' + (' (.exe).' if WIN else '.')})
            with LOCK: s = settings(); s['added'] = [x for x in s.get('added', []) if x.lower() != f.lower()][-9:] + [f]; s['editor'] = f; write(SET, json.dumps(s, indent=1).encode())
            return self.send(200, {'path': f})
        q = re.fullmatch(r'/piconet/(\d\d)/stage/((?:st\1\.(?:gma|tpl)|COLI_COURSE\1)\.lz)', path)
        if m == 'PUT' and q: write(P('piconet', 'new', q[2]), data); return self.send(200, {'bytes': len(data)})
        if m == 'POST' and path == '/api/export/keep':  # the export folder is about to hold these files only; the others are moved aside, not destroyed
            keep = set(json.loads(data)['files']); d = 'export_%d' % (time.time_ns() // 1000000); n = 0
            with LOCK:
                for r, _, fs in list(os.walk(P('export'))):
                    for f in fs:
                        k = os.path.relpath(os.path.join(r, f), P('export')).replace(os.sep, '/')
                        if k in keep or not re.fullmatch(OUTS, k): continue
                        os.makedirs(os.path.dirname(P('reverted', d, k)), exist_ok=True); os.replace(P('export', k), P('reverted', d, k)); n += 1
            return self.send(200, {'moved': n})
        if m == 'PUT' and path.startswith('/pack/') and re.fullmatch(OUTS, path[6:]): write(P('packs', 'new', *path[6:].split('/')), data); return self.send(200, {'bytes': len(data)})
        if m == 'POST' and path == '/api/pack/clear':  # files of the last pack that was being built
            with LOCK: shutil.rmtree(P('packs', 'new'), ignore_errors=True)
            return self.send(200, {})
        if m == 'POST' and path == '/api/pack/make':
            with LOCK: return self.send(200, make_pack(json.loads(data)))
        if m == 'POST' and path == '/api/test/clear':
            with LOCK:
                for r, _, fs in list(os.walk(P('test', 'files'))):
                    for f in fs: os.remove(os.path.join(r, f))
            return self.send(200, {})
        if m == 'PUT' and path.startswith('/test/') and re.fullmatch(OUTS, path[6:]): write(P('test', 'files', *path[6:].split('/')), data); return self.send(200, {'bytes': len(data)})
        if m == 'POST' and path == '/api/dolphin/pick':
            f = json.loads(data).get('path')
            if f and f not in DOLPHINS: return self.send(400, {'error': 'bad request'})
            if not f and not PICKING.acquire(blocking=False): return self.send(400, {'error': 'The window for choosing a program is already open. It may be behind the browser.'})
            try: f = f or pick('Choose Dolphin.exe' if WIN else 'Choose Dolphin')
            finally:
                if not json.loads(data).get('path'): PICKING.release()
            if not f: return self.send(200, {'path': None})
            if 'dolphin' not in os.path.basename(f).lower() or not (os.path.isdir(os.path.join(os.path.dirname(f), 'Sys')) if WIN else there(f) and os.path.basename(f) != 'dolphin'): return self.send(400, {'error': 'That is not Dolphin. Choose the file Dolphin.exe in the folder Dolphin is in.' if WIN else 'That is not the Dolphin emulator.'})  # on Linux a plain "dolphin" is KDE's file manager
            with LOCK: s = settings(); s['dolphin'] = f; write(SET, json.dumps(s, indent=1).encode())
            return self.send(200, {'path': f})
        if m == 'POST' and path == '/api/dolphin/run':
            exe = dolphin()
            if not exe: return self.send(400, {'error': 'Dolphin was not found.'})
            if not RACING.acquire(blocking=False): return self.send(400, {'error': 'Dolphin is still starting. Wait a moment.'})
            try: return self.send(200, dolphin_test(exe, str(json.loads(data).get('name') or 'Test')[:60]))
            except (ValueError, OSError) as e: return self.send(400, {'error': str(e)})
            finally: RACING.release()
        if m == 'POST' and path == '/api/piconet/clear':  # files of the last race that was being built
            for f in glob.glob(P('piconet', 'new', '*.lz')): os.remove(f)
            return self.send(200, {})
        if m == 'POST' and path == '/api/game/pick':
            kind = 'folder' if json.loads(data).get('folder') else 'iso'
            if not PICKING.acquire(blocking=False): return self.send(400, {'error': 'The window for choosing is already open. It may be behind the browser.'})
            try: f = pick('Choose the extracted game folder' if kind == 'folder' else 'Choose your F-Zero GX disc image (ISO)', kind)
            finally: PICKING.release()
            return self.send(200, {'path': f or None})
        if m == 'POST' and path == '/api/piconet/pick':
            if not PICKING.acquire(blocking=False): return self.send(400, {'error': 'The window for choosing a program is already open. It may be behind the browser.'})
            try: f = pick('Choose piconet-native.exe')
            finally: PICKING.release()
            if not f: return self.send(200, {'path': None})
            if not os.path.isfile(os.path.join(os.path.dirname(f), 'tools', 'piconet-track.py')): return self.send(400, {'error': 'That is not the Piconet build that can load tracks: there is no tools folder with piconet-track.py beside it.'})
            with LOCK: s = settings(); s['piconet'] = f; write(SET, json.dumps(s, indent=1).encode())
            return self.send(200, {'path': f})
        if m == 'POST' and path == '/api/piconet/race':
            j = json.loads(data); n, name = str(j.get('n')), str(j.get('name')); laps, cpu = max(1, min(9, int(j.get('laps') or 3))), max(0, min(29, int(j.get('cpu') or 0)))
            if not re.fullmatch(r'\d\d', n) or not re.fullmatch(r"[A-Za-z0-9'()+-][A-Za-z0-9 '()+-]{0,39}", name): return self.send(400, {'error': 'bad request'})
            exe = piconet()
            if not exe: return self.send(400, {'error': 'Piconet was not found.'})
            if not RACING.acquire(blocking=False): return self.send(400, {'error': 'Piconet is still starting. Wait a moment.'})
            try:
                new = glob.glob(P('piconet', 'new', '*.lz')); d = P('piconet', 'st' + n, name.strip(), 'stage')  # the folder's name is the title shown in the race
                if not os.path.isfile(P('piconet', 'new', 'COLI_COURSE%s.lz' % n)): return self.send(400, {'error': 'The track was not built. Try again.'})
                os.makedirs(d, exist_ok=True); names = {os.path.basename(f) for f in new}
                for f in glob.glob(os.path.join(glob.escape(d), '*.lz')):
                    if os.path.basename(f) not in names: os.remove(f)
                for f in new: os.replace(f, os.path.join(d, os.path.basename(f)))
                return self.send(200, race(exe, os.path.dirname(d), laps, cpu))
            except subprocess.TimeoutExpired: return self.send(400, {'error': 'Piconet did not answer in time.'})
            except ValueError as e: return self.send(400, {'error': str(e)})
            finally: RACING.release()
        q = re.fullmatch('/api/models/(' + MODEL + ')/(' + MFILES + ')', path)
        if m == 'PUT' and q:
            if q[2] == 'info.json' and not isinstance(json.loads(data), dict): return self.send(400, {'error': 'bad request'})
            write(P('models', q[1], q[2]), data); return self.send(200, {})
        if m == 'POST' and path == '/api/models/remove':  # moved aside, not destroyed
            i = str(json.loads(data).get('id'))
            if not re.fullmatch(MODEL, i): return self.send(400, {'error': 'bad request'})
            with LOCK:
                if os.path.isdir(P('models', i)): aside(P('models', i), '%s_%d' % (i, time.time_ns() // 1000000))
            return self.send(200, {})
        q = re.fullmatch(r'/api/convert/([a-z]{12})/([^/\\:*?"<>|]{1,150})', path)
        if m == 'PUT' and q and not q[2].startswith('.'):  # files for Blender, in a folder of their own
            write(os.path.join(tempfile.gettempdir(), 'track-studio-' + q[1], q[2]), data); return self.send(200, {})
        if m == 'POST' and path == '/api/convert':
            j = json.loads(data); t, name = str(j.get('t')), str(j.get('name')); d = os.path.join(tempfile.gettempdir(), 'track-studio-' + t)
            if not re.fullmatch('[a-z]{12}', t) or os.path.basename(name) != name or not os.path.isfile(os.path.join(d, name)): return self.send(400, {'error': 'bad request'})
            try:
                with CONVERT: return self.send(200, convert(d, name), 'application/octet-stream')
            except ValueError as e: return self.send(400, {'error': str(e)})
            finally: shutil.rmtree(d, ignore_errors=True)
        if m == 'POST' and path == '/api/custom/new':  # a free number, with nothing of an earlier track left on it
            with LOCK:
                n = next((n for n in CUSTOMS if not custom_parts(n)), None)
                if n is None: return self.send(400, {'error': 'There is room for 70 custom tracks. Remove one first.'})
                os.makedirs(P('custom', str(n)))
                for k in 'tm':
                    if os.path.isfile(P('thumbs', '%s%d.jpg' % (k, n))): os.remove(P('thumbs', '%s%d.jpg' % (k, n)))
            return self.send(200, {'n': str(n)})
        q = re.fullmatch(r'/api/custom/([56]\d|2\d\d)/((?:st\1\.(?:gma|tpl)|bg\.(?:gma|tpl)|COLI_COURSE\1)\.lz)', path)
        if m == 'PUT' and q:
            if not os.path.isdir(P('custom', q[1])) or os.path.exists(P('custom', q[1], 'info.json')): return self.send(400, {'error': 'bad request'})
            write(P('custom', q[1], q[2]), data); return self.send(200, {})
        q = re.fullmatch(r'/api/custom/([56]\d|2\d\d)/info\.json', path)
        if m == 'PUT' and q:
            with LOCK:
                f = P('custom', q[1], 'info.json')
                if not os.path.isdir(P('custom', q[1])): return self.send(404, {'error': 'That custom track no longer exists.'})
                try: new = custom_info(next((c for c in customs() if c['n'] == q[1]), {}), {**json.loads(data), 'n': q[1]})
                except (ValueError, AttributeError): return self.send(400, {'error': 'bad request'})
                write(f, json.dumps(new).encode())
            return self.send(200, {})
        if m == 'POST' and path == '/api/custom/on':  # which custom track the export folder holds in a track's place
            j = json.loads(data)
            with LOCK:
                for c in customs():
                    on = c['n'] == j.get('n')
                    if c['slot'] == j.get('slot') and bool(c.get('on')) != on: write(P('custom', c['n'], 'info.json'), json.dumps({**c, 'on': on}).encode())
            return self.send(200, {})
        if m == 'POST' and path == '/api/custom/remove':  # moved aside with its edits and saves, not destroyed
            n = str(json.loads(data).get('n'))
            if not re.fullmatch(r'[56]\d|2\d\d', n): return self.send(400, {'error': 'bad request'})
            with LOCK:
                to = 'custom_%s_%d' % (n, time.time_ns() // 1000000)
                for k, f in custom_parts(n): os.makedirs(P('reverted', to, k), exist_ok=True); os.replace(P(k, f), P('reverted', to, k, f))
            return self.send(200, {})
        if m == 'POST' and path == '/api/open':
            j = json.loads(data)
            if j.get('folder') in ('export', 'packs'): os.makedirs(P(j['folder']), exist_ok=True); show_file(P(j['folder'])); return self.send(200, {})
            q = re.fullmatch('(' + STEM + r')/(\d{3})', j.get('edit', '')); f = q and P('edits', q[1], q[2] + '.png')
            if not f or not os.path.isfile(f): return self.send(404, {'error': 'no such picture'})
            ed = settings()['editor'] or shutil.which('mspaint') or ''
            if not WIN:
                ed = settings()['editor']
                if ed and not there(ed): return self.send(400, {'error': 'This image editor is no longer there: ' + ed + '. Choose another one.'})
                if not ed: show_file(f)
                elif MAC and ed.lower().endswith('.app'): away(['open', '-a', ed, f])
                else: away([ed, f])
            elif ed == 'windows': os.startfile(f)
            elif ed:
                if not os.path.lexists(ed): return self.send(400, {'error': 'This image editor is no longer there: ' + ed + '. Choose another one.'})
                subprocess.Popen([ed, f])
            else:
                try: os.startfile(f, 'edit')
                except OSError: os.startfile(f)
            return self.send(200, {})
        if m == 'PUT' and path == '/api/favorites':
            if not isinstance(json.loads(data), dict): return self.send(400, {'error': 'bad favorites'})
            write(P('favorites.json'), data); return self.send(200, {})
        if m == 'PUT' and path == '/api/settings':
            j = json.loads(data); s = settings(); new = {k: str(j[k]).strip().strip('"') for k in DEF if k in j}
            if 'game' in new:
                try: new['game'] = find_game(new['game'])
                except (OSError, zlib.error, struct.error): return self.send(400, {'error': 'That file could not be read. It may be damaged, or open in another program.'})
                except ValueError as e: return self.send(400, {'error': str(e)})
            if 'game' in new:  # another version of the game: its files must not mix with the ones already copied
                was, now = region(s['game']), region(new['game'])
                if was and now and was != now:
                    with LOCK:
                        old, mine = P('originals'), P('originals-' + now)
                        if os.path.isdir(old): os.replace(old, P('originals-%s' % was if not os.path.exists(P('originals-' + was)) else 'originals-%s-%d' % (was, time.time())))
                        if os.path.isdir(mine): os.replace(mine, old)
            s.update(new); write(SET, json.dumps(s, indent=1).encode()); s['found'] = found(s['game']); s['region'] = region(s['game']); return self.send(200, s)
        self.send(404, {'error': 'not found'})
    def run(self, m):
        try: self.handle_any(m)
        except (ConnectionError, BrokenPipeError): pass
        except Exception as e: self.send(500, {'error': str(e)})
    def do_GET(self): self.run('GET')
    def do_PUT(self): self.run('PUT')
    def do_POST(self): self.run('POST')
    def do_DELETE(self): self.run('DELETE')
if __name__ == '__main__':
    show = '--no-browser' not in sys.argv
    try: write(P('write-test.tmp'), b''); os.remove(P('write-test.tmp'))
    except OSError: sys.exit('The Studio cannot save files in its folder:\n' + HERE + '\nMove the whole folder somewhere else, such as ' + ('C:\\TrackStudio' if WIN else 'your home folder') + ', and start it again.' + ('\nIf it still fails, your antivirus or Windows "Controlled folder access" may be blocking it.' if WIN else ''))
    split_bg()
    class Srv(http.server.ThreadingHTTPServer): allow_reuse_address = not WIN; daemon_threads = True; request_queue_size = 128
    for port in range(PORT, PORT + 10):
        url = 'http://127.0.0.1:%d/' % port
        try: srv = Srv(('127.0.0.1', port), H); break
        except OSError:
            try: mine = os.path.normcase(json.load(urllib.request.urlopen(url + 'api/hello', timeout=2)).get('at') or '') == os.path.normcase(HERE)
            except Exception: mine = False
            if mine: print('Already running at', url); show and webbrowser.open(url); sys.exit()
    else: sys.exit('Ports %d to %d are used by other programs. Set the PORT environment variable to another number and start again.' % (PORT, PORT + 9))
    print('GX Track Texture Studio is running at', url, '\nKeep this window open while you use it. Close it to stop.')
    show and webbrowser.open(url)
    SRV[0] = srv
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
    if AGAIN[0]:  # a new version is in place: this window goes on with it. If it cannot start, the old one comes back
        srv.server_close(); print('\nUpdated. Starting the new version...'); env = {**os.environ, 'PORT': str(port)}; go = [sys.executable, os.path.join(HERE, 'server.py'), '--no-browser']; t = time.time()
        try:
            rc = subprocess.call(go, env=env)
            if rc and time.time() - t < 20: print('The new version could not start, so the old one is back.'); put_back(); rc = subprocess.call(go, env=env)
            sys.exit(rc)
        except KeyboardInterrupt: pass
