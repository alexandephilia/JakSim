const neutral = {
  shDensity: .46, cavCvx: .028, cavCcv: .075,
  agxLo: 1.2, agxHi: 1.25, sCurve: .24,
  chromaLo: 1.1, chromaHi: 1.24,
  kneeDay: 5, kneeWarm: 4.2,
  shTint: [.94, .975, 1.045], hiTint: [1.015, 1.005, .986],
  sToneH: .022, sToneS: .017,
};

const presets = {
  1: neutral,
  2: { ...neutral, shDensity: .53, cavCvx: .018, cavCcv: .092,
    agxLo: 1.23, agxHi: 1.28, sCurve: .28, kneeDay: 4.5 },
  3: { ...neutral, shDensity: .48, cavCvx: .014, cavCcv: .100,
    agxLo: 1.24, agxHi: 1.275, sCurve: .26, kneeDay: 4.1,
    chromaLo: 1.08, chromaHi: 1.19 },
};

export function resolvePbrStyle(id) {
  const key = Object.hasOwn(presets, id) ? Number(id) : 3;
  const p = presets[key];
  return { ...p, id: key, shTint: [...p.shTint], hiTint: [...p.hiTint] };
}
