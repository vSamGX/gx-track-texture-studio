"""Builds the guide from site/: python tools/build_page.py <out folder>. Version, themes and news are read from the program, so the page is always current."""
import html, json, os, re, shutil, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'out', 'page')); rd = lambda *a: open(os.path.join(R, *a), encoding='utf8').read()
ver = re.search(r"VERSION='([\d.]+)'", rd('studio', 'app', 'version.js')).group(1); names = [s['name'] for s in json.loads(rd('studio', 'app', 'catalog.json'))['styles']]
news = []
for v, body in re.findall(r'^## ([\d.]+)\s*\n(.*?)(?=^## |\Z)', rd('CHANGELOG.md'), re.S | re.M)[:3]:
    items = ''.join('<li>%s</li>' % html.escape(x) for x in re.findall(r'^- (.+)$', body, re.M)); news.append('<div><h3>Version %s</h3><ul class="ok">%s</ul></div>' % (v, items))
page = rd('site', 'index.html')
for k, v in {'VERSION': ver, 'THEMES': str(len(names)), 'THEME_LIST': html.escape(', '.join(names)), 'NEWS': ''.join(news)}.items():
    if '{{%s}}' % k not in page: sys.exit('site/index.html has no {{%s}}' % k)
    page = page.replace('{{%s}}' % k, v)
os.makedirs(OUT, exist_ok=True); open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(page); [shutil.copytree(os.path.join(R, 'site', d), os.path.join(OUT, d), dirs_exist_ok=True) for d in ('pics', 'demo')]; print('page for version', ver, len(names), 'themes')
