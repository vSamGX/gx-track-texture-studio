"""Builds the download for Linux and Mac from a folder with the program: python tools/unix_package.py <studio folder> <out.tar.gz>. No Python inside: both systems have their own."""
import io, os, re, sys, tarfile
N = 'GX Track Texture Studio'
def build(src, out):
    ver = re.search(r"VERSION='([\d.]+)'", open(os.path.join(src, 'app', 'version.js'), encoding='utf8').read()).group(1); names = ['server.py', 'READ ME.txt', 'Start Track Studio.sh', 'Start Track Studio.command']
    names += [d + '/' + f for d in ('app', 'styles') for f in sorted(os.listdir(os.path.join(src, d))) if os.path.isfile(os.path.join(src, d, f)) and (d == 'app' or f.startswith('bg_gxs_'))]
    data = {n: open(os.path.join(src, *n.split('/')), 'rb').read() for n in names}; data['VERSION.txt'] = ('GX Track Texture Studio version ' + ver + '\n').encode()
    with tarfile.open(out, 'w:gz', format=tarfile.PAX_FORMAT) as t:
        for d in ('', '/app', '/styles'): i = tarfile.TarInfo(N + d); i.type = tarfile.DIRTYPE; i.mode = 0o755; i.mtime = int(os.path.getmtime(os.path.join(src, 'server.py'))); t.addfile(i)
        for n, b in data.items():
            run = n.endswith(('.sh', '.command'))
            if run or n.endswith('.txt'): b = b.replace(b'\r\n', b'\n')
            i = tarfile.TarInfo(N + '/' + n); i.size = len(b); i.mode = 0o755 if run else 0o644; i.mtime = int(os.path.getmtime(os.path.join(src, 'server.py'))); t.addfile(i, io.BytesIO(b))
    return len(data)
if __name__ == '__main__': print(build(sys.argv[1], sys.argv[2]), 'files in', sys.argv[2])
