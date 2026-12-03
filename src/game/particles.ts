import { BASE_GROUND_Y } from './stages';
import { ActiveBeam, BeamClashState, FloatingCallout, Projectile, ShockwaveRing, TechniqueStyle } from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  shape: 'SQUARE' | 'SPARK' | 'ROCK' | 'LIGHTNING' | 'MOTE' | 'CLOTH';
  angle: number;
}

const POOL_SIZE = 1000;

export class ParticleSystem {
  private pool: Particle[] = [];
  public rings: ShockwaveRing[] = [];
  public callouts: FloatingCallout[] = [];

  constructor() {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#ffffff',
        alpha: 1,
        life: 0,
        maxLife: 1,
        gravity: 0,
        drag: 0.98,
        shape: 'SQUARE',
        angle: 0,
      });
    }
  }

  public clear() {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i].active = false;
    }
    this.rings = [];
    this.callouts = [];
  }

  public spawn(opts: Partial<Particle> & { x: number; y: number }) {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.x = opts.x;
        p.y = opts.y;
        p.vx = opts.vx ?? 0;
        p.vy = opts.vy ?? 0;
        p.size = opts.size ?? 2;
        p.color = opts.color ?? '#fde047';
        p.alpha = opts.alpha ?? 1;
        p.maxLife = opts.maxLife ?? 0.4;
        p.life = p.maxLife;
        p.gravity = opts.gravity ?? 0;
        p.drag = opts.drag ?? 0.96;
        p.shape = opts.shape ?? 'SQUARE';
        p.angle = opts.angle ?? 0;
        return;
      }
    }
  }

  public addRing(x: number, y: number, maxRadius: number, color: string, duration = 0.28, lineWidth = 2) {
    this.rings.push({
      x,
      y,
      radius: 4,
      maxRadius,
      color,
      life: duration,
      maxLife: duration,
      lineWidth,
    });
  }

  public addCallout(x: number, y: number, text: string, color: string, scale = 1) {
    this.callouts.push({
      x,
      y,
      vy: -28,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
  }

  public emitHitSparks(x: number, y: number, dirX: number, color: string, heavy: boolean) {
    const count = heavy ? 26 : 12;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * (heavy ? 2.5 : 1.7);
      const speed = (heavy ? 150 : 90) + Math.random() * (heavy ? 200 : 100);
      const baseAngle = dirX >= 0 ? 0 : Math.PI;
      const a = baseAngle + spread;
      this.spawn({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 25,
        size: heavy ? (i % 3 === 0 ? 4 : 2) : 2,
        color: i % 3 === 0 ? '#ffffff' : color,
        maxLife: 0.18 + Math.random() * 0.24,
        gravity: 160,
        drag: 0.92,
        shape: 'SPARK',
        angle: a,
      });
    }
    this.addRing(x, y, heavy ? 40 : 20, heavy ? '#ffffff' : color, heavy ? 0.28 : 0.16, heavy ? 3 : 2);
  }

  public emitClothTorn(x: number, y: number, clothColor: string) {
    for (let i = 0; i < 12; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 16 - Math.random() * 20,
        vx: (Math.random() - 0.5) * 160,
        vy: -60 - Math.random() * 110,
        size: 3 + (i % 3),
        color: i % 3 === 0 ? '#f8fafc' : clothColor,
        maxLife: 0.55 + Math.random() * 0.35,
        gravity: 210,
        drag: 0.95,
        shape: 'CLOTH',
        angle: Math.random() * Math.PI,
      });
    }
  }

  public emitBuildingRubble(
    x: number,
    y: number,
    width: number,
    height: number,
    color1: string,
    color2: string,
    massive: boolean
  ) {
    const count = massive ? 34 : 16;
    for (let i = 0; i < count; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * width,
        y: y - Math.random() * height * 0.75,
        vx: (Math.random() - 0.5) * (massive ? 260 : 150),
        vy: -(70 + Math.random() * (massive ? 220 : 120)),
        size: massive ? 3 + (i % 5) : 2 + (i % 4),
        color: i % 4 === 0 ? '#94a3b8' : i % 2 === 0 ? color1 : color2,
        maxLife: 0.6 + Math.random() * 0.45,
        gravity: 460,
        drag: 0.97,
        shape: 'ROCK',
      });
    }
    if (massive) {
      this.addRing(x, y - 20, width * 0.9, '#e2e8f0', 0.35, 3);
    }
  }

  public emitWallOrGroundDebris(x: number, y: number, isWall: boolean, wallDir = 1) {
    const count = 20;
    for (let i = 0; i < count; i++) {
      const vx = isWall
        ? -wallDir * (60 + Math.random() * 160)
        : (Math.random() - 0.5) * 210;
      const vy = isWall
        ? (Math.random() - 0.6) * 180
        : -(80 + Math.random() * 180);
      this.spawn({
        x,
        y,
        vx,
        vy,
        size: 2 + (i % 4),
        color: i % 3 === 0 ? '#94a3b8' : i % 2 === 0 ? '#78350f' : '#d97706',
        maxLife: 0.48 + Math.random() * 0.35,
        gravity: 440,
        drag: 0.97,
        shape: 'ROCK',
      });
    }
    this.addRing(x, y, 40, '#e2e8f0', 0.25, 2.5);
  }

  public emitKiCharge(x: number, y: number, colorPrimary: string, colorCore: string) {
    for (let i = 0; i < 4; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 34,
        y: y - Math.random() * 10,
        vx: (Math.random() - 0.5) * 22,
        vy: -(65 + Math.random() * 100),
        size: Math.random() > 0.5 ? 2 : 3,
        color: Math.random() > 0.4 ? colorPrimary : colorCore,
        maxLife: 0.32 + Math.random() * 0.26,
        gravity: -28,
        drag: 0.98,
        shape: 'MOTE',
      });
    }
    if (Math.random() > 0.45) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 48,
        y: y - 2,
        vx: (Math.random() - 0.5) * 14,
        vy: -(32 + Math.random() * 54),
        size: 2 + Math.round(Math.random()),
        color: '#94a3b8',
        maxLife: 0.48,
        gravity: 38,
        drag: 0.98,
        shape: 'ROCK',
      });
    }
  }

  public emitTechniqueCharge(
    x: number,
    y: number,
    technique: TechniqueStyle,
    colorPrimary: string,
    colorSecondary: string
  ) {
    if (
      technique === 'GALICK_HO' ||
      technique === 'FINAL_FLASH' ||
      technique === 'FINAL_EXPLOSION' ||
      technique === 'BIG_BANG'
    ) {
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 12 + Math.random() * 18;
        this.spawn({
          x: x + Math.cos(a) * r,
          y: y + Math.sin(a) * r,
          vx: -Math.cos(a) * 42,
          vy: -Math.sin(a) * 42,
          size: 2,
          color: i % 2 === 0 ? '#ffffff' : colorPrimary,
          maxLife: 0.16,
          shape: 'LIGHTNING',
          angle: a,
        });
      }
    } else if (
      technique === 'MAKANKOSAPPO' ||
      technique === 'ORANGE_SPECIAL' ||
      technique === 'BEAST_CANNON'
    ) {
      const t = performance.now() * 0.015;
      for (let i = 0; i < 3; i++) {
        const a = t + i * ((Math.PI * 2) / 3);
        this.spawn({
          x: x + Math.cos(a) * 10,
          y: y + Math.sin(a) * 10,
          vx: -Math.cos(a) * 24,
          vy: -Math.sin(a) * 24,
          size: 2,
          color:
            technique === 'BEAST_CANNON'
              ? i === 0
                ? '#e879f9'
                : '#ef4444'
              : technique === 'ORANGE_SPECIAL'
              ? '#fb923c'
              : i === 0
              ? '#facc15'
              : '#d946ef',
          maxLife: 0.18,
          shape: 'MOTE',
        });
      }
    } else if (technique === 'GENKIDAMA') {
      for (let i = 0; i < 5; i++) {
        const sx = x + (Math.random() - 0.5) * 220;
        const sy = BASE_GROUND_Y - Math.random() * 50;
        const dx = x - sx;
        const dy = y - sy;
        const dist = Math.max(1, Math.hypot(dx, dy));
        this.spawn({
          x: sx,
          y: sy,
          vx: (dx / dist) * 175,
          vy: (dy / dist) * 175,
          size: 2 + (i % 2),
          color: i % 2 === 0 ? '#38bdf8' : '#e0f2fe',
          maxLife: 0.45,
          drag: 1,
          shape: 'MOTE',
        });
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = 18 + Math.random() * 16;
        this.spawn({
          x: x + Math.cos(a) * dist,
          y: y + Math.sin(a) * dist,
          vx: -Math.cos(a) * 72,
          vy: -Math.sin(a) * 72,
          size: 2,
          color: i === 0 ? '#ffffff' : i === 1 ? colorPrimary : colorSecondary,
          maxLife: 0.22,
          shape: 'MOTE',
        });
      }
    }
  }

  public emitBeamParticles(beam: ActiveBeam) {
    const tipX = beam.originX + beam.dir * beam.length;
    if (
      beam.technique === 'MAKANKOSAPPO' ||
      beam.technique === 'ORANGE_SPECIAL' ||
      beam.technique === 'BEAST_CANNON'
    ) {
      const t = performance.now() * 0.025;
      const sampleX = beam.originX + beam.dir * (Math.random() * beam.length);
      const amp = beam.technique === 'BEAST_CANNON' ? 12 : 8;
      const wave = Math.sin(sampleX * 0.14 - t) * amp;
      this.spawn({
        x: sampleX,
        y: beam.originY + wave,
        vx: beam.dir * 55,
        vy: -wave * 2,
        size: beam.technique === 'BEAST_CANNON' ? 3 : 2,
        color: beam.colorSecondary,
        maxLife: 0.18,
        shape: 'MOTE',
      });
      this.spawn({
        x: sampleX,
        y: beam.originY - wave,
        vx: beam.dir * 55,
        vy: wave * 2,
        size: 2,
        color: beam.colorPrimary,
        maxLife: 0.18,
        shape: 'MOTE',
      });
    } else if (
      beam.technique === 'GALICK_HO' ||
      beam.technique === 'FINAL_FLASH' ||
      beam.technique === 'ULTRA_INSTINCT_SURGE'
    ) {
      const sampleX = beam.originX + beam.dir * (Math.random() * beam.length);
      this.spawn({
        x: sampleX,
        y: beam.originY + (Math.random() - 0.5) * beam.thickness * 1.5,
        vx: beam.dir * 60 + (Math.random() - 0.5) * 45,
        vy: (Math.random() - 0.5) * 100,
        size: 2,
        color: Math.random() > 0.35 ? beam.colorPrimary : '#ffffff',
        maxLife: 0.18,
        shape: 'LIGHTNING',
        angle: Math.random() * Math.PI,
      });
    } else {
      const sampleX = beam.originX + beam.dir * (Math.random() * beam.length);
      this.spawn({
        x: sampleX,
        y: beam.originY + (Math.random() - 0.5) * beam.thickness,
        vx: beam.dir * 80,
        vy: (Math.random() - 0.5) * 55,
        size: Math.random() > 0.45 ? 3 : 2,
        color: Math.random() > 0.35 ? beam.colorPrimary : beam.colorCore,
        maxLife: 0.24,
        shape: 'MOTE',
      });
    }

    if (Math.random() > 0.28) {
      this.spawn({
        x: tipX,
        y: beam.originY + (Math.random() - 0.5) * beam.thickness,
        vx: -beam.dir * (50 + Math.random() * 100),
        vy: (Math.random() - 0.5) * 150,
        size: 3,
        color: beam.colorCore,
        maxLife: 0.22,
        shape: 'SPARK',
        angle: Math.random() * Math.PI * 2,
      });
    }
  }

  public emitClashExplosion(clash: BeamClashState, colorA: string, colorB: string) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 100 + Math.random() * 200;
      this.spawn({
        x: clash.clashX,
        y: clash.clashY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + (i % 3),
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? colorA : colorB,
        maxLife: 0.24 + Math.random() * 0.16,
        shape: 'SPARK',
        angle: a,
      });
    }
    if (Math.random() > 0.7) {
      this.addRing(clash.clashX, clash.clashY, 48, '#ffffff', 0.24, 2.5);
    }
  }

  public update(dt: number, getGroundAt?: (x: number) => number) {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'CLOTH') p.angle += dt * 9;

      const gy = getGroundAt ? getGroundAt(p.x) : BASE_GROUND_Y;
      if (p.shape === 'ROCK' && p.y >= gy) {
        p.y = gy;
        p.vy = -Math.abs(p.vy) * 0.35;
        p.vx *= 0.65;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      } else {
        const progress = 1 - r.life / r.maxLife;
        r.radius = 4 + (r.maxRadius - 4) * (1 - Math.pow(1 - progress, 2));
      }
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      } else {
        c.y += c.vy * dt;
        c.vy *= 0.94;
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(Math.round(r.x), Math.round(r.y), Math.round(r.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife) * p.alpha;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      const rx = Math.round(p.x);
      const ry = Math.round(p.y);

      if (p.shape === 'SPARK') {
        ctx.translate(rx, ry);
        ctx.rotate(p.angle);
        ctx.fillRect(-p.size, -1, p.size * 3, 2);
      } else if (p.shape === 'CLOTH') {
        ctx.translate(rx, ry);
        ctx.rotate(p.angle);
        ctx.fillRect(-p.size, -1, p.size * 2, 2);
      } else if (p.shape === 'LIGHTNING') {
        ctx.fillRect(rx, ry, p.size, 1);
        ctx.fillRect(rx + 1, ry + 1, 1, p.size + 1);
      } else {
        ctx.fillRect(rx - Math.floor(p.size / 2), ry - Math.floor(p.size / 2), p.size, p.size);
      }
      ctx.restore();
    }

    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.5);
      ctx.font = `bold ${Math.round(9 * c.scale)}px "Silkscreen", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d16';
      ctx.fillText(c.text, Math.round(c.x) + 1, Math.round(c.y) + 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
      ctx.restore();
    }
  }
}

export function drawProjectilePixel(ctx: CanvasRenderingContext2D, proj: Projectile, time: number) {
  const rx = Math.round(proj.x);
  const ry = Math.round(proj.y);

  if (proj.style === 'KI_DISC') {
    // Spinning Razor Energy Disc (Kienzan / Destructo Disc)
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(time * 24);
    ctx.fillStyle = proj.colorPrimary;
    ctx.fillRect(-proj.radius, -2, proj.radius * 2, 4);
    ctx.fillRect(-2, -proj.radius, 4, proj.radius * 2);
    ctx.fillStyle = proj.colorCore;
    ctx.fillRect(-proj.radius + 3, -1, (proj.radius - 3) * 2, 2);
    ctx.restore();
    return;
  }

  if (proj.style === 'EXPLOSION_DOME') {
    // Expanding Final Explosion / Demon Wave dome!
    const progress = 1 - proj.life / proj.maxLife;
    const r = Math.round(proj.radius * (0.4 + progress * 1.25));
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, (proj.life / proj.maxLife) * 0.72);
    ctx.fillStyle = proj.colorPrimary;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.max(0.2, (proj.life / proj.maxLife) * 0.85);
    ctx.fillStyle = proj.colorCore;
    ctx.beginPath();
    ctx.arc(rx, ry, Math.round(r * 0.55), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const pulse = Math.round(Math.sin(time * 28) * 1.5);
  const r = Math.max(3, Math.round(proj.radius + pulse));

  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = proj.colorPrimary;
  ctx.beginPath();
  ctx.arc(rx, ry, r + 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.95;
  ctx.fillStyle = proj.colorPrimary;
  ctx.beginPath();
  ctx.arc(rx, ry, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = proj.colorCore;
  ctx.beginPath();
  ctx.arc(rx, ry, Math.max(2, Math.round(r * 0.55)), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBeamPixel(ctx: CanvasRenderingContext2D, beam: ActiveBeam, time: number) {
  const startX = Math.round(beam.originX);
  const endX = Math.round(beam.originX + beam.dir * beam.length);
  const minX = Math.min(startX, endX);
  const w = Math.abs(endX - startX);
  const y = Math.round(beam.originY);
  const pulse = Math.round(Math.sin(time * 42) * 2.5);
  const thick = Math.max(5, Math.round(beam.thickness + pulse));

  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.fillStyle = beam.colorSecondary;
  ctx.fillRect(minX, y - thick, w, thick * 2);

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = beam.colorPrimary;
  ctx.fillRect(minX, y - Math.floor(thick * 0.68), w, Math.round(thick * 1.36));

  ctx.globalAlpha = 1;
  ctx.fillStyle = beam.colorCore;
  ctx.fillRect(minX, y - Math.floor(thick * 0.3), w, Math.max(2, Math.round(thick * 0.6)));

  if (
    beam.technique === 'MAKANKOSAPPO' ||
    beam.technique === 'ORANGE_SPECIAL' ||
    beam.technique === 'BEAST_CANNON'
  ) {
    const step = 4;
    for (let sx = 0; sx < w; sx += step) {
      const worldX = minX + sx;
      const waveY = Math.round(Math.sin(worldX * 0.15 - time * 28) * (thick * 0.9));
      ctx.fillStyle = beam.colorSecondary;
      ctx.fillRect(worldX, y + waveY - 2, 3, 4);
      ctx.fillStyle = beam.colorPrimary;
      ctx.fillRect(worldX, y - waveY - 1, 3, 3);
    }
  } else if (
    beam.technique === 'GALICK_HO' ||
    beam.technique === 'FINAL_FLASH' ||
    beam.technique === 'ULTRA_INSTINCT_SURGE'
  ) {
    ctx.fillStyle = '#ffffff';
    for (let sx = 0; sx < w; sx += 14) {
      const jitter = Math.round(Math.sin(sx * 0.5 + time * 42) * (thick * 0.8));
      ctx.fillRect(minX + sx, y + jitter, 6, 1);
      ctx.fillRect(minX + sx + 5, y + jitter - 3, 1, 5);
    }
  } else if (beam.technique === 'FATHER_SON_KAME' || beam.technique === 'WARP_KAMEHAMEHA') {
    for (let sx = 10; sx < w; sx += 20) {
      const rx = beam.dir > 0 ? startX + sx : startX - sx;
      ctx.fillStyle = beam.technique === 'FATHER_SON_KAME' ? '#facc15' : '#e0f2fe';
      ctx.fillRect(rx - 2, y - thick + 1, 3, thick * 2 - 2);
    }
  }

  ctx.fillStyle = beam.colorPrimary;
  ctx.beginPath();
  ctx.arc(startX, y, Math.round(thick * 0.95), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = beam.colorCore;
  ctx.beginPath();
  ctx.arc(startX, y, Math.round(thick * 0.45), 0, Math.PI * 2);
  ctx.fill();

  if (!beam.clashing) {
    ctx.fillStyle = beam.colorPrimary;
    ctx.beginPath();
    ctx.arc(endX, y, Math.round(thick * 0.85), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = beam.colorCore;
    ctx.beginPath();
    ctx.arc(endX, y, Math.round(thick * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawBeamClashCore(
  ctx: CanvasRenderingContext2D,
  clash: BeamClashState,
  color1: string,
  color2: string,
  time: number
) {
  const cx = Math.round(clash.clashX);
  const cy = Math.round(clash.clashY);
  const pulse = Math.round(Math.sin(time * 36) * 4);
  const baseR = 20 + pulse;

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color1;
  ctx.beginPath();
  ctx.arc(cx - 5, cy, baseR + 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color2;
  ctx.beginPath();
  ctx.arc(cx + 5, cy, baseR + 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(9, baseR - 4), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
