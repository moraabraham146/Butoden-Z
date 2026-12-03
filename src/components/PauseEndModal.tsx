import React from 'react';
import { GameScreenState, HudSnapshot } from '../game/types';

interface PauseEndModalProps {
  screen: Extract<GameScreenState, 'PAUSED' | 'MATCH_END'>;
  hud: HudSnapshot;
  onResume: () => void;
  onRematch: () => void;
  onSelectScreen: () => void;
  onTitleScreen: () => void;
  onCustomizeTouch: () => void;
}

export const PauseEndModal: React.FC<PauseEndModalProps> = ({
  screen,
  hud,
  onResume,
  onRematch,
  onSelectScreen,
  onTitleScreen,
  onCustomizeTouch,
}) => {
  const isEnd = screen === 'MATCH_END';
  const winnerName =
    hud.winnerSlot === 1 ? hud.p1.name : hud.winnerSlot === 2 ? hud.p2.name : 'Empate';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#090d16]/82">
      <div className="w-full max-w-lg bg-slate-950 border-2 border-amber-400 shadow-[6px_6px_0_#000] p-6 flex flex-col gap-5">
        <div className="text-center border-b border-slate-800 pb-4">
          <div className="font-pixel text-xl md:text-2xl text-amber-400">
            {isEnd ? `¡VICTORIA DE ${winnerName.toUpperCase()}!` : 'COMBATE EN PAUSA'}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isEnd
              ? `${hud.p1.name} (${hud.p1.roundsWon}) · ${hud.p2.name} (${hud.p2.roundsWon}) · Destrucción del mapa: ${hud.destructionPct}%`
              : 'Revisa los comandos de combate, fases y poderes'}
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 text-xs space-y-2 text-slate-300">
          <div className="font-semibold text-amber-300">Controles Jugador 1 & Fases</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono-num text-[11px]">
            <div><span className="text-white">W A S D</span> · Mover / Volar</div>
            <div><span className="text-white">A A / D D</span> · Z-Dash Rápido</div>
            <div><span className="text-white">J → J → K</span> · Combo Cadena</div>
            <div><span className="text-white">W + K</span> · Lanzador Aéreo</div>
            <div><span className="text-white">H / W + H</span> · Ráfaga / Disco Ki</div>
            <div><span className="text-white">L / S + L</span> · Especial 1 / Especial 2</div>
            <div><span className="text-white">U / S + U</span> · Super / Poder Ultra</div>
            <div><span className="text-white">O / Shift</span> · Cargar Ki</div>
            <div><span className="text-white">Espacio</span> · Guardia / Parry</div>
            <div><span className="text-white">Q</span> · Z-Vanish (Teletransporte)</div>
            <div><span className="text-white">I / E</span> · Subir de Fase</div>
            <div><span className="text-white">C / V / S+I</span> · Destransformar</div>
          </div>
          {hud.mode === 'VERSUS_2P' && (
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              Jugador 2: Flechas Mover · M/Numpad1 Ligero · ,/Numpad2 Fuerte · N/Numpad0 Ki · ./Numpad3 Especial · //Numpad4 Super · Enter Guardia · P Z-Vanish · ; Cargar Ki · Numpad8/9 Subir/Bajar Fase
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isEnd && (
            <button
              type="button"
              onClick={onResume}
              className="font-pixel px-5 py-2.5 text-xs bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-[3px_3px_0_#000] cursor-pointer"
            >
              Continuar
            </button>
          )}
          <button
            type="button"
            onClick={onRematch}
            className="font-pixel px-5 py-2.5 text-xs bg-sky-400 hover:bg-sky-300 text-slate-950 border-2 border-slate-950 shadow-[3px_3px_0_#000] cursor-pointer"
          >
            {isEnd ? 'Revancha' : 'Reiniciar'}
          </button>
          <button
            type="button"
            onClick={onSelectScreen}
            className="px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 cursor-pointer"
          >
            Cambiar Luchadores
          </button>
          <button
            type="button"
            onClick={onCustomizeTouch}
            className="px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-700 cursor-pointer"
          >
            Botones Táctiles
          </button>
          <button
            type="button"
            onClick={onTitleScreen}
            className="px-4 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 cursor-pointer"
          >
            Menú Principal
          </button>
        </div>
      </div>
    </div>
  );
};
