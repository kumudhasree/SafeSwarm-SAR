import type { GpsMeta } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  return [c, ctx];
}

function noiseOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}

function drawRooftop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.3);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h * 0.3);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.35, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(2, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.18);
  ctx.lineTo(x, y + s * 0.1);
  ctx.moveTo(x, y - s * 0.1);
  ctx.lineTo(x - s * 0.14, y);
  ctx.moveTo(x, y - s * 0.1);
  ctx.lineTo(x + s * 0.14, y);
  ctx.moveTo(x, y + s * 0.1);
  ctx.lineTo(x - s * 0.1, y + s * 0.32);
  ctx.moveTo(x, y + s * 0.1);
  ctx.lineTo(x + s * 0.1, y + s * 0.32);
  ctx.stroke();
}

function drawWaves(ctx: CanvasRenderingContext2D, y: number, w: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const wy = y + row * 26 + Math.sin((x / 40) + row) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
}

function drawTrees(ctx: CanvasRenderingContext2D, positions: Array<[number, number, number]>) {
  for (const [x, y, s] of positions) {
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx: CanvasRenderingContext2D, w: number, y: number, h: number) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1e3a5f');
  g.addColorStop(1, '#0c2a45');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const wy = y + 12 + row * (h / 7) + Math.sin((x / 30) + row * 2) * 6;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
}

export function renderFloodScene(): string {
  const [canvas, ctx] = makeCanvas(1024, 640);
  // sky / distant floodplain
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#334155');
  sky.addColorStop(0.4, '#475569');
  sky.addColorStop(1, '#1e293b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 640);

  // floodwater base
  const water = ctx.createLinearGradient(0, 260, 0, 640);
  water.addColorStop(0, '#0e4a5f');
  water.addColorStop(1, '#062c3d');
  ctx.fillStyle = water;
  ctx.fillRect(0, 260, 1024, 380);
  drawWaves(ctx, 300, 1024, 'rgba(148,233,255,0.35)');

  // flooded street receding to bridge
  ctx.fillStyle = '#3f4a58';
  ctx.beginPath();
  ctx.moveTo(180, 640);
  ctx.lineTo(400, 380);
  ctx.lineTo(520, 380);
  ctx.lineTo(700, 640);
  ctx.closePath();
  ctx.fill();
  // submerged road markings
  ctx.strokeStyle = 'rgba(226,232,240,0.4)';
  ctx.setLineDash([18, 22]);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(440, 640);
  ctx.lineTo(458, 384);
  ctx.stroke();
  ctx.setLineDash([]);

  // damaged bridge (collapsed span)
  ctx.fillStyle = '#57534e';
  ctx.fillRect(390, 340, 150, 18);
  ctx.fillRect(610, 330, 140, 22);
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(540, 352);
  ctx.lineTo(560, 300);
  ctx.lineTo(610, 334);
  ctx.stroke(); // collapsed girder
  ctx.fillStyle = '#44403c';
  ctx.fillRect(400, 358, 14, 60);
  ctx.fillRect(526, 358, 14, 60);
  ctx.fillRect(700, 352, 14, 66);

  // half-submerged house
  drawRooftop(ctx, 90, 470, 190, 90, '#7f6a58');
  ctx.fillStyle = '#0e4a5f';
  ctx.fillRect(90, 530, 190, 40); // waterline over lower wall
  // another rooftop with stranded people
  drawRooftop(ctx, 720, 430, 220, 110, '#8a6f5c');
  ctx.fillStyle = '#0e4a5f';
  ctx.fillRect(720, 512, 220, 48);

  drawPerson(ctx, 780, 425, 46);
  drawPerson(ctx, 812, 420, 40);
  drawPerson(ctx, 845, 424, 44);

  // debris
  ctx.fillStyle = '#57534e';
  ctx.fillRect(300, 560, 60, 10);
  ctx.fillRect(560, 590, 80, 12);
  ctx.save();
  ctx.translate(620, 570);
  ctx.rotate(0.4);
  ctx.fillRect(0, 0, 70, 10);
  ctx.restore();

  drawTrees(ctx, [[60, 340, 22], [980, 360, 26], [60, 300, 14]]);

  noiseOverlay(ctx, 1024, 640, 900);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export function renderCycloneScene(): string {
  const [canvas, ctx] = makeCanvas(1024, 640);
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#1e293b');
  sky.addColorStop(0.5, '#3d4a5c');
  sky.addColorStop(1, '#16222f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 640);

  // sea
  drawSea(ctx, 1024, 200, 440);

  // coastal embankment running diagonally
  ctx.fillStyle = '#57534e';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(1024, 330);
  ctx.lineTo(1024, 372);
  ctx.lineTo(0, 522);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#44403c';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(1024, 330);
  ctx.lineTo(1024, 344);
  ctx.lineTo(0, 488);
  ctx.closePath();
  ctx.fill();

  // breached section of the embankment (water pouring through)
  ctx.fillStyle = '#0c2a45';
  ctx.fillRect(600, 360, 130, 160);
  ctx.fillStyle = 'rgba(148,233,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(610, 380);
  ctx.quadraticCurveTo(660, 470, 730, 560);
  ctx.lineTo(620, 560);
  ctx.quadraticCurveTo(590, 470, 610, 380);
  ctx.fill();

  // blocked highway with stranded truck
  ctx.fillStyle = '#3f4a58';
  ctx.fillRect(0, 540, 1024, 100);
  ctx.strokeStyle = 'rgba(226,232,240,0.5)';
  ctx.setLineDash([24, 26]);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 592);
  ctx.lineTo(1024, 592);
  ctx.stroke();
  ctx.setLineDash([]);

  // road debris pile (road block)
  ctx.fillStyle = '#57534e';
  ctx.beginPath();
  ctx.moveTo(480, 640);
  ctx.lineTo(560, 560);
  ctx.lineTo(680, 560);
  ctx.lineTo(760, 640);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#78716c';
  ctx.fillRect(540, 575, 60, 24);
  ctx.fillRect(620, 585, 50, 20);

  // damaged structures behind embankment
  drawRooftop(ctx, 120, 380, 130, 70, '#6d5d4e');
  drawRooftop(ctx, 300, 360, 110, 60, '#645546');
  // collapsed roof
  ctx.fillStyle = '#52443a';
  ctx.beginPath();
  ctx.moveTo(840, 430);
  ctx.lineTo(920, 400);
  ctx.lineTo(980, 430);
  ctx.lineTo(950, 452);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f3630';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(860, 440);
  ctx.lineTo(960, 418);
  ctx.stroke();

  // wind-bent palms
  drawTrees(ctx, [[80, 330, 20], [250, 320, 16], [900, 320, 18]]);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(80, 330);
  ctx.quadraticCurveTo(130, 320, 160, 336);
  ctx.moveTo(250, 320);
  ctx.quadraticCurveTo(295, 308, 320, 322);
  ctx.stroke();

  drawPerson(ctx, 380, 560, 34);
  drawPerson(ctx, 410, 556, 30);

  noiseOverlay(ctx, 1024, 640, 1100);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export const FLOOD_GPS: GpsMeta = {
  lat: 13.0827,
  lon: 80.2707,
  altM: 120,
  pitchDeg: -35,
  fovDeg: 74,
  source: 'navic',
  signals: { l5: true, sband: true, l1: false },
};

export const CYCLONE_GPS: GpsMeta = {
  lat: 17.6868,
  lon: 83.2185,
  altM: 140,
  pitchDeg: -40,
  fovDeg: 74,
  source: 'gps+navic',
  signals: { l5: true, sband: true, l1: true },
};

export const FLOOD_TRANSCRIPT =
  'Spotter on scene: at least three people stranded on the rooftop of the two-storey house, north bank. Street fully submerged up to waist height. Middle span of the road bridge has collapsed, boats cannot pass under. Requesting inflatable rescue boat and basic medical support.';

export const CYCLONE_TRANSCRIPT =
  'Spotter on scene: storm surge overtopped the coastal embankment near the breached section, seawater flooding farmland. National highway 16 is blocked by debris between the markers. Two individuals near the overturned truck. Hospitals inland report roof damage but are operational. Request debris-clearing crew and high-clearance vehicles.';
