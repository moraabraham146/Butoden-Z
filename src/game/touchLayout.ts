export type TouchControlId =
  | 'dpad'
  | 'light'
  | 'heavy'
  | 'ki'
  | 'special'
  | 'super'
  | 'guard'
  | 'charge'
  | 'vanish'
  | 'transform'
  | 'detransform';

export interface TouchControlItem {
  id: TouchControlId;
  label: string;
  shortLabel: string;
  xPct: number; // 0..100 viewport %
  yPct: number; // 0..100 viewport %
  scale: number; // 0.7..1.5
  visible: boolean;
  color: string;
}

export interface TouchLayoutConfig {
  mode: 'AUTO' | 'ALWAYS' | 'OFF';
  opacity: number; // 0.3..1.0
  items: Record<TouchControlId, TouchControlItem>;
}

const STORAGE_KEY = 'butoden_z_touch_layout_v1';

export function createDefaultTouchLayout(): TouchLayoutConfig {
  return {
    mode: 'AUTO',
    opacity: 0.78,
    items: {
      dpad: {
        id: 'dpad',
        label: 'Cruceta / Dirección',
        shortLabel: 'DIR',
        xPct: 14,
        yPct: 74,
        scale: 1.05,
        visible: true,
        color: '#38bdf8',
      },
      light: {
        id: 'light',
        label: 'Golpe Ligero (J)',
        shortLabel: 'LIG',
        xPct: 73,
        yPct: 79,
        scale: 1.05,
        visible: true,
        color: '#facc15',
      },
      heavy: {
        id: 'heavy',
        label: 'Golpe Fuerte (K)',
        shortLabel: 'FTE',
        xPct: 83,
        yPct: 68,
        scale: 1.05,
        visible: true,
        color: '#f97316',
      },
      ki: {
        id: 'ki',
        label: 'Ráfaga / Disco Ki (H)',
        shortLabel: 'KI',
        xPct: 91,
        yPct: 55,
        scale: 0.95,
        visible: true,
        color: '#38bdf8',
      },
      special: {
        id: 'special',
        label: 'Especial (L)',
        shortLabel: 'ESP',
        xPct: 84,
        yPct: 84,
        scale: 1.05,
        visible: true,
        color: '#c084fc',
      },
      super: {
        id: 'super',
        label: 'Super / Ultra (U)',
        shortLabel: 'SUP',
        xPct: 93,
        yPct: 73,
        scale: 1.0,
        visible: true,
        color: '#ef4444',
      },
      guard: {
        id: 'guard',
        label: 'Guardia / Parry',
        shortLabel: 'DEF',
        xPct: 63,
        yPct: 83,
        scale: 0.95,
        visible: true,
        color: '#22d3ee',
      },
      charge: {
        id: 'charge',
        label: 'Cargar Ki (O)',
        shortLabel: 'CARGA',
        xPct: 64,
        yPct: 67,
        scale: 0.9,
        visible: true,
        color: '#60a5fa',
      },
      vanish: {
        id: 'vanish',
        label: 'Z-Vanish (Q)',
        shortLabel: 'VAN',
        xPct: 74,
        yPct: 60,
        scale: 0.88,
        visible: true,
        color: '#e2e8f0',
      },
      transform: {
        id: 'transform',
        label: 'Subir Fase (I)',
        shortLabel: '+FASE',
        xPct: 28,
        yPct: 86,
        scale: 0.88,
        visible: true,
        color: '#fde047',
      },
      detransform: {
        id: 'detransform',
        label: 'Destransformar (C)',
        shortLabel: '-FASE',
        xPct: 28,
        yPct: 68,
        scale: 0.82,
        visible: true,
        color: '#94a3b8',
      },
    },
  };
}

export function createCompactPreset(): TouchLayoutConfig {
  const base = createDefaultTouchLayout();
  base.items.dpad = { ...base.items.dpad, xPct: 13, yPct: 76, scale: 1.0 };
  base.items.light = { ...base.items.light, xPct: 76, yPct: 80, scale: 1.0 };
  base.items.heavy = { ...base.items.heavy, xPct: 86, yPct: 70, scale: 1.0 };
  base.items.special = { ...base.items.special, xPct: 87, yPct: 85, scale: 1.0 };
  base.items.super = { ...base.items.super, xPct: 94, yPct: 74, scale: 0.92 };
  base.items.guard = { ...base.items.guard, xPct: 66, yPct: 84, scale: 0.92 };
  base.items.charge = { ...base.items.charge, xPct: 68, yPct: 68, scale: 0.85 };
  base.items.ki = { ...base.items.ki, xPct: 77, yPct: 63, scale: 0.85 };
  base.items.vanish = { ...base.items.vanish, xPct: 93, yPct: 57, scale: 0.82 };
  base.items.transform = { ...base.items.transform, xPct: 26, yPct: 85, scale: 0.85 };
  base.items.detransform = { ...base.items.detransform, visible: false };
  return base;
}

export function loadTouchLayout(): TouchLayoutConfig {
  const defaults = createDefaultTouchLayout();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TouchLayoutConfig>;
    const mergedItems = { ...defaults.items };
    if (parsed.items) {
      (Object.keys(defaults.items) as TouchControlId[]).forEach((key) => {
        if (parsed.items && parsed.items[key]) {
          mergedItems[key] = { ...defaults.items[key], ...parsed.items[key] };
        }
      });
    }
    return {
      mode: parsed.mode === 'ALWAYS' || parsed.mode === 'OFF' ? parsed.mode : 'AUTO',
      opacity: typeof parsed.opacity === 'number' ? Math.max(0.3, Math.min(1, parsed.opacity)) : defaults.opacity,
      items: mergedItems,
    };
  } catch {
    return defaults;
  }
}

export function saveTouchLayout(config: TouchLayoutConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}
