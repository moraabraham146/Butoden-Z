import { AfterImage, CharacterDef, FighterRuntime, PhaseDef } from './types';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#090d16'
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = outline;
  ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawDetailedHair(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  phase: PhaseDef,
  fighter: FighterRuntime,
  time: number,
  bob: number
) {
  const hairCol = phase.hairColor;
  const hiCol = phase.hairHighlight;
  const lagX = Math.round(Math.max(-6, Math.min(6, fighter.cloth.lagX * 0.45)));
  const flutter = Math.round(Math.sin(time * (phase.level > 0 ? 20 : 8)) * (phase.level > 1 ? 1.2 : 0.4));

  if (def.isNamekian) {
    // Namekian turban when weighted gear is still on (Phase 0) and intact
    if (!phase.removeWeightedGear && fighter.armorWear < 2) {
      drawOutlinedRect(ctx, -8, -55 + bob, 16, 7, '#f8fafc');
      px(ctx, -7, -54 + bob, 14, 2, '#cbd5e1');
      px(ctx, -4, -52 + bob, 8, 2, '#9333ea');
      return;
    }
    // Exposed Namekian cranium + ears + antennae
    const skin = phase.skinTint || def.palette.skin;
    const shadow = def.palette.skinShadow;
    px(ctx, -6, -51 + bob, 12, 4, skin);
    px(ctx, -8, -48 + bob, 2, 6, shadow); // pointed ear
    px(ctx, -7, -47 + bob, 1, 4, skin);
    // Antennae swaying slightly with movement
    px(ctx, -3, -55 + bob, 1, 4, shadow);
    px(ctx, 2, -55 + bob, 1, 4, shadow);
    px(ctx, -4 + Math.sign(lagX), -56 + bob, 2, 1, skin);
    px(ctx, 2 + Math.sign(lagX), -56 + bob, 2, 1, skin);
    if (phase.level >= 4) {
      // Piccolo Naranja thick brow ridge
      px(ctx, -5, -48 + bob, 11, 2, '#c2410c');
    }
    return;
  }

  // Long flowing SSJ3 / Gohan Beast mane!
  if (phase.hairLength === 'LONG_SSJ3') {
    const sway = lagX + flutter;
    drawOutlinedRect(ctx, -15 + sway, -48 + bob, 10, 26, hairCol);
    drawOutlinedRect(ctx, -18 + sway, -32 + bob, 7, 16, hairCol);
    px(ctx, -14 + sway, -44 + bob, 3, 20, hiCol);
  }

  if (def.id === 'goku') {
    // Multi-spike iconic Saiyan silhouette
    drawOutlinedRect(ctx, -8, -53 + bob, 16, 6, hairCol);
    // Back left sweeping spikes
    drawOutlinedRect(ctx, -16 + Math.round(lagX * 0.3), -52 + bob + flutter, 8, 4, hairCol);
    drawOutlinedRect(ctx, -14, -47 + bob, 6, 3, hairCol);
    // Crown spikes
    drawOutlinedRect(ctx, -5, -60 + bob + flutter, 5, 7, hairCol);
    drawOutlinedRect(ctx, 1, -58 + bob, 6, 6, hairCol);
    drawOutlinedRect(ctx, 6, -52 + bob, 4, 3, hairCol);
    // Hanging bang in SSJ/SSJ2/UI
    if (phase.level >= 2) {
      px(ctx, 4, -48 + bob, 2, 5, hairCol);
      px(ctx, -1, -48 + bob, 2, 3, hairCol);
    }
    px(ctx, -4, -58 + bob, 3, 2, hiCol);
    px(ctx, -13, -51 + bob, 4, 1, hiCol);
  } else if (def.id === 'vegeta') {
    // Tall widow's peak Saiyan flame crown
    drawOutlinedRect(ctx, -8, -54 + bob, 16, 7, hairCol);
    drawOutlinedRect(ctx, -10, -61 + bob + flutter, 5, 7, hairCol);
    drawOutlinedRect(ctx, -5, -66 + bob + flutter, 8, 12, hairCol);
    drawOutlinedRect(ctx, 3, -61 + bob, 5, 7, hairCol);
    // Widow's peak forehead dip
    px(ctx, 3, -47 + bob, 2, 3, hairCol);
    px(ctx, -2, -62 + bob, 3, 6, hiCol);
  } else if (def.id === 'gohan') {
    // Youth/Beast dramatic upward swept hair + long front strand
    drawOutlinedRect(ctx, -8, -53 + bob, 16, 6, hairCol);
    const tall = phase.hairLength === 'LONG_SSJ3' ? 6 : 0;
    drawOutlinedRect(ctx, -12, -59 - tall + bob + flutter, 6, 7 + tall, hairCol);
    drawOutlinedRect(ctx, -5, -63 - tall + bob + flutter, 7, 10 + tall, hairCol);
    drawOutlinedRect(ctx, 2, -58 - tall + bob, 6, 6 + tall, hairCol);
    // Sharp front strand over forehead
    px(ctx, 5, -47 + bob, 2, 6, hairCol);
    px(ctx, -3, -59 - tall + bob, 3, 4, hiCol);
  }
}

function drawAura(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime,
  phase: PhaseDef,
  time: number,
  intense: boolean
) {
  const height = intense ? 68 : 56 + phase.level * 2;
  const width = intense ? 38 : 28 + phase.level * 1.5;

  ctx.save();
  ctx.translate(Math.round(fighter.x), Math.round(fighter.y));

  // Ground pressure ring when powering up
  if (intense) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = phase.auraOuter;
    ctx.fillRect(-Math.round(width * 0.65), -2, Math.round(width * 1.3), 3);
  }

  const count = intense ? 14 : 9;
  for (let i = 0; i < count; i++) {
    const speed = intense ? 22 : 14 + phase.level;
    const fx = Math.round(Math.sin(i * 2.1 + time * 4.5) * (width * 0.48));
    const fh = Math.round(height * (0.45 + 0.55 * Math.abs(Math.sin(time * speed + i * 1.5))));
    const fw = 3 + (i % 3);

    ctx.globalAlpha = intense ? 0.52 : 0.36;
    ctx.fillStyle = phase.auraOuter;
    ctx.fillRect(fx - Math.floor(fw / 2), -fh, fw, fh);

    ctx.globalAlpha = intense ? 0.72 : 0.48;
    ctx.fillStyle = phase.auraInner;
    ctx.fillRect(fx, -Math.round(fh * 0.65), Math.max(1, fw - 2), Math.round(fh * 0.52));
  }

  // Bio-electric lightning arcs in SSJ2 / SSJ3 / Majin / Blue / Beast / UI!
  if (phase.hasLightning) {
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = phase.lightningColor || '#38bdf8';
    const tick = Math.floor(time * 24);
    for (let s = 0; s < 4; s++) {
      const sx = ((tick * 13 + s * 17) % 34) - 17;
      const sy = -10 - ((tick * 9 + s * 19) % 48);
      ctx.fillRect(sx, sy, 1, 5);
      ctx.fillRect(sx + (s % 2 === 0 ? 1 : -2), sy + 4, 3, 1);
      ctx.fillRect(sx + (s % 2 === 0 ? 3 : -2), sy + 5, 1, 4);
    }
  }

  ctx.restore();
}

export function drawAfterImage(ctx: CanvasRenderingContext2D, img: AfterImage, def: CharacterDef) {
  ctx.save();
  ctx.globalAlpha = img.alpha * 0.42;
  ctx.translate(Math.round(img.x), Math.round(img.y));
  ctx.scale(img.facing, 1);
  ctx.fillStyle = img.tint;
  ctx.fillRect(-7, -49, 14, 12); // head
  ctx.fillRect(-9, -37, 18, 20); // torso
  ctx.fillRect(-8, -17, 6, 17);  // leg L
  ctx.fillRect(2, -17, 6, 17);   // leg R
  if (img.state === 'DASH' || img.state === 'ATTACK') {
    ctx.fillRect(6, -34, 14, 5);
  }
  if (!def.isNamekian) {
    ctx.fillRect(-10, -56, 20, 7);
  }
  ctx.restore();
}

export function drawFighterPixel(ctx: CanvasRenderingContext2D, fighter: FighterRuntime, time: number) {
  const { def, state, moveId, armorWear, cloth } = fighter;
  const phase = def.phases[fighter.phaseIndex] || def.phases[0];
  const pal = def.palette;

  const showAura =
    phase.level > 0 ||
    state === 'CHARGE_KI' ||
    state === 'TRANSFORM' ||
    state === 'DETRANSFORM' ||
    state === 'SPECIAL_CHARGE' ||
    state === 'SPECIAL_FIRE' ||
    state === 'BEAM_CLASH' ||
    fighter.flying;

  if (showAura) {
    drawAura(
      ctx,
      fighter,
      phase,
      time,
      state === 'CHARGE_KI' || state === 'TRANSFORM' || state === 'BEAM_CLASH'
    );
  }

  ctx.save();
  ctx.translate(Math.round(fighter.x), Math.round(fighter.y));
  ctx.scale(fighter.facing * fighter.squashX, fighter.squashY);

  // Body lean on dashes, flight, and knockback
  if (state === 'DASH' || (fighter.flying && Math.abs(fighter.vx) > 50)) {
    ctx.rotate(0.2);
  } else if (state === 'KNOCKBACK' || state === 'WALL_BOUNCE') {
    ctx.rotate(-0.48);
  } else if (state === 'DOWNED') {
    ctx.translate(0, -6);
    ctx.rotate(-Math.PI / 2);
  }

  const flash = fighter.hitFlashTimer > 0;
  const baseSkin = phase.skinTint || pal.skin;
  const skin = flash ? '#ffffff' : baseSkin;
  const skinShadow = flash ? '#cbd5e1' : pal.skinShadow;
  const outfit = flash ? '#ffffff' : pal.outfitMain;
  const outfitDark = flash ? '#cbd5e1' : pal.outfitShadow;
  const accent = flash ? '#ffffff' : pal.outfitAccent;
  const undershirt = flash ? '#ffffff' : pal.undershirt;
  const boots = flash ? '#ffffff' : pal.boots;

  const bob =
    state === 'IDLE' || state === 'FLY'
      ? Math.round(Math.sin(time * 7 + fighter.slot) * 1.2)
      : state === 'CHARGE_KI'
      ? Math.round(Math.sin(time * 30) * 1.2)
      : 0;

  // Dynamic cloth lag in facing-local space
  const localClothX = Math.round(Math.max(-10, Math.min(10, cloth.lagX * fighter.facing)));
  const localClothY = Math.round(Math.max(-6, Math.min(6, cloth.lagY)));
  const wave = Math.round(Math.sin(cloth.flutterPhase) * 2.2);

  // 1. Cape (Piccolo / Gohan) when wearing weighted gear & not completely shredded
  const hasCapeVisible = def.hasCape && !phase.removeWeightedGear && armorWear < 3 && state !== 'DOWNED';
  if (hasCapeVisible) {
    const capeLen = armorWear === 0 ? 28 : armorWear === 1 ? 24 : 18;
    const capeX = -14 + Math.round(localClothX * 0.7);
    drawOutlinedRect(ctx, capeX, -38 + bob + Math.round(localClothY * 0.4), 9, capeLen, '#f8fafc');
    px(ctx, capeX + 1, -36 + bob, 4, capeLen - 3, '#cbd5e1');
    // Tattered jagged cape hem when worn
    if (armorWear >= 1) {
      px(ctx, capeX + 2, -38 + bob + capeLen, 2, 3, '#cbd5e1');
      px(ctx, capeX + 6, -38 + bob + capeLen - 1, 2, 4, '#f8fafc');
    }
    // White shoulder pauldrons
    drawOutlinedRect(ctx, -11, -39 + bob, 7, 5, '#f8fafc');
    drawOutlinedRect(ctx, 4, -39 + bob, 7, 5, '#f8fafc');
  }

  // 2. Muscular Legs, Baggy Gi Pants (with tears at wear >= 2), & Boots
  const walkCycle = state === 'WALK' ? Math.round(Math.sin(time * 16) * 4) : 0;
  const legColor = def.id === 'vegeta' ? '#1e3a8a' : outfit;
  const legDark = def.id === 'vegeta' ? '#172554' : outfitDark;

  if (state === 'ATTACK' && (moveId === 'LIGHT_2' || moveId === 'HEAVY')) {
    // High martial arts kick!
    drawOutlinedRect(ctx, -7, -17, 6, 11, legDark);
    drawOutlinedRect(ctx, -7, -6, 7, 6, boots);
    const kickLen = def.isNamekian && moveId === 'HEAVY' ? 22 : 16;
    drawOutlinedRect(ctx, 2, -25 + bob, kickLen, 7, legColor);
    if (armorWear >= 2) px(ctx, 6, -24 + bob, 4, 4, skin); // torn knee
    drawOutlinedRect(ctx, 2 + kickLen - 5, -25 + bob, 7, 7, boots);
  } else if (state === 'JUMP' || state === 'FLY' || moveId === 'AIR_LIGHT' || moveId === 'AIR_HEAVY_SMASH') {
    // Dynamic airborne knee tuck
    drawOutlinedRect(ctx, -8, -18 + bob, 6, 11, legDark);
    drawOutlinedRect(ctx, -8, -8 + bob, 7, 6, boots);
    drawOutlinedRect(ctx, 2, -21 + bob, 6, 10, legColor);
    drawOutlinedRect(ctx, 3, -12 + bob, 7, 6, boots);
  } else {
    // Planted martial arts stance
    drawOutlinedRect(ctx, -10 - walkCycle, -17, 7, 11, legDark);
    drawOutlinedRect(ctx, -10 - walkCycle, -6, 8, 6, boots);
    px(ctx, -9 - walkCycle, -6, 6, 1, '#fef08a'); // boot cuff trim

    drawOutlinedRect(ctx, 2 + walkCycle, -17, 7, 11, legColor);
    drawOutlinedRect(ctx, 2 + walkCycle, -6, 8, 6, boots);
    px(ctx, 3 + walkCycle, -6, 6, 1, '#fef08a');
    if (armorWear >= 2) {
      // Torn trouser knees revealing bruised skin
      px(ctx, 4 + walkCycle, -13, 3, 4, skin);
      px(ctx, -8 - walkCycle, -11, 3, 3, skinShadow);
    }
  }

  // 3. Detailed Muscular Torso & Battle-Damaged Clothing
  if (armorWear === 3 && !def.isNamekian) {
    // SHIRTLESS SHREDDED BATTLE MODE (Iconic Namek Goku / Shredded Gohan / Shattered Vegeta)
    drawOutlinedRect(ctx, -9, -37 + bob, 18, 20, skin);
    // Pectorals & six-pack shading
    px(ctx, -8, -36 + bob, 4, 18, skinShadow);
    px(ctx, -7, -33 + bob, 6, 4, skinShadow);
    px(ctx, 1, -33 + bob, 6, 4, skinShadow);
    px(ctx, -5, -27 + bob, 4, 2, skinShadow);
    px(ctx, 1, -27 + bob, 4, 2, skinShadow);
    px(ctx, -5, -23 + bob, 4, 2, skinShadow);
    px(ctx, 1, -23 + bob, 4, 2, skinShadow);
    // Battle scratches on chest
    px(ctx, -4, -34 + bob, 5, 1, '#991b1b');
    px(ctx, 2, -25 + bob, 4, 1, '#991b1b');
    // Remaining shredded belt/waistband
    px(ctx, -9, -19 + bob, 18, 3, accent);
  } else {
    // Base Torso
    drawOutlinedRect(ctx, -9, -37 + bob, 18, 20, outfit);
    px(ctx, -8, -36 + bob, 5, 18, outfitDark);
    // Chest muscle folds
    px(ctx, -5, -31 + bob, 10, 1, outfitDark);
    px(ctx, 0, -35 + bob, 1, 14, outfitDark);

    if (def.id === 'vegeta') {
      // Saiyan Armor Chest Plate
      if (armorWear < 2) {
        px(ctx, -9, -37 + bob, 18, 12, '#f8fafc');
        px(ctx, -8, -35 + bob, 16, 7, '#e2e8f0');
        px(ctx, -6, -37 + bob, 3, 3, '#facc15');
        px(ctx, 3, -37 + bob, 3, 3, '#facc15');
        if (armorWear === 1) {
          // Visible crack across chest armor
          px(ctx, -3, -34 + bob, 6, 1, '#334155');
          px(ctx, 1, -33 + bob, 1, 5, '#334155');
        }
      } else {
        // Wear 2: Half of chestplate shattered off, exposing blue undersuit & chest!
        px(ctx, -9, -37 + bob, 8, 11, '#cbd5e1');
        px(ctx, -1, -36 + bob, 9, 9, skin);
        px(ctx, 2, -33 + bob, 4, 1, '#991b1b');
      }
      // Responsive Saiyan Armor Hip Faulds (skirt flaps)
      const flapShift = Math.round(localClothX * 0.35);
      px(ctx, -10 + flapShift, -20 + bob, 5, 6 + (armorWear === 0 ? 1 : 0), '#f8fafc');
      px(ctx, 5 + flapShift, -20 + bob, 5, 6, '#e2e8f0');
    } else if (def.id === 'goku') {
      // Blue undershirt V-neck
      px(ctx, -4, -37 + bob, 8, 5, undershirt);
      if (armorWear >= 1) {
        // Torn orange gi revealing blue undershirt & muscular chest
        px(ctx, 2, -34 + bob, 5, 6, undershirt);
      }
      if (armorWear >= 2) {
        px(ctx, -7, -34 + bob, 6, 7, skin);
        px(ctx, -5, -31 + bob, 4, 1, '#991b1b');
      }
    } else if (armorWear >= 2) {
      // Piccolo / Gohan torn purple gi shoulder & chest
      px(ctx, 1, -35 + bob, 6, 8, skin);
      px(ctx, 2, -32 + bob, 4, 1, '#991b1b');
    }

    // Sash / Belt + Velocity-Responsive Flowing Sash Tails!
    const beltColor = def.id === 'gohan' ? '#ef4444' : def.id === 'piccolo' ? '#38bdf8' : accent;
    px(ctx, -9, -20 + bob, 18, 3, beltColor);
    const tailLen = armorWear >= 2 ? 5 : 9;
    px(ctx, -11 + Math.round(localClothX * 0.6), -18 + bob + wave, 3, tailLen, beltColor);
    px(ctx, -13 + Math.round(localClothX * 0.9), -15 + bob + wave, 2, Math.max(2, tailLen - 3), beltColor);
  }

  // 4. Head, Jawline, Eyes, Scuffs, & Majin Mark
  drawOutlinedRect(ctx, -7, -48 + bob, 14, 12, skin);
  px(ctx, -7, -47 + bob, 4, 10, skinShadow); // cheekbone shadow
  // Jawline taper
  px(ctx, -5, -37 + bob, 10, 2, skinShadow);

  // Scuffs / battle bruises on face when damaged
  if (armorWear >= 1) {
    px(ctx, -4, -42 + bob, 3, 1, '#991b1b');
  }
  if (armorWear >= 2) {
    px(ctx, 1, -40 + bob, 4, 1, '#991b1b');
    px(ctx, -5, -44 + bob, 2, 2, skinShadow);
  }

  // Fierce Eyes & Brows (no eyebrows for SSJ3!)
  if (phase.hairLength !== 'LONG_SSJ3') {
    px(ctx, 1, -45 + bob, 5, 1, '#090d16'); // furrowed brow
  }
  px(ctx, 2, -44 + bob, 4, 3, '#ffffff'); // sclera
  px(ctx, 4, -44 + bob, 2, 3, phase.eyeColor); // iris

  // Majin Vegeta forehead mark
  if (phase.majinMark) {
    px(ctx, 1, -48 + bob, 3, 2, '#090d16');
  }

  // Mouth expression
  if (state === 'ATTACK' || state === 'SPECIAL_FIRE' || state === 'CHARGE_KI' || state === 'TRANSFORM') {
    px(ctx, 1, -39 + bob, 4, 2, '#ffffff'); // gritted teeth shout
  } else {
    px(ctx, 2, -39 + bob, 3, 1, '#090d16');
  }

  // 5. Detailed Multi-Layer Hair / Namekian Head
  drawDetailedHair(ctx, def, phase, fighter, time, bob);

  // 6. Articulated Arms & Wristbands
  drawDetailedArms(ctx, fighter, skin, skinShadow, accent, bob, time);

  // 7. Guard / Parry Energy Barrier
  if (state === 'GUARD' || state === 'PARRY_SUCCESS') {
    const shieldColor = state === 'PARRY_SUCCESS' ? '#fef08a' : '#38bdf8';
    ctx.save();
    ctx.globalAlpha = state === 'PARRY_SUCCESS' ? 0.88 : 0.45;
    ctx.strokeStyle = shieldColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(6, -26 + bob, 24, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawDetailedArms(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime,
  skin: string,
  skinShadow: string,
  accent: string,
  bob: number,
  time: number
) {
  const { state, moveId, def } = fighter;
  const stretch = moveId && def.moves[moveId]?.reachScale ? def.moves[moveId].reachScale! : 1;
  const wristCol = def.id === 'vegeta' ? '#f8fafc' : accent;

  if (state === 'ATTACK' || state === 'SPECIAL_FIRE' || state === 'BEAM_CLASH') {
    if (moveId === 'LAUNCHER') {
      drawOutlinedRect(ctx, 3, -52 + bob, 6, 18, skin);
      px(ctx, 3, -40 + bob, 6, 4, wristCol);
      drawOutlinedRect(ctx, -10, -32 + bob, 6, 8, skinShadow);
    } else if (moveId === 'AIR_HEAVY_SMASH') {
      drawOutlinedRect(ctx, 5, -34 + bob, 14, 7, skin);
      px(ctx, 5, -34 + bob, 4, 7, wristCol);
    } else if (state === 'SPECIAL_FIRE' || state === 'BEAM_CLASH') {
      drawOutlinedRect(ctx, 4, -34 + bob, 16, 7, skin);
      px(ctx, 6, -34 + bob, 4, 7, wristCol);
    } else if (moveId === 'HEAVY' && def.isNamekian) {
      // Piccolo long stretchy arm punch!
      const len = Math.round(18 * stretch);
      drawOutlinedRect(ctx, 5, -34 + bob, len, 5, skin);
      drawOutlinedRect(ctx, 5 + len - 4, -36 + bob, 7, 8, skin);
    } else {
      const len = Math.round(15 * stretch);
      drawOutlinedRect(ctx, 4, -34 + bob, len, 6, skin);
      px(ctx, 6, -34 + bob, 4, 6, wristCol);
      drawOutlinedRect(ctx, -10, -32 + bob, 6, 7, skinShadow);
    }
    return;
  }

  if (state === 'SPECIAL_CHARGE') {
    const tech = moveId ? def.moves[moveId]?.technique : undefined;
    if (tech === 'MAKANKOSAPPO' || tech === 'ORANGE_SPECIAL' || tech === 'BEAST_CANNON') {
      drawOutlinedRect(ctx, 3, -46 + bob, 5, 11, skin);
      drawOutlinedRect(ctx, -10, -32 + bob, 5, 9, skinShadow);
    } else if (tech === 'MASENKO') {
      drawOutlinedRect(ctx, 2, -50 + bob, 7, 10, skin);
    } else if (tech === 'GENKIDAMA') {
      drawOutlinedRect(ctx, -10, -56 + bob, 5, 20, skin);
      drawOutlinedRect(ctx, 5, -56 + bob, 5, 20, skin);
    } else {
      // Cupped hands pulled back
      drawOutlinedRect(ctx, -13, -31 + bob, 9, 7, skin);
      px(ctx, -9, -31 + bob, 3, 7, wristCol);
    }
    return;
  }

  if (state === 'CHARGE_KI' || state === 'TRANSFORM' || state === 'DETRANSFORM') {
    const shake = Math.round(Math.sin(time * 34));
    drawOutlinedRect(ctx, -12 + shake, -33 + bob, 6, 12, skin);
    drawOutlinedRect(ctx, 6 - shake, -33 + bob, 6, 12, skin);
    return;
  }

  if (state === 'GUARD' || state === 'PARRY_SUCCESS') {
    drawOutlinedRect(ctx, 3, -37 + bob, 7, 14, skin);
    px(ctx, 3, -30 + bob, 7, 4, wristCol);
    return;
  }

  if (state === 'VICTORY') {
    drawOutlinedRect(ctx, 4, -52 + bob, 5, 18, skin);
    drawOutlinedRect(ctx, -10, -33 + bob, 6, 10, skinShadow);
    return;
  }

  // Default Martial Guard Stance
  drawOutlinedRect(ctx, 4, -34 + bob, 8, 6, skin);
  px(ctx, 4, -34 + bob, 3, 6, wristCol);
  drawOutlinedRect(ctx, -10, -32 + bob, 6, 8, skinShadow);
}
