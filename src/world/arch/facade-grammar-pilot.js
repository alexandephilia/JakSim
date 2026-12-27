// Enabled by default for unified miniature facade & roof grammar; opt out via ?facadeGrammar=0.
export function isFacadeGrammarPilot(search = '') {
  return new URLSearchParams(search).get('facadeGrammar') !== '0';
}

export const FACADE_GRAMMAR_PILOT = isFacadeGrammarPilot(
  typeof window === 'undefined' ? '' : window.location.search,
);

export const FACADE_GRAMMAR_GLSL = FACADE_GRAMMAR_PILOT ? `
#define JAKSIM_FACADE_GRAMMAR

// Recesses/material joints affect ambient bounce, not daylight pigment or window emission.
// Dual-band grounded wall-to-ground contact shadow (crisp base groove + soft plinth falloff) readable from 20m miniature to 2m macro views.
float fgShellContact(float h, float grounded, float reveal, float frame, float roofAO, float ppm) {
  float _hy = max(h, 0.0);
  float _vis = smoothstep(0.22, 1.15, ppm);
  float plinthCrevice = grounded * (1.0 - smoothstep(0.02, 0.45, _hy)) * _vis;
  float plinthSoft = grounded * (1.0 - smoothstep(0.12, 1.75, _hy)) * _vis;
  return clamp(1.0 - 0.28 * plinthCrevice - 0.16 * plinthSoft - 0.26 * max(reveal, frame * 0.44) - 0.16 * (1.0 - roofAO), 0.50, 1.0);
}

float fgMineralWear(float runoff, float grime, float splash, float wall, float detail) {
  return 1.0 - wall * detail * (0.14 * runoff + 0.07 * grime + 0.10 * splash);
}

// Kind and exposed substrate come from the exact roof sample that resolved colour.
// Coated corrugation is not bare zinc; dirt/oxide and repaired patches aren't metal either.
vec2 fgRoofFinish(vec2 roof, float authoredR, float wet) {
  float k = roof.x;
  float baseR = clamp(authoredR, 0.42, 0.94);
  float wetR = 0.50;
  if (k < 1.5) { baseR = clamp(authoredR + 0.16, 0.68, 0.96); wetR = 0.56; } // concrete deck
  else if (k < 2.5) { baseR = clamp(authoredR, 0.38, 0.91); wetR = 0.36; }     // roof tile
  else if (k < 3.5) { baseR = clamp(authoredR, 0.36, 0.62); wetR = 0.30; }     // painted standing seam
  else if (k < 4.5) { baseR = clamp(authoredR, 0.38, 0.86); wetR = 0.33; }     // exposed galvanized sheet
  else if (k < 5.5) { baseR = clamp(authoredR + 0.10, 0.62, 0.88); wetR = 0.48; } // granular coating
  else if (k < 6.5) { baseR = clamp(authoredR, 0.45, 0.68); wetR = 0.37; }     // fabric membrane
  return vec2(mix(baseR, min(baseR, wetR), 0.54 * wet), roof.y * 0.94);
}
` : '';
