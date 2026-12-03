import React from 'react';
import { ArrowLeft, Swords, Users, Dumbbell } from 'lucide-react';
import { CHARACTER_LIST, CHARACTERS } from '../game/characters';
import { STAGES } from '../game/stages';
import { AiDifficulty, CharacterId, GameMode, StageId } from '../game/types';

interface SelectModalProps {
  mode: GameMode;
  difficulty: AiDifficulty;
  p1Id: CharacterId;
  p2Id: CharacterId;
  stage: StageId;
  onChangeMode: (m: GameMode) => void;
  onChangeDifficulty: (d: AiDifficulty) => void;
  onChangeP1: (id: CharacterId) => void;
  onChangeP2: (id: CharacterId) => void;
  onChangeStage: (s: StageId) => void;
  onBack: () => void;
  onLaunch: () => void;
}

const PixelPortrait: React.FC<{ id: CharacterId }> = ({ id }) => {
  const def = CHARACTERS[id];
  const p = def.palette;
  const hair = def.phases[0].hairColor;
  return (
    <svg viewBox="0 0 32 32" className="w-12 h-12 shrink-0 bg-slate-950 border border-slate-700" shapeRendering="crispEdges">
      <rect x="0" y="0" width="32" height="32" fill="#0f172a" />
      <rect x="4" y="4" width="24" height="26" fill={def.phases[0].auraOuter} opacity="0.22" />
      <rect x="6" y="21" width="20" height="11" fill={p.outfitMain} />
      {id === 'vegeta' && <rect x="7" y="21" width="18" height="8" fill="#f8fafc" />}
      {id === 'goku' && <rect x="11" y="21" width="10" height="5" fill={p.outfitAccent} />}
      <rect x="13" y="18" width="6" height="4" fill={p.skinShadow} />
      <rect x="10" y="9" width="12" height="10" fill={p.skin} />
      <rect x="12" y="13" width="3" height="2" fill="#090d16" />
      <rect x="17" y="13" width="3" height="2" fill="#090d16" />
      {def.isNamekian ? (
        <>
          <rect x="10" y="6" width="12" height="4" fill={p.skin} />
          <rect x="12" y="3" width="2" height="4" fill={p.skinShadow} />
          <rect x="18" y="3" width="2" height="4" fill={p.skinShadow} />
        </>
      ) : id === 'vegeta' ? (
        <>
          <rect x="9" y="6" width="14" height="5" fill={hair} />
          <rect x="11" y="2" width="10" height="5" fill={hair} />
          <rect x="15" y="10" width="2" height="2" fill={hair} />
        </>
      ) : id === 'goku' ? (
        <>
          <rect x="9" y="6" width="14" height="4" fill={hair} />
          <rect x="5" y="7" width="5" height="3" fill={hair} />
          <rect x="13" y="2" width="6" height="4" fill={hair} />
          <rect x="21" y="6" width="4" height="3" fill={hair} />
        </>
      ) : (
        <>
          <rect x="9" y="6" width="14" height="4" fill={hair} />
          <rect x="11" y="2" width="9" height="4" fill={hair} />
          <rect x="16" y="9" width="2" height="4" fill={hair} />
        </>
      )}
    </svg>
  );
};

export const SelectModal: React.FC<SelectModalProps> = ({
  mode,
  difficulty,
  p1Id,
  p2Id,
  stage,
  onChangeMode,
  onChangeDifficulty,
  onChangeP1,
  onChangeP2,
  onChangeStage,
  onBack,
  onLaunch,
}) => {
  const p1 = CHARACTERS[p1Id];
  const p2 = CHARACTERS[p2Id];

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 md:p-6 bg-[#090d16]/88 overflow-y-auto">
      <div className="w-full max-w-5xl bg-slate-950 border-2 border-amber-400 shadow-[6px_6px_0_#000] p-5 md:p-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              aria-label="Volver al título"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-pixel text-lg md:text-xl text-amber-400">
                SELECCIÓN DE COMBATE
              </h2>
              <p className="text-xs text-slate-400">
                Todas las fases, poderes expandidos y escenarios 100% destructibles
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => onChangeMode('ARCADE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'ARCADE' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Arcade vs CPU</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('VERSUS_2P')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'VERSUS_2P' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>2 Jugadores</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('TRAINING')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'TRAINING' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Dojo Práctica</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Player 1 */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-xs text-sky-400">JUGADOR 1</span>
              <span className="text-xs text-slate-400">{p1.archetype}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CHARACTER_LIST.map((char) => {
                const active = char.id === p1Id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onChangeP1(char.id)}
                    className={`flex items-center gap-3 p-2.5 text-left border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 border-sky-400'
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <PixelPortrait id={char.id} />
                    <div className="min-w-0">
                      <div className="font-pixel text-xs text-white truncate">{char.name}</div>
                      <div className="text-[11px] text-amber-300 truncate">{char.uniqueSystemName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="bg-slate-900/80 border border-slate-800 p-3 text-xs text-slate-300 space-y-1.5">
              <div className="font-semibold text-white">
                {p1.name} · {p1.phases.length - 1} Fases
              </div>
              <p className="text-slate-400 leading-relaxed">{p1.uniqueSystemDesc}</p>
              <div className="text-[11px] text-amber-300">
                Fases: {p1.phases.map((ph) => ph.shortName).join(' → ')}
              </div>
              <div className="text-[11px] text-sky-300">
                Poderes: {p1.moves.SPECIAL_BEAM.name} · {p1.moves.SPECIAL_ALT.name} · {p1.moves.SUPER_TECHNIQUE.name} · {p1.moves.ULTRA_TECHNIQUE.name}
              </div>
            </div>
          </div>

          {/* Player 2 / CPU */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-xs text-rose-400">
                {mode === 'VERSUS_2P' ? 'JUGADOR 2' : mode === 'TRAINING' ? 'MUÑECO DE PRÁCTICA' : 'RIVAL CPU'}
              </span>
              <span className="text-xs text-slate-400">{p2.archetype}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CHARACTER_LIST.map((char) => {
                const active = char.id === p2Id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onChangeP2(char.id)}
                    className={`flex items-center gap-3 p-2.5 text-left border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 border-rose-400'
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <PixelPortrait id={char.id} />
                    <div className="min-w-0">
                      <div className="font-pixel text-xs text-white truncate">{char.name}</div>
                      <div className="text-[11px] text-amber-300 truncate">{char.uniqueSystemName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="bg-slate-900/80 border border-slate-800 p-3 text-xs text-slate-300 space-y-1.5">
              <div className="font-semibold text-white">
                {p2.name} · {p2.phases.length - 1} Fases
              </div>
              <p className="text-slate-400 leading-relaxed">{p2.uniqueSystemDesc}</p>
              <div className="text-[11px] text-amber-300">
                Fases: {p2.phases.map((ph) => ph.shortName).join(' → ')}
              </div>
              <div className="text-[11px] text-rose-300">
                Poderes: {p2.moves.SPECIAL_BEAM.name} · {p2.moves.SPECIAL_ALT.name} · {p2.moves.SUPER_TECHNIQUE.name} · {p2.moves.ULTRA_TECHNIQUE.name}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-800 pt-4">
          {STAGES.map((st) => {
            const active = st.id === stage;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChangeStage(st.id)}
                className={`p-3 text-left border-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-amber-400'
                    : 'bg-slate-900/40 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="font-pixel text-xs text-white">{st.name}</div>
                <div className="text-[11px] text-slate-400 mt-1">{st.subtitle}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          {mode === 'ARCADE' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">Dificultad CPU:</span>
              {(['PRINCIPIANTE', 'GUERRERO', 'LEYENDA'] as AiDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDifficulty(d)}
                  className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                    difficulty === d
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d === 'PRINCIPIANTE' ? 'Principiante' : d === 'GUERRERO' ? 'Guerrero Z' : 'Leyenda'}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-400">
              {mode === 'VERSUS_2P'
                ? 'Jugador 2: Flechas Mover · M/Numpad1 Ligero · ,/Numpad2 Fuerte · ./Numpad3 Especial · //Numpad4 Super · Numpad8/9 Fase'
                : 'Modo Dojo: Vida y Ki regenerativos · Prueba todas las fases y destrucción del mapa'}
            </div>
          )}

          <button
            type="button"
            onClick={onLaunch}
            className="font-pixel px-7 py-3 text-sm bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 shadow-[4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer"
          >
            ¡A LUCHAR!
          </button>
        </div>
      </div>
    </div>
  );
};
