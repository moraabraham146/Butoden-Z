import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  onStartSelect: () => void;
  onQuickArcade: () => void;
  onTraining: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartSelect,
  onQuickArcade,
  onTraining,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-r from-[#090d16]/90 via-[#090d16]/55 to-[#090d16]/25">
      {/* Top quiet utility bar */}
      <div className="flex items-center justify-between">
        <span className="font-pixel text-xs tracking-wider text-amber-400">
          EDICIÓN ARCADE 16-BIT
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-900/80 border border-slate-700 hover:border-amber-400 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          <span>{muted ? 'Sonido desactivado' : 'Sonido activo'}</span>
        </button>
      </div>

      {/* Main Title Lockup over calm negative space */}
      <div className="max-w-xl my-auto">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 540 165"
          className="w-full max-w-[490px] h-auto mb-5 drop-shadow-[0_6px_0_rgba(0,0,0,0.85)]"
          role="img"
          aria-label="Butoden Z"
        >
          <defs>
            <linearGradient id="dbFireGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="52%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id="zSlashGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>

          {/* Subtle Dragon-Star emblem */}
          <circle cx="48" cy="48" r="28" fill="#f97316" stroke="#090d16" strokeWidth="5" />
          <circle cx="38" cy="38" r="7" fill="#fef08a" opacity="0.55" />
          <polygon points="48,32 51,41 60,41 53,46 56,55 48,49 40,55 43,46 36,41 45,41" fill="#b91c1c" />
          <polygon points="36,52 38,57 43,57 39,60 40,65 36,62 32,65 33,60 29,57 34,57" fill="#b91c1c" />
          <polygon points="60,52 62,57 67,57 63,60 64,65 60,62 56,65 57,60 53,57 58,57" fill="#b91c1c" />

          {/* Main pixel-arcade wordmark */}
          <text
            x="92"
            y="62"
            fill="#090d16"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="50"
            letterSpacing="-2"
          >
            BUTODEN
          </text>
          <text
            x="88"
            y="58"
            fill="url(#dbFireGrad)"
            stroke="#090d16"
            strokeWidth="2.5"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="50"
            letterSpacing="-2"
          >
            BUTODEN
          </text>

          {/* Dramatic Z Slash */}
          <path
            d="M 412 12 L 492 12 L 444 74 L 498 74 L 492 94 L 398 94 L 446 32 L 404 32 Z"
            fill="url(#zSlashGrad)"
            stroke="#090d16"
            strokeWidth="5"
          />

          {/* Subtitle rule */}
          <rect x="88" y="84" width="295" height="4" fill="#38bdf8" />
          <text
            x="88"
            y="112"
            fill="#e2e8f0"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
            fontSize="16"
            letterSpacing="3"
          >
            COMBATE PIXEL ART · CHOQUE DE KI
          </text>
        </svg>

        <p className="text-sm md:text-base text-slate-200 max-w-md mb-7 leading-relaxed">
          Mapas extensos con edificios y suelo 100% destructibles, ropa que reacciona y se rasga
          en combate, todas las fases de poder y choques de energía en pixel art.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartSelect}
            className="font-pixel px-6 py-3.5 text-sm bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-[4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#000] transition-transform cursor-pointer"
          >
            Elegir Luchador
          </button>

          <button
            type="button"
            onClick={onQuickArcade}
            className="px-5 py-3.5 text-sm font-semibold bg-slate-900/90 hover:bg-slate-800 text-slate-100 border-2 border-slate-600 hover:border-sky-400 shadow-[4px_4px_0_#000] transition-colors cursor-pointer"
          >
            Duelo Rápido
          </button>

          <button
            type="button"
            onClick={onTraining}
            className="px-4 py-3.5 text-sm font-semibold bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
          >
            Dojo Práctica
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-xs text-slate-300 font-mono-num tracking-tight">
        WASD Mover/Volar · J/K Golpes · H/W+H Ki/Disco · L/S+L Especiales · U/S+U Super/Ultra · O Cargar · Espacio Parry · Q Vanish · I Subir Fase · C Destransformar
      </div>
    </div>
  );
};
