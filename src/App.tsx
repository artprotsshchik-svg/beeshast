import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { SwarmCanvasEngine } from './game/engine';
import {
  buyAndHatchEgg,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipTool,
  buyStarTreat,
  buyTreatsPack,
  createInitialSaveState,
  deserializeSaveState,
  feedBeeTreats,
  getBackpackCapacity,
  getConvertRatePerSec,
  getCurrentBackpack,
  getCurrentField,
  getCurrentTool,
  getGatherCoefficient,
  getTabBadgeCounts,
  giveBeeStarTreat,
  isBackpackFull,
  LEGACY_SAVE_STORAGE_KEY_V3,
  markAllUnlockedFieldsSeen,
  SAVE_STORAGE_KEY,
  serializeSaveState,
} from './game/logic';
import type {
  BackpackId,
  EggHatchResult,
  EggId,
  GamePhase,
  GameSaveState,
  HudSnapshot,
  ToolId,
} from './game/types';
import { EggHatchModal } from './components/EggHatchModal';
import { HudOverlay, type WorkshopTab } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopDrawer } from './components/WorkshopDrawer';

function loadInitialState(): { save: GameSaveState; hasSaved: boolean } {
  if (typeof window === 'undefined') {
    return { save: createInitialSaveState(), hasSaved: false };
  }
  const rawV4 = window.localStorage.getItem(SAVE_STORAGE_KEY);
  const raw = rawV4 ?? window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V3);
  const parsed = deserializeSaveState(raw);
  const hasSaved = Boolean(
    raw && (parsed.stats.totalPollen > 0 || parsed.honey > 0),
  );
  return { save: parsed, hasSaved };
}

export default function App() {
  const initialRef = useRef(loadInitialState());
  const [save, setSave] = useState<GameSaveState>(initialRef.current.save);
  const saveRef = useRef<GameSaveState>(initialRef.current.save);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<GamePhase>(isAutostart ? 'playing' : 'title');
  const phaseRef = useRef<GamePhase>(phase);
  const [activeTab, setActiveTab] = useState<WorkshopTab | null>(null);
  const [hatchResult, setHatchResult] = useState<EggHatchResult | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = initialRef.current.save;
    const field = getCurrentField(s);
    const backpack = getCurrentBackpack(s);
    const tool = getCurrentTool(s);
    return {
      honey: s.honey,
      pollen: s.pollen,
      capacity: getBackpackCapacity(s),
      backpackName: backpack.name,
      isBackpackFull: isBackpackFull(s),
      inHiveZone: true,
      convertRate: getConvertRatePerSec(s),
      toolId: tool.id,
      toolName: tool.name,
      beeCount: s.bees.length,
      hiveSlots: s.hiveSlots,
      treats: s.treats,
      fieldId: null,
      locationName: 'Улей (база)',
      fieldColorLabel: field.colorLabel,
      fieldMultLabel: '—',
      worldMeters: { x: 0, y: 0 },
      playerWorldPos: { x: 0, y: -20 },
      pollenMultiplier: getGatherCoefficient(s),
      pollenByColor: s.stats.pollenByColor,
      buffs: [],
      converting: false,
      banner: null,
      bearBoss: null,
    };
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SwarmCanvasEngine | null>(null);
  const pointerDownRef = useRef(false);

  const tabBadges = useMemo(() => getTabBadgeCounts(save), [save]);

  const updateSave = useCallback(
    (updater: (prev: GameSaveState) => GameSaveState) => {
      const next = updater(saveRef.current);
      saveRef.current = next;
      setSave(next);
    },
    [],
  );

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    engineRef.current?.setPhase(phase);
  }, [phase]);

  useEffect(() => {
    soundEngine.setMuted(save.muted);
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveState(save));
      } catch {
        // Ignore storage quota errors
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [save]);

  useEffect(() => {
    const flushSave = () => {
      try {
        window.localStorage.setItem(
          SAVE_STORAGE_KEY,
          serializeSaveState(saveRef.current),
        );
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', flushSave);
    return () => window.removeEventListener('beforeunload', flushSave);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SwarmCanvasEngine(canvas, {
      getSaveState: () => saveRef.current,
      setSaveState: updateSave,
      onHudUpdate: (snapshot) => setHud(snapshot),
    });
    engine.setPhase(phaseRef.current);
    engine.start();
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [updateSave]);

  const startGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    engineRef.current?.clearInputs();
    setPhase('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPhase((p) => (p === 'playing' ? 'paused' : 'playing'));
        return;
      }

      if (phaseRef.current !== 'playing') return;

      if (e.code === 'KeyM') {
        updateSave((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }
      if (e.code === 'KeyE') {
        e.preventDefault();
        engineRef.current?.startConversion();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          engineRef.current?.triggerNetSwing();
        }
        return;
      }
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD'
      ) {
        e.preventDefault();
        engineRef.current?.handleKeyDown(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.handleKeyUp(e.code);
    };

    const onWindowBlur = () => {
      engineRef.current?.clearInputs();
      pointerDownRef.current = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        engineRef.current?.clearInputs();
        pointerDownRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [startGame, updateSave]);

  const handleToggleTab = (tab: WorkshopTab) => {
    setActiveTab((prev) => {
      const next = prev === tab ? null : tab;
      if (next === 'map') {
        updateSave((s) => markAllUnlockedFieldsSeen(s));
      }
      return next;
    });
  };

  const handleOpenMapTab = () => {
    updateSave((s) => markAllUnlockedFieldsSeen(s));
    setActiveTab('map');
  };

  const handleSwitchTab = (tab: WorkshopTab) => {
    if (tab === 'map') {
      updateSave((s) => markAllUnlockedFieldsSeen(s));
    }
    setActiveTab(tab);
  };

  const handleBuyAndHatchEgg = (eggId: EggId, replaceUid?: string) => {
    const res = buyAndHatchEgg(saveRef.current, eggId, replaceUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    if (res.hatchResult) {
      setHatchResult(res.hatchResult);
    }
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleBuyHiveSlot = () => {
    const res = buyHiveSlot(saveRef.current);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner(
      `Открыт слот улья #${res.state.hiveSlots}!`,
      '#86EFAC',
    );
  };

  const handleBuyTreats = (amount: number, cost: number) => {
    const res = buyTreatsPack(saveRef.current, amount, cost);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
  };

  const handleBuyStarTreat = () => {
    const res = buyStarTreat(saveRef.current);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
  };

  const handleFeedBee = (beeUid: string, count: number) => {
    const res = feedBeeTreats(saveRef.current, beeUid, count);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    if (res.levelsGained > 0) {
      setTimeout(() => engineRef.current?.syncBees(res.state), 0);
    }
  };

  const handleGiveStarTreat = (beeUid: string) => {
    const res = giveBeeStarTreat(saveRef.current, beeUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('★ Одарённая пчела (Gifted)!', '#FDE047');
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleBuyOrEquipTool = (toolId: ToolId) => {
    updateSave((prev) => {
      const res = buyOrEquipTool(prev, toolId);
      if (res.ok) {
        soundEngine.playSuccess();
        if (res.bought) {
          const tool = getCurrentTool(res.state);
          engineRef.current?.announceBanner(`Инструмент: ${tool.name}!`, tool.color);
        }
      }
      return res.state;
    });
  };

  const handleBuyOrEquipBackpack = (backpackId: BackpackId) => {
    updateSave((prev) => {
      const res = buyOrEquipBackpack(prev, backpackId);
      if (res.ok) {
        soundEngine.playSuccess();
        if (res.bought) {
          const bp = getCurrentBackpack(res.state);
          engineRef.current?.announceBanner(
            `${bp.name}: вместимость ${getBackpackCapacity(res.state)}!`,
            '#86EFAC',
          );
        }
      }
      return res.state;
    });
  };

  const handleResetProgress = () => {
    const fresh = createInitialSaveState();
    saveRef.current = fresh;
    setSave(fresh);
    setActiveTab(null);
    engineRef.current?.syncBees(fresh);
    engineRef.current?.notifyLocationChanged();
    setPhase('playing');
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#162419]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        onPointerDown={(e) => {
          pointerDownRef.current = true;
          engineRef.current?.handlePointerDown(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          engineRef.current?.handlePointerMove(
            e.clientX,
            e.clientY,
            pointerDownRef.current,
          );
        }}
        onPointerUp={() => {
          pointerDownRef.current = false;
          engineRef.current?.handlePointerUp();
        }}
        onPointerCancel={() => {
          pointerDownRef.current = false;
          engineRef.current?.handlePointerUp();
        }}
        className="block w-full h-full cursor-pointer touch-none"
      />

      {phase === 'title' && (
        <TitleScreen
          onStart={startGame}
          hasSavedProgress={initialRef.current.hasSaved}
        />
      )}

      {phase !== 'title' && (
        <HudOverlay
          hud={hud}
          tabBadges={tabBadges}
          activeTab={activeTab}
          onToggleTab={handleToggleTab}
          onOpenMapTab={handleOpenMapTab}
          onConvert={() => engineRef.current?.startConversion()}
          onPause={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
          muted={save.muted}
          onToggleMute={() =>
            updateSave((prev) => ({ ...prev, muted: !prev.muted }))
          }
        />
      )}

      {phase === 'playing' && activeTab && (
        <WorkshopDrawer
          tab={activeTab}
          save={save}
          tabBadges={tabBadges}
          currentFieldId={hud.fieldId}
          playerWorldPos={hud.playerWorldPos}
          onClose={() => setActiveTab(null)}
          onSwitchTab={handleSwitchTab}
          onBuyAndHatchEgg={handleBuyAndHatchEgg}
          onBuyHiveSlot={handleBuyHiveSlot}
          onBuyTreats={handleBuyTreats}
          onBuyStarTreat={handleBuyStarTreat}
          onFeedBee={handleFeedBee}
          onGiveStarTreat={handleGiveStarTreat}
          onBuyOrEquipTool={handleBuyOrEquipTool}
          onBuyOrEquipBackpack={handleBuyOrEquipBackpack}
        />
      )}

      {phase === 'playing' && hatchResult && (
        <EggHatchModal
          result={hatchResult}
          onClose={() => setHatchResult(null)}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          save={save}
          onResume={() => setPhase('playing')}
          onTitle={() => {
            setActiveTab(null);
            setPhase('title');
          }}
          onReset={handleResetProgress}
        />
      )}
    </main>
  );
}
