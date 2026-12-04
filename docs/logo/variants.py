#!/usr/bin/env python3
"""Batch 2: 4 varian 2D baru. Run: /tmp/fv/bin/python docs/logo/variants.py"""
import os
from fontTools.pens.boundsPen import BoundsPen
from build import *   # glyph, text, path, svg, save, BG, W, L, gs, cmap, UPM, BAYER


def gb(ch, size):
    bp = BoundsPen(gs)
    gs[cmap[ord(ch)]].draw(bp)
    s = size / UPM
    x0, y0, x1, y1 = bp.bounds
    return x0 * s, y0 * s, x1 * s, y1 * s    # relatif origin, y ke atas


def word_with_flame(size, x, base, track, parts=('Jak', 'S', 'i', 'm'), flame_fill=L):
    """JakSim dengan i Monas-flame: 'i' diganti dotlessi + api. return per-part glyph lists + flame path"""
    out = []
    cx = x
    flame = ''
    for p in parts:
        if p == 'i':
            name = 'dotlessi'
            d, adv = glyph(name, size, cx, base)
            bx0, by0, bx1, by1 = gb('i', size)
            ib = BoundsPen(gs); gs['dotlessi'].draw(ib)
            s = size / UPM
            stem_cx = cx + (ib.bounds[0] + ib.bounds[2]) / 2 * s
            w = (ib.bounds[2] - ib.bounds[0]) * s
            ytop = base - by1                       # puncak tittle
            fh = w * 2.0
            fy = ytop + w * 0.9
            flame = (f'M{stem_cx:.2f} {fy-fh:.2f}C{stem_cx-w*.78:.2f} {fy-fh*.5:.2f} {stem_cx-w*.62:.2f} {fy-fh*.1:.2f} {stem_cx:.2f} {fy:.2f}'
                     f'C{stem_cx+w*.62:.2f} {fy-fh*.1:.2f} {stem_cx+w*.78:.2f} {fy-fh*.5:.2f} {stem_cx:.2f} {fy-fh:.2f}Z')
            out.append(('i', d, cx, adv))
            cx += adv + track * size
        else:
            gl, wd = text(p, size, cx, base, track)
            out.append((p, ''.join(g[1] for g in gl), cx, wd))
            cx += wd + track * size * (1 if p else 0) + track * size
    return out, flame, cx - x


# ---------- A. TRACK: reticle HUD ngunci api Monas di huruf i ----------
def varA():
    import re
    size, base, ox = 150, 200, 74
    parts, flame, wd = word_with_flame(size, ox, base, -0.012)
    body = ''.join(path(d, W) for _, d, _, _ in parts) + path(flame, L)
    nums = [float(v) for v in re.findall(r'-?\d+\.?\d*', flame)]
    fcx, ftop, fbot = nums[0], nums[1], nums[-1]
    # bingkai pelacak utama: simetris mengelilingi kata
    pad = 36
    X0, X1 = ox - pad, ox + wd + pad
    Y0, Y1 = ftop - pad, base + pad
    ln, t = 28, 5
    for (x, y, sx, sy) in [(X0, Y0, 1, 1), (X1, Y0, -1, 1), (X0, Y1, 1, -1), (X1, Y1, -1, -1)]:
        body += (f'<path d="M{x + sx*ln} {y}H{x}V{y + sy*ln}" fill="none" stroke="{W}" stroke-opacity=".55" '
                 f'stroke-width="{t}" stroke-linecap="square" stroke-linejoin="miter"/>')
    # kotak kunci lime di api: sudut-sudut, pusat tepat di api
    hw, hh = 26, (fbot - ftop) / 2 + 14
    cy = (ftop + fbot) / 2
    l = 11
    bx0, bx1, by0, by1 = fcx - hw, fcx + hw, cy - hh, cy + hh
    body += (f'<path d="M{bx0} {by0 + l}V{by0}H{bx0 + l} M{bx1 - l} {by0}H{bx1}V{by0 + l} '
             f'M{bx1} {by1 - l}V{by1}H{bx1 - l} M{bx0 + l} {by1}H{bx0}V{by1 - l}" fill="none" stroke="{L}" stroke-width="3.5" stroke-linecap="square"/>')
    return svg(int(X1 + 70), int(Y1 + 70), body)


# ---------- B. HORIZON: kata berdiri di garis air, pantulannya larut dither ----------
def varB():
    size, base, ox = 160, 170, 60
    gl, w1 = text('Jak', size, ox, base, -0.012)
    gs2, w2 = text('Sim', size, ox + w1 - 0.012 * size + 4, base, -0.012)
    wd = w1 + w2
    top = ''.join(path(d, W) for _, d, _, _ in gl) + ''.join(path(d, L) for _, d, _, _ in gs2)
    cap = 0.66 * size
    # pantulan: flip terhadap baseline, dimask dither Bayer
    px, rows = 5, 15
    mk = ''
    for r in range(rows):
        t = 1 - r / rows
        for c in range(int((wd + 40) / px) + 1):
            if (BAYER[r % 4][c % 4] + .5) / 16 < t * .85:
                mk += f'<rect x="{ox - 20 + c*px}" y="{base + 14 + r*px}" width="{px}" height="{px}" fill="#fff"/>'
    refl = f'<g transform="translate(0 {2*base + 14}) scale(1 -1)" opacity=".9">{top}</g>'
    body = (f'{top}'
            f'<rect x="{ox - 24}" y="{base + 4}" width="{wd + 48}" height="4" fill="{L}"/>'
            f'<mask id="rf"><g shape-rendering="crispEdges">{mk}</g></mask>'
            f'<g mask="url(#rf)">{refl}</g>')
    return svg(int(ox + wd + 60), int(base + 14 + rows * px + 40), body)


# ---------- C. SCRIM: Monas + pepohonan di BELAKANG teks, halo scrim memisahkan huruf ----------
def varC():
    size, base, ox = 210, 300, 80
    cap = 0.66 * size
    parts, flame_i, wd = word_with_flame(size, ox, base, -0.018)
    cx = [p for p in parts if p[0] == 'S'][0][2]       # celah k|S
    u = size / 100
    M, D = '#738b25', '#3b4814'                        # shade lime 55% / 28%
    yb, yc = base, base - 16 * u
    yt = base - cap - 60 * u
    # profil kanan (dx dalam u): pelataran bertingkat, batang, cawan lebar (pelataran puncak)
    R = [(0, yb), (38, yb), (38, yb - 4), (32, yb - 4), (32, yb - 8), (24, yb - 8), (24, yb - 12), (11, yb - 12),
         (5.2, yt + 12 * u / u), (5.2, yt + 6), (15, yt + 6), (15, yt - 1.5 * u), (13, yt - 1.5 * u), (13, yt - 6), (0, yt - 6)]
    def prof(sign):
        pts = []
        for dx, y in R:
            yy = y
            if isinstance(y, float) or isinstance(y, int):
                pass
            pts.append((cx + sign * dx * u, yy))
        return pts
    # y pada R sudah dalam px kecuali yang ditulis relatif; normalkan eksplisit di bawah
    yc12 = yb - 12 * u
    R = [(0, yb), (38, yb), (38, yb - 4 * u), (32, yb - 4 * u), (32, yb - 8 * u), (24, yb - 8 * u), (24, yc12), (11, yc12),
         (5.2, yt + 10 * u), (5.2, yt + 4 * u), (15, yt + 4 * u), (15, yt - 2 * u), (13, yt - 2 * u), (13, yt - 7 * u), (0, yt - 7 * u)]
    pr = 'M' + ' L'.join(f'{cx + dx:.1f} {y:.1f}' if False else f'{cx + dx*u:.1f} {y:.1f}' for dx, y in R) + 'Z'
    pl = 'M' + ' L'.join(f'{cx - dx*u:.1f} {y:.1f}' for dx, y in R) + 'Z'
    mon = path(pl, L) + path(pr, M)
    # pagar cawan: celah vertikal kecil (BG) di pinggir cawan
    for k in range(-5, 6):
        gx = cx + k * 2.6 * u
        mon += f'<rect x="{gx - .55*u:.1f}" y="{yt - 7*u:.1f}" width="{1.1*u:.1f}" height="{4.2*u:.1f}" fill="{BG}"/>'
    # pintu melengkung di pelataran bawah
    mon += f'<path d="M{cx - 7*u:.1f} {yb - 4*u:.1f}V{yb - 8*u:.1f}A{7*u:.1f} {7*u:.1f} 0 0 1 {cx + 7*u:.1f} {yb - 8*u:.1f}V{yb - 4*u:.1f}Z" fill="{BG}"/>'
    fy, fh = yt - 7 * u, 26 * u
    flame = (f'M{cx:.1f} {fy-fh:.1f}C{cx-13*u:.1f} {fy-fh*.5:.1f} {cx-10.5*u:.1f} {fy-fh*.08:.1f} {cx:.1f} {fy:.1f}'
             f'C{cx+10.5*u:.1f} {fy-fh*.08:.1f} {cx+13*u:.1f} {fy-fh*.5:.1f} {cx:.1f} {fy-fh:.1f}Z')
    core = (f'M{cx:.1f} {fy-fh*.62:.1f}C{cx-5*u:.1f} {fy-fh*.34:.1f} {cx-4*u:.1f} {fy-fh*.08:.1f} {cx:.1f} {fy-fh*.04:.1f}'
            f'C{cx+4*u:.1f} {fy-fh*.08:.1f} {cx+5*u:.1f} {fy-fh*.34:.1f} {cx:.1f} {fy-fh*.62:.1f}Z')
    import math
    rays = ''
    fcy = fy - fh * .5
    for ang in (-62, -31, 0, 31, 62):
        a_ = math.radians(ang - 90)
        r0, r1 = fh * .78, fh * .98
        rays += (f'<path d="M{cx + math.cos(a_)*r0:.1f} {fcy + math.sin(a_)*r0:.1f}L{cx + math.cos(a_)*r1:.1f} {fcy + math.sin(a_)*r1:.1f}" '
                 f'stroke="{L}" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>')
    monas_svg = mon + path(flame, L) + path(core, W) + rays

    def frond(px, py, ang, L_, w, col):
        a_ = math.radians(ang)
        dx, dy = math.cos(a_), math.sin(a_)
        tipx, tipy = px + L_ * dx, py + L_ * dy + L_ * .30 * abs(dx)       # ujung melengkung turun
        mx, my = px + .5 * L_ * dx, py + .5 * L_ * dy - L_ * .16
        nx, ny = -dy, dx
        return (f'<path d="M{px:.1f} {py:.1f}Q{mx + nx*w:.1f} {my + ny*w:.1f} {tipx:.1f} {tipy:.1f}'
                f'Q{mx - nx*w*.55:.1f} {my - ny*w*.55:.1f} {px:.1f} {py:.1f}Z" fill="{col}"/>')

    def palm(tx, crown_y, sc, col, lean):
        L_ = 30 * u * sc
        cxp = tx + lean * u * sc
        tw = 2.4 * u * sc
        trunk = (f'<path d="M{tx - tw:.1f} {base} Q{tx + lean*.1*u*sc:.1f} {(base + crown_y)/2:.1f} {cxp - tw*.55:.1f} {crown_y:.1f}'
                 f'L{cxp + tw*.55:.1f} {crown_y:.1f}Q{tx + lean*.1*u*sc + 2*tw:.1f} {(base + crown_y)/2:.1f} {tx + tw:.1f} {base}Z" fill="{col}"/>')
        g = trunk
        for ang in (-168, -140, -112, -68, -40, -12):
            g += frond(cxp, crown_y, ang, L_ * (1.0 if abs(ang + 90) > 40 else .85), 7 * u * sc, col)
        g += f'<circle cx="{cxp:.1f}" cy="{crown_y:.1f}" r="{2.6*u*sc:.1f}" fill="{col}"/>'
        return g
    trees = (palm(cx - 106 * u, base - cap - 2 * u, .82, D, -4) + palm(cx + 106 * u, base - cap - 2 * u, .82, D, 4) +
             palm(cx - 54 * u, base - cap - 30 * u, 1.0, M, -6) + palm(cx + 54 * u, base - cap - 30 * u, 1.0, M, 6))
    words = ''.join(path(d, W) for _, d, _, _ in parts)
    halo = ''.join(path(d, BG, f'stroke="{BG}" stroke-width="8" stroke-linejoin="round"') for _, d, _, _ in parts)
    top = fy - fh - 44
    wtot = int(ox + wd + 80)
    body = (f'<defs><filter id="sc" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="10"/></filter></defs>'
            f'{trees}{monas_svg}'
            f'<g filter="url(#sc)" opacity=".7">{halo}</g>'          # scrim: halo gelap di sekeliling huruf
            f'{words}{path(flame_i, L)}')
    vb_h = base + 50 - top
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {top:.0f} {wtot} {vb_h:.0f}" width="{wtot}" height="{vb_h:.0f}">'
            f'<rect x="0" y="{top:.0f}" width="{wtot}" height="{vb_h:.0f}" fill="{BG}"/>{body}</svg>')


# ---------- D. PLAN / BUILT: Jak = gambar rencana (garis), Sim = bangunan jadi ----------
def varD():
    size, base, ox = 160, 190, 60
    gl, w1 = text('Jak', size, ox, base, -0.012)
    sx = ox + w1 - 0.012 * size + 14
    parts, flame, wd = word_with_flame(size, sx, base, -0.012, parts=('S', 'i', 'm'))
    body = ''
    for _, d, _, _ in gl:
        body += f'<path d="{d}" fill="none" stroke="{W}" stroke-width="3.2" stroke-linejoin="round"/>'
    for p, d, x, adv in parts:
        body += path(d, L)
    body += path(flame, L)
    # garis dimensi arsitektural di bawah "Jak"
    y = base + 28
    x0, x1 = ox, ox + w1
    body += (f'<path d="M{x0} {y}H{x1} M{x0} {y - 9}V{y + 9} M{x1} {y - 9}V{y + 9}" stroke="{W}" stroke-opacity=".55" '
             f'stroke-width="2.4" fill="none"/>')
    # tanda silang titik acuan
    cxm, cym = x1 + 7, y
    body += f'<path d="M{sx} {y}H{sx + wd}" stroke="{L}" stroke-width="2.4"/>'
    return svg(int(sx + wd + 60), int(base + 70), body)


if __name__ == '__main__':
    for n, f in [('C-scrim', varC)]:
        save(f'v2-{n}.svg', f())
    print('ok')
