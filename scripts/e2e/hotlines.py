#!/usr/bin/env python3
"""Line-level hot spots from a Chrome .cpuprofile: python3 scripts/e2e/hotlines.py <file.cpuprofile> [bundle-dir] [top]"""
import json, os, re, sys, collections
prof = json.load(open(sys.argv[1]))
dist = sys.argv[2] if len(sys.argv) > 2 else '.dev/e2e-dist-debug/assets'
top = int(sys.argv[3]) if len(sys.argv) > 3 else 40
dt = prof['timeDeltas']; total = sum(dt) / 1000.0
ticks_total = sum(sum(t['ticks'] for t in n.get('positionTicks', [])) for n in prof['nodes'])
ms_per_tick = (total / max(1, len(prof['samples'])))
lines = collections.Counter()
for n in prof['nodes']:
    url = n['callFrame'].get('url') or ''
    if not url: continue
    f = os.path.basename(url)
    for t in n.get('positionTicks', []):
        lines[(f, t['line'])] += t['ticks'] * ms_per_tick
cache = {}
def src(f, line):
    if f not in cache:
        p = os.path.join(dist, f)
        cache[f] = open(p, errors='replace').read().split('\n') if os.path.exists(p) else None
    L = cache[f]
    return (L[line - 1].strip()[:150] if L and 0 < line <= len(L) else '')
print(f'sampled {total:.0f} ms, {len(prof["samples"])} samples')
for (f, line), ms in lines.most_common(top):
    print(f'{ms:7.0f} ms  {re.sub(r"-[A-Za-z0-9_-]{8}\.js$", ".js", f)}:{line}  {src(f, line)}')
