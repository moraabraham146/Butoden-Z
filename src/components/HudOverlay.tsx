import React from 'react';
import { Eye, Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { FighterHudData, HudSnapshot } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  touchActive: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleHitboxes: () => void;
  onCustomizeTouch: () => void;
}

const DragonOrb: React.FC<{ lit: boolean }> = ({ lit }) => (
  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true">
    <circle
      cx="8"
      cy="8"
      r="7"
      fill={lit ? '#f97316' : '#1e293b'}
      stroke="#090d16"
      strokeWidth="1.5"
    />
    {lit && (
      <polygon
        points="8,3.5 9.2,6.4 12.2,6.6 9.9,8.5 10.6,11.5 8,9.8 5.4,11.5 6.1,8.5 3.8,6.6 6.8,6.4"
        fill="#fef08a"
      />
    )}
  </svg>
);

const FighterPanel: React.FC<{ data: FighterHudData; side: 'left' | 'right' }> = ({ data, side }) => {
  const hpPct = Math.max(0, Math.min(100, (data.hp / data.maxHp) * 100));
  const trailPct = Math.max(hpPct, Math.min(100, (data.trailHp / data.maxHp) * 100));
  const kiPct = Math.max(0, Math.min(100, data.ki));
  const isRight = side === 'right';
  const canAscend = data.phaseIndex < data.maxPhaseIndex && (data.ki >= 35 || data.awakening >= 100);

  return (
    <div className={`flex-1 max-w-[42%] flex flex-col gap-1 ${isRight ? 'items-end' : 'items-start'}`}>
      {/* Name, Phase, Multiplier & Round Orbs */}
      <div className={`w-full flex items-center justify-between gap-2 ${isRight ? 'flex-row-reverse' : ''}`}>
        <div className={`flex items-baseline gap-2 min-w-0 ${isRight ? 'flex-row-reverse' : ''}`}>
          <span className="font-pixel text-xs md:text-sm text-white drop-shadow-[0_2px_0_#000] shrink-0">
            {data.name}
          </span>
          <span className="text-[11px] font-semibold text-amber-300 drop-shadow-[0_1px_0_#000] truncate">
            {data.phaseShortName} · x{data.powerMult.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono-num text-[11px] font-bold text-slate-200 drop-shadow-[0_1px_0_#000]">
            {data.hp}/{data.maxHp}
          </span>
          <div className="flex items-center gap-1">
            <DragonOrb lit={data.roundsWon >= 1} />
            <DragonOrb lit={data.roundsWon >= 2} />
          </div>
        </div>
      </div>

      {/* Health Bar with delayed red damage trail */}
      <div className="w-full h-4 bg-slate-950 border-2 border-slate-900 shadow-[2px_2px_0_#000] relative overflow-hidden">
        <div
          className={`absolute top-0 bottom-0 bg-red-600 transition-none ${isRight ? 'right-0' : 'left-0'}`}
          style={{ width: `${trailPct}%` }}
        />
        <div
          className={`absolute top-0 bottom-0 transition-none ${
            hpPct < 25 ? 'bg-amber-400' : 'bg-emerald-400'
          } ${isRight ? 'right-0' : 'left-0'}`}
          style={{ width: `${hpPct}%` }}
        />
        <div className="absolute inset-x-0 top-0 h-[3px] bg-white/25" />
      </div>

      {/* Ki Meter */}
      <div className={`w-full flex items-center gap-2 ${isRight ? 'flex-row-reverse' : ''}`}>
        <div className="flex-1 h-2.5 bg-slate-950 border border-slate-800 relative overflow-hidden">
          <div
            className={`absolute top-0 bottom-0 ${
              kiPct >= 75 ? 'bg-fuchsia-400' : kiPct >= 55 ? 'bg-amber-400' : 'bg-sky-400'
            } ${isRight ? 'right-0' : 'left-0'}`}
            style={{ width: `${kiPct}%` }}
          />
          <div className={`absolute top-0 bottom-0 w-px bg-slate-950/80 ${isRight ? 'right-[28%]' : 'left-[28%]'}`} />
          <div className={`absolute top-0 bottom-0 w-px bg-slate-950/80 ${isRight ? 'right-[55%]' : 'left-[55%]'}`} />
          <div className={`absolute top-0 bottom-0 w-px bg-slate-950/80 ${isRight ? 'right-[75%]' : 'left-[75%]'}`} />
        </div>
        <span className="font-mono-num text-[11px] font-bold text-sky-300 drop-shadow-[0_1px_0_#000] w-11 text-center">
          KI {data.ki}
        </span>
      </div>

      {/* Clean unboxed Phase / Wear line */}
      <div className={`flex items-center gap-2 text-[10px] font-mono-num drop-shadow-[0_1px_0_#000] ${isRight ? 'flex-row-reverse' : ''}`}>
        <span className="text-slate-300">
          Fase {data.phaseIndex}/{data.maxPhaseIndex}
        </span>
        {canAscend && !isRight && (
          <span className="font-pixel text-amber-300">[I] Subir Fase</span>
        )}
        {data.phaseIndex > 0 && !isRight && (
          <span className="text-slate-400">[C] Destransformar</span>
        )}
      </div>
    </div>
  );
};

const ComboReadout: React.FC<{ data: FighterHudData; side: 'left' | 'right' }> = ({ data, side }) => {
  if (data.comboCount < 2) return null;
  const isRight = side === 'right';
  const rankColors: Record<string, string> = {
    Z: 'text-amber-300',
    S: 'text-sky-300',
    A: 'text-emerald-300',
    B: 'text-orange-300',
    C: 'text-slate-200',
    D: 'text-slate-300',
  };

  return (
    <div className={`flex flex-col ${isRight ? 'items-end text-right' : 'items-start text-left'}`}>
      <div className="flex items-baseline gap-2">
        <span className={`font-pixel text-2xl md:text-3xl ${rankColors[data.comboRank] || 'text-amber-300'} drop-shadow-[2px_2px_0_#000]`}>
          {data.comboCount}
        </span>
        <span className="font-pixel text-xs text-white drop-shadow-[1px_1px_0_#000]">
          GOLPES · RANGO {data.comboRank}
        </span>
      </div>
      <span className="font-mono-num text-xs font-bold text-amber-200 drop-shadow-[1px_1px_0_#000]">
        {data.comboDamage} DAÑO
      </span>
      {data.comboRoute.length > 0 && (
        <span className="text-[11px] font-medium text-slate-200 drop-shadow-[1px_1px_0_#000] max-w-[240px] truncate">
          {data.comboRoute.join(' → ')}
        </span>
      )}
    </div>
  );
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  muted,
  touchActive,
  onToggleMute,
  onPause,
  onToggleHitboxes,
  onCustomizeTouch,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-5">
      {/* Top Status Strip */}
      <div className="w-full max-w-6xl mx-auto flex items-start justify-between gap-3">
        <FighterPanel data={hud.p1} side="left" />

        {/* Center Timer, Destruction % & Utility Buttons */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="px-3 py-1 bg-slate-950 border-2 border-amber-400 shadow-[2px_2px_0_#000] text-center">
            <div className="font-pixel text-lg md:text-xl text-white font-mono-num leading-none">
              {hud.mode === 'TRAINING' ? '∞' : String(hud.timerSeconds).padStart(2, '0')}
            </div>
            <div className="text-[9px] font-semibold text-amber-300 tracking-wider mt-0.5">
              {hud.mode === 'TRAINING' ? 'DOJO' : `RONDA ${hud.roundNumber}`}
            </div>
          </div>

          <span className="font-mono-num text-[10px] font-semibold text-orange-300 drop-shadow-[0_1px_0_#000]">
            MAPA {hud.destructionPct}% ROTO
          </span>

          <div className="flex items-center gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={onPause}
              title="Pausa (Esc)"
              className="p-1.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Activar sonido' : 'Silenciar'}
              className="p-1.5 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={onCustomizeTouch}
              title="Botones en pantalla (Personalizar)"
              className={`p-1.5 border cursor-pointer ${
                touchActive
                  ? 'bg-sky-950 border-sky-400 text-sky-300'
                  : 'bg-slate-950/90 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
            </button>
            {hud.mode === 'TRAINING' && (
              <button
                type="button"
                onClick={onToggleHitboxes}
                title="Mostrar Hitboxes"
                className={`p-1.5 border cursor-pointer ${
                  hud.showHitboxes
                    ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                    : 'bg-slate-950/90 border-slate-700 text-slate-300'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <FighterPanel data={hud.p2} side="right" />
      </div>

      {/* Mid-Screen Announcements & Beam Clash Tug-of-War */}
      <div className="w-full max-w-6xl mx-auto flex flex-col items-center gap-4">
        {hud.announcement && (
          <div className="font-pixel text-xl md:text-3xl text-amber-300 tracking-wide text-center drop-shadow-[3px_3px_0_#000]">
            {hud.announcement}
          </div>
        )}

        {hud.beamClashActive && (
          <div className="w-full max-w-md flex flex-col items-center gap-1.5">
            <div className="font-pixel text-xs text-white drop-shadow-[2px_2px_0_#000]">
              ¡PULSA J / K / L RÁPIDO PARA EMPUJAR!
            </div>
            <div className="w-full h-4 bg-slate-950 border-2 border-white shadow-[3px_3px_0_#000] relative overflow-hidden">
              <div
                className="absolute top-0 bottom-0 left-0 bg-sky-500"
                style={{ width: `${Math.round(((hud.beamClashBalance + 1) * 0.5) * 100)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 right-0 bg-fuchsia-500"
                style={{ width: `${Math.round((1 - (hud.beamClashBalance + 1) * 0.5) * 100)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-white"
                style={{ left: `calc(${Math.round(((hud.beamClashBalance + 1) * 0.5) * 100)}% - 3px)` }}
              />
            </div>
          </div>
        )}

        <div className="w-full flex items-end justify-between px-2">
          <ComboReadout data={hud.p1} side="left" />
          <ComboReadout data={hud.p2} side="right" />
        </div>
      </div>

      {/* Bottom quiet single-line control hint */}
      <div className="text-center text-[11px] font-mono-num text-slate-300/85 drop-shadow-[0_1px_0_#000]">
        J/K Golpes · W+K Lanzador · H/W+H Ki/Disco · L/S+L Especiales · U/S+U Super/Ultra · O Cargar · Espacio Parry · Q Vanish · I Subir Fase · C Destransformar
      </div>
    </div>
  );
};
