import { CHARACTERS } from './characters';
import {
  drawBeamClashCore,
  drawBeamPixel,
  drawProjectilePixel,
  ParticleSystem,
} from './particles';
import { sound } from './sound';
import { drawAfterImage, drawFighterPixel } from './sprites';
import {
  BASE_GROUND_Y,
  DestructibleWorld,
  drawStageWorld,
  WORLD_WIDTH,
} from './stages';
import {
  ActiveBeam,
  AiDifficulty,
  BeamClashState,
  BufferedAction,
  CharacterDef,
  CharacterId,
  DestructibleObject,
  FighterHudData,
  FighterRuntime,
  GameMode,
  HudSnapshot,
  InputSnapshot,
  MoveKind,
  PhaseDef,
  Projectile,
  Rect,
  StageId,
  TechniqueStyle,
} from './types';

export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;
export const LEFT_WALL = 28;
export const RIGHT_WALL = WORLD_WIDTH - 28;
const GRAVITY = 720;

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function emptyInput(): InputSnapshot {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    guard: false,
    charge: false,
    justLight: false,
    justHeavy: false,
    justKi: false,
    justSpecial: false,
    justSuper: false,
    justJump: false,
    justDashLeft: false,
    justDashRight: false,
    justVanish: false,
    justGuard: false,
    justTransform: false,
    justDetransform: false,
  };
}

export class FightingEngine {
  public p1!: FighterRuntime;
  public p2!: FighterRuntime;
  public mode: GameMode = 'ARCADE';
  public difficulty: AiDifficulty = 'GUERRERO';
  public stage: StageId = 'YERMO';
  public exhibitionMode = true;
  public showHitboxes = false;

  public world = new DestructibleWorld('YERMO');
  public particles = new ParticleSystem();
  public projectiles: Projectile[] = [];
  public beams: ActiveBeam[] = [];
  public beamClash: BeamClashState = {
    active: false,
    p1BeamId: 0,
    p2BeamId: 0,
    clashX: 960,
    clashY: 250,
    balance: 0,
    timer: 0,
    p1Mashes: 0,
    p2Mashes: 0,
    intensity: 0,
  };

  public roundNumber = 1;
  public roundTimer = 99;
  public announcement: string | null = null;
  private announcementTimer = 0;
  public winnerSlot: 1 | 2 | 'DRAW' | null = null;
  private roundResetTimer = 0;

  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private camCenterX = WORLD_WIDTH * 0.5;
  private camZoom = 1;
  private elapsedTime = 0;
  private nextEntityId = 1;
  private kiSoundCooldown = 0;

  constructor() {
    this.startMatch({
      p1Id: 'goku',
      p2Id: 'vegeta',
      stage: 'YERMO',
      mode: 'ARCADE',
      difficulty: 'GUERRERO',
      exhibition: true,
    });
  }

  public startMatch(opts: {
    p1Id: CharacterId;
    p2Id: CharacterId;
    stage: StageId;
    mode: GameMode;
    difficulty: AiDifficulty;
    exhibition?: boolean;
  }) {
    this.mode = opts.mode;
    this.difficulty = opts.difficulty;
    this.stage = opts.stage;
    this.exhibitionMode = Boolean(opts.exhibition);
    this.roundNumber = 1;
    this.winnerSlot = null;
    this.world.reset(opts.stage);
    this.particles.clear();
    this.projectiles = [];
    this.beams = [];
    this.resetBeamClash();

    this.p1 = this.createFighter(1, CHARACTERS[opts.p1Id], this.exhibitionMode);
    this.p2 = this.createFighter(
      2,
      CHARACTERS[opts.p2Id],
      this.exhibitionMode || opts.mode === 'ARCADE'
    );

    if (this.mode === 'TRAINING') {
      this.p1.ki = 100;
      this.p2.ki = 100;
      this.p1.awakening = 100;
    }

    this.resetRound(true);
  }

  private createFighter(slot: 1 | 2, def: CharacterDef, isAi: boolean): FighterRuntime {
    const startX = slot === 1 ? WORLD_WIDTH * 0.5 - 140 : WORLD_WIDTH * 0.5 + 140;
    return {
      slot,
      def,
      isAi,
      x: startX,
      y: BASE_GROUND_Y,
      vx: 0,
      vy: 0,
      facing: slot === 1 ? 1 : -1,
      hp: def.maxHp,
      trailHp: def.maxHp,
      ki: 45,
      maxKi: 100,
      awakening: 0,
      guardMeter: 100,
      phaseIndex: 0,
      armorWear: 0,
      cloth: { lagX: 0, lagY: 0, velX: 0, velY: 0, flutterPhase: 0 },
      state: 'IDLE',
      stateTimer: 0,
      stateDuration: 0,
      moveId: null,
      moveHitLanded: false,
      comboRoute: [],
      comboCount: 0,
      comboDamage: 0,
      comboTimer: 0,
      comboRank: 'D',
      hitFlashTimer: 0,
      parryWindowTimer: 0,
      invulnTimer: 0,
      squashX: 1,
      squashY: 1,
      animTime: 0,
      grounded: true,
      flying: false,
      airDashUsed: false,
      zVanishCooldown: 0,
      roundsWon: 0,
      lastInputBuffer: null,
      afterImages: [],
      aiDecisionTimer: 0.1,
      aiGoal: 'APPROACH',
    };
  }

  private resetRound(firstRound: boolean) {
    this.roundTimer = 99;
    this.roundResetTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.projectiles = [];
    this.beams = [];
    this.resetBeamClash();
    this.camCenterX = WORLD_WIDTH * 0.5;
    this.camZoom = 1;

    [this.p1, this.p2].forEach((f, idx) => {
      f.x = idx === 0 ? WORLD_WIDTH * 0.5 - 140 : WORLD_WIDTH * 0.5 + 140;
      f.y = this.world.getGroundYAt(f.x);
      f.vx = 0;
      f.vy = 0;
      f.facing = idx === 0 ? 1 : -1;
      f.hp = f.def.maxHp;
      f.trailHp = f.def.maxHp;
      f.ki = this.mode === 'TRAINING' ? 100 : firstRound ? 45 : Math.max(45, f.ki);
      f.guardMeter = 100;
      if (firstRound) {
        f.phaseIndex = 0;
        f.armorWear = 0;
      }
      f.state = 'IDLE';
      f.stateTimer = 0;
      f.moveId = null;
      f.comboCount = 0;
      f.comboDamage = 0;
      f.comboRoute = [];
      f.grounded = true;
      f.flying = false;
      f.afterImages = [];
    });

    if (!this.exhibitionMode) {
      this.setAnnouncement(
        this.mode === 'TRAINING' ? 'DOJO DE ENTRENAMIENTO' : `RONDA ${this.roundNumber} · ¡LUCHA!`,
        1.4
      );
    } else {
      this.announcement = null;
    }
  }

  private resetBeamClash() {
    this.beamClash.active = false;
    this.beamClash.p1BeamId = 0;
    this.beamClash.p2BeamId = 0;
    this.beamClash.balance = 0;
    this.beamClash.timer = 0;
    this.beamClash.p1Mashes = 0;
    this.beamClash.p2Mashes = 0;
  }

  public setAnnouncement(text: string, duration = 1.4) {
    this.announcement = text;
    this.announcementTimer = duration;
  }

  private getPhase(f: FighterRuntime): PhaseDef {
    return f.def.phases[f.phaseIndex] || f.def.phases[0];
  }

  public step(rawDt: number, p1Input: InputSnapshot, p2Input: InputSnapshot) {
    const dt = Math.min(rawDt, 0.05);
    this.elapsedTime += dt;

    if (this.announcementTimer > 0) {
      this.announcementTimer -= dt;
      if (this.announcementTimer <= 0) this.announcement = null;
    }
    if (this.kiSoundCooldown > 0) this.kiSoundCooldown -= dt;

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
    this.world.update(dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.particles.update(dt * 0.25, (x) => this.world.getGroundYAt(x));
      return;
    }

    if (this.roundResetTimer > 0) {
      this.roundResetTimer -= dt;
      this.particles.update(dt, (x) => this.world.getGroundYAt(x));
      this.updateFighterVisuals(this.p1, dt);
      this.updateFighterVisuals(this.p2, dt);
      if (this.roundResetTimer <= 0 && !this.winnerSlot) {
        this.roundNumber += 1;
        this.resetRound(false);
      }
      return;
    }

    if (this.mode !== 'TRAINING' && !this.exhibitionMode && !this.winnerSlot && !this.beamClash.active) {
      this.roundTimer = Math.max(0, this.roundTimer - dt);
      if (this.roundTimer <= 0) {
        this.resolveTimeOver();
        return;
      }
    }

    if (this.mode === 'TRAINING') {
      if (this.p2.comboTimer <= 0 && this.p2.hp < this.p2.def.maxHp) {
        this.p2.hp = Math.min(this.p2.def.maxHp, this.p2.hp + 260 * dt);
      }
      if (this.p1.ki < 100) this.p1.ki = Math.min(100, this.p1.ki + 28 * dt);
      if (this.p2.ki < 100) this.p2.ki = Math.min(100, this.p2.ki + 28 * dt);
      if (this.p1.hp < this.p1.def.maxHp) this.p1.hp = Math.min(this.p1.def.maxHp, this.p1.hp + 260 * dt);
      // Recover armor wear only when back at full HP in training
      if (this.p1.hp >= this.p1.def.maxHp) this.p1.armorWear = 0;
      if (this.p2.hp >= this.p2.def.maxHp) this.p2.armorWear = 0;
    }

    if (this.exhibitionMode) {
      if (this.p1.hp < 240) {
        this.p1.hp = this.p1.def.maxHp;
        this.p1.armorWear = 0;
      }
      if (this.p2.hp < 240) {
        this.p2.hp = this.p2.def.maxHp;
        this.p2.armorWear = 0;
      }
      this.p1.ki = Math.min(100, this.p1.ki + 18 * dt);
      this.p2.ki = Math.min(100, this.p2.ki + 18 * dt);
    }

    const in1 = this.p1.isAi ? this.computeAiInput(this.p1, this.p2, dt) : p1Input;
    const in2 =
      this.mode === 'TRAINING' && !this.exhibitionMode
        ? emptyInput()
        : this.p2.isAi
        ? this.computeAiInput(this.p2, this.p1, dt)
        : p2Input;

    if (this.beamClash.active) {
      this.updateBeamClash(dt, in1, in2);
      this.particles.update(dt, (x) => this.world.getGroundYAt(x));
      this.updateCamera(dt);
      return;
    }

    this.updateFighter(this.p1, this.p2, in1, dt);
    this.updateFighter(this.p2, this.p1, in2, dt);

    this.resolvePushboxCollision();
    this.updateProjectiles(dt);
    this.updateBeams(dt);
    this.resolveMeleeCombat();

    this.particles.update(dt, (x) => this.world.getGroundYAt(x));
    this.updateCamera(dt);
  }

  private updateCamera(dt: number) {
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const dist = Math.abs(this.p1.x - this.p2.x);
    // Smooth zoom out as fighters separate across the 1920px battlefield
    const desiredSpan = Math.max(VIRTUAL_WIDTH, dist + 230);
    const targetZoom = Math.max(0.62, Math.min(1.0, VIRTUAL_WIDTH / desiredSpan));

    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 6);
    this.camCenterX += (midX - this.camCenterX) * Math.min(1, dt * 7);

    const viewW = VIRTUAL_WIDTH / this.camZoom;
    const halfW = viewW * 0.5;
    this.camCenterX = Math.max(halfW, Math.min(WORLD_WIDTH - halfW, this.camCenterX));
  }

  private updateFighterVisuals(f: FighterRuntime, dt: number) {
    f.animTime += dt;
    f.trailHp += (f.hp - f.trailHp) * Math.min(1, dt * 5);
    f.squashX += (1 - f.squashX) * Math.min(1, dt * 14);
    f.squashY += (1 - f.squashY) * Math.min(1, dt * 14);

    // Responsive Cloth & Hair Spring Physics
    const phase = this.getPhase(f);
    const auraWindX = f.state === 'CHARGE_KI' || phase.level > 0 ? -f.facing * (2 + phase.level * 0.6) : 0;
    const targetLagX = Math.max(-14, Math.min(14, -f.vx * 0.045 + auraWindX));
    const targetLagY = Math.max(-9, Math.min(9, -f.vy * 0.03 - (f.state === 'CHARGE_KI' ? 4 : 0)));

    f.cloth.lagX += (targetLagX - f.cloth.lagX) * Math.min(1, dt * 12);
    f.cloth.lagY += (targetLagY - f.cloth.lagY) * Math.min(1, dt * 12);
    f.cloth.flutterPhase += dt * (8 + Math.abs(f.vx) * 0.06 + phase.level * 2.2);

    for (let i = f.afterImages.length - 1; i >= 0; i--) {
      f.afterImages[i].alpha -= dt * 3.4;
      if (f.afterImages[i].alpha <= 0) f.afterImages.splice(i, 1);
    }
  }

  private checkArmorWearProgression(f: FighterRuntime) {
    const ratio = f.hp / f.def.maxHp;
    const targetWear: 0 | 1 | 2 | 3 =
      ratio <= 0.18 ? 3 : ratio <= 0.42 ? 2 : ratio <= 0.72 ? 1 : 0;

    if (targetWear > f.armorWear) {
      f.armorWear = targetWear;
      const clothColor =
        f.def.id === 'vegeta' ? '#f8fafc' : f.def.palette.outfitMain;
      this.particles.emitClothTorn(f.x, f.y, clothColor);
      if (targetWear === 2) {
        this.particles.addCallout(
          f.x,
          f.y - 60,
          f.def.id === 'vegeta' ? '¡ARMADURA ROTA!' : '¡ROPA RASGADA!',
          '#fb923c',
          0.95
        );
      } else if (targetWear === 3) {
        this.particles.addCallout(f.x, f.y - 62, '¡TRAJE DESTROZADO!', '#ef4444', 1.0);
      }
    }
  }

  private updateFighter(f: FighterRuntime, opp: FighterRuntime, input: InputSnapshot, dt: number) {
    this.updateFighterVisuals(f, dt);

    if (f.hitFlashTimer > 0) f.hitFlashTimer -= dt;
    if (f.parryWindowTimer > 0) f.parryWindowTimer -= dt;
    if (f.invulnTimer > 0) f.invulnTimer -= dt;
    if (f.zVanishCooldown > 0) f.zVanishCooldown -= dt;

    // Phase Ki drain in advanced divine transformations
    const phase = this.getPhase(f);
    if (
      f.phaseIndex > 0 &&
      phase.kiDrainPerSec > 0 &&
      f.state !== 'CHARGE_KI' &&
      f.state !== 'TRANSFORM' &&
      this.mode !== 'TRAINING'
    ) {
      f.ki = Math.max(0, f.ki - phase.kiDrainPerSec * dt);
      if (f.ki <= 0 && f.phaseIndex >= 3) {
        this.triggerDetransform(f, true);
      }
    }

    if (f.state !== 'GUARD' && f.state !== 'BLOCKSTUN') {
      f.guardMeter = Math.min(100, f.guardMeter + dt * 13);
    }

    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) {
        f.comboCount = 0;
        f.comboDamage = 0;
        f.comboRoute = [];
        f.comboRank = 'D';
      }
    }

    this.bufferInput(f, input, dt);

    if (
      f.state === 'IDLE' ||
      f.state === 'WALK' ||
      f.state === 'FLY' ||
      f.state === 'GUARD' ||
      f.state === 'CHARGE_KI'
    ) {
      if (Math.abs(opp.x - f.x) > 6) {
        f.facing = opp.x >= f.x ? 1 : -1;
      }
    }

    f.stateTimer += dt;

    switch (f.state) {
      case 'HITSTUN':
      case 'BLOCKSTUN':
      case 'PARRY_SUCCESS':
      case 'GUARD_BREAK': {
        if (f.stateTimer >= f.stateDuration) {
          f.state = f.grounded ? 'IDLE' : 'FLY';
          f.stateTimer = 0;
        }
        break;
      }
      case 'KNOCKBACK':
      case 'WALL_BOUNCE':
      case 'GROUND_BOUNCE': {
        // Smash through destructible buildings while flying backwards!
        if (Math.hypot(f.vx, f.vy) > 135) {
          this.checkBuildingImpactByFighter(f);
        }
        if (f.stateTimer >= f.stateDuration && f.grounded) {
          f.state = 'DOWNED';
          f.stateTimer = 0;
          f.stateDuration = 0.24;
        }
        break;
      }
      case 'DOWNED': {
        if (f.stateTimer >= f.stateDuration) {
          f.state = 'IDLE';
          f.invulnTimer = 0.25;
          f.stateTimer = 0;
        }
        break;
      }
      case 'DASH': {
        if (Math.floor(f.stateTimer * 50) !== Math.floor((f.stateTimer - dt) * 50)) {
          f.afterImages.push({
            x: f.x,
            y: f.y,
            facing: f.facing,
            state: f.state,
            moveId: null,
            phaseIndex: f.phaseIndex,
            alpha: 0.9,
            tint: phase.level > 0 ? phase.auraOuter : f.def.palette.kiPrimary,
          });
        }
        if (f.stateTimer >= f.stateDuration) {
          f.vx *= 0.45;
          f.state = f.grounded ? 'IDLE' : 'FLY';
          f.stateTimer = 0;
        }
        this.tryStartAttackFromBuffer(f, opp, input);
        break;
      }
      case 'TRANSFORM':
      case 'DETRANSFORM': {
        if (f.stateTimer >= f.stateDuration) {
          f.state = f.grounded ? 'IDLE' : 'FLY';
          f.stateTimer = 0;
        }
        break;
      }
      case 'ATTACK': {
        this.updateAttackState(f, opp, input);
        break;
      }
      case 'SPECIAL_CHARGE': {
        const move = f.moveId ? f.def.moves[f.moveId] : null;
        if (!move) {
          f.state = 'IDLE';
          break;
        }
        const origin = this.getTechniqueOrigin(f, move.technique);
        this.particles.emitTechniqueCharge(
          origin.x,
          origin.y,
          move.technique || 'KAMEHAMEHA',
          f.def.palette.kiPrimary,
          f.def.palette.kiSecondary
        );
        if (f.stateTimer * phase.speedMult >= move.startup) {
          this.fireSpecialTechnique(f, opp, move);
        }
        break;
      }
      case 'SPECIAL_FIRE': {
        if (f.stateTimer >= f.stateDuration) {
          f.state = f.grounded ? 'IDLE' : 'FLY';
          f.moveId = null;
          f.stateTimer = 0;
        }
        break;
      }
      case 'VICTORY':
      case 'DEFEAT': {
        break;
      }
      default: {
        this.handleNeutralControls(f, opp, input, dt);
        break;
      }
    }

    this.applyFighterPhysics(f, opp, dt);
  }

  private bufferInput(f: FighterRuntime, input: InputSnapshot, dt: number) {
    if (f.lastInputBuffer) {
      f.lastInputBuffer.timer -= dt;
      if (f.lastInputBuffer.timer <= 0) f.lastInputBuffer = null;
    }

    let action: BufferedAction | null = null;
    if (input.justDetransform || (input.justTransform && input.down)) action = 'DETRANSFORM';
    else if (input.justTransform) action = 'TRANSFORM';
    else if (input.justSuper && (input.down || input.up)) action = 'ULTRA';
    else if (input.justSuper) action = 'SUPER';
    else if (input.justSpecial && input.down) action = 'SPECIAL_ALT';
    else if (input.justSpecial) action = 'SPECIAL';
    else if (input.justVanish) action = 'VANISH';
    else if (input.justKi && input.up) action = 'KI_DISC';
    else if (input.justKi) action = 'KI_BLAST';
    else if (input.justHeavy && input.up) action = 'LAUNCHER';
    else if (input.justHeavy) action = 'HEAVY';
    else if (input.justLight) action = 'LIGHT';

    if (action) {
      f.lastInputBuffer = { action, timer: 0.16 };
    }
  }

  private consumeBuffer(f: FighterRuntime): BufferedAction | null {
    if (!f.lastInputBuffer) return null;
    const act = f.lastInputBuffer.action;
    f.lastInputBuffer = null;
    return act;
  }

  private handleNeutralControls(f: FighterRuntime, opp: FighterRuntime, input: InputSnapshot, dt: number) {
    const phase = this.getPhase(f);

    if (input.justGuard) {
      f.parryWindowTimer = 0.14;
    }
    if (input.guard) {
      f.state = 'GUARD';
      f.vx *= 0.78;
      return;
    }

    if (input.charge && f.grounded) {
      f.state = 'CHARGE_KI';
      f.vx *= 0.7;
      f.ki = Math.min(f.maxKi, f.ki + dt * 36);
      this.particles.emitKiCharge(
        f.x,
        f.y,
        phase.level > 0 ? phase.auraOuter : f.def.palette.kiPrimary,
        phase.auraInner
      );
      if (this.kiSoundCooldown <= 0) {
        sound.playKiChargeTick();
        this.kiSoundCooldown = 0.12;
      }
      return;
    }

    if (f.lastInputBuffer?.action === 'DETRANSFORM' && f.phaseIndex > 0) {
      this.consumeBuffer(f);
      this.triggerDetransform(f, false);
      return;
    }

    if (f.lastInputBuffer?.action === 'TRANSFORM') {
      const nextIdx = f.phaseIndex + 1;
      if (nextIdx < f.def.phases.length) {
        const nextPhase = f.def.phases[nextIdx];
        if (f.ki >= nextPhase.kiCostToEnter || f.awakening >= 100) {
          this.consumeBuffer(f);
          this.triggerTransformation(f, opp);
          return;
        }
      }
    }

    if (f.lastInputBuffer?.action === 'VANISH' && f.ki >= 18 && f.zVanishCooldown <= 0) {
      this.consumeBuffer(f);
      this.performZVanish(f, opp, false);
      return;
    }

    if (this.tryStartAttackFromBuffer(f, opp, input)) {
      return;
    }

    if (input.justDashLeft || input.justDashRight) {
      const dir = input.justDashRight ? 1 : -1;
      if (f.grounded || !f.airDashUsed) {
        f.state = 'DASH';
        f.stateTimer = 0;
        f.stateDuration = 0.17;
        f.vx = dir * f.def.dashSpeed * phase.speedMult;
        f.vy = f.grounded ? 0 : -15;
        if (!f.grounded) f.airDashUsed = true;
        sound.playDash();
        this.particles.emitWallOrGroundDebris(f.x, f.y, false);
        return;
      }
    }

    if (input.justJump) {
      if (f.grounded) {
        f.grounded = false;
        f.flying = false;
        f.vy = -f.def.jumpForce * Math.min(1.22, phase.speedMult);
        f.squashX = 0.82;
        f.squashY = 1.2;
        f.state = 'JUMP';
        this.particles.addRing(f.x, f.y, 18, '#cbd5e1', 0.18, 1.5);
      } else {
        f.flying = !f.flying;
        f.state = f.flying ? 'FLY' : 'JUMP';
        if (f.flying) f.vy = 0;
      }
    }

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f.flying) {
      const flySpeed = f.def.flySpeed * phase.speedMult;
      f.vx = moveDir * flySpeed;
      const vertDir = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      f.vy = vertDir * flySpeed * 0.85;
      f.state = 'FLY';
      const gy = this.world.getGroundYAt(f.x);
      if (f.y >= gy - 1 && input.down) {
        f.flying = false;
        f.grounded = true;
        f.y = gy;
        f.state = 'IDLE';
      }
    } else if (f.grounded) {
      const walkSpeed = f.def.walkSpeed * phase.speedMult;
      f.vx = moveDir * walkSpeed;
      f.state = moveDir !== 0 ? 'WALK' : 'IDLE';
    } else {
      f.vx += moveDir * f.def.walkSpeed * 2.5 * dt;
      f.vx = Math.max(-f.def.flySpeed * phase.speedMult, Math.min(f.def.flySpeed * phase.speedMult, f.vx));
      if (input.up && f.vy > 10) {
        f.flying = true;
        f.vy = 0;
        f.state = 'FLY';
      }
    }
  }

  private tryStartAttackFromBuffer(f: FighterRuntime, opp: FighterRuntime, input: InputSnapshot): boolean {
    const buf = f.lastInputBuffer?.action;
    if (!buf) return false;

    if (buf === 'ULTRA') {
      const ultra = f.def.moves.ULTRA_TECHNIQUE;
      if (f.ki >= ultra.kiCost && f.phaseIndex >= (ultra.minPhase ?? 0)) {
        this.consumeBuffer(f);
        this.startMove(f, 'ULTRA_TECHNIQUE');
        return true;
      } else if (f.ki >= f.def.moves.SUPER_TECHNIQUE.kiCost) {
        // Fallback to Super if phase/ki not enough for Ultra
        this.consumeBuffer(f);
        this.startMove(f, 'SUPER_TECHNIQUE');
        return true;
      }
    }
    if (buf === 'SUPER' && f.ki >= f.def.moves.SUPER_TECHNIQUE.kiCost) {
      this.consumeBuffer(f);
      this.startMove(f, 'SUPER_TECHNIQUE');
      return true;
    }
    if (buf === 'SPECIAL_ALT' && f.ki >= f.def.moves.SPECIAL_ALT.kiCost) {
      this.consumeBuffer(f);
      this.startMove(f, 'SPECIAL_ALT');
      return true;
    }
    if (buf === 'SPECIAL' && f.ki >= f.def.moves.SPECIAL_BEAM.kiCost) {
      this.consumeBuffer(f);
      this.startMove(f, 'SPECIAL_BEAM');
      return true;
    }
    if (buf === 'KI_DISC' && f.ki >= f.def.moves.KI_DISC.kiCost) {
      this.consumeBuffer(f);
      this.startMove(f, 'KI_DISC');
      return true;
    }
    if (buf === 'KI_BLAST' && f.ki >= f.def.moves.KI_BLAST.kiCost) {
      this.consumeBuffer(f);
      this.startMove(f, 'KI_BLAST');
      return true;
    }
    if (buf === 'LAUNCHER' || (buf === 'HEAVY' && input.up && f.grounded)) {
      this.consumeBuffer(f);
      this.startMove(f, 'LAUNCHER');
      return true;
    }
    if (buf === 'HEAVY') {
      this.consumeBuffer(f);
      this.startMove(f, f.grounded ? 'HEAVY' : 'AIR_HEAVY_SMASH');
      return true;
    }
    if (buf === 'LIGHT') {
      this.consumeBuffer(f);
      this.startMove(f, f.grounded ? 'LIGHT_1' : 'AIR_LIGHT');
      return true;
    }
    if (buf === 'VANISH' && (f.ki >= 18 || (f.def.id === 'goku' && opp.comboCount >= 3)) && f.zVanishCooldown <= 0) {
      this.consumeBuffer(f);
      this.performZVanish(f, opp, f.def.id === 'goku' && opp.comboCount >= 3);
      return true;
    }
    return false;
  }

  private startMove(f: FighterRuntime, moveId: MoveKind) {
    const move = f.def.moves[moveId];
    if (!move || f.ki < move.kiCost) return;

    f.ki = Math.max(0, f.ki - move.kiCost);
    f.moveId = moveId;
    f.moveHitLanded = false;
    f.stateTimer = 0;

    if (
      moveId === 'SPECIAL_BEAM' ||
      moveId === 'SPECIAL_ALT' ||
      moveId === 'SUPER_TECHNIQUE' ||
      moveId === 'ULTRA_TECHNIQUE'
    ) {
      f.state = 'SPECIAL_CHARGE';
      f.stateDuration = move.startup;
      f.vx *= 0.2;
      f.vy *= 0.2;
      sound.playBeamCharge();
      this.particles.addCallout(
        f.x,
        f.y - 64,
        move.name.toUpperCase() + '!',
        this.getPhase(f).level > 0 ? this.getPhase(f).auraOuter : f.def.palette.kiPrimary,
        1.05
      );
      return;
    }

    f.state = 'ATTACK';
    const speedScale = 1 / this.getPhase(f).speedMult;
    f.stateDuration = (move.startup + move.active + move.recovery) * speedScale;
    if (move.selfVelX) f.vx = f.facing * move.selfVelX;
    if (move.selfVelY) {
      f.vy = move.selfVelY;
      f.grounded = false;
      f.flying = false;
    }
  }

  private updateAttackState(f: FighterRuntime, opp: FighterRuntime, input: InputSnapshot) {
    const move = f.moveId ? f.def.moves[f.moveId] : null;
    if (!move) {
      f.state = f.grounded ? 'IDLE' : 'FLY';
      return;
    }

    const phase = this.getPhase(f);
    const speedScale = 1 / phase.speedMult;
    const startup = move.startup * speedScale;
    const active = move.active * speedScale;

    if ((move.id === 'KI_BLAST' || move.id === 'KI_DISC') && !f.moveHitLanded && f.stateTimer >= startup) {
      f.moveHitLanded = true;
      sound.playKiBlast();
      const isDisc = move.id === 'KI_DISC';
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerSlot: f.slot,
        x: f.x + f.facing * 22,
        y: f.y - 32,
        vx: f.facing * (isDisc ? 305 : 365),
        vy: 0,
        radius: isDisc ? 10 : 6,
        damage: move.damage * phase.powerMult,
        chipDamage: move.chipDamage * phase.powerMult,
        hitstun: move.hitstun,
        knockbackX: move.knockbackX,
        knockbackY: move.knockbackY,
        colorPrimary: isDisc ? '#fde047' : f.def.palette.kiPrimary,
        colorCore: '#ffffff',
        style: isDisc ? 'KI_DISC' : 'KI_ORB',
        life: 1.8,
        maxLife: 1.8,
        trailTimer: 0,
        piercing: isDisc,
      });
    }

    if (f.moveHitLanded || move.id === 'KI_BLAST' || move.id === 'KI_DISC') {
      const buf = f.lastInputBuffer?.action;
      if (buf) {
        let nextMove: MoveKind | null = null;
        if (buf === 'LIGHT' && move.id === 'LIGHT_1' && move.cancelInto.includes('LIGHT_2')) {
          nextMove = 'LIGHT_2';
        } else if (buf === 'HEAVY' && input.up && move.cancelInto.includes('LAUNCHER')) {
          nextMove = 'LAUNCHER';
        } else if (buf === 'HEAVY') {
          if (move.cancelInto.includes('HEAVY')) nextMove = 'HEAVY';
          else if (move.cancelInto.includes('AIR_HEAVY_SMASH')) nextMove = 'AIR_HEAVY_SMASH';
        } else if (buf === 'LAUNCHER' && move.cancelInto.includes('LAUNCHER')) {
          nextMove = 'LAUNCHER';
        } else if (buf === 'LIGHT' && move.cancelInto.includes('AIR_LIGHT')) {
          nextMove = 'AIR_LIGHT';
        } else if (buf === 'KI_BLAST' && move.cancelInto.includes('KI_BLAST') && f.ki >= f.def.moves.KI_BLAST.kiCost) {
          nextMove = 'KI_BLAST';
        } else if (buf === 'KI_DISC' && move.cancelInto.includes('KI_DISC') && f.ki >= f.def.moves.KI_DISC.kiCost) {
          nextMove = 'KI_DISC';
        } else if (buf === 'SPECIAL_ALT' && move.cancelInto.includes('SPECIAL_ALT') && f.ki >= f.def.moves.SPECIAL_ALT.kiCost) {
          nextMove = 'SPECIAL_ALT';
        } else if (buf === 'SPECIAL' && move.cancelInto.includes('SPECIAL_BEAM') && f.ki >= f.def.moves.SPECIAL_BEAM.kiCost) {
          nextMove = 'SPECIAL_BEAM';
        } else if (
          buf === 'ULTRA' &&
          move.cancelInto.includes('ULTRA_TECHNIQUE') &&
          f.ki >= f.def.moves.ULTRA_TECHNIQUE.kiCost &&
          f.phaseIndex >= (f.def.moves.ULTRA_TECHNIQUE.minPhase ?? 0)
        ) {
          nextMove = 'ULTRA_TECHNIQUE';
        } else if (buf === 'SUPER' && move.cancelInto.includes('SUPER_TECHNIQUE') && f.ki >= f.def.moves.SUPER_TECHNIQUE.kiCost) {
          nextMove = 'SUPER_TECHNIQUE';
        }

        if (nextMove) {
          this.consumeBuffer(f);
          this.startMove(f, nextMove);
          return;
        }

        if (move.id === 'LAUNCHER' && (input.justJump || buf === 'VANISH')) {
          if (buf === 'VANISH' && (f.ki >= 18 || f.def.id === 'goku')) {
            this.consumeBuffer(f);
            this.performZVanish(f, opp, f.def.id === 'goku');
            return;
          }
          f.vy = -f.def.jumpForce * 0.96;
          f.vx = f.facing * f.def.walkSpeed * 1.1;
          f.grounded = false;
          f.state = 'JUMP';
          f.moveId = null;
          return;
        }
      }
    }

    if (f.stateTimer >= startup + active + move.recovery * speedScale) {
      f.state = f.grounded ? 'IDLE' : 'FLY';
      f.moveId = null;
      f.stateTimer = 0;
    }
  }

  private getTechniqueOrigin(f: FighterRuntime, technique?: TechniqueStyle): { x: number; y: number } {
    if (technique === 'GENKIDAMA') {
      return { x: f.x, y: f.y - 84 };
    }
    if (
      technique === 'MAKANKOSAPPO' ||
      technique === 'MASENKO' ||
      technique === 'ORANGE_SPECIAL' ||
      technique === 'BEAST_CANNON'
    ) {
      return { x: f.x + f.facing * 16, y: f.y - 42 };
    }
    return { x: f.x + f.facing * 20, y: f.y - 31 };
  }

  private fireSpecialTechnique(f: FighterRuntime, opp: FighterRuntime, move: typeof f.def.moves.SPECIAL_BEAM) {
    const technique = move.technique || 'KAMEHAMEHA';
    const phase = this.getPhase(f);
    const dmgScale = phase.powerMult;

    // Instant Warp Kamehameha teleports behind opponent before firing!
    if (technique === 'WARP_KAMEHAMEHA') {
      this.performZVanish(f, opp, true);
    }

    const origin = this.getTechniqueOrigin(f, technique);

    if (technique === 'GENKIDAMA' || technique === 'BIG_BANG') {
      const isGenki = technique === 'GENKIDAMA';
      f.state = 'SPECIAL_FIRE';
      f.stateTimer = 0;
      f.stateDuration = move.recovery;
      sound.playBeamFire();
      const dx = opp.x - origin.x;
      const dy = (opp.y - 26) - origin.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const spd = isGenki ? 235 : 290;
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerSlot: f.slot,
        x: origin.x,
        y: origin.y,
        vx: (dx / dist) * spd,
        vy: (dy / dist) * spd,
        radius: isGenki ? 26 : 16,
        damage: move.damage * dmgScale,
        chipDamage: move.chipDamage * dmgScale,
        hitstun: move.hitstun,
        knockbackX: move.knockbackX,
        knockbackY: move.knockbackY,
        colorPrimary: isGenki ? '#38bdf8' : '#38bdf8',
        colorCore: '#f0f9ff',
        style: isGenki ? 'GENKIDAMA' : 'BIG_BANG',
        life: 3.2,
        maxLife: 3.2,
        trailTimer: 0,
      });
      this.shakeIntensity = Math.max(this.shakeIntensity, 7);
      return;
    }

    if (technique === 'DEMON_WAVE' || technique === 'FINAL_EXPLOSION') {
      // 360° Energy Explosion Dome shattering nearby buildings & terrain!
      const isFinal = technique === 'FINAL_EXPLOSION';
      f.state = 'SPECIAL_FIRE';
      f.stateTimer = 0;
      f.stateDuration = move.recovery + 0.15;
      sound.playExplosion();
      this.shakeIntensity = isFinal ? 13 : 9;
      const radius = isFinal ? 155 : 95;

      this.projectiles.push({
        id: this.nextEntityId++,
        ownerSlot: f.slot,
        x: f.x,
        y: f.y - 24,
        vx: 0,
        vy: 0,
        radius,
        damage: move.damage * dmgScale,
        chipDamage: move.chipDamage * dmgScale,
        hitstun: move.hitstun,
        knockbackX: move.knockbackX,
        knockbackY: move.knockbackY,
        colorPrimary: isFinal ? '#fde047' : '#4ade80',
        colorCore: '#ffffff',
        style: 'EXPLOSION_DOME',
        life: 0.42,
        maxLife: 0.42,
        trailTimer: 0,
        piercing: true,
      });

      this.world.carveTerrain(f.x, radius * 0.9, isFinal ? 26 : 15, true);
      this.damageBuildingsInRadius(f.x, radius * 1.15, isFinal ? 260 : 140);
      return;
    }

    if (technique === 'HELLZONE') {
      f.state = 'SPECIAL_FIRE';
      f.stateTimer = 0;
      f.stateDuration = move.recovery;
      sound.playBeamFire();
      for (let i = 0; i < 6; i++) {
        const angle = -0.9 + i * 0.36;
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerSlot: f.slot,
          x: origin.x + f.facing * 8,
          y: origin.y - 16 + i * 6,
          vx: f.facing * Math.cos(angle) * 235,
          vy: Math.sin(angle) * 180,
          radius: 8,
          damage: (move.damage * dmgScale) / 3.8,
          chipDamage: (move.chipDamage * dmgScale) / 4,
          hitstun: 0.34,
          knockbackX: 120,
          knockbackY: -95,
          colorPrimary: '#4ade80',
          colorCore: '#fef08a',
          style: 'HELLZONE',
          life: 2.5,
          maxLife: 2.5,
          homing: true,
          targetSlot: opp.slot,
          trailTimer: 0,
        });
      }
      return;
    }

    if (technique === 'SOARING_FIST') {
      // Gohan dashes forward/upward and fires downward Masenko!
      f.vx = f.facing * 260;
      f.vy = -120;
      f.grounded = false;
    }

    // Continuous Beam Techniques
    f.state = 'SPECIAL_FIRE';
    f.stateTimer = 0;
    f.stateDuration = move.active + move.recovery;
    sound.playBeamFire();
    const isUltra =
      technique === 'FINAL_FLASH' ||
      technique === 'FATHER_SON_KAME' ||
      technique === 'ORANGE_SPECIAL' ||
      technique === 'BEAST_CANNON' ||
      technique === 'ULTRA_INSTINCT_SURGE';

    this.shakeIntensity = Math.max(this.shakeIntensity, isUltra ? 10 : 6);

    const beamColor =
      technique === 'FINAL_FLASH'
        ? '#facc15'
        : technique === 'ORANGE_SPECIAL'
        ? '#f97316'
        : technique === 'BEAST_CANNON'
        ? '#d946ef'
        : technique === 'ULTRA_INSTINCT_SURGE'
        ? '#e2e8f0'
        : technique === 'FATHER_SON_KAME'
        ? '#38bdf8'
        : f.def.palette.kiPrimary;

    const beamSec =
      technique === 'FINAL_FLASH'
        ? '#ea580c'
        : technique === 'ORANGE_SPECIAL'
        ? '#dc2626'
        : technique === 'BEAST_CANNON'
        ? '#ef4444'
        : technique === 'ULTRA_INSTINCT_SURGE'
        ? '#38bdf8'
        : technique === 'FATHER_SON_KAME'
        ? '#f59e0b'
        : f.def.palette.kiSecondary;

    this.beams.push({
      id: this.nextEntityId++,
      ownerSlot: f.slot,
      technique,
      originX: origin.x,
      originY: origin.y,
      dir: f.facing,
      length: 30,
      maxLength: 920,
      thickness:
        (technique === 'MAKANKOSAPPO' ? 9 : isUltra ? 26 : 16) + phase.level * 1.4,
      damagePerTick: (move.damage * dmgScale) / 6,
      tickTimer: 0,
      life: move.active,
      maxLife: move.active,
      colorPrimary: beamColor,
      colorSecondary: beamSec,
      colorCore: '#ffffff',
      clashing: false,
    });
  }

  private performZVanish(f: FighterRuntime, opp: FighterRuntime, freeComboCancel: boolean) {
    if (!freeComboCancel) {
      f.ki = Math.max(0, f.ki - 18);
    }
    f.zVanishCooldown = 0.42;
    sound.playVanish();

    f.afterImages.push({
      x: f.x,
      y: f.y,
      facing: f.facing,
      state: f.state,
      moveId: f.moveId,
      phaseIndex: f.phaseIndex,
      alpha: 1,
      tint: '#ffffff',
    });
    this.particles.addRing(f.x, f.y - 26, 26, '#f8fafc', 0.18, 2);

    const destX = Math.max(LEFT_WALL + 16, Math.min(RIGHT_WALL - 16, opp.x + opp.facing * -34));
    f.x = destX;
    f.y = opp.y;
    f.vx = 0;
    f.vy = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.grounded = opp.grounded;
    f.flying = !opp.grounded;
    f.state = opp.grounded ? 'IDLE' : 'FLY';
    f.moveId = null;
    f.invulnTimer = 0.16;

    this.particles.addRing(f.x, f.y - 26, 24, f.def.palette.kiPrimary, 0.2, 2);
    if (!freeComboCancel) {
      this.particles.addCallout(f.x, f.y - 58, 'Z-VANISH', '#e0f2fe', 0.95);
    }
  }

  private triggerTransformation(f: FighterRuntime, opp: FighterRuntime) {
    const nextIdx = Math.min(f.def.phases.length - 1, f.phaseIndex + 1);
    const nextPhase = f.def.phases[nextIdx];
    if (nextIdx === f.phaseIndex) return;

    f.phaseIndex = nextIdx;
    f.ki = Math.max(15, f.ki - (f.awakening >= 100 ? 0 : nextPhase.kiCostToEnter * 0.65));
    f.awakening = 0;
    f.state = 'TRANSFORM';
    f.stateTimer = 0;
    f.stateDuration = 0.42;
    f.invulnTimer = 0.55;
    f.vx = 0;
    f.vy = 0;
    sound.playTransform();
    this.shakeIntensity = 9 + nextIdx * 0.8;
    this.hitstopTimer = 0.08;

    this.particles.addRing(f.x, f.y - 24, 85 + nextIdx * 8, nextPhase.auraOuter, 0.42, 3);
    this.particles.emitWallOrGroundDebris(f.x, f.y, false);
    this.world.carveTerrain(f.x, 38 + nextIdx * 5, 7 + nextIdx * 2, false);
    this.particles.addCallout(
      f.x,
      f.y - 68,
      `¡FASE ${nextIdx}: ${nextPhase.name.toUpperCase()}!`,
      nextPhase.auraOuter,
      1.15
    );

    if (Math.hypot(opp.x - f.x, opp.y - f.y) < 78 && opp.invulnTimer <= 0) {
      const dir = opp.x >= f.x ? 1 : -1;
      opp.vx = dir * (220 + nextIdx * 18);
      opp.vy = -135;
      opp.grounded = false;
      opp.state = 'KNOCKBACK';
      opp.stateTimer = 0;
      opp.stateDuration = 0.38;
    }
  }

  private triggerDetransform(f: FighterRuntime, forced: boolean) {
    if (f.phaseIndex <= 0) return;
    const prevPhase = this.getPhase(f);
    f.phaseIndex = forced ? 0 : f.phaseIndex - 1;
    if (!forced) {
      f.ki = Math.min(f.maxKi, f.ki + 20);
      f.guardMeter = Math.min(100, f.guardMeter + 25);
    }
    f.state = 'DETRANSFORM';
    f.stateTimer = 0;
    f.stateDuration = 0.25;
    sound.playVanish();
    this.particles.addRing(f.x, f.y - 26, 46, prevPhase.auraOuter, 0.3, 2);
    this.particles.addCallout(
      f.x,
      f.y - 60,
      forced ? '¡KI AGOTADO!' : `DESTRANSFORMACIÓN → ${this.getPhase(f).shortName.toUpperCase()}`,
      '#94a3b8',
      0.95
    );
  }

  private applyFighterPhysics(f: FighterRuntime, opp: FighterRuntime, dt: number) {
    if (f.state === 'KNOCKBACK' || f.state === 'WALL_BOUNCE' || f.state === 'GROUND_BOUNCE') {
      f.vx *= Math.pow(0.96, dt * 60);
    }

    const ignoreGravity =
      f.grounded ||
      f.flying ||
      f.state === 'DASH' ||
      f.state === 'SPECIAL_CHARGE' ||
      f.state === 'SPECIAL_FIRE' ||
      f.state === 'TRANSFORM' ||
      f.state === 'DETRANSFORM';

    if (!ignoreGravity) {
      f.vy += GRAVITY * f.def.weight * dt;
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y < 46) {
      f.y = 46;
      if (f.vy < 0) f.vy = 0;
    }

    if (f.x <= LEFT_WALL) {
      f.x = LEFT_WALL;
      if ((f.state === 'KNOCKBACK' || f.state === 'HITSTUN') && f.vx < -140) {
        this.triggerWallBounce(f, opp, -1);
      } else {
        f.vx = 0;
      }
    } else if (f.x >= RIGHT_WALL) {
      f.x = RIGHT_WALL;
      if ((f.state === 'KNOCKBACK' || f.state === 'HITSTUN') && f.vx > 140) {
        this.triggerWallBounce(f, opp, 1);
      } else {
        f.vx = 0;
      }
    }

    // Follow real deformed terrain height!
    const groundY = this.world.getGroundYAt(f.x);
    if (f.y >= groundY) {
      const impactVy = f.vy;
      f.y = groundY;
      f.grounded = true;
      f.flying = false;
      f.airDashUsed = false;

      if (f.state === 'KNOCKBACK' && impactVy > 165) {
        this.triggerGroundBounce(f);
      } else {
        if (impactVy > 135) {
          f.squashX = 1.24;
          f.squashY = 0.78;
          this.particles.addRing(f.x, groundY, 18, '#94a3b8', 0.16, 1.5);
        }
        f.vy = 0;
        if (f.state === 'JUMP' || f.state === 'FLY') {
          f.state = 'IDLE';
        }
      }
    } else {
      f.grounded = false;
    }
  }

  private triggerWallBounce(f: FighterRuntime, opp: FighterRuntime, wallSide: -1 | 1) {
    sound.playExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    this.hitstopTimer = 0.055;
    f.state = 'WALL_BOUNCE';
    f.stateTimer = 0;
    f.stateDuration = 0.42;
    f.vx = -wallSide * 165;
    f.vy = -195;
    f.grounded = false;
    f.squashX = 0.72;
    f.squashY = 1.28;
    this.particles.emitWallOrGroundDebris(f.x, f.y - 24, true, wallSide);
    this.particles.addCallout(f.x - wallSide * 26, f.y - 50, '¡IMPACTO!', '#fb923c', 1);
    opp.comboTimer = Math.max(opp.comboTimer, 1.25);
  }

  private triggerGroundBounce(f: FighterRuntime) {
    sound.playExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    this.hitstopTimer = 0.05;
    f.state = 'GROUND_BOUNCE';
    f.stateTimer = 0;
    f.stateDuration = 0.36;
    f.vy = -225;
    f.vx *= 0.45;
    f.grounded = false;
    f.squashX = 1.35;
    f.squashY = 0.68;
    this.world.carveTerrain(f.x, 34, 14, false);
    this.particles.emitWallOrGroundDebris(f.x, f.y, false);
    this.particles.addCallout(f.x, f.y - 46, '¡CRÁTER!', '#facc15', 1);
  }

  private checkBuildingImpactByFighter(f: FighterRuntime) {
    const hurt = this.getHurtbox(f);
    for (const obj of this.world.objects) {
      if (obj.destroyed) continue;
      const objRect: Rect = {
        x: obj.x - obj.width * 0.5,
        y: obj.baseY - obj.height + obj.collapseOffset,
        w: obj.width,
        h: obj.height - obj.collapseOffset,
      };
      if (rectsOverlap(hurt, objRect)) {
        this.damageBuilding(obj, 75, f.x, f.y - 24);
        f.vx *= 0.68;
        f.hp = Math.max(1, f.hp - 12);
        this.checkArmorWearProgression(f);
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        break;
      }
    }
  }

  private damageBuildingsInRadius(centerX: number, radius: number, damage: number) {
    for (const obj of this.world.objects) {
      if (obj.destroyed) continue;
      if (Math.abs(obj.x - centerX) <= radius + obj.width * 0.5) {
        this.damageBuilding(obj, damage, obj.x, obj.baseY - 24);
      }
    }
  }

  private damageBuilding(obj: DestructibleObject, dmg: number, hitX: number, hitY: number) {
    if (obj.destroyed) return;
    obj.hp = Math.max(0, obj.hp - dmg);
    obj.shakeTimer = 0.18;
    const isNowDestroyed = obj.hp <= 0;
    if (isNowDestroyed) {
      obj.destroyed = true;
      sound.playExplosion();
      this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
      this.particles.addCallout(obj.x, obj.baseY - obj.height * 0.6, '¡DESTRUIDO!', '#fb923c', 0.95);
    }
    this.particles.emitBuildingRubble(
      hitX,
      hitY,
      obj.width,
      obj.height,
      obj.primaryColor,
      obj.secondaryColor,
      isNowDestroyed
    );
  }

  private resolvePushboxCollision() {
    if (this.p1.state === 'DOWNED' || this.p2.state === 'DOWNED') return;
    const dx = this.p2.x - this.p1.x;
    const dy = Math.abs(this.p2.y - this.p1.y);
    const minDist = 24;
    if (dy < 44 && Math.abs(dx) < minDist) {
      const overlap = (minDist - Math.abs(dx)) * 0.5;
      const sign = dx >= 0 ? 1 : -1;
      this.p1.x = Math.max(LEFT_WALL, this.p1.x - sign * overlap);
      this.p2.x = Math.min(RIGHT_WALL, this.p2.x + sign * overlap);
    }
  }

  public getHurtbox(f: FighterRuntime): Rect {
    if (f.state === 'DOWNED') {
      return { x: f.x - 22, y: f.y - 14, w: 44, h: 14 };
    }
    return { x: f.x - 12, y: f.y - 52, w: 24, h: 52 };
  }

  public getActiveHitbox(f: FighterRuntime): Rect | null {
    if (f.state !== 'ATTACK' || !f.moveId) return null;
    const move = f.def.moves[f.moveId];
    if (!move || move.id === 'KI_BLAST' || move.id === 'KI_DISC') return null;

    const speedScale = 1 / this.getPhase(f).speedMult;
    const s = move.startup * speedScale;
    const a = move.active * speedScale;
    if (f.stateTimer < s || f.stateTimer >= s + a) return null;

    const hb = move.hitboxOffset;
    const rx = f.facing === 1 ? f.x + hb.x - hb.w * 0.5 : f.x - hb.x - hb.w * 0.5;
    return { x: rx, y: f.y + hb.y, w: hb.w, h: hb.h };
  }

  private resolveMeleeCombat() {
    const hb1 = this.getActiveHitbox(this.p1);
    const hb2 = this.getActiveHitbox(this.p2);

    if (hb1 && hb2 && !this.p1.moveHitLanded && !this.p2.moveHitLanded && rectsOverlap(hb1, hb2)) {
      this.p1.moveHitLanded = true;
      this.p2.moveHitLanded = true;
      const midX = (this.p1.x + this.p2.x) * 0.5;
      const midY = (this.p1.y + this.p2.y) * 0.5 - 30;
      sound.playParry();
      this.hitstopTimer = 0.085;
      this.shakeIntensity = 7;
      this.p1.vx = -this.p1.facing * 185;
      this.p2.vx = -this.p2.facing * 185;
      this.particles.emitHitSparks(midX, midY, 1, '#fef08a', true);
      this.particles.emitHitSparks(midX, midY, -1, '#38bdf8', true);
      this.particles.addRing(midX, midY, 50, '#ffffff', 0.25, 3);
      this.particles.addCallout(midX, midY - 22, '¡CHOQUE!', '#ffffff', 1.15);
      return;
    }

    if (hb1 && !this.p1.moveHitLanded && rectsOverlap(hb1, this.getHurtbox(this.p2))) {
      this.applyMeleeHit(this.p1, this.p2);
    }
    if (hb2 && !this.p2.moveHitLanded && rectsOverlap(hb2, this.getHurtbox(this.p1))) {
      this.applyMeleeHit(this.p2, this.p1);
    }
  }

  private applyMeleeHit(att: FighterRuntime, def: FighterRuntime) {
    if (def.invulnTimer > 0 || !att.moveId) return;
    const defPhase = this.getPhase(def);

    // Ultra Instinct automatic partial dodge!
    if (
      defPhase.autoDodgeChance &&
      def.state !== 'HITSTUN' &&
      def.state !== 'KNOCKBACK' &&
      Math.random() < defPhase.autoDodgeChance
    ) {
      att.moveHitLanded = true;
      def.invulnTimer = 0.24;
      sound.playVanish();
      def.afterImages.push({
        x: def.x,
        y: def.y,
        facing: def.facing,
        state: def.state,
        moveId: null,
        phaseIndex: def.phaseIndex,
        alpha: 1,
        tint: '#e2e8f0',
      });
      def.x = Math.max(LEFT_WALL + 14, Math.min(RIGHT_WALL - 14, def.x - att.facing * 26));
      this.particles.addCallout(def.x, def.y - 62, '¡ESQUIVA INSTINTIVA!', '#e2e8f0', 0.95);
      return;
    }

    const move = att.def.moves[att.moveId];
    att.moveHitLanded = true;
    const attPhase = this.getPhase(att);

    const hitX = (att.x + def.x) * 0.5;
    const hitY = def.y - 30;

    const isGuarding =
      def.state === 'GUARD' ||
      def.state === 'BLOCKSTUN' ||
      (def.parryWindowTimer > 0 && def.state !== 'HITSTUN');

    if (isGuarding && !move.isOverhead) {
      if (def.parryWindowTimer > 0) {
        sound.playParry();
        this.hitstopTimer = 0.07;
        def.state = 'PARRY_SUCCESS';
        def.stateTimer = 0;
        def.stateDuration = 0.14;
        def.ki = Math.min(def.maxKi, def.ki + 20);
        att.vx = -att.facing * 100;
        this.particles.addRing(hitX, hitY, 36, '#fde047', 0.25, 3);
        this.particles.addCallout(def.x, def.y - 56, '¡PARRY!', '#fde047', 1.1);
        return;
      }

      sound.playGuard();
      this.hitstopTimer = move.hitstop * 0.65;
      def.hp = Math.max(1, def.hp - Math.round(move.chipDamage * attPhase.powerMult));
      def.guardMeter = Math.max(0, def.guardMeter - move.damage * attPhase.powerMult * 0.42);
      def.vx = att.facing * (move.knockbackX * 0.42);
      this.particles.emitHitSparks(hitX, hitY, att.facing, '#38bdf8', false);

      if (def.guardMeter <= 0) {
        sound.playExplosion();
        def.state = 'GUARD_BREAK';
        def.stateTimer = 0;
        def.stateDuration = 0.72;
        def.guardMeter = 100;
        this.particles.addRing(def.x, def.y - 28, 44, '#ef4444', 0.3, 3);
        this.particles.addCallout(def.x, def.y - 58, '¡GUARDIA ROTA!', '#ef4444', 1.1);
      } else {
        def.state = 'BLOCKSTUN';
        def.stateTimer = 0;
        def.stateDuration = move.blockstun;
      }
      return;
    }

    const isHeavy = move.id === 'HEAVY' || move.id === 'AIR_HEAVY_SMASH' || move.id === 'LAUNCHER';
    sound.playHit(isHeavy);

    att.comboCount += 1;
    att.comboTimer = 1.38;
    const scaling = Math.max(0.38, 1 - (att.comboCount - 1) * 0.06);
    const finalDamage = Math.round(move.damage * scaling * attPhase.powerMult);

    att.comboDamage += finalDamage;
    att.comboRoute.push(move.name);
    if (att.comboRoute.length > 6) att.comboRoute.shift();
    att.comboRank = this.computeComboRank(att.comboCount);

    def.hp = Math.max(0, def.hp - finalDamage);
    def.hitFlashTimer = 0.09;
    def.squashX = 0.78;
    def.squashY = 1.22;
    this.checkArmorWearProgression(def);

    att.ki = Math.min(att.maxKi, att.ki + move.kiGainOnHit);
    att.awakening = Math.min(100, att.awakening + 7);
    def.awakening = Math.min(100, def.awakening + (def.def.id === 'gohan' ? 15 : 8));

    const kbScale = 0.9 + attPhase.powerMult * 0.14;
    def.vx = att.facing * ((move.knockbackX * kbScale) / def.def.weight);
    def.vy = (move.knockbackY * kbScale) / def.def.weight;
    if (def.vy < -15) def.grounded = false;

    def.state = move.causesWallBounce || move.causesGroundBounce || move.isLauncher ? 'KNOCKBACK' : 'HITSTUN';
    def.stateTimer = 0;
    def.stateDuration = move.hitstun;
    def.moveId = null;

    this.hitstopTimer = move.hitstop;
    this.shakeIntensity = Math.max(this.shakeIntensity, isHeavy ? 6 : 2.5);

    const sparkCol = attPhase.hasLightning && attPhase.lightningColor ? attPhase.lightningColor : move.sparkColor;
    this.particles.emitHitSparks(hitX, hitY, att.facing, sparkCol, isHeavy);

    if (def.hp <= 0) {
      this.handleKo(att, def);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0 || p.x < -60 || p.x > WORLD_WIDTH + 60) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.homing && p.targetSlot) {
        const target = p.targetSlot === 1 ? this.p1 : this.p2;
        const dx = target.x - p.x;
        const dy = (target.y - 26) - p.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        p.vx += (dx / dist) * 440 * dt;
        p.vy += (dy / dist) * 440 * dt;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 260) {
          p.vx = (p.vx / spd) * 260;
          p.vy = (p.vy / spd) * 260;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.trailTimer += dt;
      if (p.trailTimer >= 0.03 && p.style !== 'EXPLOSION_DOME') {
        p.trailTimer = 0;
        this.particles.spawn({
          x: p.x + (Math.random() - 0.5) * p.radius,
          y: p.y + (Math.random() - 0.5) * p.radius,
          vx: -p.vx * 0.15,
          vy: (Math.random() - 0.5) * 25,
          size: p.style === 'GENKIDAMA' || p.style === 'BIG_BANG' ? 3 : 2,
          color: p.colorPrimary,
          maxLife: 0.22,
          shape: 'MOTE',
        });
      }

      // Check Building Collisions for Projectiles!
      const pRect: Rect = {
        x: p.x - p.radius,
        y: p.y - p.radius,
        w: p.radius * 2,
        h: p.radius * 2,
      };
      let hitBuilding = false;
      if (p.style !== 'EXPLOSION_DOME') {
        for (const obj of this.world.objects) {
          if (obj.destroyed) continue;
          const objRect: Rect = {
            x: obj.x - obj.width * 0.5,
            y: obj.baseY - obj.height + obj.collapseOffset,
            w: obj.width,
            h: obj.height - obj.collapseOffset,
          };
          if (rectsOverlap(pRect, objRect)) {
            this.damageBuilding(obj, p.damage * 1.15, p.x, p.y);
            if (!p.piercing) {
              hitBuilding = true;
              break;
            }
          }
        }
      }
      if (hitBuilding) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Ground detonation & crater carving
      const gy = this.world.getGroundYAt(p.x);
      if (p.style !== 'EXPLOSION_DOME' && p.y >= gy - p.radius * 0.4) {
        sound.playExplosion();
        const craterR = p.style === 'GENKIDAMA' ? 75 : p.style === 'BIG_BANG' ? 58 : 24;
        const craterD = p.style === 'GENKIDAMA' ? 28 : p.style === 'BIG_BANG' ? 20 : 8;
        this.world.carveTerrain(p.x, craterR, craterD, true);
        this.particles.emitWallOrGroundDebris(p.x, gy, false);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Projectile vs Opponent Hurtbox
      const target = p.ownerSlot === 1 ? this.p2 : this.p1;
      const owner = p.ownerSlot === 1 ? this.p1 : this.p2;
      const hurt = this.getHurtbox(target);

      if (target.invulnTimer <= 0 && rectsOverlap(pRect, hurt)) {
        this.applyEnergyHit(
          owner,
          target,
          p.x,
          p.y,
          p.vx >= 0 ? 1 : -1,
          p.damage,
          p.chipDamage,
          p.hitstun,
          p.knockbackX,
          p.knockbackY,
          p.colorPrimary,
          p.style === 'GENKIDAMA' || p.style === 'BIG_BANG' || p.style === 'EXPLOSION_DOME'
        );
        if (p.style !== 'EXPLOSION_DOME') {
          this.projectiles.splice(i, 1);
        } else {
          // Explosion dome hits once
          p.ownerSlot = target.slot; // prevent multi-frame hits on same target
        }
      }
    }
  }

  private updateBeams(dt: number) {
    if (this.beams.length >= 2 && !this.beamClash.active) {
      const b1 = this.beams.find((b) => b.ownerSlot === 1);
      const b2 = this.beams.find((b) => b.ownerSlot === 2);
      if (b1 && b2 && b1.dir !== b2.dir && Math.abs(b1.originY - b2.originY) < 36) {
        const b1Tip = b1.originX + b1.dir * b1.length;
        const b2Tip = b2.originX + b2.dir * b2.length;
        const crossed = b1.dir > 0 ? b1Tip >= b2Tip : b1Tip <= b2Tip;
        if (crossed) {
          this.startBeamClash(b1, b2);
          return;
        }
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
        continue;
      }

      b.length = Math.min(b.maxLength, b.length + 1750 * dt);
      this.particles.emitBeamParticles(b);

      const beamMinX = b.dir > 0 ? b.originX : b.originX - b.length;
      const beamRect: Rect = {
        x: beamMinX,
        y: b.originY - b.thickness * 0.75,
        w: b.length,
        h: b.thickness * 1.5,
      };

      // Carve scorch & crater along ground if beam passes low
      const sampleX = b.originX + b.dir * (Math.random() * b.length);
      const gy = this.world.getGroundYAt(sampleX);
      if (b.originY + b.thickness > gy - 12 && Math.random() > 0.55) {
        this.world.carveTerrain(sampleX, 18, 4, true);
      }

      b.tickTimer -= dt;
      if (b.tickTimer <= 0) {
        b.tickTimer = 0.095;

        // Shred buildings caught inside the beam!
        for (const obj of this.world.objects) {
          if (obj.destroyed) continue;
          const objRect: Rect = {
            x: obj.x - obj.width * 0.5,
            y: obj.baseY - obj.height + obj.collapseOffset,
            w: obj.width,
            h: obj.height - obj.collapseOffset,
          };
          if (rectsOverlap(beamRect, objRect)) {
            this.damageBuilding(obj, 42, obj.x, b.originY);
          }
        }

        const owner = b.ownerSlot === 1 ? this.p1 : this.p2;
        const target = b.ownerSlot === 1 ? this.p2 : this.p1;
        if (target.invulnTimer <= 0 && rectsOverlap(beamRect, this.getHurtbox(target))) {
          this.applyEnergyHit(
            owner,
            target,
            target.x,
            b.originY,
            b.dir,
            b.damagePerTick,
            b.damagePerTick * 0.22,
            0.3,
            115,
            -40,
            b.colorPrimary,
            b.life < 0.14
          );
        }
      }
    }
  }

  private startBeamClash(b1: ActiveBeam, b2: ActiveBeam) {
    this.beamClash.active = true;
    this.beamClash.p1BeamId = b1.id;
    this.beamClash.p2BeamId = b2.id;
    this.beamClash.clashX = (this.p1.x + this.p2.x) * 0.5;
    this.beamClash.clashY = (b1.originY + b2.originY) * 0.5;
    this.beamClash.balance = 0;
    this.beamClash.timer = 3.2;
    this.beamClash.p1Mashes = 0;
    this.beamClash.p2Mashes = 0;

    b1.clashing = true;
    b2.clashing = true;
    b1.originY = this.beamClash.clashY;
    b2.originY = this.beamClash.clashY;

    this.p1.state = 'BEAM_CLASH';
    this.p2.state = 'BEAM_CLASH';
    sound.playExplosion();
    this.shakeIntensity = 10;
    this.setAnnouncement('¡CHOQUE DE PODERES!', 1.2);
  }

  private updateBeamClash(dt: number, in1: InputSnapshot, in2: InputSnapshot) {
    const b1 = this.beams.find((b) => b.id === this.beamClash.p1BeamId);
    const b2 = this.beams.find((b) => b.id === this.beamClash.p2BeamId);
    if (!b1 || !b2) {
      this.resetBeamClash();
      return;
    }

    this.beamClash.timer -= dt;
    this.shakeIntensity = 6.5;

    const p1Mult = this.getPhase(this.p1).powerMult;
    const p2Mult = this.getPhase(this.p2).powerMult;

    if (in1.justLight || in1.justHeavy || in1.justSpecial || in1.justKi) {
      this.beamClash.p1Mashes += 1;
      this.beamClash.balance += 0.085 * p1Mult;
      sound.playClashPulse();
    }
    if (in2.justLight || in2.justHeavy || in2.justSpecial || in2.justKi) {
      this.beamClash.p2Mashes += 1;
      this.beamClash.balance -= 0.085 * p2Mult;
      sound.playClashPulse();
    }

    if (this.p1.isAi && Math.random() < dt * 7.5) {
      this.beamClash.balance += 0.08 * p1Mult;
    }
    if (this.p2.isAi) {
      const rate = this.difficulty === 'LEYENDA' ? 10.5 : this.difficulty === 'GUERRERO' ? 7.8 : 4.5;
      if (Math.random() < dt * rate) {
        this.beamClash.balance -= 0.08 * p2Mult;
      }
    }

    this.beamClash.balance = Math.max(-1, Math.min(1, this.beamClash.balance));
    const span = Math.abs(this.p2.x - this.p1.x) - 48;
    this.beamClash.clashX = (this.p1.x + this.p2.x) * 0.5 + this.beamClash.balance * (span * 0.48);

    b1.length = Math.max(14, Math.abs(this.beamClash.clashX - b1.originX));
    b2.length = Math.max(14, Math.abs(this.beamClash.clashX - b2.originX));
    b1.life = Math.max(0.5, b1.life);
    b2.life = Math.max(0.5, b2.life);

    this.particles.emitClashExplosion(this.beamClash, b1.colorPrimary, b2.colorPrimary);
    this.world.carveTerrain(this.beamClash.clashX, 34, dt * 16, true);

    if (Math.abs(this.beamClash.balance) >= 0.94 || this.beamClash.timer <= 0) {
      const p1Won = this.beamClash.balance >= 0;
      const winner = p1Won ? this.p1 : this.p2;
      const loser = p1Won ? this.p2 : this.p1;
      const winBeam = p1Won ? b1 : b2;
      const loseBeam = p1Won ? b2 : b1;

      this.beams = this.beams.filter((b) => b.id !== loseBeam.id);
      winBeam.clashing = false;
      winBeam.life = 0.38;
      winBeam.length = 920;

      this.resetBeamClash();
      winner.state = 'SPECIAL_FIRE';
      winner.stateTimer = 0;
      winner.stateDuration = 0.35;

      sound.playExplosion();
      this.shakeIntensity = 13;
      this.hitstopTimer = 0.1;
      this.damageBuildingsInRadius(loser.x, 110, 220);
      this.applyEnergyHit(
        winner,
        loser,
        loser.x,
        loser.y - 26,
        winner.facing,
        215 * this.getPhase(winner).powerMult,
        0,
        0.68,
        380,
        -185,
        winBeam.colorPrimary,
        true
      );
      this.particles.addCallout(loser.x, loser.y - 60, '¡IMPACTO TOTAL!', '#fde047', 1.25);
    }
  }

  private applyEnergyHit(
    att: FighterRuntime,
    def: FighterRuntime,
    hitX: number,
    hitY: number,
    dir: 1 | -1,
    damage: number,
    chipDamage: number,
    hitstun: number,
    kbX: number,
    kbY: number,
    color: string,
    heavy: boolean
  ) {
    const isGuarding = def.state === 'GUARD' || def.state === 'BLOCKSTUN';
    if (isGuarding) {
      sound.playGuard();
      def.hp = Math.max(1, def.hp - chipDamage);
      def.guardMeter = Math.max(0, def.guardMeter - chipDamage * 1.3);
      def.vx = dir * kbX * 0.32;
      def.state = 'BLOCKSTUN';
      def.stateTimer = 0;
      def.stateDuration = 0.16;
      this.particles.emitHitSparks(hitX, hitY, dir, '#38bdf8', false);
      return;
    }

    sound.playHit(heavy);
    att.comboCount += 1;
    att.comboTimer = 1.32;
    const finalDmg = Math.round(damage * Math.max(0.45, 1 - (att.comboCount - 1) * 0.04));
    att.comboDamage += finalDmg;
    att.comboRank = this.computeComboRank(att.comboCount);

    def.hp = Math.max(0, def.hp - finalDmg);
    def.hitFlashTimer = 0.085;
    this.checkArmorWearProgression(def);

    // Devastating hits can force de-transformation if defender is low on Ki!
    if (heavy && def.phaseIndex > 0 && def.ki < 12 && Math.random() < 0.45) {
      this.triggerDetransform(def, true);
    }

    def.vx = dir * (kbX / def.def.weight);
    def.vy = kbY / def.def.weight;
    if (def.vy < -10) def.grounded = false;
    def.state = heavy ? 'KNOCKBACK' : 'HITSTUN';
    def.stateTimer = 0;
    def.stateDuration = hitstun;
    def.moveId = null;

    this.particles.emitHitSparks(hitX, hitY, dir, color, heavy);
    if (heavy) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 9);
      this.world.carveTerrain(def.x, 42, 16, true);
    }

    if (def.hp <= 0) {
      this.handleKo(att, def);
    }
  }

  private computeComboRank(hits: number): FighterRuntime['comboRank'] {
    if (hits >= 10) return 'Z';
    if (hits >= 7) return 'S';
    if (hits >= 5) return 'A';
    if (hits >= 3) return 'B';
    if (hits >= 2) return 'C';
    return 'D';
  }

  private handleKo(winner: FighterRuntime, loser: FighterRuntime) {
    if (this.mode === 'TRAINING' || this.exhibitionMode) {
      loser.hp = 1;
      return;
    }

    sound.playExplosion();
    this.hitstopTimer = 0.2;
    this.shakeIntensity = 13;
    loser.phaseIndex = 0;
    loser.state = 'DOWNED';
    loser.stateTimer = 0;
    loser.stateDuration = 3;
    winner.roundsWon += 1;

    if (winner.roundsWon >= 2) {
      this.winnerSlot = winner.slot;
      winner.state = 'VICTORY';
      this.setAnnouncement(`¡${winner.def.name.toUpperCase()} GANA EL COMBATE!`, 4);
    } else {
      this.roundResetTimer = 2.4;
      this.setAnnouncement(`¡K.O.!`, 2.2);
    }
  }

  private resolveTimeOver() {
    const p1Ratio = this.p1.hp / this.p1.def.maxHp;
    const p2Ratio = this.p2.hp / this.p2.def.maxHp;
    if (Math.abs(p1Ratio - p2Ratio) < 0.005) {
      this.roundResetTimer = 2.2;
      this.setAnnouncement('¡TIEMPO AGOTADO · EMPATE!', 2.0);
    } else {
      const winner = p1Ratio > p2Ratio ? this.p1 : this.p2;
      winner.roundsWon += 1;
      if (winner.roundsWon >= 2) {
        this.winnerSlot = winner.slot;
        winner.state = 'VICTORY';
        this.setAnnouncement(`¡${winner.def.name.toUpperCase()} GANA POR TIEMPO!`, 4);
      } else {
        this.roundResetTimer = 2.2;
        this.setAnnouncement(`¡TIEMPO! RONDA PARA ${winner.def.name.toUpperCase()}`, 2.0);
      }
    }
  }

  private computeAiInput(ai: FighterRuntime, opp: FighterRuntime, dt: number): InputSnapshot {
    const inp = emptyInput();
    const dist = Math.abs(opp.x - ai.x);
    const dirToOpp = opp.x >= ai.x ? 1 : -1;

    const aggro =
      this.exhibitionMode || this.difficulty === 'LEYENDA'
        ? 0.92
        : this.difficulty === 'GUERRERO'
        ? 0.65
        : 0.36;

    ai.aiDecisionTimer -= dt;
    if (ai.aiDecisionTimer <= 0) {
      ai.aiDecisionTimer = this.difficulty === 'LEYENDA' ? 0.14 : 0.24;
      const roll = Math.random();
      const canTransform =
        ai.phaseIndex < ai.def.phases.length - 1 &&
        ai.ki >= ai.def.phases[ai.phaseIndex + 1].kiCostToEnter;

      if ((opp.state === 'ATTACK' || opp.state === 'SPECIAL_CHARGE') && dist < 95 && roll < aggro * 0.72) {
        ai.aiGoal = ai.ki >= 25 && roll < 0.28 ? 'VANISH' : 'GUARD';
      } else if (canTransform && roll < 0.42) {
        inp.justTransform = true;
      } else if (dist > 150 && ai.ki >= 28 && roll < 0.42 * aggro) {
        ai.aiGoal = 'FIRE_BEAM';
      } else if (ai.ki < 35 && dist > 140 && roll < 0.45) {
        ai.aiGoal = 'CHARGE';
      } else if (dist < 58) {
        ai.aiGoal = 'COMBO';
      } else {
        ai.aiGoal = 'APPROACH';
      }
    }

    if (ai.aiGoal === 'GUARD') {
      inp.guard = true;
      if (Math.random() < 0.18 * aggro) inp.justGuard = true;
      return inp;
    }
    if (ai.aiGoal === 'VANISH') {
      inp.justVanish = true;
      ai.aiGoal = 'COMBO';
      return inp;
    }
    if (ai.aiGoal === 'CHARGE') {
      inp.charge = true;
      return inp;
    }
    if (ai.aiGoal === 'FIRE_BEAM') {
      const ultra = ai.def.moves.ULTRA_TECHNIQUE;
      if (ai.ki >= ultra.kiCost && ai.phaseIndex >= (ultra.minPhase ?? 0) && Math.random() < 0.35) {
        inp.down = true;
        inp.justSuper = true;
      } else if (ai.ki >= 55 && Math.random() < 0.42) {
        inp.justSuper = true;
      } else if (ai.ki >= 38 && Math.random() < 0.4) {
        inp.down = true;
        inp.justSpecial = true;
      } else {
        inp.justSpecial = true;
      }
      ai.aiGoal = 'APPROACH';
      return inp;
    }

    if (ai.aiGoal === 'APPROACH') {
      if (dirToOpp > 0) inp.right = true;
      else inp.left = true;
      if (dist > 130 && Math.random() < dt * 2.8 * aggro) {
        if (dirToOpp > 0) inp.justDashRight = true;
        else inp.justDashLeft = true;
      }
      if (opp.y < ai.y - 36 && Math.random() < dt * 3) {
        inp.justJump = true;
        inp.up = true;
      }
    }

    if (dist < 62) {
      if (ai.state === 'ATTACK' && ai.moveHitLanded) {
        if (ai.moveId === 'LIGHT_1') inp.justLight = true;
        else if (ai.moveId === 'LIGHT_2') {
          if (Math.random() < 0.5) {
            inp.up = true;
            inp.justHeavy = true;
          } else {
            inp.justHeavy = true;
          }
        } else if (ai.moveId === 'HEAVY' && ai.ki >= 28 && Math.random() < 0.55 * aggro) {
          inp.justSpecial = true;
        }
      } else if (ai.state === 'IDLE' || ai.state === 'WALK' || ai.state === 'FLY' || ai.state === 'DASH') {
        if (Math.random() < dt * 7 * aggro) {
          inp.justLight = true;
        }
      }
    } else if (dist > 95 && dist < 210 && ai.ki >= 16 && Math.random() < dt * 1.5 * aggro) {
      if (Math.random() < 0.35) inp.up = true;
      inp.justKi = true;
    }

    return inp;
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    const sx = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);
    const sy = Math.round((Math.random() - 0.5) * this.shakeIntensity * 2);

    const viewWidth = VIRTUAL_WIDTH / this.camZoom;
    const viewHeight = VIRTUAL_HEIGHT / this.camZoom;
    const viewLeft = this.camCenterX - viewWidth * 0.5;
    const viewTop = BASE_GROUND_Y + 56 - viewHeight; // keep ground nicely anchored near bottom!

    ctx.save();
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(Math.round(-viewLeft + sx), Math.round(-viewTop + sy));

    const lowHpTension =
      1 - Math.min(this.p1.hp / this.p1.def.maxHp, this.p2.hp / this.p2.def.maxHp);
    const activeSuperTension =
      this.beamClash.active || this.beams.length > 0 ? 0.85 : lowHpTension;

    drawStageWorld(
      ctx,
      this.stage,
      this.world,
      viewLeft,
      viewWidth,
      viewHeight,
      this.camCenterX,
      this.elapsedTime,
      activeSuperTension
    );

    for (const img of this.p1.afterImages) drawAfterImage(ctx, img, this.p1.def);
    for (const img of this.p2.afterImages) drawAfterImage(ctx, img, this.p2.def);

    drawFighterPixel(ctx, this.p1, this.elapsedTime);
    drawFighterPixel(ctx, this.p2, this.elapsedTime);

    for (const p of this.projectiles) drawProjectilePixel(ctx, p, this.elapsedTime);
    for (const b of this.beams) drawBeamPixel(ctx, b, this.elapsedTime);

    if (this.beamClash.active) {
      drawBeamClashCore(
        ctx,
        this.beamClash,
        this.p1.def.palette.kiPrimary,
        this.p2.def.palette.kiPrimary,
        this.elapsedTime
      );
    }

    this.particles.draw(ctx);

    if (this.showHitboxes) {
      this.drawDebugBoxes(ctx, this.p1);
      this.drawDebugBoxes(ctx, this.p2);
    }

    ctx.restore();
  }

  private drawDebugBoxes(ctx: CanvasRenderingContext2D, f: FighterRuntime) {
    const hurt = this.getHurtbox(f);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(hurt.x), Math.round(hurt.y), Math.round(hurt.w), Math.round(hurt.h));

    const hit = this.getActiveHitbox(f);
    if (hit) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
      ctx.fillRect(Math.round(hit.x), Math.round(hit.y), Math.round(hit.w), Math.round(hit.h));
      ctx.strokeStyle = '#ef4444';
      ctx.strokeRect(Math.round(hit.x), Math.round(hit.y), Math.round(hit.w), Math.round(hit.h));
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const toHud = (f: FighterRuntime): FighterHudData => {
      const phase = this.getPhase(f);
      return {
        id: f.def.id,
        name: f.def.name,
        title: f.def.title,
        hp: Math.ceil(f.hp),
        maxHp: f.def.maxHp,
        trailHp: Math.ceil(f.trailHp),
        ki: Math.floor(f.ki),
        awakening: Math.floor(f.awakening),
        guardMeter: Math.floor(f.guardMeter),
        phaseIndex: f.phaseIndex,
        maxPhaseIndex: f.def.phases.length - 1,
        phaseName: phase.name,
        phaseShortName: phase.shortName,
        powerMult: phase.powerMult,
        armorWear: f.armorWear,
        roundsWon: f.roundsWon,
        comboCount: f.comboCount,
        comboDamage: f.comboDamage,
        comboRank: f.comboRank,
        comboRoute: [...f.comboRoute],
        uniqueSystemName: f.def.uniqueSystemName,
      };
    };

    return {
      mode: this.mode,
      stage: this.stage,
      roundNumber: this.roundNumber,
      timerSeconds: Math.ceil(this.roundTimer),
      showHitboxes: this.showHitboxes,
      announcement: this.announcement,
      beamClashActive: this.beamClash.active,
      beamClashBalance: this.beamClash.balance,
      winnerSlot: this.winnerSlot,
      destructionPct: this.world.getDestructionPct(),
      p1: toHud(this.p1),
      p2: toHud(this.p2),
    };
  }
}
