import { InputSnapshot } from './types';

export type TouchActionKey =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'guard'
  | 'charge'
  | 'light'
  | 'heavy'
  | 'ki'
  | 'special'
  | 'super'
  | 'vanish'
  | 'transform'
  | 'detransform';

export class KeyboardInputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private lastTapTime: Record<string, number> = {};
  private doubleTapPending = new Set<string>();

  // Virtual touch input state merged cleanly with keyboard
  private touchHeld = new Set<TouchActionKey>();
  private touchJustPressed = new Set<TouchActionKey>();
  private touchLastTap: Partial<Record<TouchActionKey, number>> = {};
  private touchDoubleTap = new Set<TouchActionKey>();

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      [
        'Space',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Enter',
      ].includes(code)
    ) {
      e.preventDefault();
    }

    if (!this.held.has(code)) {
      this.justPressed.add(code);
      const now = performance.now();
      const prev = this.lastTapTime[code] || 0;
      if (now - prev < 230) {
        this.doubleTapPending.add(code);
        this.lastTapTime[code] = 0;
      } else {
        this.lastTapTime[code] = now;
      }
    }
    this.held.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };

  private onBlur = () => {
    this.held.clear();
    this.justPressed.clear();
    this.doubleTapPending.clear();
    this.clearTouch();
  };

  public attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  public detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  public setTouchDirectional(dirs: { left: boolean; right: boolean; up: boolean; down: boolean }) {
    (['left', 'right', 'up', 'down'] as const).forEach((dir) => {
      const next = dirs[dir];
      const wasHeld = this.touchHeld.has(dir);
      if (next && !wasHeld) {
        this.touchJustPressed.add(dir);
        if (dir === 'left' || dir === 'right') {
          const now = performance.now();
          const prev = this.touchLastTap[dir] || 0;
          if (now - prev < 240) {
            this.touchDoubleTap.add(dir);
            this.touchLastTap[dir] = 0;
          } else {
            this.touchLastTap[dir] = now;
          }
        }
      }
      if (next) this.touchHeld.add(dir);
      else this.touchHeld.delete(dir);
    });
  }

  public setTouchButton(action: TouchActionKey, down: boolean) {
    const wasHeld = this.touchHeld.has(action);
    if (down && !wasHeld) {
      this.touchJustPressed.add(action);
    }
    if (down) this.touchHeld.add(action);
    else this.touchHeld.delete(action);
  }

  public clearTouch() {
    this.touchHeld.clear();
    this.touchJustPressed.clear();
    this.touchDoubleTap.clear();
  }

  public readP1(singlePlayer: boolean): InputSnapshot {
    const left =
      this.held.has('KeyA') ||
      (singlePlayer && this.held.has('ArrowLeft')) ||
      this.touchHeld.has('left');
    const right =
      this.held.has('KeyD') ||
      (singlePlayer && this.held.has('ArrowRight')) ||
      this.touchHeld.has('right');
    const up =
      this.held.has('KeyW') ||
      (singlePlayer && this.held.has('ArrowUp')) ||
      this.touchHeld.has('up');
    const down =
      this.held.has('KeyS') ||
      (singlePlayer && this.held.has('ArrowDown')) ||
      this.touchHeld.has('down');

    return {
      left,
      right,
      up,
      down,
      guard: this.held.has('Space') || this.touchHeld.has('guard'),
      charge: this.held.has('KeyO') || this.held.has('ShiftLeft') || this.touchHeld.has('charge'),
      justLight: this.justPressed.has('KeyJ') || this.touchJustPressed.has('light'),
      justHeavy: this.justPressed.has('KeyK') || this.touchJustPressed.has('heavy'),
      justKi: this.justPressed.has('KeyH') || this.touchJustPressed.has('ki'),
      justSpecial: this.justPressed.has('KeyL') || this.touchJustPressed.has('special'),
      justSuper: this.justPressed.has('KeyU') || this.touchJustPressed.has('super'),
      justJump:
        this.justPressed.has('KeyW') ||
        (singlePlayer && this.justPressed.has('ArrowUp')) ||
        this.touchJustPressed.has('up'),
      justDashLeft:
        this.doubleTapPending.has('KeyA') ||
        (singlePlayer && this.doubleTapPending.has('ArrowLeft')) ||
        this.touchDoubleTap.has('left'),
      justDashRight:
        this.doubleTapPending.has('KeyD') ||
        (singlePlayer && this.doubleTapPending.has('ArrowRight')) ||
        this.touchDoubleTap.has('right'),
      justVanish: this.justPressed.has('KeyQ') || this.touchJustPressed.has('vanish'),
      justGuard: this.justPressed.has('Space') || this.touchJustPressed.has('guard'),
      justTransform:
        this.justPressed.has('KeyI') ||
        this.justPressed.has('KeyE') ||
        this.touchJustPressed.has('transform'),
      justDetransform:
        this.justPressed.has('KeyC') ||
        this.justPressed.has('KeyV') ||
        this.touchJustPressed.has('detransform'),
    };
  }

  public readP2(): InputSnapshot {
    return {
      left: this.held.has('ArrowLeft'),
      right: this.held.has('ArrowRight'),
      up: this.held.has('ArrowUp'),
      down: this.held.has('ArrowDown'),
      guard: this.held.has('ShiftRight') || this.held.has('Enter'),
      charge: this.held.has('Numpad5') || this.held.has('Semicolon'),
      justLight: this.justPressed.has('Numpad1') || this.justPressed.has('KeyM'),
      justHeavy: this.justPressed.has('Numpad2') || this.justPressed.has('Comma'),
      justKi: this.justPressed.has('Numpad0') || this.justPressed.has('KeyN'),
      justSpecial: this.justPressed.has('Numpad3') || this.justPressed.has('Period'),
      justSuper: this.justPressed.has('Numpad4') || this.justPressed.has('Slash'),
      justJump: this.justPressed.has('ArrowUp'),
      justDashLeft: this.doubleTapPending.has('ArrowLeft'),
      justDashRight: this.doubleTapPending.has('ArrowRight'),
      justVanish: this.justPressed.has('KeyP') || this.justPressed.has('Numpad6'),
      justGuard: this.justPressed.has('ShiftRight') || this.justPressed.has('Enter'),
      justTransform: this.justPressed.has('BracketLeft') || this.justPressed.has('Numpad8'),
      justDetransform: this.justPressed.has('BracketRight') || this.justPressed.has('Numpad9'),
    };
  }

  public consumeFrameEdges() {
    this.justPressed.clear();
    this.doubleTapPending.clear();
    this.touchJustPressed.clear();
    this.touchDoubleTap.clear();
  }
}
