import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * TransJakarta Real Fleet Livery, Logo, Route LED Matrix & Dwell Lighting System
 * 2-draw-call InstancedMesh overlay (front + articulated rear) using a 2048x1280
 * 5-livery CanvasTexture albedo + emissive atlas calibrated from real Jakarta photos:
 *   Row 0: Classic Royal Blue-White BRT (1 BLOK M - KOTA)
 *   Row 1: EV Bus Listrik Zhongtong/BYD (2 PULOGADUNG - MONAS)
 *   Row 2: Bus Pink Khusus Wanita (1 BLOK M - KOTA)
 *   Row 3: Metrotrans Orange-White (9 PINANG RANTI - PLUIT)
 *   Row 4: Classic Royal Blue-White West Corridor (3 KALIDERES - MONAS)
 */

const N_ROWS = 5;
const AW = 2048;
const ROW_H = 256;
const AH = ROW_H * N_ROWS;

export const TJ_FLEET_PALETTE = [
  new THREE.Color('#105BC4'), // Row 0: Classic Royal Blue BRT
  new THREE.Color('#1470E4'), // Row 1: EV Bus Listrik Electric Blue
  new THREE.Color('#DC4996'), // Row 2: Bus Pink Khusus Wanita
  new THREE.Color('#E85E32'), // Row 3: Metrotrans Coral Orange
  new THREE.Color('#0E52B4'), // Row 4: Classic Royal Blue West Corridor
];

const FLEET_SPECS = [
  {
    kind: 'classic',
    corridor: '1',
    dest: 'BLOK M - KOTA',
    code: 'TJ-0812',
    plate: 'B 7124 TJA',
    primary: '#0E58BC',
    accent: '#28A9E0',
    ledCol: '#FF9818',
    ledGlow: '#FF7400',
    sub: 'Connecting the Life of Jakarta',
  },
  {
    kind: 'ev',
    corridor: '2',
    dest: 'PULOGADUNG - MONAS',
    code: 'DMR-240144',
    plate: 'B 7097 TGX',
    primary: '#1168DB',
    accent: '#22C7E8',
    ledCol: '#FF5428',
    ledGlow: '#FF3608',
    sub: 'Connecting the Life of Jakarta',
  },
  {
    kind: 'pink',
    corridor: '1',
    dest: 'BLOK M - KOTA',
    code: 'TJ-477',
    plate: 'B 7477 TJA',
    primary: '#D94B9A',
    accent: '#F48CC2',
    ledCol: '#FF9818',
    ledGlow: '#FF7000',
    sub: 'SMART Mobility for Smart City',
  },
  {
    kind: 'metrotrans',
    corridor: '9',
    dest: 'PINANG RANTI - PLUIT',
    code: 'TJ-0749',
    plate: 'B 7706 TGC',
    primary: '#E65E32',
    accent: '#FF9A44',
    ledCol: '#FFB020',
    ledGlow: '#FF8400',
    sub: 'SMART Mobility for Smart City',
  },
  {
    kind: 'classic',
    corridor: '3',
    dest: 'KALIDERES - MONAS',
    code: 'MYS-21308',
    plate: 'B 7308 TJA',
    primary: '#0C4FA8',
    accent: '#1E9CE0',
    ledCol: '#FFA01C',
    ledGlow: '#FF7800',
    sub: 'Connecting the Life of Jakarta',
  },
];

/* Draw authentic circular TransJakarta swoosh emblem */
function drawTJEmblem(c, cx, cy, r, bg = '#0E58BC', fg = '#FFFFFF') {
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = bg;
  c.fill();
  /* Double dynamic S/Z highway swoosh inside circle */
  c.strokeStyle = fg;
  c.lineWidth = r * 0.24;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(cx - r * 0.56, cy - r * 0.28);
  c.quadraticCurveTo(cx - r * 0.12, cy - r * 0.58, cx + r * 0.24, cy - r * 0.18);
  c.lineTo(cx - r * 0.24, cy + r * 0.18);
  c.quadraticCurveTo(cx + r * 0.12, cy + r * 0.58, cx + r * 0.56, cy + r * 0.28);
  c.stroke();
  /* Tiny outer blue/white crisp ring */
  c.lineWidth = Math.max(1.5, r * 0.08);
  c.strokeStyle = fg;
  c.beginPath();
  c.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

/* Draw JakLingko badge */
function drawJakLingko(c, x, y, h) {
  c.save();
  c.fillStyle = '#0D62C8';
  c.beginPath();
  c.roundRect(x, y, h * 2.15, h, h * 0.18);
  c.fill();
  c.fillStyle = '#40C4FF';
  c.beginPath();
  c.arc(x + h * 1.72, y + h * 0.34, h * 0.22, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFFFFF';
  c.font = `700 ${Math.round(h * 0.42)}px "Helvetica Neue", Arial, sans-serif`;
  c.textBaseline = 'top';
  c.fillText('Jak', x + h * 0.14, y + h * 0.08);
  c.fillText('Lingko', x + h * 0.14, y + h * 0.48);
  c.restore();
}

/* Draw Indonesian yellow commercial plate (e.g. B 7124 TJA) */
function drawYellowPlate(c, x, y, w, h, text) {
  c.save();
  c.fillStyle = '#F7C91C';
  c.fillRect(x, y, w, h);
  c.strokeStyle = '#181A1E';
  c.lineWidth = Math.max(2, h * 0.06);
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = '#111216';
  c.font = `900 ${Math.round(h * 0.56)}px "Helvetica Neue", Arial, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x + w * 0.5, y + h * 0.44);
  c.font = `700 ${Math.round(h * 0.22)}px "Helvetica Neue", Arial, sans-serif`;
  c.fillText('12 · 28', x + w * 0.5, y + h * 0.82);
  c.restore();
}

/* Draw dot-matrix LED destination display onto BOTH albedo and emissive canvases */
function drawLedMatrix(ca, ce, x, y, w, h, corridor, dest, ledCol, ledGlow) {
  for (const ctx of [ca, ce]) {
    ctx.save();
    ctx.fillStyle = ctx === ca ? '#090B0E' : '#000000';
    ctx.fillRect(x, y, w, h);
    if (ctx === ca) {
      ctx.strokeStyle = '#1E242E';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    /* Corridor route box on left */
    const boxW = Math.round(h * 1.15);
    ctx.fillStyle = ctx === ce ? ledGlow : ledCol;
    ctx.font = `900 ${Math.round(h * 0.72)}px "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(corridor, x + boxW * 0.54, y + h * 0.54);
    /* Destination scrolling dot-matrix text */
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(h * 0.48)}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(dest, x + boxW + 10, y + h * 0.54, w - boxW - 18);
    /* Subtle LED scanline dot grid */
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let gy = y + 3; gy < y + h; gy += 5) ctx.fillRect(x, gy, w, 1.5);
    ctx.restore();
  }
}

function createBusAtlas() {
  const caCanvas = document.createElement('canvas');
  caCanvas.width = AW;
  caCanvas.height = AH;
  const ca = caCanvas.getContext('2d');

  const ceCanvas = document.createElement('canvas');
  ceCanvas.width = AW;
  ceCanvas.height = AH;
  const ce = ceCanvas.getContext('2d');
  ce.fillStyle = '#000000';
  ce.fillRect(0, 0, AW, AH);

  /* Layout per 2048x256 row:
     [0..1152]    Side wrap panel (u: 0.0000..0.5625) — top half = window brand strip, bottom half = body livery + logos
     [1152..1536] Front brow LED + logo + lower plate (u: 0.5625..0.7500)
     [1536..1920] Rear window LED + logo + lower plate (u: 0.7500..0.9375)
     [1920..2048] Doorway interior warm light strip (u: 0.9375..1.0000)
  */
  for (let r = 0; r < N_ROWS; r++) {
    const sp = FLEET_SPECS[r];
    const y0 = r * ROW_H;

    /* ==================== 1. SIDE PANEL [0..1152] ==================== */
    const sW = 1152;
    /* Upper window glass tint (top 116px) & crisp white/colored lower body (bottom 140px) */
    ca.fillStyle = '#0E141D';
    ca.fillRect(0, y0, sW, 116);
    ca.fillStyle = '#F6F7F9';
    ca.fillRect(0, y0 + 116, sW, 140);

    if (sp.kind === 'classic') {
      /* Royal blue lower skirt + sky-blue dynamic wave ribbon */
      ca.fillStyle = sp.primary;
      ca.fillRect(0, y0 + 206, sW, 50);
      ca.fillStyle = sp.accent;
      ca.beginPath();
      ca.moveTo(0, y0 + 196);
      ca.bezierCurveTo(320, y0 + 192, 640, y0 + 212, sW, y0 + 178);
      ca.lineTo(sW, y0 + 210);
      ca.lineTo(0, y0 + 210);
      ca.closePath();
      ca.fill();
      /* Diagonal blue-cyan speed chevrons on rear quarter */
      ca.save();
      ca.fillStyle = sp.primary;
      for (let k = 0; k < 3; k++) {
        const bx = 760 + k * 42;
        ca.beginPath();
        ca.moveTo(bx, y0 + 256);
        ca.lineTo(bx + 76, y0 + 116);
        ca.lineTo(bx + 102, y0 + 116);
        ca.lineTo(bx + 26, y0 + 256);
        ca.closePath();
        ca.fill();
      }
      ca.restore();
      /* Authentic TransJakarta logo + tagline on crisp white middle band */
      drawTJEmblem(ca, 215, y0 + 156, 30, sp.primary, '#FFFFFF');
      ca.fillStyle = sp.primary;
      ca.font = 'italic 900 44px "Helvetica Neue", Arial, sans-serif';
      ca.textAlign = 'left';
      ca.textBaseline = 'middle';
      ca.fillText('transjakarta', 256, y0 + 150);
      ca.fillStyle = '#394656';
      ca.font = '600 17px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.sub, 258, y0 + 182);
      /* JakLingko badge + Fleet code */
      drawJakLingko(ca, 588, y0 + 132, 44);
      ca.fillStyle = '#243040';
      ca.font = '800 18px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.code, 1020, y0 + 158);
      ca.fillStyle = '#FFFFFF';
      ca.font = '700 16px "Helvetica Neue", Arial, sans-serif';
      ca.fillText('1500-102  ·  BRT KORIDOR ' + sp.corridor, 260, y0 + 234);
    } else if (sp.kind === 'ev') {
      /* EV Bus Listrik — directly modeled from Wikimedia Zhongtong/BYD photo! */
      /* Large bold white BATTERY ICON + ELECTRIC BUS lettering on black upper window band */
      ca.save();
      ca.strokeStyle = '#FFFFFF';
      ca.lineWidth = 6;
      ca.strokeRect(110, y0 + 18, 92, 42);
      ca.fillStyle = '#FFFFFF';
      ca.fillRect(202, y0 + 28, 10, 22);
      /* Lightning bolt inside battery */
      ca.beginPath();
      ca.moveTo(160, y0 + 14);
      ca.lineTo(140, y0 + 42);
      ca.lineTo(156, y0 + 42);
      ca.lineTo(148, y0 + 66);
      ca.lineTo(174, y0 + 36);
      ca.lineTo(158, y0 + 36);
      ca.closePath();
      ca.fill();
      ca.font = '800 44px "Helvetica Neue", Arial, sans-serif';
      ca.textAlign = 'left';
      ca.textBaseline = 'middle';
      ca.fillText('ELECTRIC BUS', 230, y0 + 46);
      /* Diagonal bright cyan & electric blue chevrons across glass + body (right half) */
      const chevCols = ['#22C7E8', '#1470E4', '#40D8FF'];
      for (let k = 0; k < 3; k++) {
        const bx = 740 + k * 46;
        ca.fillStyle = chevCols[k];
        ca.beginPath();
        ca.moveTo(bx, y0 + 0);
        ca.lineTo(bx + 24, y0 + 0);
        ca.lineTo(bx + 112, y0 + 130);
        ca.lineTo(bx + 30, y0 + 256);
        ca.lineTo(bx + 4, y0 + 256);
        ca.lineTo(bx + 86, y0 + 130);
        ca.closePath();
        ca.fill();
      }
      ca.restore();
      /* Crisp white lower body with blue lower trim + TransJakarta logo */
      ca.fillStyle = sp.primary;
      ca.fillRect(0, y0 + 224, sW, 32);
      drawTJEmblem(ca, 198, y0 + 158, 32, sp.primary, '#FFFFFF');
      ca.fillStyle = sp.primary;
      ca.font = 'italic 900 44px "Helvetica Neue", Arial, sans-serif';
      ca.textAlign = 'left';
      ca.textBaseline = 'middle';
      ca.fillText('transjakarta', 240, y0 + 152);
      ca.fillStyle = '#2B3A4C';
      ca.font = '600 18px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.sub, 242, y0 + 188);
      drawJakLingko(ca, 580, y0 + 136, 44);
      ca.fillStyle = '#FFFFFF';
      ca.font = '800 16px "Helvetica Neue", Arial, sans-serif';
      ca.fillText('ZERO EMISSION  ·  ' + sp.code, 240, y0 + 241);
    } else if (sp.kind === 'pink') {
      /* Bus Pink Khusus Wanita — directly modeled from Wikimedia Bus Wanita photo! */
      /* Crisp white front half + vibrant magenta pink rear half */
      ca.fillStyle = sp.primary;
      ca.beginPath();
      ca.moveTo(640, y0 + 116);
      ca.lineTo(sW, y0 + 116);
      ca.lineTo(sW, y0 + 256);
      ca.lineTo(540, y0 + 256);
      ca.closePath();
      ca.fill();
      /* Triple magenta-pink & white diagonal V chevrons spanning window & body */
      for (let k = 0; k < 3; k++) {
        const bx = 460 + k * 34;
        ca.fillStyle = '#E55AA6';
        ca.beginPath();
        ca.moveTo(bx, y0 + 0);
        ca.lineTo(bx + 18, y0 + 0);
        ca.lineTo(bx + 118, y0 + 128);
        ca.lineTo(bx + 26, y0 + 256);
        ca.lineTo(bx + 8, y0 + 256);
        ca.lineTo(bx + 100, y0 + 128);
        ca.closePath();
        ca.fill();
      }
      /* "Bus Wanita / Women Bus" header in warm pink on dark window */
      ca.fillStyle = '#FF9ED2';
      ca.font = 'italic 800 38px Georgia, serif';
      ca.textAlign = 'left';
      ca.textBaseline = 'middle';
      ca.fillText('Bus Wanita', 110, y0 + 44);
      ca.fillStyle = '#FFFFFF';
      ca.font = 'italic 600 20px Georgia, serif';
      ca.fillText('Women Bus', 114, y0 + 78);
      /* Stylized colorful floral & hijab art accents on rear glass */
      const artCols = ['#FFD166', '#9B5DE5', '#00BBF9', '#F15BB5'];
      for (let i = 0; i < 4; i++) {
        ca.fillStyle = artCols[i];
        ca.beginPath();
        ca.arc(860 + i * 54, y0 + 62 + (i % 2) * 14, 22, 0, Math.PI * 2);
        ca.fill();
      }
      /* TransJakarta logo + TJ-477 box */
      drawTJEmblem(ca, 180, y0 + 162, 30, '#0E58BC', '#FFFFFF');
      ca.fillStyle = '#0E58BC';
      ca.font = 'italic 900 40px "Helvetica Neue", Arial, sans-serif';
      ca.fillText('transjakarta', 220, y0 + 156);
      ca.fillStyle = '#334050';
      ca.font = '600 16px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.sub, 222, y0 + 188);
      ca.strokeStyle = sp.primary;
      ca.lineWidth = 3;
      ca.strokeRect(438, y0 + 136, 98, 40);
      ca.fillStyle = sp.primary;
      ca.font = '900 22px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.code, 448, y0 + 158);
      ca.fillStyle = '#FFFFFF';
      ca.font = '800 18px "Helvetica Neue", Arial, sans-serif';
      ca.fillText('KHUSUS PENUMPANG WANITA · 1500-102', 660, y0 + 216);
    } else {
      /* Metrotrans Orange-White — directly modeled from Wikimedia Metrotrans photo! */
      ca.fillStyle = sp.primary;
      ca.fillRect(0, y0 + 212, sW, 44);
      /* Front & rear coral-orange triangular shoulders */
      ca.beginPath();
      ca.moveTo(0, y0 + 116);
      ca.lineTo(135, y0 + 116);
      ca.lineTo(65, y0 + 256);
      ca.lineTo(0, y0 + 256);
      ca.closePath();
      ca.fill();
      ca.beginPath();
      ca.moveTo(860, y0 + 116);
      ca.lineTo(sW, y0 + 116);
      ca.lineTo(sW, y0 + 256);
      ca.lineTo(790, y0 + 256);
      ca.closePath();
      ca.fill();
      /* Signature Metrotrans orange V-chevron graphics on black upper glass */
      for (let k = 0; k < 3; k++) {
        ca.strokeStyle = k === 1 ? '#FFB040' : '#E85E32';
        ca.lineWidth = 10;
        ca.beginPath();
        ca.moveTo(690 + k * 28, y0 + 6);
        ca.lineTo(760 + k * 28, y0 + 108);
        ca.lineTo(830 + k * 28, y0 + 6);
        ca.stroke();
      }
      /* Crisp blue metrotrans + TJ swoosh logo */
      drawTJEmblem(ca, 212, y0 + 162, 30, '#0E58BC', '#FFFFFF');
      ca.fillStyle = '#0E58BC';
      ca.font = 'italic 900 44px "Helvetica Neue", Arial, sans-serif';
      ca.textAlign = 'left';
      ca.textBaseline = 'middle';
      ca.fillText('metrotrans', 252, y0 + 156);
      ca.fillStyle = '#384654';
      ca.font = '600 17px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.sub, 254, y0 + 190);
      drawJakLingko(ca, 588, y0 + 136, 44);
      ca.fillStyle = '#FFFFFF';
      ca.font = '800 18px "Helvetica Neue", Arial, sans-serif';
      ca.fillText(sp.code + '  ·  1500-102', 882, y0 + 166);
    }

    /* Side glowing amber LED route indicator (top-center of side glass) */
    drawLedMatrix(ca, ce, 320, y0 + 76, 260, 32, sp.corridor, sp.dest, sp.ledCol, sp.ledGlow);

    /* ==================== 2. FRONT BROW & PLATE [1152..1536] ==================== */
    const fX = 1152, fW = 384;
    ca.fillStyle = '#0A0D12';
    ca.fillRect(fX, y0, fW, ROW_H);
    /* Top glowing dot-matrix LED destination screen (y: 12..82) */
    drawLedMatrix(ca, ce, fX + 18, y0 + 14, fW - 36, 68, sp.corridor, sp.dest, sp.ledCol, sp.ledGlow);
    /* Middle header strip: TJ emblem + Bus Listrik / transjakarta / Bus Wanita / metrotrans (y: 92..152) */
    drawTJEmblem(ca, fX + 46, y0 + 122, 24, sp.primary, '#FFFFFF');
    ca.fillStyle = '#FFFFFF';
    ca.font = '800 32px "Helvetica Neue", Arial, sans-serif';
    ca.textAlign = 'left';
    ca.textBaseline = 'middle';
    const browLabel = sp.kind === 'ev' ? 'Bus Listrik' : sp.kind === 'pink' ? 'Bus Wanita' : sp.kind === 'metrotrans' ? 'metrotrans' : 'transjakarta';
    ca.fillText(browLabel, fX + 82, y0 + 122);
    ca.fillStyle = '#9FB2C8';
    ca.font = '700 16px "Helvetica Neue", Arial, sans-serif';
    ca.textAlign = 'right';
    ca.fillText(sp.code, fX + fW - 20, y0 + 124);
    /* Lower yellow license plate region (y: 164..244) */
    ca.fillStyle = sp.primary;
    ca.fillRect(fX, y0 + 160, fW, 96);
    drawYellowPlate(ca, fX + 82, y0 + 174, 220, 68, sp.plate);

    /* ==================== 3. REAR PANEL & PLATE [1536..1920] ==================== */
    const rX = 1536, rW = 384;
    ca.fillStyle = '#0D1219';
    ca.fillRect(rX, y0, rW, 118);
    ca.fillStyle = '#F6F7F9';
    ca.fillRect(rX, y0 + 118, rW, 74);
    ca.fillStyle = sp.primary;
    ca.fillRect(rX, y0 + 192, rW, 64);
    /* Rear glowing LED corridor number + destination */
    drawLedMatrix(ca, ce, rX + 26, y0 + 18, rW - 52, 58, sp.corridor, sp.dest, sp.ledCol, sp.ledGlow);
    /* Rear TransJakarta logo on white band */
    drawTJEmblem(ca, rX + 68, y0 + 154, 22, sp.primary, '#FFFFFF');
    ca.fillStyle = sp.primary;
    ca.font = 'italic 900 32px "Helvetica Neue", Arial, sans-serif';
    ca.textAlign = 'left';
    ca.textBaseline = 'middle';
    ca.fillText(sp.kind === 'metrotrans' ? 'metrotrans' : 'transjakarta', rX + 98, y0 + 150);
    ca.fillStyle = '#334050';
    ca.font = '700 14px "Helvetica Neue", Arial, sans-serif';
    ca.fillText('Call Center 1500-102', rX + 100, y0 + 176);
    /* Rear yellow plate */
    drawYellowPlate(ca, rX + 96, y0 + 200, 192, 48, sp.plate);

    /* ==================== 4. DOORWAY WARM LIGHT STRIP [1920..2048] ==================== */
    const dX = 1920, dW = 128;
    const grd = ca.createLinearGradient(dX, y0, dX, y0 + ROW_H);
    grd.addColorStop(0, '#FFF4D2');
    grd.addColorStop(0.55, '#FFD980');
    grd.addColorStop(1, '#F5B82E');
    ca.fillStyle = grd;
    ca.fillRect(dX, y0, dW, ROW_H);
    ce.fillStyle = '#FFE4A0';
    ce.fillRect(dX, y0, dW, ROW_H);
  }

  const albedoTex = new THREE.CanvasTexture(caCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 8;
  albedoTex.needsUpdate = true;

  const emissiveTex = new THREE.CanvasTexture(ceCanvas);
  emissiveTex.colorSpace = THREE.SRGBColorSpace;
  emissiveTex.anisotropy = 4;
  emissiveTex.needsUpdate = true;

  return { albedoTex, emissiveTex };
}

/* Helper to build a UV-mapped quad with local v in [0,1] (mapped to row in shader) & doorMask in aDoor */
function makeDecalQuad(w, h, u0, u1, v0, v1, rx, ry, rz, tx, ty, tz, isDoor = 0) {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const lu = uv.getX(i), lv = uv.getY(i);
    uv.setXY(i, u0 + lu * (u1 - u0), v0 + lv * (v1 - v0));
  }
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(tx, ty, tz);
  const n = g.attributes.position.count;
  const dm = new Float32Array(n);
  dm.fill(isDoor);
  g.setAttribute('aDoor', new THREE.BufferAttribute(dm, 1));
  return g;
}

function buildBusDecalGeoFront() {
  const parts = [];
  /* Right side (+Z) & Left side (-Z) full opaque livery + branding wrap (Z=±1.315 -> 30..45 mm clear of hull/doors/mullions!) */
  parts.push(makeDecalQuad(8.84, 2.02, 0.002, 0.560, 0.01, 0.99, 0, 0, 0, -0.08, 1.84, 1.315, 0));
  parts.push(makeDecalQuad(8.84, 2.02, 0.002, 0.560, 0.01, 0.99, 0, Math.PI, 0, -0.08, 1.84, -1.315, 0));
  /* Top roof fleet branding strip (Y=3.675 -> 45 mm cleanly above HVAC louver top 3.630!) */
  parts.push(makeDecalQuad(4.10, 0.76, 0.060, 0.360, 0.12, 0.52, -Math.PI * 0.5, 0, 0, 0.10, 3.675, 0, 0));
  /* Front upper glowing LED destination brow & "Bus Listrik / transjakarta" header (+X=4.890 -> 45 mm clear of bezel 4.845!) */
  parts.push(makeDecalQuad(2.20, 0.56, 0.565, 0.747, 0.40, 0.99, 0, Math.PI * 0.5, 0, 4.890, 2.84, 0, 0));
  /* Front lower yellow commercial plate (+X=4.885 -> 45 mm clear of bumper chin 4.840!) */
  parts.push(makeDecalQuad(0.76, 0.24, 0.602, 0.710, 0.03, 0.34, 0, Math.PI * 0.5, 0, 4.885, 0.80, 0, 0));
  return mergeGeometries(parts);
}

function buildBusDecalGeoRear() {
  const parts = [];
  /* Right side (+Z) & Left side (-Z) full articulated rear opaque livery wrap (Z=±1.315 -> 30..45 mm clear!) */
  parts.push(makeDecalQuad(8.40, 2.02, 0.002, 0.560, 0.01, 0.99, 0, 0, 0, 0.08, 1.84, 1.315, 0));
  parts.push(makeDecalQuad(8.40, 2.02, 0.002, 0.560, 0.01, 0.99, 0, Math.PI, 0, 0.08, 1.84, -1.315, 0));
  /* Rear upper glowing LED route display + transjakarta wordmark (-X=-4.685 -> 45 mm clear of rear window -4.640 & hull -4.605!) */
  parts.push(makeDecalQuad(2.12, 1.14, 0.753, 0.935, 0.26, 0.98, 0, -Math.PI * 0.5, 0, -4.685, 2.34, 0, 0));
  /* Rear yellow plate (-X=-4.685 -> 45 mm clear of rear engine grille!) */
  parts.push(makeDecalQuad(0.68, 0.20, 0.796, 0.892, 0.02, 0.24, 0, -Math.PI * 0.5, 0, -4.685, 0.84, 0, 0));
  return mergeGeometries(parts);
}

function buildBusDoorGlowGeoFront() {
  const parts = [];
  /* Warm boarding doorway glow strips cleanly proud of side livery (Z=±1.355 -> 40 mm clear of livery ±1.315!) */
  for (const sd of [-1, 1]) {
    parts.push(makeDecalQuad(1.30, 1.70, 0.942, 0.996, 0.05, 0.95, 0, sd > 0 ? 0 : Math.PI, 0, 1.05, 1.68, sd * 1.355, 1));
    parts.push(makeDecalQuad(1.30, 1.70, 0.942, 0.996, 0.05, 0.95, 0, sd > 0 ? 0 : Math.PI, 0, -2.15, 1.68, sd * 1.355, 1));
  }
  return mergeGeometries(parts);
}

function buildBusDoorGlowGeoRear() {
  const parts = [];
  for (const sd of [-1, 1]) {
    parts.push(makeDecalQuad(1.30, 1.70, 0.942, 0.996, 0.05, 0.95, 0, sd > 0 ? 0 : Math.PI, 0, 0.65, 1.68, sd * 1.355, 1));
  }
  return mergeGeometries(parts);
}

export function createTransJakartaLiverySystem(ctx, maxBuses, slabClip) {
  const { patch, rep, scene } = ctx;
  const SLAB_CLIP = slabClip || ctx.SLAB_CLIP;
  const { albedoTex, emissiveTex } = createBusAtlas();

  /* 1) Strictly OPAQUE PBR livery wrap (zero transparent queue sorting bugs, zero depth z-fighting!) */
  const mat = patch(new THREE.MeshStandardMaterial({
    map: albedoTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 1.0,
    roughness: 0.24,
    metalness: 0.12,
    transparent: false,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
    clippingPlanes: SLAB_CLIP,
    clipShadows: false,
  }), 'tjLivery', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      attribute vec2 aLivery;
      varying vec2 vAtlasUv;
      varying float vBusY;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <uv_vertex>', `#include <uv_vertex>
      vBusY = position.y;
      float _row = clamp(floor(aLivery.x + 0.5), 0.0, ${N_ROWS - 1}.0);
      float _vIn = mix(0.008, 0.992, uv.y);
      vAtlasUv = vec2(uv.x, (1.0 - (_row + 1.0) / ${N_ROWS}.0) + _vIn / ${N_ROWS}.0);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>
      varying vec2 vAtlasUv;
      varying float vBusY;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <map_fragment>', `#ifdef USE_MAP
      vec4 sampledDiffuseColor = texture2D( map, vAtlasUv );
      diffuseColor *= sampledDiffuseColor;
      #endif
      float _tjWet = wetAt(vWPos.xz);
      float _tjSpray = (1.0 - smoothstep(0.35, 1.15, vBusY)) * _tjWet * 0.14;
      diffuseColor.rgb *= (1.0 - 0.13 * _tjWet - _tjSpray);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _tjRain = rainAt(vWPos.xz);
      roughnessFactor = mix(roughnessFactor, mix(0.13, 0.19, clamp(_tjRain, 0.0, 1.0)), _tjWet * 0.72);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
      vec4 emissiveColor = texture2D( emissiveMap, vAtlasUv );
      /* ONLY glowing dot-matrix LED destinations emit; modulated cleanly by uNight & storm overcast so LED signs pop in rain! */
      float _tjLed = max(smoothstep(0.05, 0.65, uNight), overcastAt(vWPos.xz) * 0.45);
      totalEmissiveRadiance = emissiveColor.rgb * mix(0.42, 3.10, _tjLed) + diffuseColor.rgb * (0.01 + 0.14 * uNight);
      #endif`);
  });

  /* 2) Separate depthWrite:false semi-transparent warm boarding glow (rendered ONLY for actively dwelling buses!) */
  const doorMat = patch(new THREE.MeshStandardMaterial({
    map: albedoTex,
    emissiveMap: emissiveTex,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 1.0,
    roughness: 0.4,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -6,
    clippingPlanes: SLAB_CLIP,
    clipShadows: false,
  }), 'tjDoorGlow', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      attribute vec2 aLivery;
      varying float vDwell;
      varying vec2 vAtlasUv;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <uv_vertex>', `#include <uv_vertex>
      vDwell = aLivery.y;
      float _row = clamp(floor(aLivery.x + 0.5), 0.0, ${N_ROWS - 1}.0);
      float _vIn = mix(0.008, 0.992, uv.y);
      vAtlasUv = vec2(uv.x, (1.0 - (_row + 1.0) / ${N_ROWS}.0) + _vIn / ${N_ROWS}.0);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>
      varying float vDwell;
      varying vec2 vAtlasUv;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <map_fragment>', `#ifdef USE_MAP
      if (vDwell < 0.03) discard;
      vec4 sampledDiffuseColor = texture2D( map, vAtlasUv );
      diffuseColor *= sampledDiffuseColor;
      diffuseColor.a *= vDwell * 0.72;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
      vec4 emissiveColor = texture2D( emissiveMap, vAtlasUv );
      totalEmissiveRadiance = emissiveColor.rgb * vDwell * (0.95 + 2.1 * uNight);
      #endif`);
  });

  const geoF = buildBusDecalGeoFront();
  const geoR = buildBusDecalGeoRear();
  const geoDF = buildBusDoorGlowGeoFront();
  const geoDR = buildBusDoorGlowGeoRear();
  const attrF = new THREE.InstancedBufferAttribute(new Float32Array(maxBuses * 2), 2);
  const attrR = new THREE.InstancedBufferAttribute(new Float32Array(maxBuses * 2), 2);
  const attrDF = new THREE.InstancedBufferAttribute(new Float32Array(maxBuses * 2), 2);
  const attrDR = new THREE.InstancedBufferAttribute(new Float32Array(maxBuses * 2), 2);
  attrF.setUsage(THREE.DynamicDrawUsage);
  attrR.setUsage(THREE.DynamicDrawUsage);
  attrDF.setUsage(THREE.DynamicDrawUsage);
  attrDR.setUsage(THREE.DynamicDrawUsage);
  geoF.setAttribute('aLivery', attrF);
  geoR.setAttribute('aLivery', attrR);
  geoDF.setAttribute('aLivery', attrDF);
  geoDR.setAttribute('aLivery', attrDR);

  const frontMesh = new THREE.InstancedMesh(geoF, mat, maxBuses);
  const rearMesh = new THREE.InstancedMesh(geoR, mat, maxBuses);
  const frontDoorMesh = new THREE.InstancedMesh(geoDF, doorMat, maxBuses);
  const rearDoorMesh = new THREE.InstancedMesh(geoDR, doorMat, maxBuses);
  for (const m of [frontMesh, rearMesh]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.dyn = true;
    scene.add(m);
  }
  for (const m of [frontDoorMesh, rearDoorMesh]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.dyn = true;
    m.renderOrder = 2;
    scene.add(m);
  }

  let _nDF = 0;
  let _nDR = 0;

  /* Geographically authentic TransJakarta fleet distribution by corridor/zone */
  function pickLiveryForPos(x, z, rng) {
    const r = rng();
    /* West corridors (Grogol / Tanjung Duren / Roxy / Tomang: x < -1400) -> Koridor 3 & Koridor 9 heavy */
    if (x < -1400) {
      if (r < 0.40) return 4; // Classic Blue Koridor 3 KALIDERES - MONAS
      if (r < 0.70) return 3; // Metrotrans Koridor 9 PINANG RANTI - PLUIT
      if (r < 0.88) return 1; // EV Bus Listrik
      return 0;               // Classic Blue Koridor 1
    }
    /* East corridors (Gambir / Juanda / Balai Kota / Istiqlal: x > -220) -> Koridor 2 EV + Classic heavy */
    if (x > -220) {
      if (r < 0.42) return 1; // EV Bus Listrik Koridor 2 PULOGADUNG - MONAS
      if (r < 0.74) return 0; // Classic Blue
      if (r < 0.88) return 3; // Metrotrans
      return 2;               // Bus Pink
    }
    /* Central Thamrin - Monas - Bundaran HI spine -> Koridor 1 Classic + EV Bus Listrik + Bus Pink! */
    if (r < 0.44) return 0; // Classic Royal Blue 1 BLOK M - KOTA
    if (r < 0.72) return 1; // EV Bus Listrik
    if (r < 0.86) return 2; // Bus Pink Khusus Wanita
    if (r < 0.94) return 3; // Metrotrans
    return 4;               // Classic Blue Koridor 3
  }

  function updateBusFront(idx, mat4, rowIdx, dwellGlow) {
    if (idx < 0 || idx >= maxBuses) return;
    frontMesh.setMatrixAt(idx, mat4);
    attrF.array[idx * 2] = rowIdx;
    attrF.array[idx * 2 + 1] = dwellGlow;
    if (dwellGlow > 0.03 && _nDF < maxBuses) {
      frontDoorMesh.setMatrixAt(_nDF, mat4);
      attrDF.array[_nDF * 2] = rowIdx;
      attrDF.array[_nDF * 2 + 1] = dwellGlow;
      _nDF++;
    }
  }

  function updateBusRear(idx, mat4, rowIdx, dwellGlow) {
    if (idx < 0 || idx >= maxBuses) return;
    rearMesh.setMatrixAt(idx, mat4);
    attrR.array[idx * 2] = rowIdx;
    attrR.array[idx * 2 + 1] = dwellGlow;
    if (dwellGlow > 0.03 && _nDR < maxBuses) {
      rearDoorMesh.setMatrixAt(_nDR, mat4);
      attrDR.array[_nDR * 2] = rowIdx;
      attrDR.array[_nDR * 2 + 1] = dwellGlow;
      _nDR++;
    }
  }

  function _upload(attr, count) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, count * attr.itemSize);
    attr.needsUpdate = true;
  }

  function finalize(nF, nR, show) {
    const cf = show ? Math.min(nF, maxBuses) : 0;
    const cr = show ? Math.min(nR, maxBuses) : 0;
    const cdf = show ? Math.min(_nDF, maxBuses) : 0;
    const cdr = show ? Math.min(_nDR, maxBuses) : 0;
    _nDF = 0;
    _nDR = 0;

    frontMesh.count = cf;
    rearMesh.count = cr;
    frontMesh.visible = cf > 0;
    rearMesh.visible = cr > 0;
    if (cf > 0) {
      _upload(frontMesh.instanceMatrix, cf);
      _upload(attrF, cf);
    }
    if (cr > 0) {
      _upload(rearMesh.instanceMatrix, cr);
      _upload(attrR, cr);
    }

    frontDoorMesh.count = cdf;
    rearDoorMesh.count = cdr;
    frontDoorMesh.visible = cdf > 0;
    rearDoorMesh.visible = cdr > 0;
    if (cdf > 0) {
      _upload(frontDoorMesh.instanceMatrix, cdf);
      _upload(attrDF, cdf);
    }
    if (cdr > 0) {
      _upload(rearDoorMesh.instanceMatrix, cdr);
      _upload(attrDR, cdr);
    }
  }

  return { frontMesh, rearMesh, frontDoorMesh, rearDoorMesh, pickLiveryForPos, updateBusFront, updateBusRear, finalize };
}
