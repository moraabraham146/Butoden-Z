import { useCallback, useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { MobileControls } from './components/MobileControls';
import { PauseEndModal } from './components/PauseEndModal';
import { SelectModal } from './components/SelectModal';
import { TitleScreen } from './components/TitleScreen';
import { FightingEngine, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './game/engine';
import { KeyboardInputManager } from './game/input';
import { sound } from './game/sound';
import { loadTouchLayout, saveTouchLayout, TouchLayoutConfig } from './game/touchLayout';
import {
  AiDifficulty,
  CharacterId,
  GameMode,
  GameScreenState,
  HudSnapshot,
  StageId,
} from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FightingEngine | null>(null);
  const inputRef = useRef<KeyboardInputManager | null>(null);

  const [screen, setScreen] = useState<GameScreenState>('TITLE');
  const screenRef = useRef<GameScreenState>('TITLE');

  const [mode, setMode] = useState<GameMode>('ARCADE');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('GUERRERO');
  const [p1Id, setP1Id] = useState<CharacterId>('goku');
  const [p2Id, setP2Id] = useState<CharacterId>('vegeta');
  const [stage, setStage] = useState<StageId>('NAMEK');
  const [muted, setMuted] = useState(false);
  const [touchLayout, setTouchLayout] = useState<TouchLayoutConfig>(() => loadTouchLayout());
  const [editingTouch, setEditingTouch] = useState(false);
  const editingTouchRef = useRef(false);
  const [isTouchDevice, setIsTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth <= 900
    );
  });

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const temp = new FightingEngine();
    engineRef.current = temp;
    return temp.getHudSnapshot();
  });

  useEffect(() => {
    screenRef.current = screen;
    if (screen !== 'PLAYING') {
      inputRef.current?.clearTouch();
    }
  }, [screen]);

  useEffect(() => {
    editingTouchRef.current = editingTouch;
    if (editingTouch) {
      inputRef.current?.clearTouch();
    }
  }, [editingTouch]);

  useEffect(() => {
    const onResize = () => {
      setIsTouchDevice(
        window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          window.innerWidth <= 900
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleChangeTouchLayout = useCallback((next: TouchLayoutConfig) => {
    setTouchLayout(next);
    saveTouchLayout(next);
  }, []);

  const showTouchControls =
    touchLayout.mode === 'ALWAYS' || (touchLayout.mode === 'AUTO' && isTouchDevice);

  const startActiveMatch = useCallback(
    (
      nextMode: GameMode,
      nextP1: CharacterId,
      nextP2: CharacterId,
      nextStage: StageId,
      nextDiff: AiDifficulty
    ) => {
      sound.unlock();
      sound.playMenuClick();
      const engine = engineRef.current;
      if (!engine) return;
      engine.startMatch({
        p1Id: nextP1,
        p2Id: nextP2,
        stage: nextStage,
        mode: nextMode,
        difficulty: nextDiff,
        exhibition: false,
      });
      setHud(engine.getHudSnapshot());
      setScreen('PLAYING');
    },
    []
  );

  const handleBackToTitle = useCallback(() => {
    sound.playMenuClick();
    const engine = engineRef.current;
    if (engine) {
      engine.startMatch({
        p1Id: 'goku',
        p2Id: 'vegeta',
        stage: 'NAMEK',
        mode: 'ARCADE',
        difficulty: 'GUERRERO',
        exhibition: true,
      });
    }
    setScreen('TITLE');
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  }, [muted]);

  const handleToggleHitboxes = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.showHitboxes = !engine.showHitboxes;
    setHud(engine.getHudSnapshot());
  }, []);

  // Global keyboard shortcuts for Title / Pause
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (screenRef.current === 'PLAYING') {
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          setScreen('PLAYING');
        }
      } else if (e.code === 'Enter' && screenRef.current === 'TITLE') {
        sound.unlock();
        sound.playMenuClick();
        setScreen('SELECT');
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Isolated 60fps Canvas Loop (never triggers React re-renders inside hot tick unless HUD changes)
  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const inputMgr = new KeyboardInputManager();
    inputMgr.attach();
    inputRef.current = inputMgr;

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const curScreen = screenRef.current;
      const shouldSimulate =
        !editingTouchRef.current &&
        (curScreen === 'TITLE' || curScreen === 'SELECT' || curScreen === 'PLAYING');

      if (shouldSimulate) {
        const singlePlayer = engine.mode !== 'VERSUS_2P';
        const p1In = inputMgr.readP1(singlePlayer);
        const p2In = inputMgr.readP2();
        inputMgr.consumeFrameEdges();

        engine.step(rawDt, p1In, p2In);
        engine.render(ctx);

        if (curScreen === 'PLAYING') {
          hudSyncAccum += rawDt;
          if (hudSyncAccum >= 0.04) {
            hudSyncAccum = 0;
            const snapshot = engine.getHudSnapshot();
            setHud(snapshot);
            if (snapshot.winnerSlot !== null) {
              setScreen('MATCH_END');
            }
          }
        }
      } else {
        // Still render frozen frame cleanly when paused
        engine.render(ctx);
        inputMgr.consumeFrameEdges();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      inputMgr.detach();
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090d16] flex items-center justify-center">
      {/* Isolated Pixel-Art Canvas Viewport */}
      <canvas
        ref={canvasRef}
        width={VIRTUAL_WIDTH}
        height={VIRTUAL_HEIGHT}
        className="pixel-canvas w-full h-full object-contain"
      />

      {screen === 'TITLE' && (
        <TitleScreen
          onStartSelect={() => {
            sound.unlock();
            sound.playMenuClick();
            setScreen('SELECT');
          }}
          onQuickArcade={() => startActiveMatch('ARCADE', p1Id, p2Id, stage, difficulty)}
          onTraining={() => startActiveMatch('TRAINING', p1Id, p2Id, stage, difficulty)}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'SELECT' && (
        <SelectModal
          mode={mode}
          difficulty={difficulty}
          p1Id={p1Id}
          p2Id={p2Id}
          stage={stage}
          onChangeMode={(m) => {
            sound.playMenuClick();
            setMode(m);
          }}
          onChangeDifficulty={(d) => {
            sound.playMenuClick();
            setDifficulty(d);
          }}
          onChangeP1={(id) => {
            sound.playMenuClick();
            setP1Id(id);
          }}
          onChangeP2={(id) => {
            sound.playMenuClick();
            setP2Id(id);
          }}
          onChangeStage={(s) => {
            sound.playMenuClick();
            setStage(s);
          }}
          onBack={() => {
            sound.playMenuClick();
            setScreen('TITLE');
          }}
          onLaunch={() => startActiveMatch(mode, p1Id, p2Id, stage, difficulty)}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'MATCH_END') && !editingTouch && (
        <HudOverlay
          hud={hud}
          muted={muted}
          touchActive={showTouchControls}
          onToggleMute={handleToggleMute}
          onPause={() => setScreen('PAUSED')}
          onToggleHitboxes={handleToggleHitboxes}
          onCustomizeTouch={() => {
            sound.playMenuClick();
            setEditingTouch(true);
          }}
        />
      )}

      {((screen === 'PLAYING' && showTouchControls) || editingTouch) && (
        <MobileControls
          inputManager={inputRef.current}
          layout={touchLayout}
          editing={editingTouch}
          onChangeLayout={handleChangeTouchLayout}
          onCloseEditor={() => {
            sound.playMenuClick();
            setEditingTouch(false);
            if (screen === 'PAUSED') setScreen('PLAYING');
          }}
        />
      )}

      {(screen === 'PAUSED' || screen === 'MATCH_END') && !editingTouch && (
        <PauseEndModal
          screen={screen}
          hud={hud}
          onResume={() => setScreen('PLAYING')}
          onRematch={() => startActiveMatch(mode, p1Id, p2Id, stage, difficulty)}
          onSelectScreen={() => {
            sound.playMenuClick();
            setScreen('SELECT');
          }}
          onTitleScreen={handleBackToTitle}
          onCustomizeTouch={() => {
            sound.playMenuClick();
            setEditingTouch(true);
          }}
        />
      )}
    </main>
  );
}
