"""Validate every offline resource and parse cache UI scripts without running them."""
from pathlib import Path
import re, subprocess
root=Path(__file__).resolve().parents[1]
manifests=0; entries=0; scripts=0
for p in root.rglob('*'):
    if '.git' in p.parts or p.suffix not in ('.manifest','.appcache'): continue
    manifests+=1; section='CACHE'
    lines=p.read_text(encoding='utf8').splitlines()
    assert lines[0]=='CACHE MANIFEST',p
    for line in lines[1:]:
        line=line.strip()
        if not line or line.startswith('#'):continue
        if line.endswith(':'):section=line[:-1];continue
        if section not in ('CACHE','FALLBACK'):continue
        tokens=line.split()
        url=tokens[1] if section=='FALLBACK' else tokens[0]
        target=(p.parent/url.split('?')[0]).resolve()
        target.relative_to(root)
        if target.is_dir():target/='index.html'
        assert target.is_file(),(p,url)
        entries+=1
for name in ['index.html','505/index.html','672/index.html','700/cache.html','700/cache5.html','900/cache.html','900/cache5.html','1300/index.html','1352/index.html','1400/index.html','1402/launch.js','css/latest/index.html','css/stable/index.html','css/latest/includes/script.js','css/stable/includes/script.js']:
    text=(root/name).read_text(encoding='utf8')
    sources=[text] if name.endswith('.js') else [m[1] for m in re.findall(r'<script\b([^>]*)>(.*?)</script>',text,re.S|re.I) if 'application/ld+json' not in m[0]]
    for source in sources:
        result=subprocess.run(['node','--check'],input=source.encode('utf8'),capture_output=True)
        assert result.returncode==0,(name,result.stderr.decode())
        scripts+=1
print(f'{manifests} manifests, {entries} local cache/fallback entries, {scripts} script syntax checks passed')
