import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { soundEngine } from './game/audio';
import {
  BADGE_BY_ID,
  BEE_MUTATION_META,
  BEEQUIP_BY_ID,
  BELT_BY_ID,
  BLENDER_RECIPE_BY_ID,
  BOOTS_BY_ID,
  GUARD_BY_ID,
  HOTBAR_ASSIGNABLE_ITEMS,
  HOTBAR_ITEMS,
  MASK_BY_ID,
  META_MILESTONE_BY_ID,
  PLANTER_BY_ID,
  SPECIAL_SHOP_BY_ID,
  UNIFIED_ITEM_DEFS,
} from './game/catalog';
import { SwarmCanvasEngine } from './game/engine';
import {
  applyMemoryMatchCompletion,
  applyOfflineProgress,
  applyWaxToBeequip,
  assignHotbarSlot,
  autoTransformBeeWithJelly,
  buyAndHatchEgg,
  buyAntPass,
  buyBeequip,
  buyConsumableWithTickets,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipGuard,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyPlanter,
  buyRoboDriveOffer,
  buyRoboPass,
  buySpecialShopItem,
  buyStarTreat,
  buyStickerWithTickets,
  buyTreatsPack,
  buyWaxItem,
  claimBadgeReward,
  claimFreeAntPass,
  claimFreeRoboPass,
  claimMetaMilestone,
  collectBlenderCraft,
  computeOfflineSummary,
  createInitialSaveState,
  deserializeSaveState,
  enhanceDigitalBeeWithDrive,
  equipBeequip,
  feedBeeTreats,
  feedBitterberryToBee,
  feedNeonberryToBee,
  forgeOrRerollAntAmulet,
  forgeOrRerollCogAmulet,
  forgeOrRerollKingBeetleAmulet,
  forgeOrRerollMoonAmulet,
  forgeOrRerollStarAmulet,
  forgeOrRerollStickBugAmulet,
  getBackpackCapacity,
  getConvertRatePerSec,
  getCurrentBackpack,
  getCurrentField,
  getCurrentSprinkler,
  getCurrentTool,
  getGatherCoefficient,
  getGumdropRainCooldownRemainingSec,
  getHiveSlotMap,
  getHoneystormCooldownRemainingSec,
  getHotbarSlots,
  getItemCount,
  getMeteorShowerCooldownRemainingSec,
  getNectarHudEntries,
  getPlayerStatSummary,
  getPollenMultiplierBreakdown,
  getStickBugCooldownRemainingSec,
  getStickerStackBonuses,
  getTabBadgeCounts,
  getTotalDefenseAndHpBonuses,
  giveBeeStarTreat,
  hatchInventoryEgg,
  importSaveStateFromText,
  isBackpackFull,
  isPlanterReady,
  LEGACY_SAVE_STORAGE_KEY_V3,
  LEGACY_SAVE_STORAGE_KEY_V4,
  LEGACY_SAVE_STORAGE_KEY_V5,
  LEGACY_SAVE_STORAGE_KEY_V6,
  LEGACY_SAVE_STORAGE_KEY_V7,
  LEGACY_SAVE_STORAGE_KEY_V8,
  LEGACY_SAVE_STORAGE_KEY_V9,
  markAllUnlockedFieldsSeen,
  moveBeeToHiveSlot,
  resolveBossAmuletDrop,
  SAVE_STORAGE_KEY,
  serializeSaveState,
  speedUpBlenderWithTickets,
  stackSticker,
  startBlenderCraft,
  startMemoryMatchSession,
  swapHiveBees,
  swapHotbarSlots,
  transformBeeWithJelly,
  unequipBeequip,
  unlockOrPlaceDigitalBee,
} from './game/logic';
import type {
  AmuletKind,
  AutoJellyTarget,
  BackpackId,
  BadgeId,
  BeequipId,
  BeltId,
  BlenderRecipeId,
  BootsId,
  BossAmuletDropOffer,
  ConsumableItemId,
  DriveItemId,
  EggHatchResult,
  EggId,
  EntityInfoInspect,
  FieldId,
  GamePhase,
  GameSaveState,
  GuardId,
  HotbarAssignableId,
  HudSnapshot,
  ItemId,
  MaskId,
  MemoryMatchCard,
  MemoryMatchRewardDef,
  MemoryMatchTierId,
  MetaMilestoneId,
  OfflineSummary,
  PlanterId,
  RoboUpgradeId,
  SprinklerId,
  StickerId,
  ToolId,
  WaxItemId,
} from './game/types';
import { AmuletDropModal } from './components/AmuletDropModal';
import { BeeInspectorPanel } from './components/BeeInspectorPanel';
import { BlenderModal } from './components/BlenderModal';
import { EggHatchModal } from './components/EggHatchModal';
import { HudOverlay, type WorkshopTab } from './components/HudOverlay';
import { MemoryMatchModal } from './components/MemoryMatchModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopDrawer } from './components/WorkshopDrawer';

function loadInitialState(): {
  save: GameSaveState;
  hasSaved: boolean;
  offlineSummary: OfflineSummary | null;
} {
  if (typeof window === 'undefined') {
    return { save: createInitialSaveState(), hasSaved: false, offlineSummary: null };
  }
  const rawCurrent = window.localStorage.getItem(SAVE_STORAGE_KEY);
  const rawV9 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V9);
  const rawV8 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V8);
  const rawV7 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V7);
  const rawV6 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V6);
  const rawV5 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V5);
  const rawV4 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V4);
  const raw =
    rawCurrent ??
    rawV9 ??
    rawV8 ??
    rawV7 ??
    rawV6 ??
    rawV5 ??
    rawV4 ??
    window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V3);
  const parsed = deserializeSaveState(raw);
  const nowMs = Date.now();
  const save = raw ? applyOfflineProgress(parsed, nowMs) : parsed;
  const offlineSummary = raw ? computeOfflineSummary(parsed, save, nowMs) : null;
  const hasSaved = Boolean(
    raw && (save.stats.totalPollen > 0 || save.honey > 0),
  );
  return { save, hasSaved, offlineSummary };
}

export default function App() {
  const initialRef = useRef(loadInitialState());
  const offlineBannerShownRef = useRef(false);
  const [save, setSave] = useState<GameSaveState>(initialRef.current.save);
  const saveRef = useRef<GameSaveState>(initialRef.current.save);

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<GamePhase>(isAutostart ? 'playing' : 'title');
  const phaseRef = useRef<GamePhase>(phase);
  const [activeTab, setActiveTab] = useState<WorkshopTab | null>(null);
  const [openRoboSectionTrigger, setOpenRoboSectionTrigger] = useState(0);
  const [hatchResult, setHatchResult] = useState<EggHatchResult | null>(null);
  const [pendingAmuletDrop, setPendingAmuletDrop] =
    useState<BossAmuletDropOffer | null>(null);
  const [showBlenderModal, setShowBlenderModal] = useState(false);
  const showBlenderModalRef = useRef(false);
  const [memoryMatchSession, setMemoryMatchSession] = useState<{
    tierId: MemoryMatchTierId;
    cards: MemoryMatchCard[];
  } | null>(null);
  const [selectedBeeUid, setSelectedBeeUid] = useState<string | null>(null);
  const selectedBeeUidRef = useRef<string | null>(null);
  const [swapSourceUid, setSwapSourceUid] = useState<string | null>(null);
  const [replaceSelectedSlot, setReplaceSelectedSlot] = useState(false);
  const [inspectEntity, setInspectEntity] = useState<EntityInfoInspect | null>(null);
  const inspectEntityRef = useRef<EntityInfoInspect | null>(null);
  const [draggingAssignableItem, setDraggingAssignableItem] =
    useState<HotbarAssignableId | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = initialRef.current.save;
    const field = getCurrentField(s);
    const backpack = getCurrentBackpack(s);
    const tool = getCurrentTool(s);
    const sprinkler = getCurrentSprinkler(s);
    const stickerBonuses = getStickerStackBonuses(s);
    const hotbarCounts = {} as Record<HotbarAssignableId, number>;
    for (const hid of HOTBAR_ASSIGNABLE_ITEMS) {
      hotbarCounts[hid] =
        hid === 'sprinkler' ? (sprinkler?.maxPlaced ?? 0) : getItemCount(s, hid);
    }
    return {
      honey: s.honey,
      pollen: s.pollen,
      tickets: s.tickets,
      capacity: getBackpackCapacity(s),
      backpackId: backpack.id,
      backpackName: backpack.name,
      isBackpackFull: isBackpackFull(s),
      inHiveZone: true,
      convertRate: getConvertRatePerSec(s),
      toolId: tool.id,
      toolName: tool.name,
      guardId: s.guardId ?? null,
      sprinklerId: s.sprinklerId,
      placedSprinklersCount: 0,
      maxSprinklers: sprinkler?.maxPlaced ?? 0,
      beeCount: s.bees.length,
      hiveSlots: s.hiveSlots,
      treats: s.treats,
      playerHp: 100 + getTotalDefenseAndHpBonuses(s).maxHpBonus,
      playerMaxHp: 100 + getTotalDefenseAndHpBonuses(s).maxHpBonus,
      fieldId: null,
      locationName: 'Улей (база)',
      fieldColorLabel: field.colorLabel,
      fieldMultLabel: '—',
      worldMeters: { x: 0, y: 0 },
      playerWorldPos: { x: 0, y: -20 },
      pollenMultiplier: getGatherCoefficient(s),
      pollenByColor: { white: Math.round(s.pollen), blue: 0, red: 0 },
      liveStats: getPlayerStatSummary(s),
      pollenBreakdowns: {
        white: getPollenMultiplierBreakdown(s, undefined, 'white', 0, null),
        blue: getPollenMultiplierBreakdown(s, undefined, 'blue', 0, null),
        red: getPollenMultiplierBreakdown(s, undefined, 'red', 0, null),
      },
      buffs: [],
      hotbarSlots: getHotbarSlots(s),
      hotbarCounts,
      converting: false,
      banner: null,
      bossBar: null,
      rogueHint: null,
      nectars: getNectarHudEntries(s),
      activePlantersCount: (s.planters ?? []).length,
      readyPlantersCount: (s.planters ?? []).filter((p) => isPlanterReady(p)).length,
      activeSprout: null,
      honeystormRemainingSec: 0,
      honeystormCooldownSec: getHoneystormCooldownRemainingSec(s),
      stickBugChallenge: null,
      stickBugCooldownSec: getStickBugCooldownRemainingSec(s),
      magicBeanCount: getItemCount(s, 'magic_bean'),
      blenderQueue: s.blenderQueue ?? null,
      cogs: s.cogs ?? 0,
      roboPassCount: getItemCount(s, 'robo_pass'),
      stackedStickersCount: stickerBonuses.stackedCount,
      totalOwnedStickersCount: stickerBonuses.totalOwnedCount,
      roboChallenge: null,
      meteorShowerRemainingSec: 0,
      meteorShowerCooldownSec: getMeteorShowerCooldownRemainingSec(s),
      gumdropRainRemainingSec: 0,
      gumdropRainCooldownSec: getGumdropRainCooldownRemainingSec(s),
      antChallenge: null,
      antPassCount: getItemCount(s, 'ant_pass'),
      readyEventsCount: 0,
      zoomScale: 1,
      selectedBeeUid: null,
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
    if (
      phase === 'playing' &&
      !offlineBannerShownRef.current &&
      initialRef.current.offlineSummary
    ) {
      offlineBannerShownRef.current = true;
      const sum = initialRef.current.offlineSummary;
      const mins = Math.max(1, Math.round(sum.elapsedSec / 60));
      const parts: string[] = [`оффлайн ${mins} мин`];
      if (sum.readyPlantersCount > 0) {
        parts.push(`готовых плантеров: ${sum.readyPlantersCount}`);
      }
      if (sum.blenderCompleted) {
        parts.push('блендер готов');
      }
      engineRef.current?.announceBanner(
        `С возвращением! (${parts.join(' · ')})`,
        '#FDE047',
      );
    }
  }, [phase]);

  useEffect(() => {
    selectedBeeUidRef.current = selectedBeeUid;
    engineRef.current?.setSelectedBeeUid(selectedBeeUid);
  }, [selectedBeeUid]);

  useEffect(() => {
    inspectEntityRef.current = inspectEntity;
  }, [inspectEntity]);

  useEffect(() => {
    showBlenderModalRef.current = showBlenderModal;
  }, [showBlenderModal]);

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
      onSelectHiveBee: (beeUid) => {
        engineRef.current?.clearInputs();
        setSelectedBeeUid((prev) => (prev === beeUid ? null : beeUid));
      },
      onOpenWindShrine: () => {
        engineRef.current?.clearInputs();
        setActiveTab('map');
      },
      onOpenBlender: () => {
        engineRef.current?.clearInputs();
        setShowBlenderModal(true);
      },
      onInspectEntity: (info) => {
        setInspectEntity(info);
      },
      onBossAmuletDrop: (offer) => {
        engineRef.current?.clearInputs();
        setPendingAmuletDrop(offer);
      },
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

      if (e.code === 'Escape' && showBlenderModalRef.current) {
        e.preventDefault();
        setShowBlenderModal(false);
        return;
      }

      if (e.code === 'Escape' && inspectEntityRef.current) {
        e.preventDefault();
        setInspectEntity(null);
        return;
      }

      if (e.code === 'Escape' && selectedBeeUidRef.current) {
        e.preventDefault();
        setSelectedBeeUid(null);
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
      if (e.code === 'KeyF') {
        e.preventDefault();
        engineRef.current?.interactNearby();
        return;
      }
      if (e.code === 'KeyE') {
        e.preventDefault();
        engineRef.current?.interactNearby();
        return;
      }

      const digitMatch = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if (digitMatch) {
        e.preventDefault();
        const num = Number(digitMatch[1]);
        engineRef.current?.useHotbarSlot(num === 0 ? 10 : num);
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

  const handleOpenRoboPanel = () => {
    setActiveTab('shop');
    setOpenRoboSectionTrigger((n) => n + 1);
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

  const handleHatchInventoryEgg = (eggId: EggId, replaceUid?: string) => {
    const res = hatchInventoryEgg(saveRef.current, eggId, replaceUid);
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

  const handleTransformBeeWithJelly = (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
  ) => {
    const res = transformBeeWithJelly(saveRef.current, beeUid, jellyId);
    if (!res.ok || !res.newSpecies) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner(
      res.becameGifted
        ? `★ Одарённая ${res.newSpecies.name}!`
        : `Новая пчела: ${res.newSpecies.name}!`,
      res.newSpecies.accentColor,
    );
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleAutoTransformBeeWithJelly = (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
    target: AutoJellyTarget,
  ) => {
    const res = autoTransformBeeWithJelly(saveRef.current, beeUid, jellyId, target);
    if (!res.ok) return res;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    const speciesName = res.finalSpecies?.name ?? 'пчела';
    const bannerText = res.matched
      ? `Авто-желе (${res.attempts} поп.): ${res.becameGifted ? '★ ' : ''}${speciesName}!`
      : `Авто-желе (${res.attempts} поп.): ${res.becameGifted ? '★ ' : ''}${speciesName}`;
    engineRef.current?.announceBanner(
      bannerText,
      res.finalSpecies?.accentColor ?? '#C084FC',
    );
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
    return res;
  };

  const handleSwapHiveBees = (uidA: string, uidB: string) => {
    const res = swapHiveBees(saveRef.current, uidA, uidB);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playTokenPickup();
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleMoveBeeToHiveSlot = (beeUid: string, targetSlot: number) => {
    const res = moveBeeToHiveSlot(saveRef.current, beeUid, targetSlot);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    setSwapSourceUid(null);
    soundEngine.playTokenPickup();
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleFeedNeonberry = (beeUid: string) => {
    const res = feedNeonberryToBee(saveRef.current, beeUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner(
      '☢ Пчела заряжена Неоновой ягодой!',
      '#22D3EE',
    );
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleFeedBitterberry = (beeUid: string) => {
    const res = feedBitterberryToBee(saveRef.current, beeUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    if (res.mutated && res.mutation) {
      const meta = BEE_MUTATION_META[res.mutation.kind];
      engineRef.current?.announceBanner(
        `Мутация: ${meta.label} +${res.mutation.valuePct}%!`,
        meta.color,
      );
    } else {
      engineRef.current?.announceBanner('Горькая ягода: +10 XP', '#A855F7');
    }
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

  const handleBuyOrEquipSprinkler = (sprinklerId: SprinklerId) => {
    updateSave((prev) => {
      const res = buyOrEquipSprinkler(prev, sprinklerId);
      if (res.ok) {
        soundEngine.playSuccess();
        const sp = getCurrentSprinkler(res.state);
        if (sp && res.bought) {
          engineRef.current?.announceBanner(
            `Куплен: ${sp.name}! Жмите [1] на поле`,
            sp.accentColor,
          );
        }
      }
      return res.state;
    });
  };

  const handleBuyOrEquipMask = (maskId: MaskId) => {
    updateSave((prev) => {
      const res = buyOrEquipMask(prev, maskId);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = MASK_BY_ID[maskId];
        engineRef.current?.announceBanner(
          res.bought ? `Куплена маска: ${def.name}!` : `Маска: ${def.name}`,
          def.accentColor,
        );
      }
      return res.state;
    });
  };

  const handleBuyOrEquipBoots = (bootsId: BootsId) => {
    updateSave((prev) => {
      const res = buyOrEquipBoots(prev, bootsId);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = BOOTS_BY_ID[bootsId];
        engineRef.current?.announceBanner(
          res.bought ? `Куплены: ${def.name}!` : `Ботинки: ${def.name}`,
          def.accentColor,
        );
      }
      return res.state;
    });
  };

  const handleBuyOrEquipBelt = (beltId: BeltId) => {
    updateSave((prev) => {
      const res = buyOrEquipBelt(prev, beltId);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = BELT_BY_ID[beltId];
        engineRef.current?.announceBanner(
          res.bought ? `Куплен пояс: ${def.name}!` : `Пояс: ${def.name}`,
          def.accentColor,
        );
      }
      return res.state;
    });
  };

  const handleBuyOrEquipGuard = (guardId: GuardId) => {
    updateSave((prev) => {
      const res = buyOrEquipGuard(prev, guardId);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = GUARD_BY_ID[guardId];
        engineRef.current?.announceBanner(
          res.bought ? `Куплен щит: ${def.name}!` : `Щит: ${def.name}`,
          def.accentColor,
        );
      }
      return res.state;
    });
  };

  const handleForgeAmulet = (kind: AmuletKind) => {
    updateSave((prev) => {
      const res =
        kind === 'star'
          ? forgeOrRerollStarAmulet(prev)
          : kind === 'moon'
            ? forgeOrRerollMoonAmulet(prev)
            : kind === 'king_beetle'
              ? forgeOrRerollKingBeetleAmulet(prev)
              : kind === 'stick_bug'
                ? forgeOrRerollStickBugAmulet(prev)
                : kind === 'ant'
                  ? forgeOrRerollAntAmulet(prev)
                  : forgeOrRerollCogAmulet(prev);
      if (res.ok && res.amulet) {
        soundEngine.playSuccess();
        engineRef.current?.announceBanner(
          `Амулет: ${res.amulet.tierName}!`,
          kind === 'cog' ? '#06B6D4' : kind === 'ant' ? '#EF4444' : '#C084FC',
        );
      }
      return res.state;
    });
  };

  const handleBuyConsumable = (itemId: ConsumableItemId, amount = 1) => {
    updateSave((prev) => {
      const res = buyConsumableWithTickets(prev, itemId, amount);
      if (res.ok) {
        soundEngine.playSuccess();
        const meta = HOTBAR_ITEMS.find((h) => h.id === itemId);
        if (meta) {
          engineRef.current?.announceBanner(
            `${meta.name} ×${amount} добавлен в инвентарь`,
            meta.color,
          );
        }
      }
      return res.state;
    });
  };

  const handleBuyPlanter = (planterId: PlanterId) => {
    updateSave((prev) => {
      const res = buyPlanter(prev, planterId);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = PLANTER_BY_ID[planterId];
        engineRef.current?.announceBanner(res.message, def.accentColor);
      }
      return res.state;
    });
  };

  const handlePlantPlanter = (planterId: PlanterId, targetFieldId?: FieldId) => {
    engineRef.current?.plantPlanterOnCurrentField(planterId, targetFieldId);
  };

  const handleHarvestPlanter = (slot: number) => {
    engineRef.current?.harvestPlanterAtSlot(slot);
  };

  const handleReclaimPlanter = (slot: number) => {
    engineRef.current?.reclaimPlanterAtSlot(slot);
  };

  const handleStartBlenderCraft = (recipeId: BlenderRecipeId, count = 1) => {
    updateSave((prev) => {
      const res = startBlenderCraft(prev, recipeId, count);
      if (res.ok) {
        soundEngine.playSuccess();
        const recipe = BLENDER_RECIPE_BY_ID[recipeId];
        const outDef = recipe ? UNIFIED_ITEM_DEFS[recipe.outputItemId] : null;
        engineRef.current?.announceBanner(res.message, outDef?.color ?? '#38BDF8');
      }
      return res.state;
    });
  };

  const handleCollectBlenderCraft = () => {
    updateSave((prev) => {
      const res = collectBlenderCraft(prev);
      if (res.ok) {
        soundEngine.playSuccess();
        engineRef.current?.announceBanner(res.message, '#4ADE80');
      }
      return res.state;
    });
  };

  const handleSpeedUpBlender = () => {
    updateSave((prev) => {
      const res = speedUpBlenderWithTickets(prev);
      if (res.ok) {
        soundEngine.playSuccess();
        engineRef.current?.announceBanner('Блендер завершён мгновенно!', '#67E8F9');
      }
      return res.state;
    });
  };

  const handleAssignHotbarSlot = (slotIndex: number, itemId: HotbarAssignableId) => {
    updateSave((prev) => {
      const res = assignHotbarSlot(prev, slotIndex, itemId);
      if (res.ok) soundEngine.playTokenPickup();
      return res.state;
    });
  };

  const handleSwapHotbarSlots = (indexA: number, indexB: number) => {
    updateSave((prev) => {
      const res = swapHotbarSlots(prev, indexA, indexB);
      if (res.ok) soundEngine.playTokenPickup();
      return res.state;
    });
  };

  const handleUseBoostItem = (itemId: ItemId) => {
    engineRef.current?.useInventoryBoost(itemId);
  };

  const handleBuySpecialItem = (itemId: ItemId) => {
    updateSave((prev) => {
      const res = buySpecialShopItem(prev, itemId, 1);
      if (res.ok) {
        soundEngine.playSuccess();
        const def = SPECIAL_SHOP_BY_ID[itemId];
        if (def) {
          engineRef.current?.announceBanner(`Куплено: ${def.name}`, def.color);
        }
      }
      return res.state;
    });
  };

  const handleTeleportToField = (fieldId: FieldId): boolean => {
    const ok = engineRef.current?.teleportToField(fieldId) ?? false;
    if (ok) {
      setActiveTab(null);
    }
    return ok;
  };

  const handleTeleportToHive = (): boolean => {
    const ok = engineRef.current?.teleportToHive() ?? false;
    if (ok) {
      setActiveTab(null);
    }
    return ok;
  };

  const handlePlantMagicBean = () => {
    const ok = engineRef.current?.plantMagicBeanOnCurrentField() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleStartHoneystorm = () => {
    const ok = engineRef.current?.startHoneystormEvent() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleStartStickBug = () => {
    const ok = engineRef.current?.startStickBugChallenge() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleStartMeteorShower = () => {
    const ok = engineRef.current?.startMeteorShowerEvent() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleStartGumdropRain = () => {
    const ok = engineRef.current?.startGumdropRainEvent() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleOpenMemoryMatch = (tierId: MemoryMatchTierId) => {
    const res = startMemoryMatchSession(saveRef.current, tierId, Date.now());
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playMemoryFlip(true);
    engineRef.current?.clearInputs();
    setMemoryMatchSession({ tierId, cards: res.cards });
  };

  const handleCompleteMemoryMatch = (matched: MemoryMatchRewardDef[]) => {
    if (matched.length > 0) {
      const next = applyMemoryMatchCompletion(saveRef.current, matched);
      saveRef.current = next;
      setSave(next);
      soundEngine.playSuccess();
      engineRef.current?.announceBanner(
        `Memory Match: получено наград (${matched.length})!`,
        '#A855F7',
      );
    }
    setMemoryMatchSession(null);
  };

  const handleClaimFreeAntPass = () => {
    const res = claimFreeAntPass(saveRef.current, Date.now());
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('Получен Муравьиный пропуск!', '#EF4444');
  };

  const handleBuyAntPass = (payment: 'honey' | 'tickets') => {
    const res = buyAntPass(saveRef.current, payment);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('Куплен Муравьиный пропуск!', '#EF4444');
  };

  const handleStartAntChallenge = () => {
    const ok = engineRef.current?.startAntChallengeEvent() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleBuyBeequip = (beequipId: BeequipId) => {
    const res = buyBeequip(saveRef.current, beequipId, Date.now());
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    const def = BEEQUIP_BY_ID[beequipId];
    engineRef.current?.announceBanner(`Куплен биквип: ${def.name}!`, def.color);
  };

  const handleBuyWax = (waxId: WaxItemId) => {
    const res = buyWaxItem(saveRef.current, waxId, 1);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    const def = UNIFIED_ITEM_DEFS[waxId];
    engineRef.current?.announceBanner(`Куплено: ${def.name}`, def.color);
  };

  const handleEquipBeequip = (beequipUid: string, beeUid: string) => {
    const res = equipBeequip(saveRef.current, beequipUid, beeUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleUnequipBeequip = (beequipUid: string) => {
    const res = unequipBeequip(saveRef.current, beequipUid);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleApplyWax = (beequipUid: string, waxId: WaxItemId) => {
    const res = applyWaxToBeequip(saveRef.current, beequipUid, waxId);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner(
      res.message,
      res.reset ? '#FB7185' : '#FDE047',
    );
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleClaimBadge = (badgeId: BadgeId) => {
    const res = claimBadgeReward(saveRef.current, badgeId);
    if (!res.ok || !res.claimedTier) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playQuestComplete();
    const badge = BADGE_BY_ID[badgeId];
    engineRef.current?.announceBanner(
      `${badge.name}: ${res.claimedTier.rankName} (+${res.claimedTier.rewardTickets}🎫)!`,
      badge.color,
    );
  };

  const handleClaimFreeRoboPass = () => {
    const res = claimFreeRoboPass(saveRef.current, Date.now());
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('Получен Робо-пропуск!', '#22D3EE');
  };

  const handleBuyRoboPass = (payment: 'honey' | 'tickets') => {
    const res = buyRoboPass(saveRef.current, payment);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('Куплен Робо-пропуск!', '#22D3EE');
  };

  const handleStartRoboChallenge = () => {
    const ok = engineRef.current?.startRoboChallenge() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleBuyRoboUpgrade = (upgradeId: RoboUpgradeId) => {
    const ok = engineRef.current?.buyRoboUpgradeChoice(upgradeId) ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleSkipRoboUpgrade = () => {
    const ok = engineRef.current?.skipRoboUpgradeChoice() ?? false;
    if (ok) {
      setActiveTab(null);
    }
  };

  const handleRerollRoboUpgrades = () => {
    engineRef.current?.rerollRoboUpgradeChoices();
  };

  const handleAbandonRoboChallenge = () => {
    engineRef.current?.abandonRoboChallenge();
  };

  const handleBuyRoboDrive = (itemId: DriveItemId) => {
    const res = buyRoboDriveOffer(saveRef.current, itemId);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    const def = UNIFIED_ITEM_DEFS[itemId];
    engineRef.current?.announceBanner(`Куплено: ${def.name}!`, def.color);
  };

  const handleUnlockDigitalBee = (replaceUid?: string) => {
    const res = unlockOrPlaceDigitalBee(saveRef.current, {
      replaceUid,
      nowMs: Date.now(),
    });
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playQuestComplete();
    engineRef.current?.announceBanner('★ Цифровая пчела призвана!', '#22D3EE');
    setTimeout(() => engineRef.current?.syncBees(res.state), 0);
  };

  const handleEnhanceDigitalBee = (driveId: DriveItemId) => {
    const res = enhanceDigitalBeeWithDrive(saveRef.current, driveId);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    const def = UNIFIED_ITEM_DEFS[driveId];
    engineRef.current?.announceBanner(`Цифровая пчела: +1 ${def.shortName}!`, def.color);
  };

  const handleStackSticker = (stickerId: StickerId) => {
    const res = stackSticker(saveRef.current, stickerId);
    if (!res.ok || !res.sticker) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playQuestComplete();
    engineRef.current?.announceBanner(
      `Стикер «${res.sticker.name}» в стопке! (+0.7% пыльцы)`,
      res.sticker.color,
    );
  };

  const handleBuySticker = (stickerId: StickerId) => {
    const res = buyStickerWithTickets(saveRef.current, stickerId);
    if (!res.ok || !res.sticker) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playSuccess();
    engineRef.current?.announceBanner(
      `Куплен стикер: «${res.sticker.name}»!`,
      res.sticker.color,
    );
  };

  const handleClaimMetaMilestone = (id: MetaMilestoneId) => {
    const res = claimMetaMilestone(saveRef.current, id);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playQuestComplete();
    const def = res.milestone ?? META_MILESTONE_BY_ID[id];
    engineRef.current?.announceBanner(
      `Веха «${def.title}» (+${def.masteryPoints} MP)!`,
      '#FDE047',
    );
  };

  const handleManualSave = (): string => {
    const json = serializeSaveState(saveRef.current);
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, json);
    } catch {
      // Ignore storage quota errors
    }
    return json;
  };

  const handleImportSave = (
    raw: string,
  ): { ok: boolean; error?: string } => {
    const res = importSaveStateFromText(raw);
    if (!res.ok || !res.state) {
      return { ok: false, error: res.error };
    }
    saveRef.current = res.state;
    setSave(res.state);
    setActiveTab(null);
    setSelectedBeeUid(null);
    setSwapSourceUid(null);
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveState(res.state));
    } catch {
      // Ignore storage quota errors
    }
    engineRef.current?.syncBees(res.state);
    engineRef.current?.notifyLocationChanged();
    soundEngine.playSuccess();
    engineRef.current?.announceBanner('Сохранение загружено!', '#34D399');
    return { ok: true };
  };

  const handleResetProgress = () => {
    const fresh = createInitialSaveState();
    saveRef.current = fresh;
    setSave(fresh);
    setActiveTab(null);
    setSelectedBeeUid(null);
    setSwapSourceUid(null);
    setInspectEntity(null);
    setPendingAmuletDrop(null);
    setShowBlenderModal(false);
    engineRef.current?.syncBees(fresh);
    engineRef.current?.notifyLocationChanged();
    setPhase('playing');
  };

  const handleResolveBossAmuletDrop = (decision: 'equip' | 'keep_old') => {
    const offer = pendingAmuletDrop;
    if (!offer) return;
    setPendingAmuletDrop(null);
    updateSave((prev) => {
      const res = resolveBossAmuletDrop(prev, offer, decision);
      if (res.equipped) {
        soundEngine.playSuccess();
        engineRef.current?.announceBanner(
          `Экипирован: ${offer.candidate.tierName}!`,
          offer.color,
        );
      } else {
        soundEngine.playTokenPickup();
        engineRef.current?.announceBanner(
          `Амулет оставлен · +${res.salvageHoney} мёда`,
          '#FDE047',
        );
      }
      return res.state;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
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
          onWheel={(e) => {
            if (phaseRef.current !== 'playing') return;
            engineRef.current?.adjustZoom(e.deltaY < 0 ? 0.1 : -0.1);
          }}
          className="block w-full h-full cursor-pointer touch-none"
        />

        <AnimatePresence>
          {phase === 'title' && (
            <TitleScreen
              key="title-screen"
              onStart={startGame}
              hasSavedProgress={initialRef.current.hasSaved}
            />
          )}
        </AnimatePresence>

        {phase !== 'title' && (
          <HudOverlay
            hud={hud}
            tabBadges={tabBadges}
            activeTab={activeTab}
            onToggleTab={handleToggleTab}
            onOpenMapTab={handleOpenMapTab}
            onOpenRoboPanel={handleOpenRoboPanel}
            onConvert={() => engineRef.current?.startConversion()}
            onPause={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
            muted={save.muted}
            onToggleMute={() =>
              updateSave((prev) => ({ ...prev, muted: !prev.muted }))
            }
            onUseHotbarSlot={(slot) => engineRef.current?.useHotbarSlot(slot)}
            onInteractNearby={() => engineRef.current?.interactNearby()}
            onSetZoomScale={(z) => engineRef.current?.setZoomScale(z)}
            inspectEntity={inspectEntity}
            onCloseInspectEntity={() => setInspectEntity(null)}
            draggingAssignableItem={draggingAssignableItem}
            onAssignHotbarSlot={handleAssignHotbarSlot}
          />
        )}

        <AnimatePresence>
          {phase === 'playing' && activeTab && (
            <WorkshopDrawer
              key="workshop-drawer"
              tab={activeTab}
              save={save}
              tabBadges={tabBadges}
              currentFieldId={hud.fieldId}
              playerWorldPos={hud.playerWorldPos}
              rogueHint={hud.rogueHint}
              hud={hud}
              openRoboSectionTrigger={openRoboSectionTrigger}
              selectedBeeUid={selectedBeeUid}
              onSelectBeeUid={setSelectedBeeUid}
              swapSourceUid={swapSourceUid}
              onSetSwapSourceUid={setSwapSourceUid}
              replaceSelectedSlot={replaceSelectedSlot}
              onSetReplaceSelectedSlot={setReplaceSelectedSlot}
              onClose={() => setActiveTab(null)}
              onSwitchTab={handleSwitchTab}
              onBuyAndHatchEgg={handleBuyAndHatchEgg}
              onHatchInventoryEgg={handleHatchInventoryEgg}
              onBuyHiveSlot={handleBuyHiveSlot}
              onBuyTreats={handleBuyTreats}
              onBuyStarTreat={handleBuyStarTreat}
              onSwapHiveBees={handleSwapHiveBees}
              onMoveBeeToHiveSlot={handleMoveBeeToHiveSlot}
              onDraggingAssignableChange={setDraggingAssignableItem}
              onBuyOrEquipTool={handleBuyOrEquipTool}
              onBuyOrEquipBackpack={handleBuyOrEquipBackpack}
              onBuyOrEquipSprinkler={handleBuyOrEquipSprinkler}
              onBuyOrEquipMask={handleBuyOrEquipMask}
              onBuyOrEquipBoots={handleBuyOrEquipBoots}
              onBuyOrEquipBelt={handleBuyOrEquipBelt}
              onBuyOrEquipGuard={handleBuyOrEquipGuard}
              onForgeAmulet={handleForgeAmulet}
              onBuyConsumable={handleBuyConsumable}
              onBuySpecialItem={handleBuySpecialItem}
              onBuyPlanter={handleBuyPlanter}
              onPlantPlanter={handlePlantPlanter}
              onHarvestPlanter={handleHarvestPlanter}
              onReclaimPlanter={handleReclaimPlanter}
              onStartBlenderCraft={handleStartBlenderCraft}
              onCollectBlenderCraft={handleCollectBlenderCraft}
              onSpeedUpBlender={handleSpeedUpBlender}
              onUseBoostItem={handleUseBoostItem}
              onAssignHotbarSlot={handleAssignHotbarSlot}
              onSwapHotbarSlots={handleSwapHotbarSlots}
              onTeleportToField={handleTeleportToField}
              onTeleportToHive={handleTeleportToHive}
              onPlantMagicBean={handlePlantMagicBean}
              onStartHoneystorm={handleStartHoneystorm}
              onStartStickBug={handleStartStickBug}
              onStartMeteorShower={handleStartMeteorShower}
              onStartGumdropRain={handleStartGumdropRain}
              onOpenMemoryMatch={handleOpenMemoryMatch}
              onClaimFreeAntPass={handleClaimFreeAntPass}
              onBuyAntPass={handleBuyAntPass}
              onStartAntChallenge={handleStartAntChallenge}
              onBuyBeequip={handleBuyBeequip}
              onBuyWax={handleBuyWax}
              onEquipBeequip={handleEquipBeequip}
              onUnequipBeequip={handleUnequipBeequip}
              onApplyWax={handleApplyWax}
              onClaimBadge={handleClaimBadge}
              onClaimFreeRoboPass={handleClaimFreeRoboPass}
              onBuyRoboPass={handleBuyRoboPass}
              onStartRoboChallenge={handleStartRoboChallenge}
              onBuyRoboUpgrade={handleBuyRoboUpgrade}
              onSkipRoboUpgrade={handleSkipRoboUpgrade}
              onRerollRoboUpgrades={handleRerollRoboUpgrades}
              onAbandonRoboChallenge={handleAbandonRoboChallenge}
              onBuyRoboDrive={handleBuyRoboDrive}
              onUnlockDigitalBee={handleUnlockDigitalBee}
              onEnhanceDigitalBee={handleEnhanceDigitalBee}
              onStackSticker={handleStackSticker}
              onBuySticker={handleBuySticker}
              onClaimMetaMilestone={handleClaimMetaMilestone}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'playing' &&
            selectedBeeUid &&
            !hatchResult &&
            !pendingAmuletDrop &&
            !memoryMatchSession && (
              <BeeInspectorPanel
                key="bee-inspector-panel"
                save={save}
                beeUid={selectedBeeUid}
                swapSourceUid={swapSourceUid}
                replaceSelectedSlot={replaceSelectedSlot}
                onSetReplaceSelectedSlot={setReplaceSelectedSlot}
                onStartSwap={(uid) => {
                  setSwapSourceUid((prev) => (prev === uid ? null : uid));
                  setActiveTab('swarm');
                }}
                onFeedBee={handleFeedBee}
                onGiveStarTreat={handleGiveStarTreat}
                onHatchInventoryEgg={handleHatchInventoryEgg}
                onTransformBeeWithJelly={handleTransformBeeWithJelly}
                onAutoTransformBeeWithJelly={handleAutoTransformBeeWithJelly}
                onFeedNeonberry={handleFeedNeonberry}
                onFeedBitterberry={handleFeedBitterberry}
                onEquipBeequip={handleEquipBeequip}
                onUnequipBeequip={handleUnequipBeequip}
                onApplyWax={handleApplyWax}
                onClose={() => setSelectedBeeUid(null)}
              />
            )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'playing' && hatchResult && (
            <EggHatchModal
              key="egg-hatch-modal"
              result={hatchResult}
              onClose={() => setHatchResult(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'playing' && pendingAmuletDrop && !hatchResult && (
            <AmuletDropModal
              key="amulet-drop-modal"
              offer={pendingAmuletDrop}
              onEquipNew={() => handleResolveBossAmuletDrop('equip')}
              onKeepOld={() => handleResolveBossAmuletDrop('keep_old')}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'playing' && showBlenderModal && (
            <BlenderModal
              key="blender-modal"
              save={save}
              hudBlenderQueue={hud.blenderQueue}
              onStartCraft={handleStartBlenderCraft}
              onCollectCraft={handleCollectBlenderCraft}
              onSpeedUpCraft={handleSpeedUpBlender}
              onClose={() => setShowBlenderModal(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'playing' && memoryMatchSession && (
            <MemoryMatchModal
              key="memory-match-modal"
              tierId={memoryMatchSession.tierId}
              cards={memoryMatchSession.cards}
              onComplete={handleCompleteMemoryMatch}
              onClose={() => setMemoryMatchSession(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === 'paused' && (
            <PauseModal
              key="pause-modal"
              save={save}
              onResume={() => setPhase('playing')}
              onTitle={() => {
                setActiveTab(null);
                setSelectedBeeUid(null);
                setSwapSourceUid(null);
                setInspectEntity(null);
                setPhase('title');
              }}
              onReset={handleResetProgress}
              onToggleMute={() =>
                updateSave((prev) => ({ ...prev, muted: !prev.muted }))
              }
              onToggleScreenShake={() =>
                updateSave((prev) => ({
                  ...prev,
                  screenShake: prev.screenShake === false,
                }))
              }
              onToggleClickToMove={() =>
                updateSave((prev) => ({
                  ...prev,
                  clickToMove: !prev.clickToMove,
                }))
              }
              onManualSave={handleManualSave}
              onImportSave={handleImportSave}
            />
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
