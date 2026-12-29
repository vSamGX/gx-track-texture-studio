"""Builds the downloads from studio/: python tools/make_release.py <out folder>. The one for Windows packs the running Python too, so nobody has to install it; the one for Linux and Mac is made by unix_package.py."""
import os, re, shutil, sys, tempfile
import unix_package
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); N = 'GX Track Texture Studio'; OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'out'))
VER = re.search(r"VERSION='([\d.]+)'", open(os.path.join(R, 'studio', 'app', 'version.js'), encoding='utf8').read()).group(1)
def pack_python(to):
    B = sys.base_prefix; os.makedirs(to)
    for f in ('python.exe', 'python3.dll', 'python%d%d.dll' % sys.version_info[:2], 'vcruntime140.dll', 'vcruntime140_1.dll', 'LICENSE.txt'): shutil.copy(os.path.join(B, f), to)
    skip = shutil.ignore_patterns('__pycache__', '*.pyc', 'test', 'tests', 'site-packages', 'idlelib', 'ensurepip', 'lib2to3', 'distutils', 'turtledemo', 'pydoc_data', 'msilib', 'venv')
    shutil.copytree(os.path.join(B, 'Lib'), os.path.join(to, 'Lib'), ignore=skip)
    shutil.copytree(os.path.join(B, 'DLLs'), os.path.join(to, 'DLLs'), ignore=shutil.ignore_patterns('_test*', '_msi*', '*.ico', '*.cat', '*.pdb', '*_d.*'))
    for d in ('tcl8.6', 'tk8.6', 'tcl8'): shutil.copytree(os.path.join(B, 'tcl', d), os.path.join(to, 'tcl', d), ignore=shutil.ignore_patterns('demos', 'tzdata'))
    with open(os.path.join(to, 'python%d%d._pth' % sys.version_info[:2]), 'w') as f: f.write('Lib\nDLLs\n.\n')  # only its own files, whatever else is installed
with tempfile.TemporaryDirectory() as t:
    p = os.path.join(t, N); shutil.copytree(os.path.join(R, 'studio'), p, ignore=shutil.ignore_patterns('__pycache__', '*.sh', '*.command'))
    with open(os.path.join(p, 'VERSION.txt'), 'w') as f: f.write('GX Track Texture Studio version ' + VER + '\n')
    pack_python(os.path.join(p, 'python')); os.makedirs(OUT, exist_ok=True)
    print(shutil.make_archive(os.path.join(OUT, 'GX-Track-Texture-Studio'), 'zip', t, N), VER)
unix_package.build(os.path.join(R, 'studio'), os.path.join(OUT, 'GX-Track-Texture-Studio-Linux-Mac.tar.gz'))
log = open(os.path.join(R, 'CHANGELOG.md'), encoding='utf8').read(); m = re.search(r'^## %s\s*\n(.*?)(?=^## |\Z)' % re.escape(VER), log, re.S | re.M)
with open(os.path.join(OUT, 'notes.md'), 'w', encoding='utf8') as f: f.write((m.group(1).strip() if m else 'Version ' + VER) + '\n\nUnzip all of it and start **Start Track Studio.bat** (Windows). On Linux or a Mac, take the file ending in Linux-Mac.tar.gz and follow READ ME.txt. You need your own copy of F-Zero GX.\n')
