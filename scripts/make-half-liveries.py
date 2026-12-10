#!/usr/bin/env python3
"""Half-resolution vehicle livery atlases for memory-lean phones (iPhone).

Each output pixel is the 2x2 average of the source, computed in linear light for sRGB albedo and on raw values for
the emissive mask. That is the mip level 1 the GPU builds from the full atlas, so wherever a vehicle is already drawn
from mip 1 or smaller (every normal zoom on a phone) the half atlas renders the same; only the closest zoom loses the
top level. Run after editing any source atlas:

    python3 scripts/make-half-liveries.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

LOGOS = Path(__file__).resolve().parent.parent / 'public' / 'logos'
# name -> whether RGB is sRGB-encoded colour (three.js SRGBColorSpace) or raw data
ATLASES = {'fleet-livery-atlas': True, 'tj-bus-albedo': True, 'tj-bus-emissive': False}


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(c):
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0, None), 1 / 2.4) - 0.055)


def half(src: Path, dst: Path, srgb: bool):
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    assert w % 2 == 0 and h % 2 == 0, f'{src.name}: odd size {w}x{h}'
    a = np.asarray(im, dtype=np.float64) / 255.0
    rgb, alpha = a[..., :3], a[..., 3:]
    if srgb:
        rgb = srgb_to_lin(rgb)
    box = lambda x: x.reshape(h // 2, 2, w // 2, 2, x.shape[-1]).mean(axis=(1, 3))
    rgb, alpha = box(rgb), box(alpha)
    if srgb:
        rgb = lin_to_srgb(rgb)
    out = np.concatenate([rgb, alpha], axis=-1)
    Image.fromarray(np.clip(np.round(out * 255.0), 0, 255).astype(np.uint8), 'RGBA').save(dst, optimize=True)
    print(f'{src.name} {w}x{h} -> {dst.name} {w // 2}x{h // 2}')


if __name__ == '__main__':
    for name, srgb in ATLASES.items():
        half(LOGOS / f'{name}.png', LOGOS / f'{name}-half.png', srgb)
