import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import {
  BADGE_BY_ID,
  BEAR_BY_ID,
  BEE_MUTATION_META,
  BEEQUIP_BY_ID,
  BELT_BY_ID,
  BLENDER_RECIPE_BY_ID,
  BOOTS_BY_ID,
  HOTBAR_ITEMS,
  MASK_BY_ID,
  PLANTER_BY_ID,
  SPECIAL_SHOP_BY_ID,
  UNIFIED_ITEM_DEFS,
} from './game/catalog';
import { SwarmCanvasEngine } from './game/engine';
import {
  applyOfflineProgress,
  applyWaxToBeequip,
  buyAndHatchEgg,
  buyBeequip,
  buyConsumableWithTickets,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyPlanter,
  buySpecialShopItem,
  buyStarTreat,
  buyTreatsPack,
  buyWaxItem,
  claimBadgeReward,
  claimBearQuest,
  craftBlenderRecipe,
  createInitialSaveState,
  deserializeSaveState,
  equipBeequip,
  feedBeeTreats,
  feedBitterberryToBee,
  feedNeonberryToBee,
  getActiveQuestTrackers,
  getBackpackCapacity,
  getConvertRatePerSec,
  getCurrentBackpack,
  getCurrentField,
  getCurrentSprinkler,
  getCurrentTool,
  getGatherCoefficient,
  getHoneystormCooldownRemainingSec,
  getItemCount,
  getNectarHudEntries,
  getStickBugCooldownRemainingSec,
  getTabBadgeCounts,
  getTotalDefenseAndHpBonuses,
  giveBeeStarTreat,
  hatchInventoryEgg,
  isBackpackFull,
  isPlanterReady,
  LEGACY_SAVE_STORAGE_KEY_V3,
  LEGACY_SAVE_STORAGE_KEY_V4,
  markAllUnlockedFieldsSeen,
  SAVE_STORAGE_KEY,
  serializeSaveState,
  transformBeeWithJelly,
  unequipBeequip,
} from './game/logic';
import type {
  BackpackId,
  BadgeId,
  BearId,
  BeequipId,
  BeltId,
  BlenderRecipeId,
  BootsId,
  ConsumableItemId,
  EggHatchResult,
  EggId,
  GamePhase,
  GameSaveState,
  HudSnapshot,
  ItemId,
  MaskId,
  PlanterId,
  SprinklerId,
  ToolId,
  WaxItemId,
} from './game/types';
import { BearDialogModal } from './components/BearDialogModal';
import { EggHatchModal } from './components/EggHatchModal';
import { HudOverlay, type WorkshopTab } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopDrawer } from './components/WorkshopDrawer';

function loadInitialState(): { save: GameSaveState; hasSaved: boolean } {
  if (typeof window === 'undefined') {
    return { save: createInitialSaveState(), hasSaved: false };
  }
  const rawV5 = window.localStorage.getItem(SAVE_STORAGE_KEY);
  const rawV4 = window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V4);
  const raw = rawV5 ?? rawV4 ?? window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY_V3);
  const parsed = deserializeSaveState(raw);
  const save = raw ? applyOfflineProgress(parsed, Date.now()) : parsed;
  const hasSaved = Boolean(
    raw && (save.stats.totalPollen > 0 || save.honey > 0),
  );
  return { save, hasSaved };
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
  const [dialogBearId, setDialogBearId] = useState<BearId | null>(null);
  const dialogBearIdRef = useRef<BearId | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = initialRef.current.save;
    const field = getCurrentField(s);
    const backpack = getCurrentBackpack(s);
    const tool = getCurrentTool(s);
    const sprinkler = getCurrentSprinkler(s);
    return {
      honey: s.honey,
      pollen: s.pollen,
      tickets: s.tickets,
      capacity: getBackpackCapacity(s),
      backpackName: backpack.name,
      isBackpackFull: isBackpackFull(s),
      inHiveZone: true,
      convertRate: getConvertRatePerSec(s),
      toolId: tool.id,
      toolName: tool.name,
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
      pollenByColor: s.stats.pollenByColor,
      buffs: [],
      hotbarCounts: {
        sprinkler: sprinkler?.maxPlaced ?? 0,
        treat: s.treats,
        strawberry: s.items.strawberry ?? 0,
        blueberry: s.items.blueberry ?? 0,
        pineapple: s.items.pineapple ?? 0,
        sunflower_seed: s.items.sunflower_seed ?? 0,
        stinger: s.items.stinger ?? 0,
      },
      activeQuests: getActiveQuestTrackers(s),
      nearBear: null,
      nearDispenser: null,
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
    dialogBearIdRef.current = dialogBearId;
  }, [dialogBearId]);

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
      onOpenBearDialog: (bearId) => {
        engineRef.current?.clearInputs();
        setDialogBearId(bearId);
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

      if (e.code === 'Escape' && dialogBearIdRef.current) {
        e.preventDefault();
        setDialogBearId(null);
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
        if (engineRef.current?.isInHiveZone()) {
          engineRef.current.startConversion();
        } else {
          engineRef.current?.interactNearby();
        }
        return;
      }

      const digitMatch = /^(?:Digit|Numpad)([1-7])$/.exec(e.code);
      if (digitMatch) {
        e.preventDefault();
        engineRef.current?.useHotbarSlot(Number(digitMatch[1]));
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

  const handleBuyConsumable = (itemId: ConsumableItemId, amount = 1) => {
    updateSave((prev) => {
      const res = buyConsumableWithTickets(prev, itemId, amount);
      if (res.ok) {
        soundEngine.playSuccess();
        const meta = HOTBAR_ITEMS.find((h) => h.id === itemId);
        if (meta) {
          engineRef.current?.announceBanner(
            `${meta.name} ×${amount} добавлен в панель`,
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

  const handlePlantPlanter = (planterId: PlanterId) => {
    engineRef.current?.plantPlanterOnCurrentField(planterId);
  };

  const handleHarvestPlanter = (slot: number) => {
    engineRef.current?.harvestPlanterAtSlot(slot);
  };

  const handleCraftRecipe = (recipeId: BlenderRecipeId, count = 1) => {
    updateSave((prev) => {
      const res = craftBlenderRecipe(prev, recipeId, count);
      if (res.ok) {
        soundEngine.playSuccess();
        const recipe = BLENDER_RECIPE_BY_ID[recipeId];
        const outDef = recipe ? UNIFIED_ITEM_DEFS[recipe.outputItemId] : null;
        engineRef.current?.announceBanner(res.message, outDef?.color ?? '#FDE047');
      }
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

  const handleClaimBearQuest = (bearId: BearId) => {
    const res = claimBearQuest(saveRef.current, bearId);
    if (!res.ok) return;
    saveRef.current = res.state;
    setSave(res.state);
    soundEngine.playQuestComplete();
    const bear = BEAR_BY_ID[bearId];
    engineRef.current?.announceBanner(
      `${bear.name}: «${res.questTitle}» сдан!`,
      bear.accentColor,
    );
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

  const handleResetProgress = () => {
    const fresh = createInitialSaveState();
    saveRef.current = fresh;
    setSave(fresh);
    setActiveTab(null);
    setDialogBearId(null);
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
          onUseHotbarSlot={(slot) => engineRef.current?.useHotbarSlot(slot)}
          onInteractNearby={() => engineRef.current?.interactNearby()}
          onOpenBearDialog={(bearId) => {
            engineRef.current?.clearInputs();
            setDialogBearId(bearId);
          }}
        />
      )}

      {phase === 'playing' && activeTab && (
        <WorkshopDrawer
          tab={activeTab}
          save={save}
          tabBadges={tabBadges}
          currentFieldId={hud.fieldId}
          playerWorldPos={hud.playerWorldPos}
          rogueHint={hud.rogueHint}
          hud={hud}
          onClose={() => setActiveTab(null)}
          onSwitchTab={handleSwitchTab}
          onBuyAndHatchEgg={handleBuyAndHatchEgg}
          onHatchInventoryEgg={handleHatchInventoryEgg}
          onBuyHiveSlot={handleBuyHiveSlot}
          onBuyTreats={handleBuyTreats}
          onBuyStarTreat={handleBuyStarTreat}
          onFeedBee={handleFeedBee}
          onGiveStarTreat={handleGiveStarTreat}
          onTransformBeeWithJelly={handleTransformBeeWithJelly}
          onFeedNeonberry={handleFeedNeonberry}
          onFeedBitterberry={handleFeedBitterberry}
          onBuyOrEquipTool={handleBuyOrEquipTool}
          onBuyOrEquipBackpack={handleBuyOrEquipBackpack}
          onBuyOrEquipSprinkler={handleBuyOrEquipSprinkler}
          onBuyOrEquipMask={handleBuyOrEquipMask}
          onBuyOrEquipBoots={handleBuyOrEquipBoots}
          onBuyOrEquipBelt={handleBuyOrEquipBelt}
          onBuyConsumable={handleBuyConsumable}
          onBuySpecialItem={handleBuySpecialItem}
          onBuyPlanter={handleBuyPlanter}
          onPlantPlanter={handlePlantPlanter}
          onHarvestPlanter={handleHarvestPlanter}
          onCraftRecipe={handleCraftRecipe}
          onUseBoostItem={handleUseBoostItem}
          onPlantMagicBean={handlePlantMagicBean}
          onStartHoneystorm={handleStartHoneystorm}
          onStartStickBug={handleStartStickBug}
          onOpenBearDialog={(bearId) => {
            engineRef.current?.clearInputs();
            setDialogBearId(bearId);
          }}
          onClaimBearQuest={handleClaimBearQuest}
          onBuyBeequip={handleBuyBeequip}
          onBuyWax={handleBuyWax}
          onEquipBeequip={handleEquipBeequip}
          onUnequipBeequip={handleUnequipBeequip}
          onApplyWax={handleApplyWax}
          onClaimBadge={handleClaimBadge}
        />
      )}

      {phase === 'playing' && dialogBearId && (
        <BearDialogModal
          bearId={dialogBearId}
          save={save}
          onClaimQuest={handleClaimBearQuest}
          onClose={() => setDialogBearId(null)}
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
            setDialogBearId(null);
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
        />
      )}
    </main>
  );
}
