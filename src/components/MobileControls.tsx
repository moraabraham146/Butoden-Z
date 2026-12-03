import React, { useRef, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw, Sliders } from 'lucide-react';
import { KeyboardInputManager, TouchActionKey } from '../game/input';
import { sound } from '../game/sound';
import {
  createCompactPreset,
  createDefaultTouchLayout,
  TouchControlId,
  TouchControlItem,
  TouchLayoutConfig,
} from '../game/touchLayout';

interface MobileControlsProps {
  inputManager: KeyboardInputManager | null;
  layout: TouchLayoutConfig;
  editing: boolean;
  onChangeLayout: (next: TouchLayoutConfig) => void;
  onCloseEditor: () => void;
}

const ACTION_MAP: Record<Exclude<TouchControlId, 'dpad'>, TouchActionKey> = {
  light: 'light',
  heavy: 'heavy',
  ki: 'ki',
  special: 'special',
  super: 'super',
  guard: 'guard',
  charge: 'charge',
  vanish: 'vanish',
  transform: 'transform',
  detransform: 'detransform',
};

export const MobileControls: React.FC<MobileControlsProps> = ({
  inputManager,
  layout,
  editing,
  onChangeLayout,
  onCloseEditor,
}) => {
  const [selectedId, setSelectedId] = useState<TouchControlId>('dpad');
  const [activeButtons, setActiveButtons] = useState<Record<string, boolean>>({});
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const dpadPointerId = useRef<number | null>(null);
  const dpadCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragState = useRef<{
    id: TouchControlId;
    pointerId: number;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  const selectedItem = layout.items[selectedId];

  const updateItem = (id: TouchControlId, patch: Partial<TouchControlItem>) => {
    onChangeLayout({
      ...layout,
      items: {
        ...layout.items,
        [id]: { ...layout.items[id], ...patch },
      },
    });
  };

  // --- Gameplay Touch Handlers ---
  const handleDpadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing) {
      startDrag(e, 'dpad');
      return;
    }
    e.preventDefault();
    sound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    dpadPointerId.current = e.pointerId;
    dpadCenter.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateDpadVector(e.clientX, e.clientY, rect.width * 0.38);
  };

  const handleDpadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing) {
      moveDrag(e);
      return;
    }
    if (dpadPointerId.current !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateDpadVector(e.clientX, e.clientY, rect.width * 0.38);
  };

  const handleDpadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing) {
      endDrag(e);
      return;
    }
    if (dpadPointerId.current !== e.pointerId) return;
    dpadPointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    inputManager?.setTouchDirectional({ left: false, right: false, up: false, down: false });
  };

  const updateDpadVector = (clientX: number, clientY: number, maxR: number) => {
    const dx = clientX - dpadCenter.current.x;
    const dy = clientY - dpadCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ny = dist > 2 ? Math.sin(angle) * clamped : 0;
    setStickOffset({ x: nx, y: ny });

    const deadzone = 12;
    inputManager?.setTouchDirectional({
      left: dx < -deadzone,
      right: dx > deadzone,
      up: dy < -deadzone,
      down: dy > deadzone,
    });
  };

  const handleBtnPointerDown = (e: React.PointerEvent<HTMLButtonElement>, id: Exclude<TouchControlId, 'dpad'>) => {
    if (editing) {
      startDrag(e, id);
      return;
    }
    e.preventDefault();
    sound.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveButtons((prev) => ({ ...prev, [id]: true }));
    inputManager?.setTouchButton(ACTION_MAP[id], true);
  };

  const handleBtnPointerUp = (e: React.PointerEvent<HTMLButtonElement>, id: Exclude<TouchControlId, 'dpad'>) => {
    if (editing) {
      endDrag(e);
      return;
    }
    e.preventDefault();
    setActiveButtons((prev) => ({ ...prev, [id]: false }));
    inputManager?.setTouchButton(ACTION_MAP[id], false);
  };

  // --- Customization Drag Handlers ---
  const startDrag = (e: React.PointerEvent<HTMLElement>, id: TouchControlId) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedId(id);
    dragState.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: layout.items[id].xPct,
      origYPct: layout.items[id].yPct,
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragState.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dxPct = ((e.clientX - d.startX) / window.innerWidth) * 100;
    const dyPct = ((e.clientY - d.startY) / window.innerHeight) * 100;
    const xPct = Math.round(Math.max(5, Math.min(95, d.origXPct + dxPct)) * 10) / 10;
    const yPct = Math.round(Math.max(15, Math.min(94, d.origYPct + dyPct)) * 10) / 10;
    updateItem(d.id, { xPct, yPct });
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (dragState.current && dragState.current.pointerId === e.pointerId) {
      dragState.current = null;
    }
  };

  const dpadItem = layout.items.dpad;

  return (
    <div
      className={`fixed inset-0 z-20 touch-none select-none ${
        editing ? 'bg-[#090d16]/55 pointer-events-auto' : 'pointer-events-none'
      }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Customization Panel when editing */}
      {editing && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-2xl bg-slate-950 border-2 border-amber-400 shadow-[4px_4px_0_#000] p-3 md:p-4 flex flex-col gap-3 pointer-events-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span className="font-pixel text-xs text-amber-400">
                EDITOR TÁCTIL · ARRASTRA CADA BOTÓN
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeLayout(createDefaultTouchLayout())}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clásico</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeLayout(createCompactPreset())}
                className="px-2 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              >
                Compacto
              </button>
              <button
                type="button"
                onClick={onCloseEditor}
                className="flex items-center gap-1 px-3 py-1 text-[11px] font-pixel bg-amber-400 hover:bg-amber-300 text-slate-950 border border-slate-950 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Selected Button Scale & Visibility */}
            <div className="bg-slate-900/90 border border-slate-800 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white truncate">{selectedItem.label}</span>
                {selectedId !== 'dpad' && selectedId !== 'light' && (
                  <button
                    type="button"
                    onClick={() => updateItem(selectedId, { visible: !selectedItem.visible })}
                    className={`flex items-center gap-1 px-2 py-0.5 text-[10px] border cursor-pointer ${
                      selectedItem.visible
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {selectedItem.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{selectedItem.visible ? 'Visible' : 'Oculto'}</span>
                  </button>
                )}
              </div>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>Tamaño</span>
                <span className="font-mono-num text-amber-300">{Math.round(selectedItem.scale * 100)}%</span>
              </label>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.05}
                value={selectedItem.scale}
                onChange={(e) => updateItem(selectedId, { scale: parseFloat(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Global Opacity */}
            <div className="bg-slate-900/90 border border-slate-800 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-200">Opacidad global</span>
                <span className="font-mono-num text-sky-300">{Math.round(layout.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.0}
                step={0.05}
                value={layout.opacity}
                onChange={(e) => onChangeLayout({ ...layout, opacity: parseFloat(e.target.value) })}
                className="w-full accent-sky-400 cursor-pointer mt-2"
              />
            </div>

            {/* Display Mode */}
            <div className="bg-slate-900/90 border border-slate-800 p-2.5 flex flex-col gap-1.5">
              <span className="font-semibold text-[11px] text-slate-200">Visibilidad en pantalla</span>
              <div className="grid grid-cols-3 gap-1 mt-1">
                {(['AUTO', 'ALWAYS', 'OFF'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeLayout({ ...layout, mode: m })}
                    className={`py-1 text-[10px] font-semibold border cursor-pointer ${
                      layout.mode === m
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-400 border-slate-700'
                    }`}
                  >
                    {m === 'AUTO' ? 'Auto' : m === 'ALWAYS' ? 'Siempre' : 'Ocultar'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Virtual Directional Pad / Analog Stick */}
      {(dpadItem.visible || editing) && (
        <div
          onPointerDown={handleDpadPointerDown}
          onPointerMove={handleDpadPointerMove}
          onPointerUp={handleDpadPointerUp}
          onPointerCancel={handleDpadPointerUp}
          style={{
            left: `${dpadItem.xPct}%`,
            top: `${dpadItem.yPct}%`,
            transform: `translate(-50%, -50%) scale(${dpadItem.scale})`,
            opacity: editing ? 0.95 : layout.opacity,
          }}
          className={`fixed pointer-events-auto w-28 h-28 rounded-full bg-slate-950/65 border-2 flex items-center justify-center touch-none ${
            editing && selectedId === 'dpad'
              ? 'border-amber-400 ring-2 ring-amber-400/50 cursor-grab'
              : 'border-slate-500/80'
          }`}
        >
          {/* Crosshair indicators */}
          <div className="absolute inset-3 rounded-full border border-slate-700/80 pointer-events-none" />
          <span className="absolute top-1.5 text-[9px] font-pixel text-slate-400 pointer-events-none">▲</span>
          <span className="absolute bottom-1.5 text-[9px] font-pixel text-slate-400 pointer-events-none">▼</span>
          <span className="absolute left-2 text-[9px] font-pixel text-slate-400 pointer-events-none">◀</span>
          <span className="absolute right-2 text-[9px] font-pixel text-slate-400 pointer-events-none">▶</span>

          {/* Movable thumb puck */}
          <div
            style={{
              transform: `translate(${Math.round(stickOffset.x)}px, ${Math.round(stickOffset.y)}px)`,
            }}
            className="w-11 h-11 rounded-full bg-sky-400/35 border-2 border-sky-300 shadow-[0_0_0_2px_rgba(9,13,22,0.8)] pointer-events-none"
          />
        </div>
      )}

      {/* Individual Customizable Action Buttons */}
      {(Object.keys(ACTION_MAP) as Array<Exclude<TouchControlId, 'dpad'>>).map((id) => {
        const item = layout.items[id];
        if (!item.visible && !editing) return null;
        const isPressed = Boolean(activeButtons[id]);
        const isSelected = editing && selectedId === id;

        return (
          <button
            key={id}
            type="button"
            onPointerDown={(e) => handleBtnPointerDown(e, id)}
            onPointerMove={editing ? moveDrag : undefined}
            onPointerUp={(e) => handleBtnPointerUp(e, id)}
            onPointerCancel={(e) => handleBtnPointerUp(e, id)}
            style={{
              left: `${item.xPct}%`,
              top: `${item.yPct}%`,
              transform: `translate(-50%, -50%) scale(${isPressed ? item.scale * 0.92 : item.scale})`,
              opacity: !item.visible ? 0.32 : editing ? 0.96 : layout.opacity,
              borderColor: isSelected ? '#fde047' : item.color,
            }}
            className={`fixed pointer-events-auto w-12 h-12 rounded-full border-2 flex items-center justify-center touch-none shadow-[2px_2px_0_#000] transition-transform duration-75 ${
              isPressed ? 'bg-amber-400/40' : 'bg-slate-950/78'
            } ${!item.visible ? 'border-dashed' : ''} ${isSelected ? 'ring-2 ring-amber-400/60 cursor-grab' : ''}`}
          >
            <span
              className="font-pixel text-[10px] leading-none tracking-tighter pointer-events-none"
              style={{ color: isPressed ? '#ffffff' : item.color }}
            >
              {item.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
};
