import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  ShoppingBag,
  Sprout,
  FlaskConical,
  Award,
  Gem,
  Shield,
  Package,
  Clock,
  FastForward,
  Cpu,
  RefreshCw,
  Trophy,
  GripVertical,
} from 'lucide-react';
import {
  AMULET_KINDS,
  AMULET_META,
  BACKPACKS,
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BEEQUIP_STAT_LABEL,
  BEEQUIPS,
  BELTS,
  BLENDER_RECIPE_BY_ID,
  BLENDER_RECIPES,
  BOOTS,
  CONSUMABLE_ITEMS,
  DEFAULT_HOTBAR_SLOTS,
  DIGITAL_BEE_MAX_DRIVES_PER_COLOR,
  DIGITAL_BEE_UNLOCK_REQUIREMENT,
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  FIELDS,
  GUARDS,
  HOTBAR_ASSIGNABLE_ITEMS,
  HOTBAR_ITEMS,
  MASKS,
  MAX_ACTIVE_PLANTERS,
  MAX_BEEQUIP_LEVEL,
  MAX_BEEQUIP_STORAGE,
  MOON_AMULET_CHARM_COST,
  NECTAR_BY_ID,
  NECTAR_CAP_SEC,
  NECTARS,
  PLANTER_BY_ID,
  PLANTERS,
  ROBO_DRIVE_OFFERS,
  ROBO_MAX_ROUNDS,
  ROBO_PASS_HONEY_COST,
  ROBO_PASS_TICKET_COST,
  ROBO_REQUIRED_BEES,
  ROBO_UPGRADE_BY_ID,
  SPECIAL_SHOP_ITEMS,
  SPRINKLERS,
  STAR_TREAT_COST_HONEY,
  STICKERS,
  TOOLS,
  TREAT_PACKS,
  UNIFIED_ITEM_DEFS,
  WAX_SHOP_OFFERS,
  getMoonAmuletHoneyCost,
  getStickerTicketPrice,
} from '../game/catalog';
import {
  type BeequipSortBy,
  canCraftRecipe,
  canEquipBeequipOnBee,
  formatAmuletBonusesSummary,
  formatBeequipBonusSummary,
  formatNum,
  getActiveEquipmentSets,
  getAmuletBonuses,
  getAntAmuletEligibleTier,
  getBadgeBonuses,
  getBadgeViews,
  getBeequipScale,
  getBlenderSpeedMultiplier,
  getBlenderSpeedupTicketCost,
  getClaimableBadgesCount,
  getCogAmuletEligibleTier,
  getCollectionProgress,
  getDigitalDriveBonuses,
  getHotbarSlots,
  getItemCount,
  getKingBeetleAmuletEligibleTier,
  getMasteryRankSummary,
  getMetaMilestoneViews,
  getPlanterFieldBonusMult,
  getPlanterOwnedCount,
  getPlayerStatSummary,
  getRoboActiveRunBonuses,
  getRoboPassFreeCooldownRemainingSec,
  getRoboRerollCost,
  getStarAmuletEligibleTier,
  getStickBugAmuletEligibleTier,
  getStickerCount,
  getStickerStackBonuses,
  isBlenderReady,
  isPlanterPlanted,
  isPlanterReady,
  isStickerStacked,
  sortBeequips,
  USABLE_BOOST_ITEMS,
} from '../game/logic';
import type {
  AmuletKind,
  BackpackId,
  BadgeId,
  BeequipId,
  BeltId,
  BlenderRecipeId,
  BootsId,
  ConsumableItemId,
  DriveItemId,
  EggId,
  FieldId,
  GameSaveState,
  GuardId,
  HotbarAssignableId,
  HudSnapshot,
  ItemId,
  MaskId,
  MemoryMatchTierId,
  MetaMilestoneId,
  PlanterId,
  RarityTier,
  RoboUpgradeId,
  SprinklerId,
  StickerId,
  TabBadgeCounts,
  ToolId,
  WaxItemId,
} from '../game/types';
import {
  BackpackSvgIcon,
  BadgeMedalSvgIcon,
  BeeAvatarIcon,
  BeequipTabSvgIcon,
  BeltSvgIcon,
  BlenderTabSvgIcon,
  BootsSvgIcon,
  CogIcon,
  GuardSvgIcon,
  HotbarItemSvgIcon,
  MaskSvgIcon,
  PlanterTabSvgIcon,
  SprinklerSvgIcon,
  StickerSvgIcon,
  TicketIcon,
  ToolSvgIcon,
  TreatSvgIcon,
} from './Icons';
import { HivePanel } from './HivePanel';
import { TAB_META, type WorkshopTab } from './HudOverlay';
import { WorldMapPanel } from './WorldMapPanel';

interface WorkshopDrawerProps {
  tab: WorkshopTab;
  save: GameSaveState;
  tabBadges: TabBadgeCounts;
  currentFieldId: FieldId | null;
  playerWorldPos: { x: number; y: number };
  rogueHint?: HudSnapshot['rogueHint'];
  hud?: HudSnapshot;
  openRoboSectionTrigger?: number;
  selectedBeeUid: string | null;
  onSelectBeeUid: (uid: string | null) => void;
  swapSourceUid: string | null;
  onSetSwapSourceUid: (uid: string | null) => void;
  replaceSelectedSlot: boolean;
  onSetReplaceSelectedSlot: (value: boolean) => void;
  onClose: () => void;
  onSwitchTab: (tab: WorkshopTab) => void;
  onBuyAndHatchEgg: (eggId: EggId, replaceUid?: string) => void;
  onHatchInventoryEgg: (eggId: EggId, replaceUid?: string) => void;
  onBuyHiveSlot: () => void;
  onBuyTreats: (amount: number, cost: number) => void;
  onBuyStarTreat: () => void;
  onSwapHiveBees: (uidA: string, uidB: string) => void;
  onMoveBeeToHiveSlot?: (beeUid: string, targetSlot: number) => void;
  onDraggingAssignableChange?: (itemId: HotbarAssignableId | null) => void;
  onBuyOrEquipTool: (toolId: ToolId) => void;
  onBuyOrEquipBackpack: (backpackId: BackpackId) => void;
  onBuyOrEquipSprinkler: (sprinklerId: SprinklerId) => void;
  onBuyOrEquipMask: (maskId: MaskId) => void;
  onBuyOrEquipBoots: (bootsId: BootsId) => void;
  onBuyOrEquipBelt: (beltId: BeltId) => void;
  onBuyOrEquipGuard: (guardId: GuardId) => void;
  onForgeAmulet: (kind: AmuletKind) => void;
  onBuyConsumable: (itemId: ConsumableItemId, amount?: number) => void;
  onBuySpecialItem: (itemId: ItemId) => void;
  onBuyPlanter: (planterId: PlanterId) => void;
  onPlantPlanter: (planterId: PlanterId, targetFieldId?: FieldId) => void;
  onHarvestPlanter: (slot: number) => void;
  onReclaimPlanter?: (slot: number) => void;
  onStartBlenderCraft: (recipeId: BlenderRecipeId, count?: number) => void;
  onCollectBlenderCraft: () => void;
  onSpeedUpBlender: () => void;
  onUseBoostItem: (itemId: ItemId) => void;
  onAssignHotbarSlot: (slotIndex: number, itemId: HotbarAssignableId) => void;
  onSwapHotbarSlots: (indexA: number, indexB: number) => void;
  onTeleportToField?: (fieldId: FieldId) => boolean | void;
  onTeleportToHive?: () => boolean | void;
  onPlantMagicBean: () => void;
  onStartHoneystorm: () => void;
  onStartStickBug: () => void;
  onStartMeteorShower: () => void;
  onStartGumdropRain: () => void;
  onOpenMemoryMatch: (tierId: MemoryMatchTierId) => void;
  onClaimFreeAntPass: () => void;
  onBuyAntPass: (payment: 'honey' | 'tickets') => void;
  onStartAntChallenge: () => void;
  onBuyBeequip: (beequipId: BeequipId) => void;
  onBuyWax: (waxId: WaxItemId) => void;
  onEquipBeequip: (beequipUid: string, beeUid: string) => void;
  onUnequipBeequip: (beequipUid: string) => void;
  onApplyWax: (beequipUid: string, waxId: WaxItemId) => void;
  onClaimBadge: (badgeId: BadgeId) => void;
  onClaimFreeRoboPass: () => void;
  onBuyRoboPass: (payment: 'honey' | 'tickets') => void;
  onStartRoboChallenge: () => void;
  onBuyRoboUpgrade: (upgradeId: RoboUpgradeId) => void;
  onSkipRoboUpgrade: () => void;
  onRerollRoboUpgrades: () => void;
  onAbandonRoboChallenge: () => void;
  onBuyRoboDrive: (itemId: DriveItemId) => void;
  onUnlockDigitalBee: (replaceUid?: string) => void;
  onEnhanceDigitalBee: (driveId: DriveItemId) => void;
  onStackSticker: (stickerId: StickerId) => void;
  onBuySticker?: (stickerId: StickerId) => void;
  onClaimMetaMilestone: (id: MetaMilestoneId) => void;
}

const RARITY_STYLES: Record<
  RarityTier,
  { border: string; bg: string; labelColor: string }
> = {
  common: {
    border: 'border-[#BFA882]',
    bg: 'bg-[#F7EFE0]',
    labelColor: 'text-[#4A3E31]',
  },
  rare: {
    border: 'border-sky-400',
    bg: 'bg-[#E9F2F8]',
    labelColor: 'text-[#0369A1]',
  },
  epic: {
    border: 'border-amber-400',
    bg: 'bg-[#F9ECCB]',
    labelColor: 'text-[#8A4200]',
  },
  legendary: {
    border: 'border-cyan-400',
    bg: 'bg-[#E5F4F2]',
    labelColor: 'text-[#0E7490]',
  },
  mythic: {
    border: 'border-purple-400',
    bg: 'bg-[#F2E7F7]',
    labelColor: 'text-[#6B21A8]',
  },
  event: {
    border: 'border-emerald-400',
    bg: 'bg-[#E5F2DF]',
    labelColor: 'text-[#046C4E]',
  },
};

const BUY_BTN_READY =
  'px-3.5 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 active:translate-y-0.5 text-[#1A130C] border border-[#78350F] shadow-[0_2px_6px_rgba(245,158,11,0.28)] font-display font-bold text-[13px] font-num whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';
const BUY_BTN_DISABLED =
  'px-3.5 py-2 rounded-xl bg-[#DDD0B8] text-[#524434] border border-[#B8A382] font-display font-bold text-[13px] font-num whitespace-nowrap shrink-0 cursor-not-allowed';
const EQUIP_BTN =
  'px-3.5 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 active:translate-y-0.5 text-white border border-[#064E3B] shadow-[0_2px_6px_rgba(4,108,78,0.28)] font-display font-bold text-[13px] whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';
const EQUIPPED_BADGE =
  'px-3 py-1.5 rounded-xl bg-emerald-50 text-[#046C4E] border border-emerald-400 text-[13px] font-display font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1';

type InventoryFilter = 'all' | 'boost' | 'craft' | 'bee' | 'egg_planter' | 'stickers';

export const WorkshopDrawer: React.FC<WorkshopDrawerProps> = ({
  tab,
  save,
  tabBadges,
  currentFieldId,
  playerWorldPos,
  rogueHint,
  hud,
  openRoboSectionTrigger,
  selectedBeeUid,
  onSelectBeeUid,
  swapSourceUid,
  onSetSwapSourceUid,
  replaceSelectedSlot,
  onSetReplaceSelectedSlot,
  onClose,
  onSwitchTab,
  onBuyAndHatchEgg,
  onHatchInventoryEgg,
  onBuyHiveSlot,
  onBuyTreats,
  onBuyStarTreat,
  onSwapHiveBees,
  onMoveBeeToHiveSlot,
  onDraggingAssignableChange,
  onBuyOrEquipTool,
  onBuyOrEquipBackpack,
  onBuyOrEquipSprinkler,
  onBuyOrEquipMask,
  onBuyOrEquipBoots,
  onBuyOrEquipBelt,
  onBuyOrEquipGuard,
  onForgeAmulet,
  onBuyConsumable,
  onBuySpecialItem,
  onBuyPlanter,
  onPlantPlanter,
  onHarvestPlanter,
  onReclaimPlanter,
  onStartBlenderCraft,
  onCollectBlenderCraft,
  onSpeedUpBlender,
  onUseBoostItem,
  onAssignHotbarSlot,
  onSwapHotbarSlots,
  onTeleportToField,
  onTeleportToHive,
  onPlantMagicBean,
  onStartHoneystorm,
  onStartStickBug,
  onStartMeteorShower,
  onStartGumdropRain,
  onOpenMemoryMatch,
  onClaimFreeAntPass,
  onBuyAntPass,
  onStartAntChallenge,
  onBuyBeequip,
  onBuyWax,
  onEquipBeequip,
  onUnequipBeequip,
  onApplyWax,
  onClaimBadge,
  onClaimFreeRoboPass,
  onBuyRoboPass,
  onStartRoboChallenge,
  onBuyRoboUpgrade,
  onSkipRoboUpgrade,
  onRerollRoboUpgrades,
  onAbandonRoboChallenge,
  onBuyRoboDrive,
  onUnlockDigitalBee,
  onEnhanceDigitalBee,
  onStackSticker,
  onBuySticker,
  onClaimMetaMilestone,
}) => {
  const [recentActionNotice, setRecentActionNotice] = useState<string | null>(null);
  const [shopSection, setShopSection] = useState<
    | 'tools'
    | 'backpacks'
    | 'sprinklers'
    | 'gear'
    | 'planters'
    | 'blender'
    | 'items'
    | 'beequips'
    | 'robo'
  >('tools');
  const [ranksSection, setRanksSection] = useState<'badges' | 'mastery'>('badges');
  const [inventoryCategory, setInventoryCategory] = useState<InventoryFilter>('all');
  const [targetHotbarSlot, setTargetHotbarSlot] = useState<number>(0);
  const [dragHotbarIdx, setDragHotbarIdx] = useState<number | null>(null);
  const [beequipSort, setBeequipSort] = useState<BeequipSortBy>('equipped');
  const [selectedPlanterFieldId, setSelectedPlanterFieldId] = useState<FieldId | ''>('');

  useEffect(() => {
    if (openRoboSectionTrigger && openRoboSectionTrigger > 0) {
      setShopSection('robo');
    }
  }, [openRoboSectionTrigger]);

  const titles: Record<WorkshopTab, string> = {
    swarm: 'Улей и Яйца',
    shop: 'Магазин пасеки',
    inventory: 'Сумка и Хотбар',
    map: 'Карта горы',
    ranks: 'Значки и Мастерство',
  };

  const gearUnlockedCount =
    save.unlockedMasks.length +
    save.unlockedBoots.length +
    save.unlockedBelts.length +
    (save.unlockedGuards?.length ?? 0);
  const gearTotalCount = MASKS.length + BOOTS.length + BELTS.length + GUARDS.length;
  const hasEmptySlot = save.bees.length < save.hiveSlots;

  const selectedBee =
    save.bees.find((b) => b.uid === selectedBeeUid) ?? save.bees[0] ?? null;
  const selectedSpecies = selectedBee ? BEE_SPECIES[selectedBee.speciesId] : null;

  const targetReplaceUid =
    !hasEmptySlot && replaceSelectedSlot ? selectedBee?.uid : undefined;

  const shopTabs: Array<{
    id: typeof shopSection;
    label: string;
    meta?: string;
    icon: React.ReactNode;
    alert?: boolean;
    roboStyle?: boolean;
  }> = [
    {
      id: 'tools',
      label: 'Инстр.',
      meta: `${save.unlockedTools.length}/${TOOLS.length}`,
      icon: <ToolSvgIcon toolId={save.toolId} className="w-7 h-7" />,
    },
    {
      id: 'backpacks',
      label: 'Рюкзаки',
      meta: `${save.unlockedBackpacks.length}/${BACKPACKS.length}`,
      icon: <BackpackSvgIcon backpackId={save.backpackId} className="w-7 h-7" />,
    },
    {
      id: 'sprinklers',
      label: 'Спринкл.',
      meta: `${save.unlockedSprinklers.length}/${SPRINKLERS.length}`,
      icon: (
        <SprinklerSvgIcon
          sprinklerId={save.sprinklerId ?? 'basic_sprinkler'}
          className="w-7 h-7"
        />
      ),
    },
    {
      id: 'gear',
      label: 'Экипир.',
      meta: `${gearUnlockedCount}/${gearTotalCount}`,
      icon: <MaskSvgIcon maskId={save.maskId ?? 'honey_mask'} className="w-7 h-7" />,
    },
    {
      id: 'planters',
      label: 'Плантат.',
      meta: `${(save.planters ?? []).length}/${MAX_ACTIVE_PLANTERS}`,
      icon: <PlanterTabSvgIcon className="w-7 h-7" />,
      alert: (save.planters ?? []).some((p) => isPlanterReady(p)),
    },
    {
      id: 'blender',
      label: 'Блендер',
      meta: save.blenderQueue ? (isBlenderReady(save.blenderQueue) ? 'Готов' : 'Варит') : 'Рец.',
      icon: <BlenderTabSvgIcon className="w-7 h-7" />,
      alert: Boolean(save.blenderQueue && isBlenderReady(save.blenderQueue)),
    },
    {
      id: 'items',
      label: 'Товары',
      meta: `${save.tickets}🎫`,
      icon: <TreatSvgIcon className="w-7 h-7" />,
    },
    {
      id: 'beequips',
      label: 'Биквипы',
      meta: `${(save.beequips ?? []).length} шт`,
      icon: <BeequipTabSvgIcon className="w-7 h-7" />,
    },
    {
      id: 'robo',
      label: 'Робо',
      meta: `Р${save.roboChallenge?.bestRound ?? 0}`,
      icon: <CogIcon className="w-6 h-6" />,
      alert: save.roboChallenge?.activeRun?.phase === 'upgrade_choice',
      roboStyle: true,
    },
  ];

  const hasSelectedInspector =
    tab === 'swarm' &&
    Boolean(selectedBeeUid && save.bees.some((b) => b.uid === selectedBeeUid));

  return (
    <aside
      aria-label={titles[tab]}
      className={`fixed top-[92px] md:top-[102px] bottom-20 left-2.5 md:left-3.5 z-20 w-[calc(100%-20px)] ${
        hasSelectedInspector
          ? 'md:w-[calc(50%-18px)] lg:w-[min(740px,calc(100%-520px))] max-w-[740px]'
          : 'max-w-[760px]'
      } sheet-shell rounded-2xl flex flex-col overflow-hidden pointer-events-auto text-[#1A130C]`}
    >
      {/* Classic BSS Dark Charcoal Header + Red Close Button */}
      <div className="flex items-center justify-between px-5 py-3 bg-[#26201B] border-b border-black/50 text-white bss-gloss">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-display font-extrabold text-base md:text-lg text-white hud-text-shadow tracking-tight">
            {titles[tab]}
          </h2>
          <span className="px-2.5 py-0.5 rounded-lg bg-black/45 border border-white/20 text-[13px] font-bold font-num text-[#FDE047] shrink-0">
            {formatNum(save.honey)} мёда · {save.tickets} 🎫
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-gradient-to-b from-rose-500 to-red-600 hover:brightness-110 active:translate-y-0.5 border border-red-900 text-white cursor-pointer shrink-0 transition-[filter,transform] duration-150 shadow-sm bss-gloss"
        >
          <X className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* 4 Main Sub-Tabs */}
      <div className="px-4 pt-2.5 pb-2.5 border-b border-[#BFA882] bg-[#EFE5D2]">
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#DFD1B8]">
          {TAB_META.map(({ id, label, shortLabel, Icon }) => {
            const badge = tabBadges[id];
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => {
                  setRecentActionNotice(null);
                  onSwitchTab(id);
                }}
                className={`relative h-9 flex items-center justify-center gap-1.5 px-2 rounded-lg transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#F7EFE0] text-[#1A130C] shadow-[0_1px_3px_rgba(26,19,12,0.16)] border border-[#BFA882]'
                    : 'text-[#4A3E31] hover:text-[#1A130C]'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? 'text-[#8A4200]' : ''}`} />
                <span className="text-[13px] font-display font-bold truncate hidden sm:inline">
                  {shortLabel}
                </span>
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#15803D] text-white font-num font-black text-xs flex items-center justify-center leading-none shadow-sm border-2 border-[#F7EFE0]">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto ui-scroll p-4 sm:p-5 space-y-5">
        {recentActionNotice && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-400 text-[13px] font-bold text-[#046C4E] font-num">
            {recentActionNotice}
          </div>
        )}

        {/* TAB 1: SWARM & ENLARGED HIVE */}
        {tab === 'swarm' && (
          <HivePanel
            save={save}
            selectedBeeUid={selectedBeeUid}
            onSelectBeeUid={onSelectBeeUid}
            swapSourceUid={swapSourceUid}
            onSetSwapSourceUid={onSetSwapSourceUid}
            replaceSelectedSlot={replaceSelectedSlot}
            onBuyAndHatchEgg={onBuyAndHatchEgg}
            onHatchInventoryEgg={onHatchInventoryEgg}
            onBuyHiveSlot={onBuyHiveSlot}
            onSwapHiveBees={onSwapHiveBees}
            onMoveBeeToHiveSlot={onMoveBeeToHiveSlot}
            onNotice={setRecentActionNotice}
          />
        )}

        {/* TAB 2: SHOP */}
        {tab === 'shop' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#E5D8BF] border border-[#BFA882]">
              {shopTabs.map((st) => {
                const active = shopSection === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setShopSection(st.id)}
                    className={`relative flex items-center gap-2 p-2 rounded-xl text-left cursor-pointer transition-[background-color,color,box-shadow,transform] duration-150 ${
                      st.roboStyle
                        ? active
                          ? 'bg-[#0F172A] text-[#67E8F9] shadow-sm ring-2 ring-cyan-400'
                          : 'bg-[#1E293B] text-cyan-200 hover:bg-[#0F172A]'
                        : active
                          ? 'bg-[#F7EFE0] text-[#1A130C] shadow-[0_2px_6px_rgba(26,19,12,0.16)] ring-2 ring-[#8A4200]'
                          : 'bg-[#F7EFE0]/70 text-[#4A3E31] hover:bg-[#F7EFE0] hover:text-[#1A130C]'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        st.roboStyle
                          ? 'bg-cyan-950/90 border border-cyan-500/45'
                          : active
                            ? 'bg-amber-100 border border-[#BFA882]'
                            : 'bg-[#EADCC4] border border-[#BFA882]'
                      }`}
                    >
                      {st.icon}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="font-display font-bold text-xs truncate">
                        {st.label}
                      </div>
                      {st.meta && (
                        <div
                          className={`text-xs font-num font-bold truncate ${
                            st.roboStyle
                              ? 'text-cyan-300'
                              : active
                                ? 'text-[#8A4200]'
                                : 'text-[#4A3E31]'
                          }`}
                        >
                          {st.meta}
                        </div>
                      )}
                    </div>
                    {st.alert && (
                      <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#15803D] ring-2 ring-[#F7EFE0]" />
                    )}
                  </button>
                );
              })}
            </div>

            {shopSection === 'tools' && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#4A3E31]">
                  <ShoppingBag className="w-4 h-4 text-[#8A4200] shrink-0" />
                  <span>Инструмент собирает пыльцу перед героем.</span>
                </div>
                {TOOLS.map((tool) => {
                  const unlocked = save.unlockedTools.includes(tool.id);
                  const equipped = save.toolId === tool.id;
                  const canAfford = save.honey >= tool.cost;
                  return (
                    <div
                      key={tool.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                        equipped
                          ? 'border-amber-500 bg-[#FFF8DC]'
                          : unlocked
                            ? 'border-emerald-500/75 bg-[#E5F2DF]'
                            : 'border-[#BFA882] bg-[#F7EFE0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                          <ToolSvgIcon toolId={tool.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                            {tool.name}
                          </div>
                          <div className="text-[13px] font-bold text-[#046C4E] font-num">
                            Сила {tool.power} · {tool.cooldown.toFixed(2)}с
                          </div>
                          <div className="text-[13px] text-[#4A3E31] leading-snug">
                            {tool.shapeLabel}
                          </div>
                          {tool.passiveDesc && (
                            <div className="text-[13px] font-bold text-[#6B21A8] leading-snug mt-0.5">
                              ✦ Пассив: {tool.passiveDesc}
                            </div>
                          )}
                        </div>
                      </div>

                      {equipped ? (
                        <span className={EQUIPPED_BADGE}>
                          <Check className="w-3.5 h-3.5" />
                          Надето
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRecentActionNotice(`Экипирован инструмент: ${tool.name}`);
                            onBuyOrEquipTool(tool.id);
                          }}
                          className={EQUIP_BTN}
                        >
                          Надеть
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен и надет: ${tool.name}`);
                            onBuyOrEquipTool(tool.id);
                          }}
                          className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {formatNum(tool.cost)} мёда
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {shopSection === 'backpacks' && (
              <section className="space-y-2.5">
                {BACKPACKS.map((bp, idx) => {
                  const unlocked = save.unlockedBackpacks.includes(bp.id);
                  const equipped = save.backpackId === bp.id;
                  const canAfford = save.honey >= bp.cost;
                  const prevCap = idx > 0 ? BACKPACKS[idx - 1].capacity : bp.capacity;
                  const ratioLabel = idx > 0 ? `×${(bp.capacity / prevCap).toFixed(1)}` : 'Старт';
                  return (
                    <div
                      key={bp.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                        equipped
                          ? 'border-amber-500 bg-[#FFF8DC]'
                          : unlocked
                            ? 'border-emerald-500/75 bg-[#E5F2DF]'
                            : 'border-[#BFA882] bg-[#F7EFE0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                          <BackpackSvgIcon backpackId={bp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                            {bp.name}
                          </div>
                          <div className="text-[13px] font-bold text-[#046C4E] font-num">
                            {formatNum(bp.capacity)} ({ratioLabel})
                          </div>
                          <div className="text-[13px] text-[#4A3E31] leading-snug">
                            {bp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className={EQUIPPED_BADGE}>
                          <Check className="w-3.5 h-3.5" />
                          Надето
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRecentActionNotice(`Надет рюкзак: ${bp.name} (${formatNum(bp.capacity)})`);
                            onBuyOrEquipBackpack(bp.id);
                          }}
                          className={EQUIP_BTN}
                        >
                          Надеть
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен рюкзак ${bp.name}: ${formatNum(bp.capacity)} пыльцы!`);
                            onBuyOrEquipBackpack(bp.id);
                          }}
                          className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {formatNum(bp.cost)} мёда
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {shopSection === 'sprinklers' && (
              <section className="space-y-2.5">
                <div className="text-[13px] font-semibold text-[#0369A1]">
                  Ставьте спринклер в поле клавишей <span className="font-bold">[1]</span> — он поливает и собирает пыльцу.
                </div>
                {SPRINKLERS.map((sp) => {
                  const unlocked = save.unlockedSprinklers.includes(sp.id);
                  const equipped = save.sprinklerId === sp.id;
                  const canAfford = save.honey >= sp.cost;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                        equipped
                          ? 'border-sky-500 bg-[#EDF6FC]'
                          : unlocked
                            ? 'border-emerald-500/75 bg-[#E5F2DF]'
                            : 'border-[#BFA882] bg-[#F7EFE0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-[#EDF6FC] border border-sky-400 flex items-center justify-center shrink-0">
                          <SprinklerSvgIcon sprinklerId={sp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                            {sp.name}
                          </div>
                          <div className="text-[13px] font-bold text-[#0369A1] font-num">
                            Лимит {sp.maxPlaced} шт. · {sp.powerPerSec}/с · Рост ×{sp.regrowBoost}
                          </div>
                          <div className="text-[13px] text-[#4A3E31] leading-snug">
                            {sp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-1.5 rounded-xl bg-sky-50 text-[#0369A1] border border-sky-400 text-[13px] font-display font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          Выбран
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRecentActionNotice(`Выбран спринклер: ${sp.name}`);
                            onBuyOrEquipSprinkler(sp.id);
                          }}
                          className={EQUIP_BTN}
                        >
                          Выбрать
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен спринклер: ${sp.name}! Жмите [1] на поле.`);
                            onBuyOrEquipSprinkler(sp.id);
                          }}
                          className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {formatNum(sp.cost)} мёда
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {shopSection === 'gear' && (
              <section className="space-y-4">
                <div className="text-[13px] font-semibold text-[#4A3E31]">
                  Снаряжение усиливает сбор, скорость, атаку роя, защиту и вместимость.
                </div>

                {/* Active Equipment Sets Banner */}
                {(() => {
                  const activeSets = getActiveEquipmentSets(save);
                  return (
                    <div className="p-3.5 sheet-card space-y-2 text-[13px]">
                      <div className="font-display font-bold text-[#1A130C] flex items-center justify-between">
                        <span>Комплекты экипировки</span>
                        <span className="font-num text-[#046C4E]">Активно: {activeSets.length}/4</span>
                      </div>
                      {activeSets.length === 0 ? (
                        <div className="text-[#4A3E31]">
                          Надевайте сочетающиеся маски, щиты, пояса и ботинки для бонуса комплекта!
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {activeSets.map((s) => (
                            <div key={s.id} className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-400 text-[#046C4E] font-semibold">
                              <span className="font-bold">{s.name}:</span> {s.description}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Shoulder Guards */}
                <div className="space-y-2 pt-1">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#B91C1C] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>Наплечники / Щиты ({(save.unlockedGuards ?? []).length}/{GUARDS.length})</span>
                  </h3>
                  {GUARDS.map((guard) => {
                    const unlocked = (save.unlockedGuards ?? []).includes(guard.id);
                    const equipped = save.guardId === guard.id;
                    const canAfford = save.honey >= guard.cost;
                    const priceParts = [`${formatNum(guard.cost)} мёда`];
                    return (
                      <div
                        key={guard.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                          equipped
                            ? 'border-amber-500 bg-[#FFF8DC]'
                            : unlocked
                              ? 'border-emerald-500/75 bg-[#E5F2DF]'
                              : 'border-[#BFA882] bg-[#F7EFE0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                            <GuardSvgIcon guardId={guard.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                              {guard.name}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug mt-0.5">
                              {guard.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className={EQUIPPED_BADGE}>
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Надет щит: ${guard.name}`);
                              onBuyOrEquipGuard(guard.id);
                            }}
                            className={EQUIP_BTN}
                          >
                            Надеть
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплен и надет: ${guard.name}`);
                              onBuyOrEquipGuard(guard.id);
                            }}
                            className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {priceParts.join(' + ')}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Masks */}
                <div className="space-y-2 pt-3 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#8A4200]">
                    Маски ({save.unlockedMasks.length}/{MASKS.length})
                  </h3>
                  {MASKS.map((mask) => {
                    const unlocked = save.unlockedMasks.includes(mask.id);
                    const equipped = save.maskId === mask.id;
                    const canAfford = save.honey >= mask.cost;
                    return (
                      <div
                        key={mask.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                          equipped
                            ? 'border-amber-500 bg-[#FFF8DC]'
                            : unlocked
                              ? 'border-emerald-500/75 bg-[#E5F2DF]'
                              : 'border-[#BFA882] bg-[#F7EFE0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                            <MaskSvgIcon maskId={mask.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                              {mask.name}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug mt-0.5">
                              {mask.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className={EQUIPPED_BADGE}>
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Надета маска: ${mask.name}`);
                              onBuyOrEquipMask(mask.id);
                            }}
                            className={EQUIP_BTN}
                          >
                            Надеть
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплена и надета: ${mask.name}`);
                              onBuyOrEquipMask(mask.id);
                            }}
                            className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {formatNum(mask.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Boots */}
                <div className="space-y-2 pt-3 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#0369A1]">
                    Ботинки ({save.unlockedBoots.length}/{BOOTS.length})
                  </h3>
                  {BOOTS.map((boots) => {
                    const unlocked = save.unlockedBoots.includes(boots.id);
                    const equipped = save.bootsId === boots.id;
                    const canAfford = save.honey >= boots.cost;
                    return (
                      <div
                        key={boots.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                          equipped
                            ? 'border-sky-500 bg-[#EDF6FC]'
                            : unlocked
                              ? 'border-emerald-500/75 bg-[#E5F2DF]'
                              : 'border-[#BFA882] bg-[#F7EFE0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#EDF6FC] border border-sky-400 flex items-center justify-center shrink-0">
                            <BootsSvgIcon bootsId={boots.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                              {boots.name}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug mt-0.5">
                              {boots.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className={EQUIPPED_BADGE}>
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Надеты: ${boots.name}`);
                              onBuyOrEquipBoots(boots.id);
                            }}
                            className={EQUIP_BTN}
                          >
                            Надеть
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплены и надеты: ${boots.name}`);
                              onBuyOrEquipBoots(boots.id);
                            }}
                            className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {formatNum(boots.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Belts */}
                <div className="space-y-2 pt-3 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#046C4E]">
                    Пояса ({save.unlockedBelts.length}/{BELTS.length})
                  </h3>
                  {BELTS.map((belt) => {
                    const unlocked = save.unlockedBelts.includes(belt.id);
                    const equipped = save.beltId === belt.id;
                    const canAfford = save.honey >= belt.cost;
                    return (
                      <div
                        key={belt.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                          equipped
                            ? 'border-emerald-500 bg-[#E8F8EE]'
                            : unlocked
                              ? 'border-emerald-500/75 bg-[#E5F2DF]'
                              : 'border-[#BFA882] bg-[#F7EFE0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-400 flex items-center justify-center shrink-0">
                            <BeltSvgIcon beltId={belt.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] leading-snug">
                              {belt.name}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug mt-0.5">
                              {belt.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className={EQUIPPED_BADGE}>
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Надет пояс: ${belt.name}`);
                              onBuyOrEquipBelt(belt.id);
                            }}
                            className={EQUIP_BTN}
                          >
                            Надеть
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплен и надет: ${belt.name}`);
                              onBuyOrEquipBelt(belt.id);
                            }}
                            className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {formatNum(belt.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Amulets Forge & Summary */}
                <div className="space-y-2 pt-3 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#6B21A8] flex items-center justify-between gap-2 flex-wrap">
                    <span>Амулеты пасеки</span>
                    <span className="text-[13px] font-num font-bold text-[#4A3E31] normal-case tracking-normal">
                      {formatAmuletBonusesSummary(getAmuletBonuses(save))}
                    </span>
                  </h3>
                  {AMULET_KINDS.map((kind) => {
                    const meta = AMULET_META[kind];
                    const equipped = save.amulets?.[kind];
                    let eligibleText = '';
                    let canForge = false;
                    let costLabel = '';
                    if (kind === 'moon') {
                      const charms = getItemCount(save, 'moon_charm');
                      const hCost = getMoonAmuletHoneyCost(equipped?.rolls ?? 0);
                      canForge = charms >= MOON_AMULET_CHARM_COST && save.honey >= hCost;
                      costLabel = `${formatNum(hCost)} мёда + ${MOON_AMULET_CHARM_COST} амул.`;
                      eligibleText = `Лунных амулетов: ${charms}/${MOON_AMULET_CHARM_COST}`;
                    } else if (kind === 'star') {
                      const tier = getStarAmuletEligibleTier(save);
                      canForge = Boolean(tier && save.honey >= tier.honeyCost);
                      costLabel = tier ? `${formatNum(tier.honeyCost)} мёда` : 'Нужны Одарённые (Gifted)';
                      eligibleText = tier ? `Доступен: ${tier.name}` : 'Нужно больше видов ★ Одарённых пчёл';
                    } else if (kind === 'king_beetle') {
                      const tier = getKingBeetleAmuletEligibleTier(save);
                      canForge = Boolean(tier && save.honey >= tier.honeyCost);
                      costLabel = tier ? `${formatNum(tier.honeyCost)} мёда` : 'Победите Жука-короля';
                      eligibleText = tier ? `Доступен: ${tier.name}` : 'Нужна победа над Королём-жуком';
                    } else if (kind === 'stick_bug') {
                      const tier = getStickBugAmuletEligibleTier(save);
                      canForge = Boolean(tier && save.honey >= tier.honeyCost);
                      costLabel = tier ? `${formatNum(tier.honeyCost)} мёда` : 'Сыграйте Палочника';
                      eligibleText = tier ? `Доступен: ${tier.name}` : 'Наберите очки урона по Палочнику';
                    } else if (kind === 'shell') {
                      canForge = false;
                      costLabel = 'Дроп с боссов';
                      eligibleText = 'Выпадает при победе над Улиткой, Крабом, Големом, Мондо или Командиром';
                    } else if (kind === 'ant') {
                      const tier = getAntAmuletEligibleTier(save);
                      canForge = Boolean(tier && save.honey >= tier.honeyCost);
                      costLabel = tier ? `${formatNum(tier.honeyCost)} мёда` : 'Сыграйте Муравьёв';
                      eligibleText = tier
                        ? `Доступен: ${tier.name}`
                        : 'Наберите 50+ очков в Испытании муравьёв';
                    } else {
                      const tier = getCogAmuletEligibleTier(save);
                      const cogsHave = save.cogs ?? 0;
                      canForge = Boolean(
                        tier && save.honey >= tier.honeyCost && cogsHave >= tier.cogCost,
                      );
                      costLabel = tier
                        ? `${formatNum(tier.honeyCost)} мёда + ${tier.cogCost} шест.`
                        : 'Дойдите до 3 раунда Робо';
                      eligibleText = tier
                        ? `Доступен: ${tier.name}`
                        : 'Нужен Раунд 3+ в Робо-Челлендже';
                    }
                    return (
                      <div
                        key={kind}
                        className="p-3.5 sheet-card flex items-center justify-between gap-2.5"
                        style={{ borderColor: meta.color }}
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span>{meta.name}</span>
                            {equipped && (
                              <span className="px-2 py-0.5 rounded-md bg-purple-100 border border-purple-400 text-[#6B21A8] text-xs font-num">
                                {equipped.tierName} (ролл #{equipped.rolls})
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] font-semibold text-[#046C4E] mt-0.5">
                            {equipped ? formatAmuletBonusesSummary(equipped.bonuses) : eligibleText}
                          </div>
                        </div>
                        {kind === 'shell' ? (
                          <span className="px-3 py-1.5 rounded-xl bg-[#E5F2DF] text-[#046C4E] border border-emerald-400 text-xs font-display font-bold whitespace-nowrap shrink-0">
                            {equipped ? 'Трофей босса' : 'Дроп с боссов'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canForge}
                            onClick={() => onForgeAmulet(kind)}
                            className={canForge ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {equipped ? `Реролл · ${costLabel}` : costLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Stickers Ticket Shop */}
                <div
                  data-testid="shop-stickers-section"
                  className="pt-2 border-t border-[#BFA882] space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-display font-bold text-[#6B21A8] flex items-center gap-1.5">
                      <TicketIcon className="w-4 h-4" />
                      <span>Стикеры коллекции (за билеты)</span>
                    </span>
                    <span className="font-num font-bold text-[#1A130C]">
                      В стопке: {save.stickers?.stacked?.length ?? 0}/{STICKERS.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {STICKERS.map((st) => {
                      const cost = getStickerTicketPrice(st);
                      const owned = getStickerCount(save, st.id);
                      const stacked = isStickerStacked(save, st.id);
                      const canBuy = save.tickets >= cost;
                      const rarityBadge =
                        st.rarity === 'legendary'
                          ? 'text-cyan-800'
                          : st.rarity === 'epic'
                            ? 'text-purple-800'
                            : st.rarity === 'rare'
                              ? 'text-sky-800'
                              : 'text-[#4A3E31]';

                      return (
                        <div
                          key={st.id}
                          className="p-3 sheet-card flex items-center justify-between gap-2.5"
                          style={{ borderColor: st.color }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                              <StickerSvgIcon stickerId={st.id} className="w-8 h-8" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[14px] text-[#1A130C] truncate">
                                {st.name}
                              </div>
                              <div className={`text-[11px] font-bold ${rarityBadge}`}>
                                {st.rarityLabel} · {st.stackBonusLabel}
                              </div>
                              <div className="text-[11px] font-num font-semibold text-[#046C4E]">
                                {stacked
                                  ? `В стопке${owned > 0 ? ` · запас ${owned}` : ''}`
                                  : owned > 0
                                    ? `В сумке: ${owned} шт.`
                                    : 'Ещё не собран'}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!canBuy || !onBuySticker}
                            onClick={() => {
                              setRecentActionNotice(`Куплен стикер: ${st.name}`);
                              onBuySticker?.(st.id);
                            }}
                            className={`px-3 py-1.5 rounded-xl font-display font-bold text-[13px] font-num border whitespace-nowrap shrink-0 ${
                              canBuy && onBuySticker
                                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#1A130C] border-[#78350F] shadow-xs hover:brightness-105 cursor-pointer'
                                : 'bg-[#DDD0B8] text-[#524434] border-[#B8A382] cursor-not-allowed'
                            }`}
                          >
                            {cost} 🎫
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {shopSection === 'planters' && (() => {
              const activePlanters = save.planters ?? [];
              const curField = currentFieldId ? FIELD_BY_ID[currentFieldId] : null;
              const unlockedFreeFields = FIELDS.filter(
                (f) =>
                  save.bees.length >= f.requiredBees &&
                  !activePlanters.some((p) => p.fieldId === f.id),
              );
              const selectedTargetField =
                !curField && unlockedFreeFields.length > 0
                  ? unlockedFreeFields.find((f) => f.id === selectedPlanterFieldId) ??
                    unlockedFreeFields[0]
                  : null;
              const targetField = curField ?? selectedTargetField;
              const targetFieldNectar = targetField
                ? NECTAR_BY_ID[FIELD_NECTAR_MAP[targetField.id]]
                : null;
              const fieldHasPlanter = Boolean(
                targetField && activePlanters.some((p) => p.fieldId === targetField.id),
              );
              const fieldUnlocked = Boolean(
                targetField && save.bees.length >= targetField.requiredBees,
              );
              const hasFreeSlot = activePlanters.length < MAX_ACTIVE_PLANTERS;

              return (
                <section className="space-y-4">
                  {/* Location & Active Planters Summary */}
                  <div className="p-3.5 sheet-card space-y-2.5 text-[13px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-display font-bold text-[#046C4E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sprout className="w-4 h-4 shrink-0" />
                        <span>Активные плантаторы: {activePlanters.length}/{MAX_ACTIVE_PLANTERS}</span>
                      </span>
                      {curField && targetFieldNectar ? (
                        <span className="text-[13px] font-semibold text-[#4A3E31]">
                          Текущее поле: {curField.shortName} ({targetFieldNectar.shortName})
                        </span>
                      ) : unlockedFreeFields.length > 0 && targetField ? (
                        <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4A3E31]">
                          <span>Поле:</span>
                          <select
                            aria-label="Поле для посадки плантатора"
                            value={targetField.id}
                            onChange={(e) => setSelectedPlanterFieldId(e.target.value as FieldId)}
                            className="px-2 py-1 rounded-lg bg-[#FAF6ED] border border-[#BFA882] text-[#1A130C] font-display font-bold text-xs cursor-pointer"
                          >
                            {unlockedFreeFields.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.shortName} ({NECTAR_BY_ID[FIELD_NECTAR_MAP[f.id]].shortName})
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <span className="text-[13px] font-semibold text-[#8A4200]">
                          Нет свободных полей для посадки
                        </span>
                      )}
                    </div>

                    {activePlanters.length === 0 ? (
                      <div className="text-[#4A3E31]">
                        Посадите плантатор на любом открытом поле — он даёт +10–24% пыльцы на своём поле, растёт оффлайн и ускоряется от сбора!
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {activePlanters.map((entry) => {
                          const pDef = PLANTER_BY_ID[entry.planterId as PlanterId];
                          const fDef = FIELD_BY_ID[entry.fieldId];
                          const nDef = NECTAR_BY_ID[FIELD_NECTAR_MAP[entry.fieldId]];
                          const ready = isPlanterReady(entry);
                          const pct = Math.min(
                            100,
                            Math.round((entry.progressSec / Math.max(1, entry.durationSec)) * 100),
                          );
                          const remSec = Math.max(0, Math.ceil(entry.durationSec - entry.progressSec));
                          const bonusPct = Math.round(
                            (getPlanterFieldBonusMult(save, entry.fieldId) - 1) * 100,
                          );
                          return (
                            <div
                              key={entry.slot}
                              className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                                ready
                                  ? 'bg-emerald-50 border-emerald-400'
                                  : 'bg-[#FAF6ED] border-[#BFA882]'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1 text-[13px] font-bold text-[#1A130C]">
                                  <span>
                                    {pDef?.name ?? entry.planterId} · {fDef?.shortName ?? entry.fieldId}
                                  </span>
                                  <span className="font-num text-[#046C4E] shrink-0">
                                    {ready ? 'Готово!' : `${remSec}с (${pct}%)`}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-[#DFD1B8] rounded-full overflow-hidden">
                                  <div
                                    className="h-full transition-[width] duration-200 rounded-full"
                                    style={{
                                      width: `${pct}%`,
                                      backgroundColor: ready ? '#15803D' : (nDef?.color ?? '#D97706'),
                                    }}
                                  />
                                </div>
                                <div className="text-xs text-[#4A3E31] font-semibold">
                                  Нектар: {nDef?.name ?? 'Нектар'} · Бонус поля: +{bonusPct}% пыльцы
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {ready && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRecentActionNotice(`Собран ${pDef?.name ?? 'плантатор'}!`);
                                      onHarvestPlanter(entry.slot);
                                    }}
                                    className={EQUIP_BTN}
                                  >
                                    Собрать!
                                  </button>
                                )}
                                {onReclaimPlanter && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRecentActionNotice(`Убран плантатор: ${pDef?.name ?? 'плантатор'}`);
                                      onReclaimPlanter(entry.slot);
                                    }}
                                    title={
                                      pDef?.consumable
                                        ? 'Убрать одноразовый плантатор с поля (без урожая)'
                                        : 'Вернуть многоразовый плантатор в инвентарь'
                                    }
                                    className="px-2.5 py-2 rounded-xl bg-[#EFE6D4] hover:bg-[#E4D5BC] text-[#4A3E31] border border-[#BFA882] font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Убрать
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Nectars Overview */}
                  <div className="space-y-2">
                    <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                      Нектары (до {Math.round(NECTAR_CAP_SEC / 3600)} ч запаса)
                    </h3>
                    <div className="sheet-card divide-y divide-[#D9C7A8]">
                      {NECTARS.map((nec) => {
                        const sec = Math.max(0, save.nectars?.[nec.id] ?? 0);
                        const mins = Math.floor(sec / 60);
                        const pct = Math.min(100, Math.round((sec / NECTAR_CAP_SEC) * 100));
                        return (
                          <div key={nec.id} className="p-3 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[13px]">
                              <span className="font-display font-bold text-[#1A130C] flex items-center gap-1.5">
                                <span
                                  className="w-3 h-3 rounded-full inline-block shrink-0"
                                  style={{ backgroundColor: nec.color }}
                                />
                                <span>{nec.name}</span>
                              </span>
                              <span className="font-num font-bold text-[#8A4200]">
                                {sec > 0 ? `${mins} мин (${pct}%)` : 'Нет'}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-[#DFD1B8] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${pct}%`, backgroundColor: nec.color }}
                              />
                            </div>
                            <div className="text-[13px] text-[#4A3E31]">
                              {nec.description}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Planter Catalog */}
                  <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                    <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                      Магазин плантаторов
                    </h3>
                    {PLANTERS.map((p) => {
                      const owned = getPlanterOwnedCount(save, p.id);
                      const planted = isPlanterPlanted(save, p.id);
                      const reusableOwned = !p.consumable && (owned > 0 || planted);

                      let ingredientsOk = true;
                      const ingLabels: string[] = [];
                      if (p.ingredients) {
                        for (const [ingId, req] of Object.entries(p.ingredients)) {
                          if ((req ?? 0) > 0) {
                            const have = getItemCount(save, ingId);
                            if (have < (req ?? 0)) ingredientsOk = false;
                            const iDef = UNIFIED_ITEM_DEFS[ingId as ItemId];
                            ingLabels.push(`${iDef?.shortName ?? ingId} ${have}/${req}`);
                          }
                        }
                      }

                      const canAfford =
                        save.honey >= p.costHoney &&
                        (save.tickets ?? 0) >= (p.costTickets ?? 0) &&
                        ingredientsOk;
                      const canBuy = !reusableOwned && canAfford;
                      const canPlant =
                        owned > 0 &&
                        (p.consumable || !planted) &&
                        Boolean(targetField) &&
                        fieldUnlocked &&
                        !fieldHasPlanter &&
                        hasFreeSlot;

                      const priceParts: string[] = [];
                      if (p.costHoney > 0) priceParts.push(`${formatNum(p.costHoney)} мёда`);
                      if ((p.costTickets ?? 0) > 0) priceParts.push(`${p.costTickets} 🎫`);

                      return (
                        <div
                          key={p.id}
                          className="p-3.5 sheet-card space-y-2.5"
                          style={{ borderColor: p.accentColor }}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="w-3.5 h-3.5 rounded-sm inline-block shrink-0"
                                  style={{ backgroundColor: p.color }}
                                />
                                <span>{p.name}</span>
                                <span className="text-xs font-num font-bold px-2 py-0.5 rounded-md bg-[#FAF6ED] border border-[#BFA882] text-[#8A4200]">
                                  {p.consumable ? `В сумке: ${owned}` : planted ? 'Посажен' : owned > 0 ? 'Куплен' : 'Многораз.'}
                                </span>
                              </div>
                              <div className="text-[13px] text-[#4A3E31] mt-0.5">
                                {p.description}
                              </div>
                              <div className="text-[13px] font-num font-bold text-[#046C4E] mt-1">
                                Рост {p.durationSec}с · Нектар ×{p.nectarMult} · Добыча ×{p.lootMult}
                                {ingLabels.length > 0 ? ` · ${ingLabels.join(', ')}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {reusableOwned ? (
                              <span className={EQUIPPED_BADGE}>
                                <Check className="w-3.5 h-3.5" />
                                {planted ? 'На поле' : 'В наличии'}
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => {
                                  setRecentActionNotice(`Куплен плантатор: ${p.name}`);
                                  onBuyPlanter(p.id);
                                }}
                                className={canBuy ? BUY_BTN_READY : BUY_BTN_DISABLED}
                              >
                                {priceParts.join(' + ')}
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={!canPlant}
                              onClick={() => {
                                if (!targetField) return;
                                setRecentActionNotice(`Посажен: ${p.name} (${targetField.shortName})`);
                                onPlantPlanter(p.id, curField ? undefined : targetField.id);
                              }}
                              title={
                                !targetField
                                  ? 'Нет свободного открытого поля'
                                  : fieldHasPlanter
                                    ? 'На этом поле уже есть плантатор'
                                    : !hasFreeSlot
                                      ? `Максимум ${MAX_ACTIVE_PLANTERS} плантатора одновременно`
                                      : `Посадить на поле ${targetField.shortName}`
                              }
                              className={canPlant ? EQUIP_BTN : BUY_BTN_DISABLED}
                            >
                              {curField
                                ? 'Посадить здесь'
                                : targetField
                                  ? `Посадить (${targetField.shortName})`
                                  : 'Посадить'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {shopSection === 'blender' && (() => {
              const speedMult = getBlenderSpeedMultiplier(save);
              const speedPct = Math.round((speedMult - 1) * 100);
              const job = hud?.blenderQueue ?? save.blenderQueue ?? null;
              const jobRecipe = job ? BLENDER_RECIPE_BY_ID[job.recipeId as BlenderRecipeId] : null;
              const jobOutDef = jobRecipe ? UNIFIED_ITEM_DEFS[jobRecipe.outputItemId] : null;
              const jobReady = job ? isBlenderReady(job) : false;
              const jobRemSec = job
                ? Math.max(0, (job.durationSec - job.progressSec) / Math.max(1, speedMult))
                : 0;
              const jobPct = job
                ? Math.min(100, Math.max(0, Math.round((job.progressSec / Math.max(1, job.durationSec)) * 100)))
                : 0;
              const speedupTickets = job ? getBlenderSpeedupTicketCost(job, speedMult) : 0;

              return (
                <section className="space-y-4">
                  {/* Blender Lab Header + Active Blender Queue */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#EDF6FC] to-[#DCEEFB] border border-sky-400 space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#F7EFE0] border border-sky-400 flex items-center justify-center shrink-0 shadow-xs">
                        <BlenderTabSvgIcon className="w-9 h-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[15px] text-[#075985] flex items-center justify-between gap-2">
                          <span>Лаборатория Блендера</span>
                          <span className="px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-sky-400 text-xs font-num font-bold text-[#0369A1]">
                            Скорость +{speedPct}%
                          </span>
                        </div>
                        <div className="text-[13px] text-[#0C4A6E]">
                          Блендер варит бусты в реальном времени и оффлайн. Одарённые пчёлы ускоряют варку!
                        </div>
                      </div>
                    </div>

                    {job && jobOutDef && jobRecipe && (
                      <div className="p-3 rounded-xl bg-[#F7EFE0] border border-sky-400 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[13px] font-display font-bold text-[#1A130C]">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: jobOutDef.color }}
                            />
                            <span>
                              {jobOutDef.name} ×{jobRecipe.outputCount * job.count}
                            </span>
                          </span>
                          <span className="font-num text-[#0369A1]">
                            {jobReady ? 'Готово!' : `${Math.ceil(jobRemSec)}с (${jobPct}%)`}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#DFD1B8] rounded-full overflow-hidden">
                          <div
                            className="h-full transition-[width] duration-200 rounded-full"
                            style={{
                              width: `${jobReady ? 100 : jobPct}%`,
                              backgroundColor: jobReady ? '#15803D' : '#0284C7',
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          {jobReady ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRecentActionNotice(
                                  `Забрано из блендера: ${jobOutDef.name} ×${jobRecipe.outputCount * job.count}`,
                                );
                                onCollectBlenderCraft();
                              }}
                              className={EQUIP_BTN}
                            >
                              Забрать!
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={save.tickets < speedupTickets}
                              onClick={() => {
                                setRecentActionNotice('Блендер ускорен мгновенно!');
                                onSpeedUpBlender();
                              }}
                              className={`inline-flex items-center gap-1 ${
                                save.tickets >= speedupTickets ? BUY_BTN_READY : BUY_BTN_DISABLED
                              }`}
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Ускорить · {speedupTickets} 🎫</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Crafting Materials Strip */}
                  <div className="p-3.5 sheet-card space-y-1.5 text-[13px]">
                    <div className="font-display font-bold text-[#4A3E31] uppercase tracking-wider text-xs">
                      Материалы и ресурсы в сумке
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-num">
                      {(
                        [
                          'royal_jelly',
                          'moon_charm',
                          'magic_bean',
                          'soft_wax',
                          'hard_wax',
                          'strawberry',
                          'blueberry',
                          'pineapple',
                          'sunflower_seed',
                        ] as ItemId[]
                      ).map((matId) => {
                        const def = UNIFIED_ITEM_DEFS[matId];
                        const count = getItemCount(save, matId);
                        return (
                          <span
                            key={matId}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-semibold text-[#1A130C]"
                            title={def.description}
                          >
                            {def.shortName}: <b className="text-[#046C4E]">{count}</b>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Blender Crafting Recipes */}
                  <div className="space-y-2.5 pt-2 border-t border-[#BFA882]">
                    <div className="flex items-center gap-2 text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                      <FlaskConical className="w-4 h-4 text-[#8A4200] shrink-0" />
                      <span>Блендер — Крафт ({BLENDER_RECIPES.length} рецептов)</span>
                    </div>

                    {BLENDER_RECIPES.map((recipe) => {
                      const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
                      const ownedOut = getItemCount(save, recipe.outputItemId);
                      const busy = Boolean(job);
                      const can1 = !busy && canCraftRecipe(save, recipe.id, 1);
                      const can5 = !busy && canCraftRecipe(save, recipe.id, 5);
                      const adjSec = Math.max(2, Math.round(recipe.durationSec / speedMult));
                      return (
                        <div
                          key={recipe.id}
                          className="p-3.5 sheet-card space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="w-3.5 h-3.5 rounded-full inline-block shrink-0"
                                  style={{ backgroundColor: outDef.color }}
                                />
                                <span>
                                  {outDef.name} ×{recipe.outputCount}
                                </span>
                                <span className="text-[13px] font-num text-[#046C4E]">
                                  (есть {ownedOut})
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-xs font-num px-2 py-0.5 rounded-md bg-sky-50 border border-sky-400 text-[#0369A1]">
                                  <Clock className="w-3.5 h-3.5" />
                                  {adjSec}с
                                </span>
                              </div>
                              <div className="text-[13px] text-[#4A3E31] mt-0.5">
                                {recipe.description}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-num font-bold">
                            <span
                              className={`px-2 py-0.5 rounded-md border ${
                                save.honey >= recipe.honeyCost
                                  ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]'
                                  : 'bg-rose-50 border-rose-400 text-[#B91C1C]'
                              }`}
                            >
                              {formatNum(recipe.honeyCost)} мёда
                            </span>
                            {Object.entries(recipe.ingredients).map(([ingId, req]) => {
                              if (!req) return null;
                              const have = getItemCount(save, ingId);
                              const iDef = UNIFIED_ITEM_DEFS[ingId as ItemId];
                              const met = have >= req;
                              return (
                                <span
                                  key={ingId}
                                  className={`px-2 py-0.5 rounded-md border ${
                                    met
                                      ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]'
                                      : 'bg-rose-50 border-rose-400 text-[#B91C1C]'
                                  }`}
                                >
                                  {iDef?.shortName ?? ingId} {have}/{req}
                                </span>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={!can1}
                              onClick={() => {
                                setRecentActionNotice(
                                  `Запущено в блендере: ${outDef.name} ×${recipe.outputCount}`,
                                );
                                onStartBlenderCraft(recipe.id, 1);
                              }}
                              className={can1 ? BUY_BTN_READY : BUY_BTN_DISABLED}
                            >
                              Варить ×1
                            </button>
                            <button
                              type="button"
                              disabled={!can5}
                              onClick={() => {
                                setRecentActionNotice(
                                  `Запущено в блендере: ${outDef.name} ×${recipe.outputCount * 5}`,
                                );
                                onStartBlenderCraft(recipe.id, 5);
                              }}
                              className={can5 ? BUY_BTN_READY : BUY_BTN_DISABLED}
                            >
                              ×5
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {shopSection === 'items' && (
              <section className="space-y-3">
                {/* Honey Treats */}
                <div className="p-3.5 sheet-card text-[13px] font-semibold text-[#4A3E31] flex items-center justify-between">
                  <span>Угощения:</span>
                  <span className="font-num font-bold text-[#046C4E] text-[15px]">
                    {formatNum(save.treats)} шт. · ★ {save.starTreats ?? 0}
                  </span>
                </div>

                {TREAT_PACKS.map((pack) => {
                  const canAfford = save.honey >= pack.cost;
                  return (
                    <div
                      key={pack.id}
                      className="flex items-center justify-between gap-3 p-3.5 sheet-card"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                          <TreatSvgIcon className="w-10 h-10" />
                        </div>
                        <div>
                          <div className="font-display font-bold text-[15px] text-[#1A130C]">
                            {pack.label}
                          </div>
                          <div className="text-[13px] text-[#4A3E31]">
                            Для прокачки пчёл и слота [2]
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          setRecentActionNotice(`Куплено: ${pack.label}`);
                          onBuyTreats(pack.amount, pack.cost);
                        }}
                        className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                      >
                        {formatNum(pack.cost)} мёда
                      </button>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-amber-500 bg-[#FFF8DC]">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-[#F7EFE0] border border-amber-400 flex items-center justify-center shrink-0">
                      <TreatSvgIcon star className="w-10 h-10" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-[15px] text-[#1A130C]">
                        Звёздное угощение ★
                      </div>
                      <div className="text-[13px] font-semibold text-[#8A4200]">
                        Делает пчелу Одарённой (Gifted)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={save.honey < STAR_TREAT_COST_HONEY}
                    onClick={() => {
                      setRecentActionNotice('Куплено Звёздное угощение ★!');
                      onBuyStarTreat();
                    }}
                    className={
                      save.honey >= STAR_TREAT_COST_HONEY ? BUY_BTN_READY : BUY_BTN_DISABLED
                    }
                  >
                    {formatNum(STAR_TREAT_COST_HONEY)}
                  </button>
                </div>

                {/* Jellies, Mutations & Magic Beans */}
                <div className="pt-2 border-t border-[#BFA882] space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-display font-bold uppercase tracking-wider text-[#6B21A8]">
                      Желе, мутации и Волшебные бобы
                    </span>
                    <span className="font-num font-bold text-[#4A3E31]">
                      {formatNum(save.honey)} мёда · {save.tickets} 🎫
                    </span>
                  </div>

                  {SPECIAL_SHOP_ITEMS.map((item) => {
                    const owned = getItemCount(save, item.id);
                    const canHoney =
                      item.honeyCost !== undefined ? save.honey >= item.honeyCost : true;
                    const canTickets =
                      item.ticketCost !== undefined
                        ? save.tickets >= item.ticketCost
                        : true;
                    const canBuy = canHoney && canTickets;
                    const priceText =
                      item.honeyCost !== undefined
                        ? `${formatNum(item.honeyCost)} мёда`
                        : `${item.ticketCost ?? 0} 🎫`;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 p-3.5 sheet-card"
                        style={{ borderColor: item.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: item.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{item.name}</span>
                              <span className="text-[13px] font-num text-[#046C4E] shrink-0">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug">
                              {item.description}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.id === 'magic_bean' && owned > 0 && (
                            <button
                              type="button"
                              disabled={Boolean(hud?.activeSprout) || !currentFieldId}
                              onClick={() => {
                                setRecentActionNotice('Волшебный боб посажен!');
                                onPlantMagicBean();
                              }}
                              className={
                                !hud?.activeSprout && currentFieldId
                                  ? EQUIP_BTN
                                  : BUY_BTN_DISABLED
                              }
                            >
                              Посадить
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${item.name}`);
                              onBuySpecialItem(item.id);
                            }}
                            className={canBuy ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {priceText}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Ticket Shop for Hotbar Slots 3-7 */}
                <div className="pt-2 border-t border-[#BFA882] space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-display font-bold text-[#8A4200] flex items-center gap-1.5">
                      <TicketIcon className="w-4 h-4" />
                      <span>За билеты (слоты 3–7)</span>
                    </span>
                    <span className="font-num font-bold text-[#1A130C]">
                      У вас: {save.tickets} билет.
                    </span>
                  </div>

                  {CONSUMABLE_ITEMS.map((itemId) => {
                    const meta = HOTBAR_ITEMS.find((h) => h.id === itemId)!;
                    const cost = meta.ticketCost ?? 2;
                    const owned = save.items[itemId] ?? 0;
                    const canBuy1 = save.tickets >= cost;
                    const canBuy5 = save.tickets >= cost * 5;
                    return (
                      <div
                        key={itemId}
                        className="flex items-center justify-between gap-2.5 p-3.5 sheet-card"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-center shrink-0">
                            <HotbarItemSvgIcon itemId={itemId} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{meta.name}</span>
                              <span className="text-[13px] font-num text-[#046C4E]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug">
                              [{meta.slot}] {meta.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!canBuy1}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${meta.name} ×1`);
                              onBuyConsumable(itemId, 1);
                            }}
                            className={`px-3 py-1.5 rounded-xl font-display font-bold text-[13px] font-num border ${
                              canBuy1
                                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#1A130C] border-[#78350F] shadow-xs hover:brightness-105 cursor-pointer'
                                : 'bg-[#DDD0B8] text-[#524434] border-[#B8A382] cursor-not-allowed'
                            }`}
                          >
                            {cost} 🎫
                          </button>
                          <button
                            type="button"
                            disabled={!canBuy5}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${meta.name} ×5`);
                              onBuyConsumable(itemId, 5);
                            }}
                            className={`px-2.5 py-1.5 rounded-xl font-display font-bold text-[13px] font-num border ${
                              canBuy5
                                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#1A130C] border-[#78350F] shadow-xs hover:brightness-105 cursor-pointer'
                                : 'bg-[#DDD0B8] text-[#524434] border-[#B8A382] cursor-not-allowed'
                            }`}
                            title={`Купить 5 шт. за ${cost * 5} билетов`}
                          >
                            ×5
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {shopSection === 'beequips' && (() => {
              const ownedList = save.beequips ?? [];
              const sortedOwned = sortBeequips(ownedList, beequipSort);
              const storageFull = ownedList.length >= MAX_BEEQUIP_STORAGE;
              return (
              <section className="space-y-4">
                <div className="p-3.5 sheet-card space-y-1.5 text-[13px]">
                  <div className="flex items-center justify-between font-display font-bold text-[#1A130C]">
                    <span className="inline-flex items-center gap-1.5">
                      <Gem className="w-4 h-4 text-[#8A4200]" />
                      <span>Биквипы и Воски</span>
                    </span>
                    <span className={`font-num ${storageFull ? 'text-[#B91C1C]' : 'text-[#4A3E31]'}`}>
                      Сумка: {ownedList.length}/{MAX_BEEQUIP_STORAGE}
                    </span>
                  </div>
                  <div className="text-[#4A3E31]">
                    Надевайте биквипы на подходящих пчёл, усиливайте восками до Ур. {MAX_BEEQUIP_LEVEL} и реролльте Вихревым воском.
                  </div>
                </div>

                {/* Owned Beequips */}
                {sortedOwned.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                        Ваши биквипы ({sortedOwned.length}/{MAX_BEEQUIP_STORAGE})
                      </h3>
                      <div className="flex items-center gap-1 p-0.5 rounded-xl bg-[#DFD1B8] text-xs">
                        {(
                          [
                            ['equipped', 'Экип'],
                            ['level', 'Ур.'],
                            ['power', 'Сила'],
                            ['cost', 'Цена'],
                          ] as Array<[BeequipSortBy, string]>
                        ).map(([mode, lbl]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setBeequipSort(mode)}
                            className={`px-2 py-0.5 rounded-lg font-display font-bold cursor-pointer ${
                              beequipSort === mode
                                ? 'bg-[#F7EFE0] text-[#1A130C] shadow-2xs border border-[#BFA882]'
                                : 'text-[#4A3E31] hover:text-[#1A130C]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    {sortedOwned.map((entry) => {
                      const def = BEEQUIP_BY_ID[entry.beequipId as BeequipId];
                      if (!def) return null;
                      const assignedBee = entry.equippedBeeUid
                        ? save.bees.find((b) => b.uid === entry.equippedBeeUid)
                        : null;
                      const assignedSp = assignedBee
                        ? BEE_SPECIES[assignedBee.speciesId]
                        : null;
                      const compatSelected = selectedBee
                        ? canEquipBeequipOnBee(entry.beequipId, selectedBee)
                        : { ok: false as const };
                      return (
                        <div
                          key={entry.uid}
                          className="p-3.5 sheet-card space-y-2"
                          style={{ borderColor: def.color }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                                <span>{def.name}</span>
                                <span className="text-xs font-num px-2 py-0.5 rounded-md bg-[#FAF6ED] border border-[#BFA882] text-[#8A4200]">
                                  Ур. {entry.level}/{MAX_BEEQUIP_LEVEL}
                                </span>
                                {assignedSp ? (
                                  <span className="text-[13px] font-bold text-[#046C4E]">
                                    На: {assignedSp.name}
                                  </span>
                                ) : (
                                  <span className="text-[13px] font-semibold text-[#4A3E31]">
                                    Свободен
                                  </span>
                                )}
                              </div>
                              <div className="text-[13px] font-bold text-[#046C4E] font-num mt-0.5">
                                {formatBeequipBonusSummary(def, entry.level)}
                              </div>
                              {entry.rolls && entry.rolls.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {entry.rolls.map((r, ri) => (
                                    <span
                                      key={`${r.key}-${ri}`}
                                      className="px-2 py-0.5 rounded-md bg-purple-100 border border-purple-400 text-xs font-num font-bold text-[#6B21A8]"
                                    >
                                      +{Math.round(r.value * getBeequipScale(entry.level) * 100)}% {BEEQUIP_STAT_LABEL[r.key] ?? r.key}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="shrink-0">
                              {assignedBee ? (
                                <button
                                  type="button"
                                  onClick={() => onUnequipBeequip(entry.uid)}
                                  className="px-3 py-1.5 rounded-xl bg-[#FAF6ED] hover:bg-[#EFE5D2] border border-[#BFA882] text-[13px] font-display font-bold text-[#1A130C] cursor-pointer"
                                >
                                  Снять
                                </button>
                              ) : selectedBee && selectedSpecies ? (
                                <button
                                  type="button"
                                  disabled={!compatSelected.ok}
                                  onClick={() => onEquipBeequip(entry.uid, selectedBee.uid)}
                                  title={
                                    compatSelected.ok
                                      ? `Надеть на ${selectedSpecies.name}`
                                      : `Выберите в Улье совместимую пчелу (${def.minBeeLevel}+ ур.)`
                                  }
                                  className={compatSelected.ok ? EQUIP_BTN : BUY_BTN_DISABLED}
                                >
                                  На {selectedSpecies.name.split(' ')[0]}
                                </button>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {WAX_SHOP_OFFERS.map((offer) => {
                              const wDef = UNIFIED_ITEM_DEFS[offer.itemId];
                              const count = getItemCount(save, offer.itemId);
                              const canUse =
                                count > 0 &&
                                (offer.itemId === 'turpentine'
                                  ? entry.level > 1
                                  : offer.itemId === 'swirled_wax'
                                    ? true
                                    : entry.level < MAX_BEEQUIP_LEVEL);
                              return (
                                <button
                                  key={offer.itemId}
                                  type="button"
                                  disabled={!canUse}
                                  onClick={() => onApplyWax(entry.uid, offer.itemId)}
                                  title={`${wDef.name}: ${offer.effectLabel}`}
                                  className="px-2.5 py-1 rounded-lg bg-[#FAF6ED] hover:bg-[#EFE5D2] disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] border border-[#BFA882] text-xs font-display font-bold font-num text-[#1A130C] cursor-pointer disabled:cursor-not-allowed"
                                >
                                  {wDef.shortName} ({count})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Beequips Shop */}
                <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                    Магазин биквипов
                  </h3>
                  {BEEQUIPS.map((bq) => {
                    const canAfford = save.honey >= bq.costHoney && !storageFull;
                    const ownedCount = ownedList.filter(
                      (e) => e.beequipId === bq.id,
                    ).length;
                    const colorReqLabel =
                      bq.requiredColor === 'white'
                        ? 'Белая/нейтр.'
                        : bq.requiredColor === 'red'
                          ? 'Красная'
                          : bq.requiredColor === 'blue'
                            ? 'Синяя'
                            : 'Любой цвет';
                    return (
                      <div
                        key={bq.id}
                        className="flex items-center justify-between gap-3 p-3.5 sheet-card"
                        style={{ borderColor: bq.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-11 h-11 rounded-xl border border-black/20 shrink-0 flex items-center justify-center font-display font-bold text-base"
                            style={{ backgroundColor: bq.accentColor, color: '#1A130C' }}
                          >
                            ✦
                          </span>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{bq.name}</span>
                              {ownedCount > 0 && (
                                <span className="text-[13px] font-num text-[#046C4E]">
                                  ({ownedCount} шт.)
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] font-bold text-[#8A4200] font-num">
                              Пчела Ур.{bq.minBeeLevel}+ · {colorReqLabel}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug">
                              {bq.description}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен биквип: ${bq.name}!`);
                            onBuyBeequip(bq.id);
                          }}
                          className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {storageFull
                            ? `Сумка ${ownedList.length}/${MAX_BEEQUIP_STORAGE}`
                            : `${formatNum(bq.costHoney)} мёда`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Wax Shop */}
                <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                  <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#4A3E31]">
                    Воски и Скипидар
                  </h3>
                  {WAX_SHOP_OFFERS.map((offer) => {
                    const def = UNIFIED_ITEM_DEFS[offer.itemId];
                    const owned = getItemCount(save, offer.itemId);
                    const canAfford =
                      offer.honeyCost !== undefined
                        ? save.honey >= offer.honeyCost
                        : save.tickets >= (offer.ticketCost ?? 0);
                    const priceText =
                      offer.honeyCost !== undefined
                        ? `${formatNum(offer.honeyCost)} мёда`
                        : `${offer.ticketCost ?? 0} 🎫`;
                    return (
                      <div
                        key={offer.itemId}
                        className="flex items-center justify-between gap-3 p-3.5 sheet-card"
                        style={{ borderColor: def.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: def.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{def.name}</span>
                              <span className="text-[13px] font-num text-[#046C4E]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] font-semibold text-[#4A3E31]">
                              {offer.successChanceLabel} · {offer.effectLabel}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен: ${def.name}`);
                            onBuyWax(offer.itemId);
                          }}
                          className={canAfford ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {priceText}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
              );
            })()}

            {shopSection === 'robo' && (() => {
              const roboState = save.roboChallenge;
              const run = roboState?.activeRun ?? null;
              const beesUnlocked = save.bees.length >= ROBO_REQUIRED_BEES;
              const cogsHave = save.cogs ?? 0;
              const passCount = getItemCount(save, 'robo_pass');
              const freePassCd = getRoboPassFreeCooldownRemainingSec(save, Date.now());
              const canClaimFree = beesUnlocked && freePassCd <= 0;
              const canStartRun = beesUnlocked && passCount >= 1 && !run?.active;
              const activeBonuses = getRoboActiveRunBonuses(save);
              const digitalInHive = save.bees.some((b) => b.speciesId === 'digital');
              const digitalAlreadyBought = (save.purchasedEventBees ?? []).includes('digital');
              const glitchedOwned = getItemCount(save, 'glitched_drive');
              const bestRound = roboState?.bestRound ?? 0;
              const digitalBonuses = getDigitalDriveBonuses(save);
              const enh = roboState?.digitalEnhancements ?? {
                redDrives: 0,
                blueDrives: 0,
                whiteDrives: 0,
                glitchedDrives: 0,
              };
              const canUnlockDigital =
                !digitalInHive &&
                (hasEmptySlot || Boolean(targetReplaceUid)) &&
                (digitalAlreadyBought ||
                  (bestRound >= DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound &&
                    cogsHave >= DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost &&
                    glitchedOwned >= DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost));

              return (
                <section className="space-y-4">
                  {/* Robo Arena Header & Pass Controls */}
                  <div className="p-4 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#1E293B] border border-cyan-500/40 text-white space-y-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#082F49] border border-cyan-400/50 flex items-center justify-center shrink-0 shadow-xs">
                        <CogIcon className="w-7 h-7" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-sm text-[#67E8F9] flex items-center justify-between gap-2 flex-wrap">
                          <span>Робо-Арена (Раунды 1–{ROBO_MAX_ROUNDS})</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#082F49] border border-cyan-400/40 text-xs font-num text-[#FACC15]">
                            <CogIcon className="w-3.5 h-3.5" />
                            {formatNum(cogsHave)} шест.
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">
                          Рекорд: <b className="text-white font-num">Р{bestRound}</b> · Пропуски:{' '}
                          <b className="text-[#22D3EE] font-num">{passCount}</b> · Улей:{' '}
                          <b className="font-num">{save.bees.length}/{ROBO_REQUIRED_BEES}</b> пчёл
                        </div>
                      </div>
                    </div>

                    {!beesUnlocked && (
                      <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-400/40 text-xs font-semibold text-rose-200">
                        Требуется минимум {ROBO_REQUIRED_BEES} пчёл в улье, чтобы войти на Робо-арену.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canClaimFree}
                        onClick={() => {
                          setRecentActionNotice('Получен бесплатный Робо-пропуск!');
                          onClaimFreeRoboPass();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold font-num transition-colors ${
                          canClaimFree
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-[#052E16] cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {freePassCd > 0
                          ? `Бесплатно через ${Math.ceil(freePassCd / 60)}м`
                          : 'Взять пропуск'}
                      </button>

                      <button
                        type="button"
                        disabled={save.tickets < ROBO_PASS_TICKET_COST}
                        onClick={() => {
                          setRecentActionNotice('Куплен Робо-пропуск за билеты!');
                          onBuyRoboPass('tickets');
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-display font-bold font-num ${
                          save.tickets >= ROBO_PASS_TICKET_COST
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#1F150A] cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        +{ROBO_PASS_TICKET_COST} 🎫
                      </button>

                      <button
                        type="button"
                        disabled={save.honey < ROBO_PASS_HONEY_COST}
                        onClick={() => {
                          setRecentActionNotice('Куплен Робо-пропуск за мёд!');
                          onBuyRoboPass('honey');
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-display font-bold font-num ${
                          save.honey >= ROBO_PASS_HONEY_COST
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#1F150A] cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {formatNum(ROBO_PASS_HONEY_COST)} мёда
                      </button>
                    </div>

                    {!run?.active && (
                      <button
                        type="button"
                        disabled={!canStartRun}
                        onClick={() => {
                          setRecentActionNotice('Робо-Челлендж запущен! Бегите на целевое поле!');
                          onStartRoboChallenge();
                        }}
                        className={`w-full py-2.5 rounded-xl font-display font-bold text-sm transition-[transform,filter] active:translate-y-0.5 ${
                          canStartRun
                            ? 'bg-gradient-to-b from-[#22D3EE] to-[#0891B2] hover:brightness-110 text-[#082F49] cursor-pointer shadow-[0_2px_10px_rgba(34,211,238,0.28)]'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {passCount < 1
                          ? 'Нужен Робо-пропуск для старта'
                          : 'Начать Робо-Челлендж (1 пропуск)!'}
                      </button>
                    )}
                  </div>

                  {/* Active Run & Upgrade Selection */}
                  {run?.active && (
                    <div className="p-3.5 sheet-card border-cyan-300 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-bold text-sm text-[#0E7490] flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 shrink-0" />
                          <span>
                            Забег: Раунд {run.round}/{ROBO_MAX_ROUNDS}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-lg bg-cyan-50 border border-cyan-200 text-xs font-num font-bold text-[#0369A1]">
                          {run.phase === 'upgrade_choice'
                            ? 'Выбор модуля'
                            : `Осталось ${run.remainingSec}с`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
                        <div className="p-2.5 rounded-xl bg-[#EDF6FC] border border-sky-400">
                          <div className="text-xs font-semibold text-[#0369A1]">Поле раунда</div>
                          <div className="font-bold text-[#0C4A6E]">
                            {FIELD_BY_ID[run.targetFieldId]?.name ?? run.targetFieldId}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#EDF6FC] border border-sky-400">
                          <div className="text-xs font-semibold text-[#0369A1]">Шестерёнок в забеге</div>
                          <div className="font-bold text-[#8A4200]">+{run.cogsInRun}</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#EDF6FC] border border-sky-400">
                          <div className="text-xs font-semibold text-[#0369A1]">Пыльца</div>
                          <div className="font-bold text-[#046C4E]">
                            {formatNum(run.pollenCollected)} / {formatNum(run.targetPollen)}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#EDF6FC] border border-sky-400">
                          <div className="text-xs font-semibold text-[#0369A1]">Роботы</div>
                          <div className="font-bold text-[#B91C1C]">
                            {run.mobsDefeated} / {run.targetMobs}
                          </div>
                        </div>
                      </div>

                      {run.selectedUpgrades.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[13px] font-display font-bold text-[#0369A1]">
                            Активные модули ({run.selectedUpgrades.length}):
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {run.selectedUpgrades.map((uId, idx) => {
                              const def = ROBO_UPGRADE_BY_ID[uId];
                              return (
                                <span
                                  key={`${uId}-${idx}`}
                                  className="px-2 py-0.5 rounded-md bg-cyan-50 border border-cyan-400 text-xs font-semibold text-[#0E7490]"
                                >
                                  {def?.name ?? uId}
                                </span>
                              );
                            })}
                          </div>
                          {(activeBonuses.pollenBonus > 0 || activeBonuses.attackBonus > 0) && (
                            <div className="text-xs font-num font-bold text-[#046C4E]">
                              Суммарно в забеге: +{Math.round(activeBonuses.pollenBonus * 100)}% пыльцы · +{Math.round(activeBonuses.attackBonus * 100)}% атаки
                            </div>
                          )}
                        </div>
                      )}

                      {run.phase === 'upgrade_choice' && (
                        <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-[13px] text-[#0E7490]">
                              Выберите 1 из 3 модулей для Раунда {run.round + 1}:
                            </span>
                            <button
                              type="button"
                              disabled={cogsHave < getRoboRerollCost(run)}
                              onClick={() => {
                                setRecentActionNotice('Модули обновлены!');
                                onRerollRoboUpgrades();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] hover:bg-amber-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] border border-amber-500 text-xs font-display font-bold font-num text-[#1A130C] cursor-pointer disabled:cursor-not-allowed"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Реролл ({getRoboRerollCost(run)} шест.)
                            </button>
                          </div>

                          <div className="space-y-2">
                            {run.offeredUpgrades.map((upId) => {
                              const upDef = ROBO_UPGRADE_BY_ID[upId];
                              if (!upDef) return null;
                              const canBuy = cogsHave >= upDef.cogCost;
                              return (
                                <div
                                  key={upId}
                                  className="p-3 rounded-xl border bg-[#F8FAFC] flex items-center justify-between gap-2"
                                  style={{ borderColor: upDef.color }}
                                >
                                  <div className="min-w-0">
                                    <div className="font-display font-bold text-sm text-[#0F172A]">
                                      {upDef.name}
                                    </div>
                                    <div className="text-[13px] text-[#334155]">
                                      {upDef.description}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={!canBuy}
                                    onClick={() => {
                                      setRecentActionNotice(`Модуль «${upDef.name}» установлен!`);
                                      onBuyRoboUpgrade(upId);
                                    }}
                                    className={canBuy ? BUY_BTN_READY : BUY_BTN_DISABLED}
                                  >
                                    {upDef.cogCost} шест.
                                  </button>
                                </div>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Запущен Раунд ${run.round + 1}!`);
                              onSkipRoboUpgrade();
                            }}
                            className="w-full py-2 rounded-xl bg-sky-100 hover:bg-sky-200 border border-sky-400 text-[13px] font-display font-bold text-[#075985] cursor-pointer"
                          >
                            Пропустить покупку и перейти к Раунду {run.round + 1}
                          </button>
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setRecentActionNotice('Забег Робо-Челленджа завершён');
                            onAbandonRoboChallenge();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-400 text-xs font-display font-bold text-[#B91C1C] cursor-pointer"
                        >
                          Завершить забег
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Digital Bee Unlock & Drive Enhancements */}
                  <div className="p-3.5 sheet-card border-sky-400 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BeeAvatarIcon speciesId="digital" className="w-14 h-14 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-[#0C4A6E] flex items-center gap-1.5 flex-wrap">
                            <span>Цифровая пчела (Event)</span>
                            {digitalInHive && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#046C4E] text-xs border border-emerald-400">
                                В улье
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] text-[#334155]">
                            Способность «Взлом поля» + вечные бонусы от скормленных Драйвов (до {DIGITAL_BEE_MAX_DRIVES_PER_COLOR} каждого типа).
                          </div>
                        </div>
                      </div>
                    </div>

                    {!digitalInHive ? (
                      <div className="space-y-2 pt-1">
                        {!digitalAlreadyBought && (
                          <div className="flex flex-wrap gap-1.5 text-xs font-num font-bold">
                            <span className={`px-2 py-0.5 rounded-md border ${bestRound >= DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]' : 'bg-rose-50 border-rose-400 text-[#B91C1C]'}`}>
                              Рекорд Р{bestRound}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md border ${cogsHave >= DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]' : 'bg-rose-50 border-rose-400 text-[#B91C1C]'}`}>
                              {cogsHave}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost} шест.
                            </span>
                            <span className={`px-2 py-0.5 rounded-md border ${glitchedOwned >= DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost ? 'bg-emerald-50 border-emerald-400 text-[#046C4E]' : 'bg-rose-50 border-rose-400 text-[#B91C1C]'}`}>
                              Глючный драйв {glitchedOwned}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost}
                            </span>
                          </div>
                        )}
                        {!hasEmptySlot && !targetReplaceUid && (
                          <div className="text-[13px] font-semibold text-[#8A4200]">
                            Улей полон — купите слот или включите замену выбранной пчелы во вкладке «Рой».
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={!canUnlockDigital}
                          onClick={() => {
                            setRecentActionNotice('Цифровая пчела призвана в улей!');
                            onUnlockDigitalBee(targetReplaceUid);
                          }}
                          className={canUnlockDigital ? EQUIP_BTN : BUY_BTN_DISABLED}
                        >
                          {digitalAlreadyBought
                            ? targetReplaceUid
                              ? 'Заменить выбранную пчелу'
                              : 'Вернуть в улей бесплатно'
                            : 'Призвать Цифровую пчелу!'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                        <div className="text-[13px] font-num font-bold text-[#046C4E]">
                          Бонусы драйвов: +{Math.round(digitalBonuses.redPollenBonus * 100)}% красн. · +{Math.round(digitalBonuses.bluePollenBonus * 100)}% син. · +{Math.round(digitalBonuses.whitePollenBonus * 100)}% бел. · +{Math.round(digitalBonuses.pollenBonus * 100)}% всей пыльцы · +{Math.round(digitalBonuses.attackBonus * 100)}% атаки
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['red_drive', 'Красный', enh.redDrives, '#EF4444'],
                              ['blue_drive', 'Синий', enh.blueDrives, '#3B82F6'],
                              ['white_drive', 'Белый', enh.whiteDrives, '#64748B'],
                              ['glitched_drive', 'Глючный', enh.glitchedDrives, '#A855F7'],
                            ] as Array<[DriveItemId, string, number, string]>
                          ).map(([dId, lbl, cnt, col]) => {
                            const owned = getItemCount(save, dId);
                            const canFeed = owned >= 1 && cnt < DIGITAL_BEE_MAX_DRIVES_PER_COLOR;
                            return (
                              <button
                                key={dId}
                                type="button"
                                disabled={!canFeed}
                                onClick={() => {
                                  setRecentActionNotice(`Цифровая пчела усилена: +1 ${lbl} драйв!`);
                                  onEnhanceDigitalBee(dId);
                                }}
                                className={`p-2.5 rounded-xl border text-left text-[13px] font-num transition-colors ${
                                  canFeed
                                    ? 'bg-[#F8FAFC] hover:bg-[#EDF6FC] cursor-pointer'
                                    : 'bg-[#DDD0B8] text-[#524434] cursor-not-allowed'
                                }`}
                                style={{ borderColor: col }}
                              >
                                <div className="font-display font-bold text-[#0F172A] flex items-center justify-between">
                                  <span>+1 {lbl}</span>
                                  <span>{cnt}/{DIGITAL_BEE_MAX_DRIVES_PER_COLOR}</span>
                                </div>
                                <div className="text-xs text-[#334155]">
                                  В сумке: {owned} шт.
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Drives Cog Shop */}
                  <div className="space-y-2 pt-2 border-t border-[#BFA882]">
                    <h3 className="text-[13px] font-display font-bold uppercase tracking-wider text-[#0369A1]">
                      Магазин Драйвов (за шестерёнки)
                    </h3>
                    {ROBO_DRIVE_OFFERS.map((offer) => {
                      const def = UNIFIED_ITEM_DEFS[offer.itemId];
                      const owned = getItemCount(save, offer.itemId);
                      const unlocked = bestRound >= offer.minBestRound;
                      const canBuy = unlocked && cogsHave >= offer.cogCost;
                      return (
                        <div
                          key={offer.itemId}
                          className="flex items-center justify-between gap-3 p-3.5 sheet-card"
                          style={{ borderColor: def.color }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <HotbarItemSvgIcon itemId={offer.itemId} className="w-10 h-10 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                                <span>{def.name}</span>
                                <span className="text-[13px] font-num text-[#046C4E]">({owned} шт.)</span>
                              </div>
                              <div className="text-[13px] text-[#4A3E31] leading-snug">
                                {offer.description}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              setRecentActionNotice(`Куплен ${def.name}!`);
                              onBuyRoboDrive(offer.itemId);
                            }}
                            className={canBuy ? BUY_BTN_READY : BUY_BTN_DISABLED}
                          >
                            {!unlocked
                              ? `Р${offer.minBestRound}+`
                              : `${offer.cogCost} шест.`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}
          </div>
        )}

        {/* TAB 3: INVENTORY & 10-SLOT HOTBAR CONFIG */}
        {tab === 'inventory' && (() => {
          const slots = getHotbarSlots(save);
          const allItemIds = Object.keys(UNIFIED_ITEM_DEFS) as ItemId[];
          const visibleItems = allItemIds.filter((id) => {
            const def = UNIFIED_ITEM_DEFS[id];
            if (inventoryCategory === 'boost') {
              return def.category === 'boost' || def.category === 'consumable';
            }
            if (inventoryCategory === 'craft') {
              return def.category === 'material';
            }
            if (inventoryCategory === 'bee') {
              return def.category === 'treat';
            }
            if (inventoryCategory === 'egg_planter') {
              return def.category === 'egg' || def.category === 'planter' || id === 'robo_pass';
            }
            return true;
          });
          const assignableSet = new Set<string>(HOTBAR_ASSIGNABLE_ITEMS);
          const usableSet = new Set<string>(USABLE_BOOST_ITEMS);
          const stickerBonuses = getStickerStackBonuses(save);

          return (
            <div className="space-y-4">
              {/* 10-Slot Hotbar Configurator */}
              <div className="p-3.5 sheet-card space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-display font-bold text-[#1A130C] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#8A4200]" />
                    <span>Панель 1–0 (перетащите или выберите слот)</span>
                  </span>
                  <span className="font-bold font-num text-[#8A4200]">
                    Цель: [{targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {slots.map((slotItemId, idx) => {
                    const keyHint = idx === 9 ? '0' : String(idx + 1);
                    const def = slotItemId === 'sprinkler' ? undefined : UNIFIED_ITEM_DEFS[slotItemId];
                    const selected = targetHotbarSlot === idx;
                    const count =
                      slotItemId === 'sprinkler'
                        ? (save.sprinklerId ? 1 : 0)
                        : getItemCount(save, slotItemId);
                    return (
                      <button
                        key={`cfg-${idx}-${slotItemId}`}
                        type="button"
                        draggable
                        onDragStart={() => setDragHotbarIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragHotbarIdx !== null && dragHotbarIdx !== idx) {
                            onSwapHotbarSlots(dragHotbarIdx, idx);
                            setRecentActionNotice(
                              `Слоты [${dragHotbarIdx === 9 ? '0' : dragHotbarIdx + 1}] ↔ [${keyHint}] переставлены`,
                            );
                          }
                          setDragHotbarIdx(null);
                        }}
                        onClick={() => setTargetHotbarSlot(idx)}
                        title={
                          slotItemId === 'sprinkler'
                            ? 'Спринклер'
                            : (def?.name ?? slotItemId)
                        }
                        className={`relative h-14 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-[border-color,background-color] ${
                          selected
                            ? 'bg-[#FFF8DC] border-amber-500 ring-2 ring-amber-500'
                            : 'bg-[#FAF6ED] border-[#BFA882] hover:bg-[#EFE5D2]'
                        }`}
                      >
                        <span className="absolute top-0.5 left-1.5 text-xs font-num font-bold text-[#8A4200] leading-none">
                          {keyHint}
                        </span>
                        <HotbarItemSvgIcon
                          itemId={slotItemId}
                          sprinklerId={save.sprinklerId}
                          className="w-7 h-7"
                        />
                        <span className="absolute bottom-0.5 right-0.5 text-xs font-num font-bold px-1 rounded bg-[#1A130C] text-[#FDE047] leading-none">
                          {slotItemId === 'sprinkler' ? 'СПР' : count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 text-[13px] text-[#4A3E31]">
                  <span>Нажмите слот выше, затем «В [слот]» у нужного предмета.</span>
                  <button
                    type="button"
                    onClick={() => {
                      DEFAULT_HOTBAR_SLOTS.forEach((defId, i) => onAssignHotbarSlot(i, defId));
                      setRecentActionNotice('Панель сброшена на стандартную!');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-bold text-[#4A3E31] hover:bg-[#EFE5D2] cursor-pointer shrink-0"
                  >
                    Сброс
                  </button>
                </div>
              </div>

              {/* Category Filter */}
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#DFD1B8] border border-[#BFA882]">
                {(
                  [
                    ['all', 'Все'],
                    ['boost', 'Бусты'],
                    ['craft', 'Крафт'],
                    ['bee', 'Пчёлам'],
                    ['egg_planter', 'Прочее'],
                    ['stickers', `Стикеры (${stickerBonuses.stackedCount}/${STICKERS.length})`],
                  ] as Array<[InventoryFilter, string]>
                ).map(([cat, lbl]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setInventoryCategory(cat)}
                    className={`py-2 px-1.5 rounded-xl font-display font-bold text-xs cursor-pointer truncate ${
                      inventoryCategory === cat
                        ? 'bg-[#F7EFE0] text-[#1A130C] shadow-[0_1px_3px_rgba(26,19,12,0.16)] border border-[#BFA882]'
                        : 'text-[#4A3E31] hover:text-[#1A130C]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {inventoryCategory === 'stickers' ? (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#F2E7F7] to-[#E6D6F0] border border-purple-400 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px] font-display font-bold text-[#6B21A8]">
                      <span>Стопка наклеек (Sticker Stack)</span>
                      <span className="font-num">
                        {stickerBonuses.stackedCount} / {STICKERS.length} · +{(stickerBonuses.stackedCount * 0.7).toFixed(1)}% пыльцы
                      </span>
                    </div>
                    <div className="text-[13px] text-[#581C87] font-num">
                      Накоплено в сумке: {stickerBonuses.totalOwnedCount} шт. · Вложите каждый уникальный стикер в стопку ради награды и вечного баффа!
                    </div>
                  </div>

                  {STICKERS.map((sticker) => {
                    const owned = getStickerCount(save, sticker.id);
                    const stacked = isStickerStacked(save, sticker.id);
                    const canStack = !stacked && owned >= 1;
                    const rStyle = RARITY_STYLES[sticker.rarity];
                    return (
                      <div
                        key={sticker.id}
                        className={`flex items-center justify-between gap-2.5 p-3.5 rounded-2xl border ${
                          stacked
                            ? 'bg-[#E5F2DF] border-emerald-500/75'
                            : owned > 0
                              ? `${rStyle.bg} ${rStyle.border}`
                              : 'bg-[#EADCC4] border-[#BFA882] opacity-85'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <StickerSvgIcon stickerId={sticker.id} className="w-12 h-12 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{sticker.name}</span>
                              <span className={`text-xs font-bold ${rStyle.labelColor}`}>
                                {sticker.rarityLabel}
                              </span>
                              {owned > 0 && (
                                <span className="font-num text-[#046C4E]">×{owned}</span>
                              )}
                            </div>
                            <div className="text-[13px] font-semibold text-[#046C4E]">
                              Бонус: {sticker.stackBonusLabel} (+0.7% пыльцы)
                            </div>
                            <div className="text-xs text-[#4A3E31]">
                              Где найти: {sticker.sourceHint}
                            </div>
                          </div>
                        </div>

                        {stacked ? (
                          <span className={EQUIPPED_BADGE}>
                            <Check className="w-3.5 h-3.5" />
                            В стопке
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canStack}
                            onClick={() => {
                              setRecentActionNotice(
                                `Стикер «${sticker.name}» добавлен в стопку! (+${formatNum(sticker.stackRewardHoney)} мёда, +${sticker.stackRewardTickets}🎫)`,
                              );
                              onStackSticker(sticker.id);
                            }}
                            className={canStack ? EQUIP_BTN : BUY_BTN_DISABLED}
                            title={`Награда за вклейку: +${formatNum(sticker.stackRewardHoney)} мёда и +${sticker.stackRewardTickets}🎫`}
                          >
                            {canStack
                              ? `В стопку (+${sticker.stackRewardTickets}🎫)`
                              : 'Не найден'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Inventory Items List */
                <div className="sheet-card divide-y divide-[#D9C7A8]">
                  {visibleItems.map((itemId) => {
                    const def = UNIFIED_ITEM_DEFS[itemId];
                    const count = getItemCount(save, itemId);
                    const canUseDirect =
                      usableSet.has(itemId) &&
                      count > 0 &&
                      (itemId !== 'micro_converter' || save.pollen > 0);
                    const canAssign = assignableSet.has(itemId);
                    const assignedIdx = slots.indexOf(itemId as HotbarAssignableId);
                    return (
                      <div
                        key={`inv-item-${itemId}`}
                        draggable={canAssign}
                        onDragStart={
                          canAssign
                            ? (e) => {
                                e.dataTransfer.setData('text/plain', itemId);
                                onDraggingAssignableChange?.(itemId as HotbarAssignableId);
                              }
                            : undefined
                        }
                        onDragEnd={
                          canAssign ? () => onDraggingAssignableChange?.(null) : undefined
                        }
                        className={`flex items-center justify-between gap-2.5 p-3.5 ${
                          count > 0 ? '' : 'opacity-70'
                        } ${canAssign ? 'cursor-grab active:cursor-grabbing hover:bg-[#EADCC4]/45' : ''}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {canAssign && (
                            <GripVertical className="w-4 h-4 text-[#524434] shrink-0" />
                          )}
                          <div className="w-12 h-12 rounded-xl bg-[#EADCC4] border border-[#BFA882] flex items-center justify-center shrink-0">
                            {canAssign ? (
                              <HotbarItemSvgIcon
                                itemId={itemId as HotbarAssignableId}
                                sprinklerId={save.sprinklerId}
                                className="w-8 h-8"
                              />
                            ) : itemId === 'robo_pass' ? (
                              <HotbarItemSvgIcon
                                itemId={'robo_pass' as HotbarAssignableId}
                                sprinklerId={save.sprinklerId}
                                className="w-8 h-8"
                              />
                            ) : (
                              <span
                                className="w-5 h-5 rounded-full border border-black/15"
                                style={{ backgroundColor: def.color }}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                              <span>{def.name}</span>
                              <span className="font-num text-[#046C4E]">×{count}</span>
                              {assignedIdx >= 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-[#FAF6ED] border border-[#BFA882] text-xs font-num text-[#8A4200]">
                                  Слот [{assignedIdx === 9 ? '0' : assignedIdx + 1}]
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] text-[#4A3E31] leading-snug">
                              {def.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {canUseDirect && (
                            <button
                              type="button"
                              onClick={() => {
                                setRecentActionNotice(`Использовано: ${def.name}`);
                                onUseBoostItem(itemId);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#15803D] hover:brightness-110 border border-[#064E3B] text-white text-xs font-display font-bold cursor-pointer transition-[filter]"
                            >
                              Прим.
                            </button>
                          )}
                          {canAssign && (
                            <button
                              type="button"
                              onClick={() => {
                                onAssignHotbarSlot(targetHotbarSlot, itemId as HotbarAssignableId);
                                setRecentActionNotice(
                                  `${def.shortName} → слот [${targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]`,
                                );
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#FAF6ED] hover:bg-[#EFE5D2] border border-[#BFA882] text-xs font-display font-bold text-[#1A130C] cursor-pointer"
                            >
                              В [{targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 3: WORLD MAP */}
        {tab === 'map' && (
          <WorldMapPanel
            save={save}
            currentFieldId={currentFieldId}
            playerWorldPos={playerWorldPos}
            rogueHint={rogueHint}
            hud={hud}
            onTeleportToField={onTeleportToField}
            onTeleportToHive={onTeleportToHive}
            onPlantMagicBean={onPlantMagicBean}
            onStartHoneystorm={onStartHoneystorm}
            onStartStickBug={onStartStickBug}
            onStartMeteorShower={onStartMeteorShower}
            onStartGumdropRain={onStartGumdropRain}
            onOpenMemoryMatch={onOpenMemoryMatch}
            onClaimFreeAntPass={onClaimFreeAntPass}
            onBuyAntPass={onBuyAntPass}
            onStartAntChallenge={onStartAntChallenge}
          />
        )}

        {/* TAB 4: BADGES & MASTERY RANKS */}
        {tab === 'ranks' && (() => {
          const claimableBadges = getClaimableBadgesCount(save);
          const badgeViews = getBadgeViews(save);
          const badgeBonuses = getBadgeBonuses(save);
          const masterySummary = getMasteryRankSummary(save);
          const milestoneViews = getMetaMilestoneViews(save);
          const collection = getCollectionProgress(save);
          const playerStats = getPlayerStatSummary(save);

          return (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#DFD1B8] border border-[#BFA882]">
                <button
                  type="button"
                  onClick={() => setRanksSection('badges')}
                  className={`relative py-2 px-2 rounded-xl font-display font-bold text-[13px] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
                    ranksSection === 'badges'
                      ? 'bg-[#F7EFE0] text-[#1A130C] shadow-[0_1px_4px_rgba(26,19,12,0.16)] border border-[#BFA882]'
                      : 'text-[#4A3E31] hover:text-[#1A130C]'
                  }`}
                >
                  <Award className="w-4 h-4 text-[#8A4200] shrink-0" />
                  <span>Значки ({badgeBonuses.claimedTiersCount}/40)</span>
                  {claimableBadges > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#15803D] text-white text-xs font-num leading-none">
                      +{claimableBadges}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setRanksSection('mastery')}
                  className={`relative py-2 px-2 rounded-xl font-display font-bold text-[13px] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
                    ranksSection === 'mastery'
                      ? 'bg-[#F7EFE0] text-[#1A130C] shadow-[0_1px_4px_rgba(26,19,12,0.16)] border border-[#BFA882]'
                      : 'text-[#4A3E31] hover:text-[#1A130C]'
                  }`}
                >
                  <Trophy className="w-4 h-4 text-[#8A4200] shrink-0" />
                  <span>Мастерство</span>
                  {masterySummary.claimableMilestones > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#15803D] text-white text-xs font-num leading-none">
                      +{masterySummary.claimableMilestones}
                    </span>
                  )}
                </button>
              </div>

              {ranksSection === 'badges' ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#231C16] to-[#342920] text-white border border-amber-400/55 shadow-sm space-y-1">
                    <div className="flex items-center justify-between font-display font-bold text-[13px]">
                      <span className="text-amber-300">Значки пасеки (Кадет → Грандмастер)</span>
                      <span className="font-num text-emerald-300">
                        {badgeBonuses.claimedTiersCount} / {badgeViews.length * 5}
                      </span>
                    </div>
                    <div className="text-xs text-amber-100/90">
                      Собирайте ранги ради билетов и постоянных бонусов к сбору, меду и атаке!
                    </div>
                  </div>

                  {badgeViews.map((v) => {
                    const displayTier = v.nextClaimableTier ?? v.nextTargetTier!;
                    const pct = Math.min(
                      100,
                      Math.round((v.value / Math.max(1, displayTier.target)) * 100),
                    );
                    const allClaimed =
                      v.claimedTier === v.badge.tiers.length && !v.nextClaimableTier;
                    const rankPillBg =
                      v.claimedTier >= 5
                        ? 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white border-cyan-300'
                        : v.claimedTier === 4
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : v.claimedTier === 3
                            ? 'bg-amber-400 text-[#1A130C] border-amber-600'
                            : v.claimedTier === 2
                              ? 'bg-slate-200 text-slate-900 border-slate-400'
                              : v.claimedTier === 1
                                ? 'bg-amber-700 text-white border-amber-900'
                                : 'bg-[#EFE5D2] text-[#4A3E31] border-[#BFA882]';

                    return (
                      <div
                        key={v.badge.id}
                        className="p-3.5 rounded-2xl border-2 space-y-2.5 shadow-sm transition-colors"
                        style={{
                          background: v.nextClaimableTier
                            ? 'linear-gradient(180deg, #D1FAE5 0%, #F7EFE0 65%)'
                            : `linear-gradient(180deg, ${v.badge.color}28 0%, #F7EFE0 55%)`,
                          borderColor: v.nextClaimableTier ? '#046C4E' : v.badge.color,
                        }}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <BadgeMedalSvgIcon
                              color={v.badge.color}
                              tier={v.claimedTier}
                              className="w-12 h-12 shrink-0 drop-shadow-xs"
                            />
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-[15px] text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                                <span>{v.badge.name}</span>
                                <span
                                  className={`text-xs font-display font-bold px-2 py-0.5 rounded-md border ${rankPillBg}`}
                                >
                                  {v.activeTierDef ? v.activeTierDef.rankName : 'Без ранга'}
                                </span>
                              </div>
                              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5">
                                {v.badge.description}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0 pt-1">
                            {v.badge.tiers.map((t) => {
                              const claimed = t.tier <= v.claimedTier;
                              const reached = t.tier <= v.unlockedTier;
                              return (
                                <span
                                  key={t.tier}
                                  title={`${t.rankName} (${formatNum(t.target)}): ${t.bonusLabel}`}
                                  className={`text-base leading-none drop-shadow-2xs ${
                                    claimed
                                      ? 'text-amber-500'
                                      : reached
                                        ? 'text-[#046C4E]'
                                        : 'text-[#BFA882]'
                                  }`}
                                >
                                  ★
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[13px] font-num">
                            <span className="font-semibold text-[#4A3E31]">
                              {allClaimed
                                ? 'Максимальный ранг!'
                                : `${displayTier.rankName}: ${displayTier.bonusLabel}`}
                            </span>
                            <span className="font-extrabold text-[#1A130C]">
                              {formatNum(v.value)} / {formatNum(displayTier.target)}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-[#DFD1B8] rounded-full overflow-hidden border border-black/15">
                            <div
                              className="h-full bss-gloss transition-[width] duration-200 rounded-full"
                              style={{
                                width: `${allClaimed ? 100 : pct}%`,
                                backgroundColor: v.nextClaimableTier
                                  ? '#15803D'
                                  : v.badge.color,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[13px] font-num">
                          <div
                            className="font-bold px-2.5 py-0.5 rounded-md border border-black/10"
                            style={{
                              backgroundColor: v.activeTierDef ? `${v.badge.color}25` : '#EFE5D2',
                              color: v.activeTierDef ? '#1A130C' : '#4A3E31',
                            }}
                          >
                            {v.activeTierDef
                              ? `Бонус: ${v.activeTierDef.bonusLabel}`
                              : 'Нет активного бонуса'}
                          </div>
                          {v.nextClaimableTier && (
                            <button
                              type="button"
                              onClick={() => {
                                setRecentActionNotice(
                                  `${v.badge.name}: получен ранг «${v.nextClaimableTier?.rankName}»!`,
                                );
                                onClaimBadge(v.badge.id);
                              }}
                              className={EQUIP_BTN}
                            >
                              Забрать ({v.nextClaimableTier.rankName} · +{v.nextClaimableTier.rewardTickets}🎫)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Mastery Rank Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-b from-[#FAF6ED] to-[#F7EFE0] border border-amber-500 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-display font-bold text-[#8A4200] uppercase tracking-wider">
                          Ранг Пчеловода ({masterySummary.rank.rank}/10)
                        </div>
                        <div className="font-display font-extrabold text-lg text-[#1A130C]">
                          {masterySummary.rank.title}
                        </div>
                      </div>
                      <div className="px-2.5 py-1 rounded-lg bg-[#FFF8DC] border border-amber-500 text-[13px] font-num font-bold text-[#8A4200] shrink-0">
                        {masterySummary.points} MP
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[13px] font-num">
                        <span className="text-[#4A3E31]">
                          {masterySummary.nextRank
                            ? `До ранга ${masterySummary.nextRank.rank} («${masterySummary.nextRank.title}»)`
                            : 'Максимальный ранг мастерства достигнут!'}
                        </span>
                        <span className="font-bold text-[#1A130C]">
                          {masterySummary.nextRank
                            ? `${masterySummary.points} / ${masterySummary.nextRank.requiredPoints} MP`
                            : 'MAX'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#DFD1B8] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-emerald-600 transition-[width] duration-200 rounded-full"
                          style={{ width: `${Math.round(masterySummary.progressRatio * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-num">
                      <div className="px-2 py-1.5 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-bold text-[#046C4E]">
                        +{Math.round(masterySummary.bonuses.pollenBonus * 100)}% пыльца
                      </div>
                      <div className="px-2 py-1.5 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-bold text-[#0369A1]">
                        +{Math.round(masterySummary.bonuses.capacityBonus * 100)}% рюкзак
                      </div>
                      <div className="px-2 py-1.5 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-bold text-[#8A4200]">
                        +{Math.round(masterySummary.bonuses.convertBonus * 100)}% конверт.
                      </div>
                      <div className="px-2 py-1.5 rounded-lg bg-[#FAF6ED] border border-[#BFA882] font-bold text-[#B91C1C]">
                        +{Math.round(masterySummary.bonuses.attackBonus * 100)}% атака
                      </div>
                    </div>
                  </div>

                  {/* Collection Index Card */}
                  <div className="p-3.5 sheet-card space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-[15px] text-[#1A130C]">
                        Индекс коллекции
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-400 text-[13px] font-num font-bold text-[#046C4E]">
                        {collection.overallPercent}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Виды пчёл</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.uniqueBeesOwned}/{collection.totalBeesSpecies} (★{collection.uniqueGiftedOwned})
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Поля</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.unlockedFieldsCount}/{collection.totalFieldsCount}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Снаряжение</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.unlockedGearCount}/{collection.totalGearCount}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Амулеты</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.amuletsOwned}/{collection.totalAmulets}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Значки</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.claimedBadgeTiers}/{collection.totalBadgeTiers}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[#BFA882] flex items-center justify-between">
                        <span className="text-[#4A3E31]">Стикеры</span>
                        <span className="font-bold text-[#1A130C]">
                          {collection.stackedStickers}/{collection.totalStickers}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Swarm Stat Summary */}
                  <div className="p-3.5 sheet-card space-y-2">
                    <div className="font-display font-bold text-[15px] text-[#1A130C]">
                      Итоговые характеристики роя
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>Рюкзак</span>
                        <b className="text-[#1A130C]">{formatNum(playerStats.capacity)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>Конверт./с</span>
                        <b className="text-[#1A130C]">{formatNum(playerStats.convertRatePerSec)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>Коэф. сбора</span>
                        <b className="text-[#1A130C]">×{playerStats.gatherCoeff.toFixed(2)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>Атака роя</span>
                        <b className="text-[#B91C1C]">×{playerStats.attackMult.toFixed(2)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>HP / Защита</span>
                        <b className="text-[#046C4E]">
                          {playerStats.maxHp} · {Math.round(playerStats.defenseRatio * 100)}%
                        </b>
                      </div>
                      <div className="flex items-center justify-between text-[#4A3E31]">
                        <span>Крит</span>
                        <b className="text-[#8A4200]">
                          {Math.round(playerStats.critChance * 100)}% (×{playerStats.critMultiplier.toFixed(1)})
                        </b>
                      </div>
                      <div className="col-span-2 flex items-center justify-between pt-1.5 border-t border-[#D9C7A8] text-[13px] font-bold">
                        <span className="text-[#4A3E31]">Белая ×{playerStats.whiteMult.toFixed(2)}</span>
                        <span className="text-[#0369A1]">Синяя ×{playerStats.blueMult.toFixed(2)}</span>
                        <span className="text-[#B91C1C]">Красная ×{playerStats.redMult.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* 16 Meta Milestones */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-display font-bold text-[13px] uppercase tracking-wider text-[#4A3E31]">
                        Вехи мастерства ({masterySummary.claimedMilestones}/{masterySummary.totalMilestones})
                      </span>
                      <span className="text-[13px] font-num font-bold text-[#4A3E31]">
                        +{milestoneViews.filter((v) => v.claimed).reduce((s, v) => s + v.def.masteryPoints, 0)} MP
                      </span>
                    </div>

                    {milestoneViews.map((v) => {
                      const pct = Math.round(v.ratio * 100);
                      const rewardItemDef = v.def.rewardItem
                        ? UNIFIED_ITEM_DEFS[v.def.rewardItem.itemId]
                        : null;
                      return (
                        <div
                          key={v.def.id}
                          className="p-3.5 sheet-card space-y-2"
                          style={{
                            borderColor: v.claimed
                              ? '#BFA882'
                              : v.reached
                                ? '#046C4E'
                                : '#BFA882',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#1A130C]">
                                {v.def.title}
                              </div>
                              <div className="text-[13px] text-[#4A3E31]">
                                {v.def.description}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-[#FAF6ED] border border-[#BFA882] text-xs font-num font-bold text-[#8A4200] shrink-0">
                              +{v.def.masteryPoints} MP
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[13px] font-num">
                              <span className="text-[#4A3E31]">Прогресс</span>
                              <span className="font-bold text-[#1A130C]">
                                {formatNum(Math.min(v.value, v.def.target))} / {formatNum(v.def.target)}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-[#DFD1B8] rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-[width] duration-200 rounded-full ${
                                  v.reached ? 'bg-[#15803D]' : 'bg-amber-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[13px] font-num">
                            <div className="text-[#4A3E31]">
                              Награда:{' '}
                              {[
                                v.def.rewardTickets > 0 ? `+${v.def.rewardTickets}🎫` : null,
                                v.def.rewardHoney ? `+${formatNum(v.def.rewardHoney)} мёда` : null,
                                rewardItemDef && v.def.rewardItem
                                  ? `+${v.def.rewardItem.count} ${rewardItemDef.shortName}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>

                            {v.claimed ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6ED] border border-[#BFA882] text-[#4A3E31] font-display font-bold text-xs shrink-0">
                                <Check className="w-3.5 h-3.5" />
                                <span>Получено</span>
                              </span>
                            ) : v.reached ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setRecentActionNotice(`Веха «${v.def.title}» получена!`);
                                  onClaimMetaMilestone(v.def.id);
                                }}
                                className={EQUIP_BTN}
                              >
                                Забрать!
                              </button>
                            ) : (
                              <span className="text-[13px] font-bold text-[#8A4200] shrink-0">
                                {pct}%
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </aside>
  );
};
