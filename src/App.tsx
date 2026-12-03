import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { SwarmCanvasEngine } from './game/engine';
import {
  buyBeeEgg,
  buyOrEquipNet,
  buySkillNode,
  createInitialSaveState,
  deserializeSaveState,
  getFieldTheme,
  getGatherCoefficient,
  getSkillDef,
  getTabBadgeCounts,
  mergeThreeBees,
  performPrestige,
  SAVE_STORAGE_KEY,
  serializeSaveState,
  upgradeIndividualBee,
} from './game/logic';
import type {
  BeeSpeciesId,
  GamePhase,
  GameSaveState,
  HudSnapshot,
  SkillNodeId,
} from './game/types';
import { HudOverlay, type WorkshopTab } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopDrawer } from './components/WorkshopDrawer';

function loadInitialState(): { save: GameSaveState; hasSaved: boolean } {
  if (typeof window === 'undefined') {
    return { save: createInitialSaveState(), hasSaved: false };
  }
  const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
  const parsed = deserializeSaveState(raw);
  const hasSaved = Boolean(
    raw && (parsed.stats.totalPollen > 0 || parsed.honey > 0 || parsed.royalJelly > 0),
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

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = initialRef.current.save;
    const coeff = getGatherCoefficient(s);
    return {
      honey: s.honey,
      pollen: s.pollen,
      royalJelly: s.royalJelly,
      prestigeCount: s.prestigeCount,
      beeCount: s.bees.length,
      locationName: getFieldTheme(s.activeFieldId).name,
      pollenMultiplier: coeff,
      gatherCoeff: coeff,
      comboHits: 0,
      comboMult: 1,
      comboTimerRatio: 0,
      activeBuffs: { hasteSec: 0, honeyMarkSec: 0, vortexSec: 0 },
      converting: false,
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

  // Sync body dataset state for automation & CSS
  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    engineRef.current?.setPhase(phase);
  }, [phase]);

  // Persist save state to localStorage (throttled during play, flushed on unload)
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

  // Mount Canvas2D engine once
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

  // Global keyboard bindings (4-way movement WASD / Arrows + Space + E + P/Esc + M)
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
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  const handleBuyEgg = (speciesId: BeeSpeciesId) => {
    updateSave((prev) => {
      const res = buyBeeEgg(prev, speciesId);
      if (res.ok) {
        soundEngine.playSuccess();
        setTimeout(() => engineRef.current?.syncBees(res.state), 0);
      }
      return res.state;
    });
  };

  const handleUpgradeBee = (beeUid: string) => {
    updateSave((prev) => {
      const res = upgradeIndividualBee(prev, beeUid);
      if (res.ok) {
        soundEngine.playSuccess();
        if (res.hitMilestone) {
          engineRef.current?.announceBanner(
            `ПЧЕЛА УР. ${res.hitMilestone}!`,
            '#6EE7B7',
          );
        }
        setTimeout(() => engineRef.current?.syncBees(res.state), 0);
      }
      return res.state;
    });
  };

  const handleMergeBees = (speciesId: BeeSpeciesId, tier: number) => {
    updateSave((prev) => {
      const res = mergeThreeBees(prev, speciesId, tier);
      if (res.ok) {
        soundEngine.playSuccess();
        engineRef.current?.announceBanner(
          `СЛИЯНИЕ ★${tier + 1}!`,
          '#FDE047',
        );
        setTimeout(() => engineRef.current?.syncBees(res.state), 0);
      }
      return res.state;
    });
  };

  const handleBuySkill = (skillId: SkillNodeId) => {
    updateSave((prev) => {
      const res = buySkillNode(prev, skillId);
      if (res.ok) {
        soundEngine.playSuccess();
        if (res.hitMilestone) {
          const def = getSkillDef(skillId);
          engineRef.current?.announceBanner(
            `ВЕХА ${res.hitMilestone}: ${def.name}!`,
            '#FBBF24',
          );
        }
      }
      return res.state;
    });
  };

  const handleBuyNet = (netId: string) => {
    updateSave((prev) => {
      const res = buyOrEquipNet(prev, netId);
      if (res.ok) soundEngine.playSuccess();
      return res.state;
    });
  };

  const handlePrestige = () => {
    updateSave((prev) => {
      const res = performPrestige(prev);
      if (res.ok) {
        soundEngine.playSuccess();
        setTimeout(() => {
          engineRef.current?.syncBees(res.state);
          engineRef.current?.notifyLocationChanged();
          engineRef.current?.announceBanner(
            `НОВАЯ КОРОЛЕВА! +${res.gainedJelly} ЖЕЛЕ`,
            '#F0ABFC',
          );
        }, 0);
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
          onConvert={() => engineRef.current?.startConversion()}
          onSwing={() => engineRef.current?.triggerNetSwing()}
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
          onClose={() => setActiveTab(null)}
          onSwitchTab={setActiveTab}
          onBuyEgg={handleBuyEgg}
          onUpgradeBee={handleUpgradeBee}
          onMergeBees={handleMergeBees}
          onBuySkill={handleBuySkill}
          onBuyNet={handleBuyNet}
          onPrestige={handlePrestige}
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
