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
  3: { ...neutral, shDensity: .44, cavCvx: .014, cavCcv: .095,
    agxLo: 1.24, agxHi: 1.28, sCurve: .27, kneeDay: 4.55,
    chromaLo: 1.09, chromaHi: 1.22,
    shTint: [.936, .968, 1.048], hiTint: [1.055, 1.010, .926], sToneH: .048, sToneS: .034 },
};

export function resolvePbrStyle(id) {
  const key = Object.hasOwn(presets, id) ? Number(id) : 3;
  const p = presets[key];
  return { ...p, id: key, shTint: [...p.shTint], hiTint: [...p.hiTint] };
}
