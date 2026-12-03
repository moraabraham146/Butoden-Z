export type GameScreenState = 'TITLE' | 'SELECT' | 'PLAYING' | 'PAUSED' | 'MATCH_END';
export type GameMode = 'ARCADE' | 'VERSUS_2P' | 'TRAINING';
export type AiDifficulty = 'PRINCIPIANTE' | 'GUERRERO' | 'LEYENDA';
export type StageId = 'NAMEK' | 'YERMO' | 'TORNEO';
export type CharacterId = 'goku' | 'vegeta' | 'piccolo' | 'gohan';

export type ActionState =
  | 'IDLE'
  | 'WALK'
  | 'DASH'
  | 'JUMP'
  | 'FLY'
  | 'GUARD'
  | 'PARRY_SUCCESS'
  | 'CHARGE_KI'
  | 'ATTACK'
  | 'SPECIAL_CHARGE'
  | 'SPECIAL_FIRE'
  | 'TRANSFORM'
  | 'DETRANSFORM'
  | 'HITSTUN'
  | 'BLOCKSTUN'
  | 'KNOCKBACK'
  | 'GROUND_BOUNCE'
  | 'WALL_BOUNCE'
  | 'GUARD_BREAK'
  | 'DOWNED'
  | 'WAKEUP'
  | 'BEAM_CLASH'
  | 'VICTORY'
  | 'DEFEAT';

export type MoveKind =
  | 'LIGHT_1'
  | 'LIGHT_2'
  | 'HEAVY'
  | 'LAUNCHER'
  | 'AIR_LIGHT'
  | 'AIR_HEAVY_SMASH'
  | 'KI_BLAST'
  | 'KI_DISC'
  | 'SPECIAL_BEAM'
  | 'SPECIAL_ALT'
  | 'SUPER_TECHNIQUE'
  | 'ULTRA_TECHNIQUE';

export type TechniqueStyle =
  | 'KAMEHAMEHA'
  | 'WARP_KAMEHAMEHA'
  | 'GALICK_HO'
  | 'BIG_BANG'
  | 'MAKANKOSAPPO'
  | 'DEMON_WAVE'
  | 'MASENKO'
  | 'SOARING_FIST'
  | 'GENKIDAMA'
  | 'FINAL_FLASH'
  | 'FINAL_EXPLOSION'
  | 'HELLZONE'
  | 'ORANGE_SPECIAL'
  | 'FATHER_SON_KAME'
  | 'BEAST_CANNON'
  | 'ULTRA_INSTINCT_SURGE';

export interface PhaseDef {
  level: number;
  name: string;
  shortName: string;
  powerMult: number;      // Damage & Knockback multiplier
  speedMult: number;      // Movement & Attack speed multiplier
  kiDrainPerSec: number;  // High divine forms slowly drain Ki if idle
  kiCostToEnter: number;
  hairColor: string;
  hairHighlight: string;
  hairLength: 'SHORT' | 'SPIKY' | 'SSJ2' | 'LONG_SSJ3' | 'UI';
  eyeColor: string;
  skinTint?: string;      // e.g. Orange Piccolo or Kaio-ken crimson tint
  auraOuter: string;
  auraInner: string;
  hasLightning: boolean;
  lightningColor?: string;
  removeWeightedGear?: boolean; // Piccolo removes cape/turban
  majinMark?: boolean;          // Majin Vegeta
  autoDodgeChance?: number;     // Ultra Instinct subtle dodge
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MoveSpec {
  id: MoveKind;
  name: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  knockbackX: number;
  knockbackY: number;
  selfVelX?: number;
  selfVelY?: number;
  causesWallBounce?: boolean;
  causesGroundBounce?: boolean;
  isLauncher?: boolean;
  isOverhead?: boolean;
  kiGainOnHit: number;
  kiCost: number;
  minPhase?: number;
  hitboxOffset: { x: number; y: number; w: number; h: number };
  cancelInto: MoveKind[];
  sparkColor: string;
  technique?: TechniqueStyle;
  reachScale?: number;
}

export interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hairBase: string;
  outfitMain: string;
  outfitShadow: string;
  outfitAccent: string;
  undershirt: string;
  boots: string;
  kiPrimary: string;
  kiSecondary: string;
  kiCore: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  archetype: string;
  uniqueSystemName: string;
  uniqueSystemDesc: string;
  maxHp: number;
  weight: number;
  walkSpeed: number;
  dashSpeed: number;
  flySpeed: number;
  jumpForce: number;
  palette: CharacterPalette;
  hasCape?: boolean;
  isNamekian?: boolean;
  phases: PhaseDef[];
  moves: Record<MoveKind, MoveSpec>;
}

export interface AfterImage {
  x: number;
  y: number;
  facing: 1 | -1;
  state: ActionState;
  moveId: MoveKind | null;
  phaseIndex: number;
  alpha: number;
  tint: string;
}

export interface ClothPhysicsState {
  lagX: number;
  lagY: number;
  velX: number;
  velY: number;
  flutterPhase: number;
}

export interface FighterRuntime {
  slot: 1 | 2;
  def: CharacterDef;
  isAi: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  trailHp: number;
  ki: number;
  maxKi: number;
  awakening: number;
  guardMeter: number;
  phaseIndex: number;        // 0 = Base, 1..N = higher phases
  armorWear: 0 | 1 | 2 | 3;  // 0 intact, 1 scratched, 2 torn, 3 shredded/shirtless
  cloth: ClothPhysicsState;
  state: ActionState;
  stateTimer: number;
  stateDuration: number;
  moveId: MoveKind | null;
  moveHitLanded: boolean;
  comboRoute: string[];
  comboCount: number;
  comboDamage: number;
  comboTimer: number;
  comboRank: 'D' | 'C' | 'B' | 'A' | 'S' | 'Z';
  hitFlashTimer: number;
  parryWindowTimer: number;
  invulnTimer: number;
  squashX: number;
  squashY: number;
  animTime: number;
  grounded: boolean;
  flying: boolean;
  airDashUsed: boolean;
  zVanishCooldown: number;
  roundsWon: number;
  lastInputBuffer: { action: BufferedAction; timer: number } | null;
  afterImages: AfterImage[];
  aiDecisionTimer: number;
  aiGoal: 'APPROACH' | 'COMBO' | 'RETREAT' | 'GUARD' | 'CHARGE' | 'FIRE_BEAM' | 'VANISH';
}

export type BufferedAction =
  | 'LIGHT'
  | 'HEAVY'
  | 'LAUNCHER'
  | 'KI_BLAST'
  | 'KI_DISC'
  | 'SPECIAL'
  | 'SPECIAL_ALT'
  | 'SUPER'
  | 'ULTRA'
  | 'VANISH'
  | 'TRANSFORM'
  | 'DETRANSFORM';

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  guard: boolean;
  charge: boolean;
  justLight: boolean;
  justHeavy: boolean;
  justKi: boolean;
  justSpecial: boolean;
  justSuper: boolean;
  justJump: boolean;
  justDashLeft: boolean;
  justDashRight: boolean;
  justVanish: boolean;
  justGuard: boolean;
  justTransform: boolean;
  justDetransform: boolean;
}

export interface Projectile {
  id: number;
  ownerSlot: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  knockbackX: number;
  knockbackY: number;
  colorPrimary: string;
  colorCore: string;
  style: 'KI_ORB' | 'KI_DISC' | 'GENKIDAMA' | 'HELLZONE' | 'BIG_BANG' | 'EXPLOSION_DOME';
  life: number;
  maxLife: number;
  homing?: boolean;
  targetSlot?: 1 | 2;
  trailTimer: number;
  piercing?: boolean;
}

export interface ActiveBeam {
  id: number;
  ownerSlot: 1 | 2;
  technique: TechniqueStyle;
  originX: number;
  originY: number;
  dir: 1 | -1;
  length: number;
  maxLength: number;
  thickness: number;
  damagePerTick: number;
  tickTimer: number;
  life: number;
  maxLife: number;
  colorPrimary: string;
  colorSecondary: string;
  colorCore: string;
  clashing: boolean;
}

export interface BeamClashState {
  active: boolean;
  p1BeamId: number;
  p2BeamId: number;
  clashX: number;
  clashY: number;
  balance: number;
  timer: number;
  p1Mashes: number;
  p2Mashes: number;
  intensity: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type BuildingKind =
  | 'CITY_TOWER'
  | 'CAPSULE_DOME'
  | 'NAMEK_HUT'
  | 'NAMEK_PILLAR'
  | 'AJISSA_TREE'
  | 'ROCK_SPIRE'
  | 'PAGODA'
  | 'ARENA_ARCH';

export interface DestructibleObject {
  id: number;
  kind: BuildingKind;
  x: number;          // center X
  baseY: number;      // anchored ground Y
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  floors: number;     // visual segmented stories
  destroyed: boolean;
  collapseOffset: number; // settles downward as floors collapse
  shakeTimer: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: StageId;
  roundNumber: number;
  timerSeconds: number;
  showHitboxes: boolean;
  announcement: string | null;
  beamClashActive: boolean;
  beamClashBalance: number;
  winnerSlot: 1 | 2 | 'DRAW' | null;
  destructionPct: number;
  p1: FighterHudData;
  p2: FighterHudData;
}

export interface FighterHudData {
  id: CharacterId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  trailHp: number;
  ki: number;
  awakening: number;
  guardMeter: number;
  phaseIndex: number;
  maxPhaseIndex: number;
  phaseName: string;
  phaseShortName: string;
  powerMult: number;
  armorWear: 0 | 1 | 2 | 3;
  roundsWon: number;
  comboCount: number;
  comboDamage: number;
  comboRank: string;
  comboRoute: string[];
  uniqueSystemName: string;
}
