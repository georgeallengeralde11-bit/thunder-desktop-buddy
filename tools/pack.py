"""Makes the zip for the Chrome Web Store: dist/thunder-<version>.zip, after checking what the store checks."""
import json, os, re, struct, sys, zipfile
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); EXT = os.path.join(ROOT, 'extension')
manifest = json.load(open(os.path.join(EXT, 'manifest.json'), encoding='utf-8')); problems = []
if manifest['version'] != json.load(open(os.path.join(ROOT, 'package.json')))['version']: problems.append('manifest.json and package.json have different versions')
if len(manifest['name']) > 75: problems.append('the name is longer than 75 characters')
if len(manifest['description']) > 132: problems.append('the description is longer than 132 characters')
named = [manifest['background']['service_worker'], manifest['action']['default_popup'], *manifest['icons'].values(), *(f for c in manifest['content_scripts'] for f in c['js'])]
worker = open(os.path.join(EXT, 'src/background.js'), encoding='utf-8').readline()
named += ['src/' + f for f in re.findall(r"'([\w-]+\.js)'", worker)]
problems += [f'{f} is named but missing' for f in named if not os.path.isfile(os.path.join(EXT, f))]
for size, f in manifest['icons'].items():
    if struct.unpack('>II', open(os.path.join(EXT, f), 'rb').read(24)[16:]) != (int(size), int(size)): problems.append(f'{f} is not {size} pixels')
files = sorted(os.path.relpath(os.path.join(d, f), EXT) for d, _, fs in os.walk(EXT) for f in fs if not f.startswith('.'))
if problems: sys.exit('Not packed:\n  ' + '\n  '.join(problems))
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True); out = os.path.join(ROOT, 'dist', f"thunder-{manifest['version']}.zip")
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files:
        info = zipfile.ZipInfo(f.replace(os.sep, '/'), (2026, 1, 1, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16
        z.writestr(info, open(os.path.join(EXT, f), 'rb').read())
print(f'{os.path.relpath(out, os.getcwd())}: {len(files)} files, {os.path.getsize(out) / 1e6:.1f} MB')
