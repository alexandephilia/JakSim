#!/usr/bin/env python3
"""Generate JakSim 2D logo options as outlined SVG (no font dependency).
Run: /tmp/fv/bin/python docs/logo/build.py"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = os.path.dirname(os.path.abspath(__file__))
font = TTFont(os.path.join(HERE, '..', 'fonts', 'bricolage-bold.ttf'))
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
UPM = 1000
BG, W, L = '#0b0d0a', '#f6f7f2', '#c9f23b'


def glyph(ch, size, x, y):
    name = cmap[ord(ch)] if len(ch) == 1 else ch
    pen = SVGPathPen(gs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    s = size / UPM
    gs[name].draw(TransformPen(pen, (s, 0, 0, -s, x, y)))
    return pen.getCommands(), hmtx[name][0] * s


def text(t, size, x, y, track=0.0):
    """returns list of (char, d, x0, adv) and total width"""
    out, cx = [], x
    for ch in t:
        d, adv = glyph(ch, size, cx, y)
        out.append((ch, d, cx, adv))
        cx += adv + track * size
    return out, cx - x - track * size


def path(d, fill, extra=''):
    return f'<path d="{d}" fill="{fill}" {extra}/>'


def svg(w, h, body, bg=True):
    r = f'<rect width="{w}" height="{h}" fill="{BG}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{r}{body}</svg>'


def save(name, s):
    open(os.path.join(HERE, name), 'w').write(s)


# ---------- 2. MONAS-i: logotype murni, i = Monas ----------
def logo2():
    size, base, ox = 128, 150, 36
    cap = 0.525 * size
    gl, w1 = text('JakS', size, ox, base, -0.012)
    x_i = ox + w1 - 0.012 * size + 0.0 + size * 0.012 + 4
    # Monas menggantikan i
    cx = x_i + size * 0.14
    sw_b, sw_t = size * 0.16, size * 0.085     # lebar obelisk bawah / atas
    top = base - cap
    shaft = f'M{cx - sw_b/2:.2f} {base} L{cx - sw_t/2:.2f} {top + size*0.05:.2f} L{cx + sw_t/2:.2f} {top + size*0.05:.2f} L{cx + sw_b/2:.2f} {base}Z'
    cup = f'M{cx - size*0.12:.2f} {top + size*0.05:.2f} L{cx + size*0.12:.2f} {top + size*0.05:.2f} L{cx + size*0.095:.2f} {top - size*0.02:.2f} L{cx - size*0.095:.2f} {top - size*0.02:.2f}Z'
    plinth = f'M{cx - size*0.19:.2f} {base} L{cx + size*0.19:.2f} {base} L{cx + size*0.19:.2f} {base - size*0.035:.2f} L{cx - size*0.19:.2f} {base - size*0.035:.2f}Z'
    fy = top - size * 0.045
    flame = (f'M{cx:.2f} {fy - size*0.27:.2f}C{cx - size*0.12:.2f} {fy - size*0.13:.2f} {cx - size*0.10:.2f} {fy - size*0.03:.2f} {cx:.2f} {fy:.2f}'
             f'C{cx + size*0.10:.2f} {fy - size*0.03:.2f} {cx + size*0.12:.2f} {fy - size*0.13:.2f} {cx:.2f} {fy - size*0.27:.2f}Z')
    adv_i = size * 0.28
    gm, w3 = text('m', size, x_i + adv_i + 4, base, -0.012)
    body = ''
    for ch, d, x, adv in gl:
        body += path(d, W)
    body += path(shaft, W) + path(cup, W) + path(plinth, W) + path(flame, L)
    for ch, d, x, adv in gm:
        body += path(d, W)
    Wd = int(x_i + adv_i + 4 + w3 + ox)
    return svg(Wd, 200, body)


# ---------- 3. DITHER: pixel Monas + wordmark dissolve Bayer ----------
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def logo3():
    n, u, ox, oy = 24, 6, 36, 28
    body = ''
    # tanah dither lime (naik dari bawah)
    for r in range(n):
        for c in range(n):
            t = (r - 14) / 9
            if t > 0 and (BAYER[r % 4][c % 4] + .5) / 16 < t:
                body += f'<rect x="{ox + c*u}" y="{oy + r*u}" width="{u}" height="{u}" fill="{L}"/>'
    # skyline putih redup
    heights = [5, 8, 6, 10, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 6, 11, 8, 5, 9, 6, 7, 4]
    for c, h in enumerate(heights):
        for k in range(h):
            r = 17 - k
            win = (k % 2 == 1) and (c % 2 == 0)
            if not win:
                body += f'<rect x="{ox + c*u}" y="{oy + r*u}" width="{u}" height="{u}" fill="{W}" fill-opacity=".5"/>'
    # Monas (kolom 11,12)
    for r in range(8, 18):
        for c in (11, 12):
            body += f'<rect x="{ox + c*u}" y="{oy + r*u}" width="{u}" height="{u}" fill="{W}"/>'
    for c in range(10, 14):   # cawan
        body += f'<rect x="{ox + c*u}" y="{oy + 7*u}" width="{u}" height="{u}" fill="{W}"/>'
    for c in range(9, 15):    # plinth
        body += f'<rect x="{ox + c*u}" y="{oy + 18*u}" width="{u}" height="{u}" fill="{W}"/>'
    for (c, r) in [(11, 0), (12, 0), (11, 1), (12, 1), (10, 2), (11, 2), (12, 2), (13, 2), (11, 3), (12, 3), (11, 4), (12, 4), (11, 5), (12, 5), (11, 6), (12, 6)][:0]:
        pass
    flame = [(11, 6), (12, 6), (11, 5), (12, 5), (11, 4), (12, 4), (11, 3)]
    for c, r in flame:
        body += f'<rect x="{ox + c*u}" y="{oy + r*u}" width="{u}" height="{u}" fill="{L}"/>'
    body = f'<g shape-rendering="crispEdges">{body}</g>'
    # wordmark
    size = 112
    wx, base = ox + n * u + 40, oy + 18 * u + u
    gl, w1 = text('Jak', size, wx, base, -0.01)
    gs2, w2 = text('Sim', size, wx + w1 + 2, base, -0.01)
    uid = 'dm'
    word = ''.join(path(d, W) for _, d, _, _ in gl) + ''.join(path(d, L) for _, d, _, _ in gs2)
    # mask dither di 22% bawah huruf
    top = base - 0.66 * size
    band = base - 0.26 * size
    px = 5
    mk = f'<rect x="{wx-10}" y="{top-30}" width="{w1+w2+30}" height="{band - top + 30}" fill="#fff"/>'
    rows = int((base + 10 - band) / px) + 1
    for i in range(rows):
        t = 1 - (i + .5) / rows
        for c in range(int((w1 + w2 + 30) / px) + 1):
            if (BAYER[i % 4][c % 4] + .5) / 16 < t:
                mk += f'<rect x="{wx-10 + c*px}" y="{band + i*px}" width="{px}" height="{px}" fill="#fff"/>'
    body += f'<mask id="{uid}"><g shape-rendering="crispEdges">{mk}</g></mask><g mask="url(#{uid})">{word}</g>'
    Wd = int(wx + w1 + w2 + 40)
    return svg(Wd, oy + 19 * u + 40, body).replace('<svg ', '<svg shape-rendering="crispEdges" ', 1) if False else svg(Wd, oy + 19 * u + 40, body)


# ---------- 4. STAMP: blok lime dengan skyline, huruf knock-out ----------
def logo4():
    ox, oy, bw = 40, 40, 24
    tops = [100, 72, 88, 54, 78, 62]            # y puncak bar skyline (relatif oy)
    mw, mtop = 56, 92                           # plinth Monas: lebar, y puncak
    w = bw * len(tops) + mw
    base = oy + 292
    d = f'M{ox} {base} V{oy + tops[0]}'
    x = ox
    for i, t in enumerate(tops):
        if i: d += f' V{oy + t}'
        d += f' H{x + bw}'
        x += bw
    d += f' V{oy + mtop} H{ox + w} V{base} Z'
    body = path(d, L)
    # Monas gemuk-pendek: obelisk kokoh + cawan lebar + api besar
    cx = ox + w - mw / 2
    yb = oy + mtop
    sh = 40                                     # tinggi obelisk
    body += path(f'M{cx-13} {yb} L{cx-8} {yb-sh} H{cx+8} L{cx+13} {yb}Z', L)
    body += path(f'M{cx-14} {yb-sh} H{cx+14} L{cx+11} {yb-sh-9} H{cx-11}Z', L)
    fy = yb - sh - 9
    body += path(f'M{cx} {fy-26}C{cx-14} {fy-12} {cx-12} {fy-2} {cx} {fy}C{cx+12} {fy-2} {cx+14} {fy-12} {cx} {fy-26}Z', L)
    # huruf knock-out
    _, wj = text('JAK', 112, 0, 0, -0.02)
    _, ws = text('SIM', 112, 0, 0, -0.02)
    size = 112 * (w - 32) / max(wj, ws)
    cap = 0.66 * size
    s2, _ = text('SIM', size, ox + 16, base - 16, -0.02)
    s1, _ = text('JAK', size, ox + 16, base - 16 - cap - 10, -0.02)
    for ch, dd, _, _ in s1 + s2:
        body += path(dd, BG)
    return svg(ox * 2 + w, base + 40, body)


# ---------- 4H. STAMP versi header: satu baris, huruf lubang transparan ----------
def logo4h(uid='jb'):
    bw, n = 36, 6
    tops = [30, 14, 24, 6, 20, 10]      # puncak bar (relatif y=0 blok skyline)
    mw = 84
    w = bw * n + mw
    pad = 18
    mon_h = 52                          # ruang Monas di atas blok
    top_skyline = mon_h
    # teks satu baris, lebar pas
    _, tw = text('JAKSIM', 112, 0, 0, -0.02)
    size = 112 * (w - 2 * pad) / tw
    cap = 0.66 * size
    skyline_h = max(tops) + 6
    base = top_skyline + skyline_h + pad + cap + pad
    d = f'M0 {base:.2f} V{top_skyline + tops[0]}'
    x = 0
    for i, t in enumerate(tops):
        if i: d += f' V{top_skyline + t}'
        d += f' H{x + bw}'
        x += bw
    mtop = top_skyline + 20
    d += f' V{mtop} H{w} V{base:.2f} Z'
    cx, yb = w - mw / 2, mtop
    sh = 20
    mon = (f'M{cx-9} {yb} L{cx-5.5} {yb-sh} H{cx+5.5} L{cx+9} {yb}Z'
           f'M{cx-10} {yb-sh} H{cx+10} L{cx+8} {yb-sh-6} H{cx-8}Z')
    fy = yb - sh - 6
    flame = (f'M{cx} {fy-19}C{cx-9} {fy-9} {cx-7.5} {fy-2} {cx} {fy}C{cx+7.5} {fy-2} {cx+9} {fy-9} {cx} {fy-19}Z')
    t, _ = text('JAKSIM', size, pad, base - pad, -0.02)
    holes = ''.join(path(dd, '#000') for _, dd, _, _ in t)
    top_y = fy - 19
    H = base - top_y
    body = (f'<defs><mask id="{uid}"><rect x="-2" y="{top_y-2:.2f}" width="{w+4}" height="{H+4:.2f}" fill="#fff"/>{holes}</mask></defs>'
            f'<g mask="url(#{uid})" fill="{L}"><path d="{d}"/><path d="{mon}"/><path d="{flame}"/></g>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {top_y:.2f} {w} {H:.2f}" '
            f'aria-hidden="true">{body}</svg>'), w, H


if __name__ == '__main__':
    for i, f in [(2, logo2), (3, logo3), (4, logo4)]:
        names = {2: 'monas-i', 3: 'dither', 4: 'stamp'}
        save(f'jaksim-{i}-{names[i]}.svg', f())
    h, hw, hh = logo4h()
    save('jaksim-4-header.svg', h)
    print('ok', hw, round(hh, 1))
