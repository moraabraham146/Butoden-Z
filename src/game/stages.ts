import { DestructibleObject, StageId } from './types';

export const WORLD_WIDTH = 1920;
export const BASE_GROUND_Y = 304;
export const MAX_CRATER_Y = 342;
export const TERRAIN_COL_W = 4;
export const TERRAIN_COLS = Math.ceil(WORLD_WIDTH / TERRAIN_COL_W);

export interface StageMetadata {
  id: StageId;
  name: string;
  subtitle: string;
  accentColor: string;
}

export const STAGES: StageMetadata[] = [
  {
    id: 'NAMEK',
    name: 'Planeta Namek',
    subtitle: 'Mapa 1920px · Aldeas Namekianas, árboles Ajissa y suelo 100% destructible',
    accentColor: '#2dd4bf',
  },
  {
    id: 'YERMO',
    name: 'Ciudad y Yermo',
    subtitle: 'Mapa 1920px · Rascacielos, cúpulas y cañones rocosos 100% destructibles',
    accentColor: '#f97316',
  },
  {
    id: 'TORNEO',
    name: 'Complejo Tenkaichi',
    subtitle: 'Mapa 1920px · Pagodas, arcos de piedra y tatami 100% destructible',
    accentColor: '#facc15',
  },
];

export class DestructibleWorld {
  public groundY = new Float32Array(TERRAIN_COLS);
  public scorch = new Float32Array(TERRAIN_COLS);
  public objects: DestructibleObject[] = [];
  private nextObjId = 1;

  constructor(stage: StageId) {
    this.reset(stage);
  }

  public reset(stage: StageId) {
    for (let i = 0; i < TERRAIN_COLS; i++) {
      this.groundY[i] = BASE_GROUND_Y;
      this.scorch[i] = 0;
    }
    this.objects = [];
    this.nextObjId = 1;

    if (stage === 'NAMEK') {
      this.addObject('NAMEK_PILLAR', 190, 44, 108, 3, '#0f766e', '#14b8a6', '#5eead4');
      this.addObject('AJISSA_TREE', 390, 46, 92, 2, '#b45309', '#10b981', '#34d399');
      this.addObject('NAMEK_HUT', 620, 62, 64, 2, '#f8fafc', '#cbd5e1', '#14b8a6');
      this.addObject('NAMEK_PILLAR', 860, 50, 122, 3, '#0f766e', '#0d9488', '#2dd4bf');
      this.addObject('NAMEK_HUT', 1090, 66, 68, 2, '#f8fafc', '#e2e8f0', '#0ea5e9');
      this.addObject('AJISSA_TREE', 1320, 48, 96, 2, '#92400e', '#10b981', '#6ee7b7');
      this.addObject('NAMEK_PILLAR', 1540, 52, 114, 3, '#115e59', '#0d9488', '#5eead4');
      this.addObject('NAMEK_HUT', 1730, 60, 62, 2, '#f8fafc', '#cbd5e1', '#14b8a6');
    } else if (stage === 'YERMO') {
      this.addObject('ROCK_SPIRE', 170, 52, 126, 3, '#9a3412', '#7c2d12', '#ea580c');
      this.addObject('CAPSULE_DOME', 410, 74, 72, 2, '#f8fafc', '#cbd5e1', '#ef4444');
      this.addObject('CITY_TOWER', 650, 64, 152, 5, '#475569', '#334155', '#38bdf8');
      this.addObject('ROCK_SPIRE', 910, 56, 134, 3, '#9a3412', '#7c2d12', '#f97316');
      this.addObject('CITY_TOWER', 1170, 68, 168, 6, '#64748b', '#475569', '#fde047');
      this.addObject('CAPSULE_DOME', 1420, 72, 70, 2, '#f8fafc', '#e2e8f0', '#38bdf8');
      this.addObject('CITY_TOWER', 1640, 62, 146, 5, '#475569', '#1e293b', '#38bdf8');
      this.addObject('ROCK_SPIRE', 1800, 48, 112, 3, '#7c2d12', '#431407', '#ea580c');
    } else {
      // TORNEO
      this.addObject('ARENA_ARCH', 210, 68, 108, 3, '#e2e8f0', '#94a3b8', '#dc2626');
      this.addObject('PAGODA', 460, 76, 138, 4, '#fef3c7', '#dc2626', '#facc15');
      this.addObject('ROCK_SPIRE', 720, 46, 98, 2, '#94a3b8', '#64748b', '#facc15');
      this.addObject('PAGODA', 960, 86, 154, 4, '#fef3c7', '#b91c1c', '#facc15');
      this.addObject('ROCK_SPIRE', 1200, 46, 98, 2, '#94a3b8', '#64748b', '#facc15');
      this.addObject('PAGODA', 1460, 76, 138, 4, '#fef3c7', '#dc2626', '#facc15');
      this.addObject('ARENA_ARCH', 1710, 68, 108, 3, '#e2e8f0', '#94a3b8', '#dc2626');
    }
  }

  private addObject(
    kind: DestructibleObject['kind'],
    x: number,
    width: number,
    height: number,
    floors: number,
    primaryColor: string,
    secondaryColor: string,
    accentColor: string
  ) {
    const maxHp = Math.round(height * 1.45 + floors * 25);
    this.objects.push({
      id: this.nextObjId++,
      kind,
      x,
      baseY: BASE_GROUND_Y,
      width,
      height,
      hp: maxHp,
      maxHp,
      floors,
      destroyed: false,
      collapseOffset: 0,
      shakeTimer: 0,
      primaryColor,
      secondaryColor,
      accentColor,
    });
  }

  public getGroundYAt(worldX: number): number {
    const col = Math.max(0, Math.min(TERRAIN_COLS - 1, Math.floor(worldX / TERRAIN_COL_W)));
    return this.groundY[col];
  }

  public carveTerrain(worldX: number, radius: number, maxDepth: number, addScorch = true) {
    const startCol = Math.max(0, Math.floor((worldX - radius) / TERRAIN_COL_W));
    const endCol = Math.min(TERRAIN_COLS - 1, Math.ceil((worldX + radius) / TERRAIN_COL_W));
    for (let c = startCol; c <= endCol; c++) {
      const cx = c * TERRAIN_COL_W + TERRAIN_COL_W * 0.5;
      const dist = Math.abs(cx - worldX);
      if (dist <= radius) {
        const factor = 1 - Math.pow(dist / radius, 2);
        this.groundY[c] = Math.min(MAX_CRATER_Y, this.groundY[c] + maxDepth * factor);
        if (addScorch) {
          this.scorch[c] = Math.min(1, this.scorch[c] + 0.7 * factor);
        }
      }
    }
  }

  public update(dt: number) {
    for (const obj of this.objects) {
      if (obj.shakeTimer > 0) obj.shakeTimer = Math.max(0, obj.shakeTimer - dt);
      const colGround = this.getGroundYAt(obj.x);
      obj.baseY += (colGround - obj.baseY) * Math.min(1, dt * 8);

      // Progressive collapse downward as floors break
      const hpRatio = Math.max(0, obj.hp / obj.maxHp);
      const targetCollapse = obj.destroyed
        ? obj.height - 10
        : (1 - hpRatio) * (obj.height * 0.45);
      obj.collapseOffset += (targetCollapse - obj.collapseOffset) * Math.min(1, dt * 7);
    }
  }

  public getDestructionPct(): number {
    let objRatio = 0;
    for (const o of this.objects) {
      objRatio += 1 - Math.max(0, o.hp) / o.maxHp;
    }
    const avgObj = this.objects.length > 0 ? objRatio / this.objects.length : 0;

    let carvedCols = 0;
    for (let i = 0; i < TERRAIN_COLS; i++) {
      if (this.groundY[i] > BASE_GROUND_Y + 2) carvedCols += 1;
    }
    const terrainRatio = Math.min(1, carvedCols / (TERRAIN_COLS * 0.35));
    return Math.min(100, Math.round((avgObj * 0.72 + terrainRatio * 0.28) * 100));
  }
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawStageWorld(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  world: DestructibleWorld,
  viewLeft: number,
  viewWidth: number,
  viewHeight: number,
  camX: number,
  time: number,
  tensionLevel: number
) {
  // 1. Sky & Parallax Backdrop (fixed to camera/view)
  drawStageSkyAndBackdrop(ctx, stage, viewLeft, viewWidth, viewHeight, camX, time, tensionLevel);

  // 2. Destructible Buildings & Structures inside visible range
  for (const obj of world.objects) {
    if (obj.x + obj.width < viewLeft - 60 || obj.x - obj.width > viewLeft + viewWidth + 60) {
      continue;
    }
    drawDestructibleObject(ctx, obj, time);
  }

  // 3. 100% Destructible Terrain Heightmap Columns!
  const startCol = Math.max(0, Math.floor((viewLeft - 16) / TERRAIN_COL_W));
  const endCol = Math.min(TERRAIN_COLS - 1, Math.ceil((viewLeft + viewWidth + 16) / TERRAIN_COL_W));

  const topCol =
    stage === 'NAMEK' ? '#2dd4bf' : stage === 'YERMO' ? '#d97706' : '#f8fafc';
  const midCol =
    stage === 'NAMEK' ? '#0d9488' : stage === 'YERMO' ? '#92400e' : '#cbd5e1';
  const deepCol =
    stage === 'NAMEK' ? '#064e3b' : stage === 'YERMO' ? '#451a03' : '#475569';

  for (let c = startCol; c <= endCol; c++) {
    const x = c * TERRAIN_COL_W;
    const gy = Math.round(world.groundY[c]);
    const depth = gy - BASE_GROUND_Y;
    const sc = world.scorch[c];

    // Top turf / stone rim (unless deeply cratered)
    if (depth < 14) {
      px(ctx, x, gy, TERRAIN_COL_W, 5, sc > 0.45 ? '#1e293b' : topCol);
      px(ctx, x, gy + 5, TERRAIN_COL_W, 18, sc > 0.6 ? '#0f172a' : midCol);
      px(ctx, x, gy + 23, TERRAIN_COL_W, 90, deepCol);
    } else {
      // Exposed cracked bedrock & molten fissures inside deep craters!
      px(ctx, x, gy, TERRAIN_COL_W, 4, sc > 0.5 ? '#090d16' : '#334155');
      px(ctx, x, gy + 4, TERRAIN_COL_W, 90, depth > 24 ? '#1e1b4b' : deepCol);
      if (depth > 26 && c % 3 === 0) {
        px(ctx, x, gy + 1, TERRAIN_COL_W, 2, '#f97316'); // glowing magma fissure
      }
    }
  }
}

function drawDestructibleObject(ctx: CanvasRenderingContext2D, obj: DestructibleObject, time: number) {
  const shakeX = obj.shakeTimer > 0 ? Math.round(Math.sin(time * 75) * 3) : 0;
  const rx = Math.round(obj.x - obj.width * 0.5 + shakeX);
  const topY = Math.round(obj.baseY - obj.height + obj.collapseOffset);
  const visibleH = Math.max(8, Math.round(obj.baseY - topY));
  const dmgRatio = 1 - Math.max(0, obj.hp) / obj.maxHp;

  if (obj.destroyed) {
    // Rubble pile silhouette
    px(ctx, rx + 2, obj.baseY - 7, obj.width - 4, 7, obj.secondaryColor);
    px(ctx, rx + 8, obj.baseY - 12, obj.width - 16, 5, obj.primaryColor);
    px(ctx, rx + 4, obj.baseY - 4, 10, 4, '#1e293b');
    return;
  }

  ctx.save();
  if (obj.kind === 'CITY_TOWER') {
    // Multi-story skyscraper with pixel windows & floors
    px(ctx, rx, topY, obj.width, visibleH, obj.primaryColor);
    px(ctx, rx, topY, 8, visibleH, obj.secondaryColor); // left shading
    px(ctx, rx + 4, topY - 4, obj.width - 8, 4, obj.secondaryColor); // roof lip
    // Antenna
    if (dmgRatio < 0.4) {
      px(ctx, obj.x - 1, topY - 18, 2, 14, '#cbd5e1');
      px(ctx, obj.x - 1, topY - 20, 2, 2, '#ef4444');
    }
    // Windows per story
    const storyH = Math.floor(obj.height / obj.floors);
    for (let f = 0; f < obj.floors; f++) {
      const wy = topY + 8 + f * storyH;
      if (wy + 8 > obj.baseY) break;
      for (let wx = rx + 8; wx < rx + obj.width - 10; wx += 12) {
        const brokenWin = dmgRatio > 0.25 && ((wx + f * 7) % 3 === 0);
        px(ctx, wx, wy, 7, 9, brokenWin ? '#090d16' : obj.accentColor);
      }
    }
  } else if (obj.kind === 'CAPSULE_DOME' || obj.kind === 'NAMEK_HUT') {
    // Iconic rounded Dragon Ball Capsule / Namekian Dome House
    px(ctx, rx + 6, topY + 12, obj.width - 12, Math.max(4, visibleH - 12), obj.primaryColor);
    px(ctx, rx + 12, topY + 4, obj.width - 24, 10, obj.primaryColor);
    px(ctx, rx, topY + 20, obj.width, Math.max(4, visibleH - 20), obj.secondaryColor);
    // Doorway & accent stripe
    px(ctx, rx + 6, topY + 18, obj.width - 12, 4, obj.accentColor);
    if (visibleH > 22) {
      px(ctx, obj.x - 7, obj.baseY - 20, 14, 20, '#0f172a');
    }
  } else if (obj.kind === 'AJISSA_TREE') {
    // Trunk + spherical emerald foliage
    px(ctx, obj.x - 5, topY + 28, 10, Math.max(4, visibleH - 28), obj.primaryColor);
    px(ctx, rx + 4, topY + 4, obj.width - 8, 28, obj.secondaryColor);
    px(ctx, rx + 10, topY, obj.width - 20, 18, obj.accentColor);
  } else if (obj.kind === 'PAGODA') {
    // Multi-tiered red & cream Tenkaichi pagoda
    const tierH = Math.floor(obj.height / obj.floors);
    for (let t = 0; t < obj.floors; t++) {
      const ty = topY + t * tierH;
      if (ty + 10 > obj.baseY) break;
      const inset = (obj.floors - 1 - t) * 4;
      px(ctx, rx + inset + 6, ty + 8, obj.width - (inset + 6) * 2, tierH - 4, obj.primaryColor);
      px(ctx, rx + inset, ty + 4, obj.width - inset * 2, 7, obj.secondaryColor);
      px(ctx, obj.x - 4, ty + 2, 8, 3, obj.accentColor);
    }
  } else if (obj.kind === 'ARENA_ARCH') {
    // Twin stone pillars + red crossbeam
    px(ctx, rx + 4, topY + 16, 12, Math.max(4, visibleH - 16), obj.primaryColor);
    px(ctx, rx + obj.width - 16, topY + 16, 12, Math.max(4, visibleH - 16), obj.primaryColor);
    px(ctx, rx, topY + 6, obj.width, 12, obj.accentColor);
    px(ctx, rx + 4, topY, obj.width - 8, 6, obj.secondaryColor);
  } else {
    // ROCK_SPIRE / NAMEK_PILLAR
    px(ctx, rx + 4, topY, obj.width - 8, visibleH, obj.primaryColor);
    px(ctx, rx, topY + 12, 8, Math.max(4, visibleH - 12), obj.secondaryColor);
    px(ctx, rx + obj.width - 8, topY + 18, 8, Math.max(4, visibleH - 18), obj.secondaryColor);
  }

  // Progressive battle cracks & chunks missing as HP drops!
  if (dmgRatio > 0.2) {
    px(ctx, rx + 10, topY + 14, 12, 2, '#090d16');
    px(ctx, rx + 18, topY + 16, 2, 12, '#090d16');
  }
  if (dmgRatio > 0.5) {
    px(ctx, rx + obj.width - 18, topY + 24, 14, 3, '#090d16');
    px(ctx, rx + obj.width - 10, topY + 10, 10, 10, '#090d16'); // blasted corner gap
  }

  ctx.restore();
}

function drawStageSkyAndBackdrop(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  viewLeft: number,
  viewWidth: number,
  viewHeight: number,
  camX: number,
  time: number,
  tension: number
) {
  const skyColors =
    stage === 'NAMEK'
      ? tension > 0.65
        ? ['#064e3b', '#0f766e', '#b45309', '#f59e0b']
        : ['#042f2e', '#0f766e', '#14b8a6', '#5eead4']
      : stage === 'YERMO'
      ? tension > 0.65
        ? ['#1e1b4b', '#7f1d1d', '#dc2626', '#fbbf24']
        : ['#0f172a', '#4338ca', '#ea580c', '#fbbf24']
      : tension > 0.65
      ? ['#1e293b', '#475569', '#94a3b8', '#fde047']
      : ['#0284c7', '#0ea5e9', '#38bdf8', '#bae6fd'];

  const bandH = Math.ceil(BASE_GROUND_Y / skyColors.length);
  skyColors.forEach((col, i) => {
    px(ctx, viewLeft - 40, i * bandH, viewWidth + 80, bandH + 2, col);
  });

  // Below bedrock fill
  px(ctx, viewLeft - 40, BASE_GROUND_Y, viewWidth + 80, viewHeight - BASE_GROUND_Y + 60, '#090d16');

  if (stage === 'NAMEK') {
    const pOff = camX * 0.72;
    px(ctx, pOff + 110, 44, 22, 22, '#fef9c3');
    px(ctx, pOff + 158, 66, 14, 14, '#fde047');
    px(ctx, pOff + 460, 50, 18, 18, '#fef08a');
    // Distant Namekian sea horizon
    px(ctx, viewLeft - 20, BASE_GROUND_Y - 48, viewWidth + 40, 48, '#0284c7');
    for (let sx = Math.floor(viewLeft / 28) * 28; sx < viewLeft + viewWidth + 30; sx += 28) {
      const w = Math.round(Math.sin(time * 2.2 + sx * 0.05) * 3);
      px(ctx, sx + w, BASE_GROUND_Y - 36, 12, 2, '#38bdf8');
      px(ctx, sx + 8 - w, BASE_GROUND_Y - 20, 14, 2, '#7dd3fc');
    }
  } else if (stage === 'YERMO') {
    const pOff = camX * 0.75;
    px(ctx, pOff + 300, 170, 52, 52, '#fde047');
    px(ctx, pOff + 307, 177, 38, 38, '#fef9c3');
    // Distant skyline silhouettes
    for (let mx = -40; mx < WORLD_WIDTH + 80; mx += 110) {
      const distX = mx + camX * 0.38;
      if (distX + 80 < viewLeft || distX > viewLeft + viewWidth) continue;
      const h = 48 + ((mx * 13) % 54);
      px(ctx, distX, BASE_GROUND_Y - h, 56, h, '#312e81');
      px(ctx, distX + 8, BASE_GROUND_Y - h + 8, 8, 6, '#fbbf24');
    }
  } else {
    // Torneo distant stadium wall & clouds
    px(ctx, viewLeft - 20, BASE_GROUND_Y - 42, viewWidth + 40, 42, '#cbd5e1');
    for (let cx = Math.floor(viewLeft / 140) * 140; cx < viewLeft + viewWidth + 60; cx += 140) {
      const drift = Math.round(time * 6) % 140;
      px(ctx, cx - drift, 42 + ((cx / 140) % 2) * 20, 54, 10, '#ffffff');
    }
  }
}
