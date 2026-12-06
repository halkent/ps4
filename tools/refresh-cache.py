"""Run after staging source edits. Hash staged bytes as GitHub Pages publishes them.

Then review and stage the resulting manifest changes. No payloads are modified.
"""
from pathlib import Path
import hashlib
import subprocess

root = Path(__file__).resolve().parents[1]
count = 0
for manifest in root.rglob('*'):
    if '.git' in manifest.parts or manifest.suffix not in ('.manifest', '.appcache'):
        continue
    section = 'CACHE'
    output = []
    for line in manifest.read_text(encoding='utf-8').splitlines():
        value = line.strip()
        if value.endswith(':'):
            section = value[:-1]
        elif section == 'CACHE' and value and not value.startswith('#') and value != 'CACHE MANIFEST':
            url = value.split()[0]
            target = (manifest.parent / url.split('?')[0]).resolve()
            if target.is_dir():
                target /= 'index.html'
            relative = target.relative_to(root).as_posix()
            data = subprocess.check_output(['git', '-C', str(root), 'show', ':' + relative])
            line = url + ' #' + hashlib.sha256(data).hexdigest()
            count += 1
        output.append(line)
    manifest.write_text('\n'.join(output) + '\n', encoding='utf-8')
print(f'Validated and hashed {count} offline resource entries')
