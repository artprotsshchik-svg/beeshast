import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  Check,
  ShoppingBag,
  ScrollText,
  Lock,
  Plus,
  MessageCircle,
  Swords,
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
} from 'lucide-react';
import {
  AMULET_KINDS,
  AMULET_META,
  BACKPACKS,
  BEARS,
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
  EGG_BY_ID,
  EGGS,
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  GUARDS,
  HOTBAR_ASSIGNABLE_ITEMS,
  HOTBAR_ITEMS,
  MASKS,
  MAX_ACTIVE_PLANTERS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_BEEQUIP_STORAGE,
  MAX_HIVE_SLOTS,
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
  SWARM_SYNERGIES,
  TOOLS,
  TREAT_PACKS,
  UNIFIED_ITEM_DEFS,
  WAX_SHOP_OFFERS,
  getMoonAmuletHoneyCost,
} from '../game/catalog';
import {
  type BeequipSortBy,
  canCraftRecipe,
  canEquipBeequipOnBee,
  formatAmuletBonusesSummary,
  formatBeequipBonusSummary,
  formatNum,
  getActiveEquipmentSets,
  getActiveSynergies,
  getAmuletBonuses,
  getAntAmuletEligibleTier,
  getBackpackCapacity,
  getBadgeBonuses,
  getBadgeViews,
  getBearQuestView,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeequipScale,
  getBeeXpForNextLevel,
  getBlenderSpeedMultiplier,
  getBlenderSpeedupTicketCost,
  getClaimableBadgesCount,
  getCogAmuletEligibleTier,
  getCollectionProgress,
  getConvertRatePerSec,
  getDigitalDriveBonuses,
  getEggPrice,
  getEquippedBeequipForBee,
  getHiveSlotCost,
  getHotbarSlots,
  getItemCount,
  getKingBeetleAmuletEligibleTier,
  getMasteryRankSummary,
  getMetaMilestoneViews,
  getPlanterOwnedCount,
  getPlayerStatSummary,
  getRoboActiveRunBonuses,
  getRoboPassFreeCooldownRemainingSec,
  getRoboRerollCost,
  getStarAmuletEligibleTier,
  getStickBugAmuletEligibleTier,
  getStickerCount,
  getStickerStackBonuses,
  getTreatsNeededForNextLevel,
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
  BearId,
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
  BearAvatarIcon,
  BeeAvatarIcon,
  BeltSvgIcon,
  BootsSvgIcon,
  CogIcon,
  EggSvgIcon,
  GuardSvgIcon,
  HotbarItemSvgIcon,
  MaskSvgIcon,
  RoboBearAvatarIcon,
  ScienceBearAvatarIcon,
  SprinklerSvgIcon,
  StickerSvgIcon,
  TicketIcon,
  ToolSvgIcon,
  TreatSvgIcon,
} from './Icons';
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
  onClose: () => void;
  onSwitchTab: (tab: WorkshopTab) => void;
  onBuyAndHatchEgg: (eggId: EggId, replaceUid?: string) => void;
  onHatchInventoryEgg: (eggId: EggId, replaceUid?: string) => void;
  onBuyHiveSlot: () => void;
  onBuyTreats: (amount: number, cost: number) => void;
  onBuyStarTreat: () => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onTransformBeeWithJelly: (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
  ) => void;
  onFeedNeonberry: (beeUid: string) => void;
  onFeedBitterberry: (beeUid: string) => void;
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
  onPlantPlanter: (planterId: PlanterId) => void;
  onHarvestPlanter: (slot: number) => void;
  onStartBlenderCraft: (recipeId: BlenderRecipeId, count?: number) => void;
  onCollectBlenderCraft: () => void;
  onSpeedUpBlender: () => void;
  onUseBoostItem: (itemId: ItemId) => void;
  onAssignHotbarSlot: (slotIndex: number, itemId: HotbarAssignableId) => void;
  onSwapHotbarSlots: (indexA: number, indexB: number) => void;
  onPlantMagicBean: () => void;
  onStartHoneystorm: () => void;
  onStartStickBug: () => void;
  onStartMeteorShower: () => void;
  onStartGumdropRain: () => void;
  onToggleBeesmas: () => void;
  onClaimBeesmasGift: () => void;
  onOpenMemoryMatch: (tierId: MemoryMatchTierId) => void;
  onClaimFreeAntPass: () => void;
  onBuyAntPass: (payment: 'honey' | 'tickets') => void;
  onStartAntChallenge: () => void;
  onOpenBearDialog: (bearId: BearId) => void;
  onClaimBearQuest: (bearId: BearId) => void;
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
  onClaimMetaMilestone: (id: MetaMilestoneId) => void;
}

const RARITY_STYLES: Record<
  RarityTier,
  { border: string; bg: string; labelColor: string }
> = {
  common: {
    border: 'border-[#A8A29E]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#F5F5F4]',
    labelColor: 'text-[#57534E]',
  },
  rare: {
    border: 'border-[#38BDF8]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#EFF6FF]',
    labelColor: 'text-[#0284C7]',
  },
  epic: {
    border: 'border-[#F59E0B]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FEF3C7]',
    labelColor: 'text-[#B45309]',
  },
  legendary: {
    border: 'border-[#06B6D4]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#ECFEFF]',
    labelColor: 'text-[#0E7490]',
  },
  mythic: {
    border: 'border-[#C084FC]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FAF5FF]',
    labelColor: 'text-[#9333EA]',
  },
  event: {
    border: 'border-[#34D399]',
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]',
    labelColor: 'text-[#059669]',
  },
};

const BUY_BTN_READY =
  'px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#3B2313] border-[2.5px] border-[#92400E] shadow-[0_3px_0_#B45309] active:translate-y-0.5 font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer';
const BUY_BTN_DISABLED =
  'px-4 py-2.5 rounded-2xl bg-[#E7DEC8] text-[#786552] border-[2.5px] border-[#C4B59B] font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-not-allowed';
const EQUIP_BTN =
  'px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[2.5px] border-[#14532D] shadow-[0_3px_0_#166534] active:translate-y-0.5 font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer';
const EQUIPPED_BADGE =
  'px-3.5 py-2 rounded-2xl bg-[#ECFDF5] text-[#047857] border-2 border-[#10B981] text-xs font-display font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1';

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
  onClose,
  onSwitchTab,
  onBuyAndHatchEgg,
  onHatchInventoryEgg,
  onBuyHiveSlot,
  onBuyTreats,
  onBuyStarTreat,
  onFeedBee,
  onGiveStarTreat,
  onTransformBeeWithJelly,
  onFeedNeonberry,
  onFeedBitterberry,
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
  onStartBlenderCraft,
  onCollectBlenderCraft,
  onSpeedUpBlender,
  onUseBoostItem,
  onAssignHotbarSlot,
  onSwapHotbarSlots,
  onPlantMagicBean,
  onStartHoneystorm,
  onStartStickBug,
  onStartMeteorShower,
  onStartGumdropRain,
  onToggleBeesmas,
  onClaimBeesmasGift,
  onOpenMemoryMatch,
  onClaimFreeAntPass,
  onBuyAntPass,
  onStartAntChallenge,
  onOpenBearDialog,
  onClaimBearQuest,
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
  const [questsSection, setQuestsSection] = useState<'bears' | 'badges' | 'mastery'>('bears');
  const [inventoryCategory, setInventoryCategory] = useState<InventoryFilter>('all');
  const [targetHotbarSlot, setTargetHotbarSlot] = useState<number>(0);
  const [dragHotbarIdx, setDragHotbarIdx] = useState<number | null>(null);
  const [beequipSort, setBeequipSort] = useState<BeequipSortBy>('equipped');
  const [selectedBeeUid, setSelectedBeeUid] = useState<string | null>(
    save.bees[0]?.uid ?? null,
  );
  const [replaceSelectedSlot, setReplaceSelectedSlot] = useState(false);

  useEffect(() => {
    if (openRoboSectionTrigger && openRoboSectionTrigger > 0) {
      setShopSection('robo');
    }
  }, [openRoboSectionTrigger]);

  useEffect(() => {
    if (!selectedBeeUid || !save.bees.some((b) => b.uid === selectedBeeUid)) {
      setSelectedBeeUid(save.bees[0]?.uid ?? null);
    }
  }, [save.bees, selectedBeeUid]);

  const titles: Record<WorkshopTab, string> = {
    swarm: 'Улей (5×10) и Яйца',
    shop: 'Магазин пасеки',
    inventory: 'Инвентарь и Хотбар',
    map: 'Карта полей',
    quests: 'Медведи и Квесты',
  };

  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));
  const convertRate = getConvertRatePerSec(save);
  const capacity = getBackpackCapacity(save);
  const statSummary = getPlayerStatSummary(save);
  const gearUnlockedCount =
    save.unlockedMasks.length +
    save.unlockedBoots.length +
    save.unlockedBelts.length +
    (save.unlockedGuards?.length ?? 0);
  const gearTotalCount = MASKS.length + BOOTS.length + BELTS.length + GUARDS.length;
  const nextSlotCost = getHiveSlotCost(save.hiveSlots);
  const hasEmptySlot = save.bees.length < save.hiveSlots;
  const canExpandHive = save.hiveSlots < MAX_HIVE_SLOTS && save.honey >= nextSlotCost;

  const selectedBee =
    save.bees.find((b) => b.uid === selectedBeeUid) ?? save.bees[0] ?? null;
  const selectedSpecies = selectedBee ? BEE_SPECIES[selectedBee.speciesId] : null;
  const selectedRarity = selectedSpecies ? RARITY_STYLES[selectedSpecies.rarity] : null;
  const selectedXp = selectedBee?.xp ?? 0;
  const selectedXpNeed = selectedBee ? getBeeXpForNextLevel(selectedBee.level) : 0;
  const selectedTreatsToNext = selectedBee ? getTreatsNeededForNextLevel(selectedBee) : 0;

  const targetReplaceUid =
    !hasEmptySlot && replaceSelectedSlot ? selectedBee?.uid : undefined;

  const inventoryEggs = EGGS.filter(
    (e) => (save.eggInventory?.[e.id] ?? 0) > 0,
  ).map((e) => ({
    egg: e,
    count: save.eggInventory?.[e.id] ?? 0,
  }));

  return (
    <aside
      aria-label={titles[tab]}
      className="fixed top-16 md:top-20 bottom-24 right-3 md:right-20 z-20 w-[calc(100%-24px)] max-w-[500px] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb border-[3px] border-[#92400E] rounded-3xl shadow-[0_8px_0_rgba(146,64,14,0.42),0_22px_50px_rgba(45,27,14,0.38)] flex flex-col overflow-hidden pointer-events-auto text-[#3B2313]"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-[3px] border-[#D97706] bg-gradient-to-b from-[#FDE68A] to-[#FCD34D]">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-display font-extrabold text-lg md:text-xl text-white text-stroke-dark truncate">
            {titles[tab]}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-white border-2 border-[#92400E] text-xs font-extrabold font-num text-[#92400E] shrink-0">
            {formatNum(save.honey)} мёда · {save.tickets} 🎫
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="w-9 h-9 flex items-center justify-center rounded-2xl bg-white border-2 border-[#92400E] text-[#3B2313] hover:bg-amber-50 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 5 Sub-Tabs */}
      <div className="grid grid-cols-5 gap-1.5 px-3 pt-2.5 pb-2.5 border-b-2 border-[#D97706]/40 bg-[#FFF8E1]">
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
              className={`relative h-10 flex items-center justify-center gap-1.5 px-2 rounded-2xl transition-transform active:translate-y-0.5 cursor-pointer border-[2.5px] ${
                active
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#78350F] shadow-[0_2px_0_#78350F]'
                  : 'bg-white text-[#5C3A21] border-[#D97706]/70 hover:bg-[#FFFBEB]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-xs font-display font-extrabold truncate hidden sm:inline">
                {shortLabel}
              </span>
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white border-2 border-[#2D1B0E] font-num font-extrabold text-[10px] flex items-center justify-center leading-none">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {recentActionNotice && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-xs font-extrabold text-[#065F46] font-num shadow-2xs">
            {recentActionNotice}
          </div>
        )}

        {/* TAB 1: SWARM & 5x10 HIVE */}
        {tab === 'swarm' && (
          <>
            <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] grid grid-cols-3 gap-2 text-xs font-num shadow-2xs">
              <div className="font-bold text-[#78350F]">
                Слоты:{' '}
                <span className="font-extrabold text-[#3B2313]">
                  {save.bees.length}/{save.hiveSlots}
                </span>
              </div>
              <div className="font-bold text-[#78350F]">
                Угощения:{' '}
                <span className="font-extrabold text-[#047857]">{formatNum(save.treats)}</span>
              </div>
              <div className="font-bold text-[#78350F]">
                Конв.: <span className="font-extrabold text-[#0284C7]">{formatNum(convertRate)}/с</span>
              </div>
            </div>

            {/* 5x10 Honeycomb Hive Grid */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
                  Улей (5×10 · {MAX_HIVE_SLOTS} сот)
                </h3>
                {save.hiveSlots < MAX_HIVE_SLOTS ? (
                  <button
                    type="button"
                    disabled={!canExpandHive}
                    onClick={() => {
                      setRecentActionNotice(
                        `Открыт слот улья #${save.hiveSlots + 1}!`,
                      );
                      onBuyHiveSlot();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-display font-extrabold font-num inline-flex items-center gap-1 cursor-pointer border-2 ${
                      canExpandHive
                        ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] shadow-[0_2px_0_#166534]'
                        : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Слот: {formatNum(nextSlotCost)}</span>
                  </button>
                ) : (
                  <span className="text-xs font-extrabold text-[#047857]">Макс. 50/50</span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2 p-3 rounded-2xl bg-[#FDE68A]/55 border-[2.5px] border-[#D97706]">
                {Array.from({ length: MAX_HIVE_SLOTS }, (_, idx) => {
                  const unlocked = idx < save.hiveSlots;
                  const bee = save.bees[idx];
                  const sp = bee ? BEE_SPECIES[bee.speciesId] : null;
                  const isSelected = bee && bee.uid === selectedBee?.uid;

                  if (!unlocked) {
                    return (
                      <div
                        key={`slot-${idx}`}
                        className="h-12 rounded-xl bg-[#EADBC0]/75 border-2 border-[#C4B59B] flex items-center justify-center text-[#92400E]/45"
                        title={`Слот #${idx + 1} (закрыт)`}
                      >
                        <Lock className="w-4 h-4" />
                      </div>
                    );
                  }

                  if (!bee || !sp) {
                    return (
                      <button
                        key={`slot-${idx}`}
                        type="button"
                        onClick={() => setReplaceSelectedSlot(false)}
                        className="h-12 rounded-xl bg-white border-2 border-dashed border-[#D97706] flex flex-col items-center justify-center text-sm font-extrabold text-[#B45309] hover:bg-[#FFFBEB] cursor-pointer"
                        title={`Пустой слот #${idx + 1} — выведите яйцо ниже`}
                      >
                        +
                      </button>
                    );
                  }

                  return (
                    <button
                      key={bee.uid}
                      type="button"
                      onClick={() => setSelectedBeeUid(bee.uid)}
                      className={`relative h-12 rounded-xl border-[2.5px] flex flex-col items-center justify-center transition-transform cursor-pointer bg-white shadow-2xs ${
                        isSelected
                          ? 'ring-2 ring-[#2D1B0E] scale-[1.05]'
                          : 'hover:brightness-98'
                      }`}
                      style={{
                        borderColor: bee.gifted ? '#CA8A04' : sp.accentColor,
                        backgroundColor: bee.gifted ? '#FEF9C3' : '#FFFFFF',
                      }}
                      title={`#${idx + 1} ${sp.name} · Ур. ${bee.level}${bee.gifted ? ' ★ Одарённая' : ''}`}
                    >
                      <span
                        className="w-5 h-3.5 rounded-sm border border-[#2D1B0E]"
                        style={{ backgroundColor: sp.bodyColor }}
                      />
                      <span className="text-[11px] font-num font-extrabold text-[#3B2313] leading-none mt-0.5">
                        Ур.{bee.level}
                      </span>
                      {bee.gifted && (
                        <span className="absolute -top-1 -right-1 text-xs text-amber-500 drop-shadow">
                          ★
                        </span>
                      )}
                      {bee.mutation && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#2D1B0E]"
                          style={{
                            backgroundColor:
                              getBeeMutationSummary(bee)?.color ?? '#A855F7',
                          }}
                          title={getBeeMutationSummary(bee)?.label}
                        />
                      )}
                      {bee.radioactive && (
                        <span
                          className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-[#0E7490]"
                          title="Радиоактивна"
                        />
                      )}
                      {(() => {
                        const cellBq = getEquippedBeequipForBee(save, bee.uid);
                        const cellBqDef = cellBq
                          ? BEEQUIP_BY_ID[cellBq.beequipId as BeequipId]
                          : null;
                        if (!cellBqDef) return null;
                        return (
                          <span
                            className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full border border-[#2D1B0E]"
                            style={{ backgroundColor: cellBqDef.color }}
                            title={`${cellBqDef.name} (Ур. ${cellBq?.level ?? 1})`}
                          />
                        );
                      })()}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Selected Bee Inspector & Treats Leveling 1-25 */}
            {selectedBee && selectedSpecies && selectedRarity && (
              <section
                className={`p-4 rounded-2xl border-[3px] space-y-3 shadow-sm ${selectedRarity.border} ${selectedRarity.bg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BeeAvatarIcon
                      speciesId={selectedBee.speciesId}
                      gifted={selectedBee.gifted}
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className={`text-xs font-extrabold ${selectedRarity.labelColor}`}>
                        {selectedSpecies.rarityLabel} · {selectedSpecies.colorLabel}
                        {selectedBee.gifted ? ' · ★ Gifted' : ''}
                      </div>
                      <div className="font-display font-extrabold text-lg text-[#3B2313] truncate">
                        {selectedSpecies.name}
                      </div>
                      <div className="text-xs font-bold text-[#5C3A21] font-num">
                        Ур. <span className="font-extrabold text-[#B45309]">{selectedBee.level}/{MAX_BEE_LEVEL}</span> ·
                        Сбор {Math.round(selectedSpecies.gatherAmount * getBeePowerMultiplier(selectedBee))}
                        {selectedSpecies.color !== 'neutral' && (
                          <span className="text-[#047857]"> (+50% свой цвет)</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-xs font-semibold text-[#5C3A21] leading-snug">
                  <span className="font-extrabold text-[#92400E]">Жетоны:</span>{' '}
                  {selectedSpecies.abilityDesc}
                </div>

                {/* Level XP Progress 1..25 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-num">
                    <span className="font-bold text-[#78350F]">
                      Опыт ({selectedBee.level} → {Math.min(MAX_BEE_LEVEL, selectedBee.level + 1)})
                    </span>
                    <span className="font-extrabold text-[#3B2313]">
                      {selectedBee.level >= MAX_BEE_LEVEL
                        ? 'Макс. уровень 25!'
                        : `${selectedXp} / ${selectedXpNeed}`}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/35">
                    <div
                      className="h-full bg-emerald-500 transition-[width] duration-150"
                      style={{
                        width:
                          selectedBee.level >= MAX_BEE_LEVEL
                            ? '100%'
                            : `${Math.min(100, Math.round((selectedXp / Math.max(1, selectedXpNeed)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Treat Feeding Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
                    onClick={() => onFeedBee(selectedBee.uid, 1)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 угощ.
                  </button>
                  <button
                    type="button"
                    disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
                    onClick={() => onFeedBee(selectedBee.uid, 10)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
                  >
                    +10
                  </button>
                  {selectedBee.level < MAX_BEE_LEVEL && (
                    <button
                      type="button"
                      disabled={save.treats < selectedTreatsToNext}
                      onClick={() => {
                        setRecentActionNotice(
                          `${selectedSpecies.name}: повышена до Ур. ${selectedBee.level + 1}!`,
                        );
                        onFeedBee(selectedBee.uid, selectedTreatsToNext);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 disabled:opacity-40 text-white text-stroke-sm border-2 border-[#14532D] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                    >
                      Ур.+1 ({selectedTreatsToNext})
                    </button>
                  )}
                  {!selectedBee.gifted && (save.starTreats ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRecentActionNotice(
                          `★ ${selectedSpecies.name} стала Одарённой (Gifted)!`,
                        );
                        onGiveStarTreat(selectedBee.uid);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] hover:brightness-105 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer"
                    >
                      ★ Звёздное ({save.starTreats})
                    </button>
                  )}
                </div>

                {/* Mutation Status + Jellies & Berries */}
                {(() => {
                  const mut = getBeeMutationSummary(selectedBee);
                  const royalCount = getItemCount(save, 'royal_jelly');
                  const starJellyCount = getItemCount(save, 'star_jelly');
                  const neonCount = getItemCount(save, 'neonberry');
                  const bitterCount = getItemCount(save, 'bitterberry');
                  return (
                    <div className="pt-2 border-t-2 border-[#D97706]/25 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        {mut ? (
                          <span
                            className="px-2 py-0.5 rounded-full border border-[#2D1B0E]/40 text-[#1E293B]"
                            style={{ backgroundColor: mut.color }}
                          >
                            Мутация: {mut.label}
                          </span>
                        ) : (
                          <span className="text-[#78350F]">Мутации нет</span>
                        )}
                        {selectedBee.radioactive && (
                          <span className="px-2 py-0.5 rounded-full bg-cyan-100 border border-cyan-500 text-cyan-900">
                            ☢ Радиоактивна (×3 шанс мутации)
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={royalCount <= 0}
                          onClick={() => {
                            setRecentActionNotice('Применено Королевское желе!');
                            onTransformBeeWithJelly(selectedBee.uid, 'royal_jelly');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#E9D5FF] to-[#C084FC] hover:brightness-105 disabled:opacity-40 text-[#3B0764] border-2 border-[#6B21A8] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                        >
                          Корол. желе ({royalCount})
                        </button>
                        <button
                          type="button"
                          disabled={starJellyCount <= 0}
                          onClick={() => {
                            setRecentActionNotice('Применено Звёздное желе!');
                            onTransformBeeWithJelly(selectedBee.uid, 'star_jelly');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#F5D0FE] to-[#E879F9] hover:brightness-105 disabled:opacity-40 text-[#4A044E] border-2 border-[#86198F] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                        >
                          Звёзд. желе ({starJellyCount})
                        </button>
                        <button
                          type="button"
                          disabled={neonCount <= 0 || Boolean(selectedBee.radioactive)}
                          onClick={() => {
                            setRecentActionNotice(
                              `${selectedSpecies.name} заряжена Неоновой ягодой!`,
                            );
                            onFeedNeonberry(selectedBee.uid);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#CFFAFE] to-[#22D3EE] hover:brightness-105 disabled:opacity-40 text-[#083344] border-2 border-[#0E7490] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                        >
                          Неоновая ({neonCount})
                        </button>
                        <button
                          type="button"
                          disabled={bitterCount <= 0}
                          onClick={() => {
                            setRecentActionNotice(
                              `${selectedSpecies.name}: скормлена Горькая ягода!`,
                            );
                            onFeedBitterberry(selectedBee.uid);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#DDD6FE] to-[#8B5CF6] hover:brightness-105 disabled:opacity-40 text-white text-stroke-sm border-2 border-[#4C1D95] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                        >
                          Горькая ({bitterCount})
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Equipped Beequip & Quick Equip/Wax */}
                {(() => {
                  const equippedBq = getEquippedBeequipForBee(save, selectedBee.uid);
                  const equippedDef = equippedBq
                    ? BEEQUIP_BY_ID[equippedBq.beequipId as BeequipId]
                    : null;
                  const freeBeequips = (save.beequips ?? []).filter(
                    (bq) => !bq.equippedBeeUid,
                  );
                  return (
                    <div className="pt-2 border-t-2 border-[#D97706]/25 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-extrabold text-[#3B2313] flex items-center gap-1.5">
                          <Gem className="w-3.5 h-3.5 text-[#D97706]" />
                          <span>Биквип пчелы</span>
                        </span>
                        {equippedBq && equippedDef && (
                          <button
                            type="button"
                            onClick={() => {
                              setRecentActionNotice(`Снят биквип: ${equippedDef.name}`);
                              onUnequipBeequip(equippedBq.uid);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-white border border-[#92400E]/50 text-[11px] font-extrabold text-[#92400E] hover:bg-amber-50 cursor-pointer"
                          >
                            Снять
                          </button>
                        )}
                      </div>

                      {equippedBq && equippedDef ? (
                        <div className="p-2.5 rounded-xl bg-white border-2 space-y-1.5" style={{ borderColor: equippedDef.color }}>
                          <div className="flex items-center justify-between gap-2 text-xs font-display font-extrabold text-[#3B2313]">
                            <span>{equippedDef.name}</span>
                            <span className="font-num text-[#B45309]">
                              Воск Ур. {equippedBq.level}/{MAX_BEEQUIP_LEVEL}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-[#047857] font-num">
                            {formatBeequipBonusSummary(equippedDef, equippedBq.level)}
                          </div>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {WAX_SHOP_OFFERS.map((offer) => {
                              const wDef = UNIFIED_ITEM_DEFS[offer.itemId];
                              const count = getItemCount(save, offer.itemId);
                              const canUse =
                                count > 0 &&
                                (offer.itemId === 'turpentine'
                                  ? equippedBq.level > 1
                                  : offer.itemId === 'swirled_wax'
                                    ? true
                                    : equippedBq.level < MAX_BEEQUIP_LEVEL);
                              return (
                                <button
                                  key={offer.itemId}
                                  type="button"
                                  disabled={!canUse}
                                  onClick={() => onApplyWax(equippedBq.uid, offer.itemId)}
                                  title={`${wDef.name}: ${offer.effectLabel}`}
                                  className="px-2 py-1 rounded-lg bg-[#FFF8E1] hover:bg-amber-100 disabled:opacity-40 border border-[#D97706] text-[10px] font-display font-extrabold font-num text-[#3B2313] cursor-pointer disabled:cursor-not-allowed"
                                >
                                  {wDef.shortName} ({count})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : freeBeequips.length === 0 ? (
                        <div className="text-[11px] font-semibold text-[#78350F]">
                          Нет свободных биквипов. Купите их во вкладке «Магазин → Биквипы».
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {freeBeequips.map((bq) => {
                            const bqDef = BEEQUIP_BY_ID[bq.beequipId as BeequipId];
                            if (!bqDef) return null;
                            const compat = canEquipBeequipOnBee(bq.beequipId, selectedBee);
                            return (
                              <button
                                key={bq.uid}
                                type="button"
                                disabled={!compat.ok}
                                onClick={() => {
                                  setRecentActionNotice(
                                    `${bqDef.name} (Ур.${bq.level}) надет на ${selectedSpecies.name}!`,
                                  );
                                  onEquipBeequip(bq.uid, selectedBee.uid);
                                }}
                                title={
                                  compat.ok
                                    ? formatBeequipBonusSummary(bqDef, bq.level)
                                    : compat.reason === 'need_level'
                                      ? `Нужен Ур. пчелы ${bqDef.minBeeLevel}+`
                                      : 'Нужен другой цвет пчелы'
                                }
                                className={`px-2.5 py-1 rounded-xl border-2 text-[11px] font-display font-extrabold font-num cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                  compat.ok
                                    ? 'bg-white hover:bg-[#ECFDF5] text-[#3B2313]'
                                    : 'bg-[#F5F5F4] text-[#78716C]'
                                }`}
                                style={{ borderColor: bqDef.color }}
                              >
                                + {bqDef.name} Ур.{bq.level}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {!hasEmptySlot && (
                  <label className="flex items-center gap-2 text-xs font-bold text-[#78350F] pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={replaceSelectedSlot}
                      onChange={(e) => setReplaceSelectedSlot(e.target.checked)}
                      className="accent-amber-600 w-4 h-4"
                    />
                    <span>Заменить эту пчелу при выведении нового яйца</span>
                  </label>
                )}
              </section>
            )}

            {/* Free Egg Inventory (from quests) */}
            {inventoryEggs.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-sm font-display font-extrabold text-[#047857]">
                  Яйца в инвентаре (бесплатно!)
                </h3>
                <div className="space-y-2.5">
                  {inventoryEggs.map(({ egg, count }) => {
                    const canHatchInv = hasEmptySlot || Boolean(targetReplaceUid);
                    return (
                      <div
                        key={`inv-${egg.id}`}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5] shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <EggSvgIcon eggId={egg.id} className="w-12 h-12 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5">
                              <span>{egg.name}</span>
                              <span className="text-[#047857] font-num">×{count}</span>
                            </div>
                            <div className="text-xs font-semibold text-[#065F46]">
                              Бесплатное выведение в улье
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canHatchInv}
                          onClick={() => onHatchInventoryEgg(egg.id, targetReplaceUid)}
                          className={canHatchInv ? EQUIP_BTN : BUY_BTN_DISABLED}
                        >
                          {!canHatchInv
                            ? 'Нет слота'
                            : targetReplaceUid
                              ? 'Заменить'
                              : 'Вывести!'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 5 Egg Tiers with RNG Odds */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
                Яйца пасеки
              </h3>
              <div className="space-y-2.5">
                {EGGS.map((egg) => {
                  const cost = getEggPrice(save, egg.id);
                  const canAfford = save.honey >= cost;
                  const canHatchNow = canAfford && (hasEmptySlot || Boolean(targetReplaceUid));
                  const w = egg.rarityWeights;
                  const oddsText = [
                    w.common > 0 ? `Обыч ${w.common}%` : null,
                    w.rare > 0 ? `Ред ${w.rare}%` : null,
                    w.epic > 0 ? `Эпич ${w.epic}%` : null,
                    w.legendary > 0 ? `Лег ${w.legendary}%` : null,
                    w.mythic > 0 ? `Миф ${w.mythic}%` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={egg.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] bg-white shadow-[0_3px_0_rgba(45,27,14,0.12)]"
                      style={{ borderColor: egg.accentColor }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <EggSvgIcon eggId={egg.id} className="w-13 h-13 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                            {egg.name}
                          </div>
                          <div className="text-xs font-bold text-[#B45309] leading-snug">
                            {oddsText}
                          </div>
                          <div className="text-xs font-medium text-[#78350F] leading-snug">
                            {egg.description}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canHatchNow}
                        onClick={() => onBuyAndHatchEgg(egg.id, targetReplaceUid)}
                        className={canHatchNow ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        title={
                          !hasEmptySlot && !targetReplaceUid
                            ? 'Нет свободных слотов — купите слот улья или включите замену выбранной пчелы'
                            : egg.name
                        }
                      >
                        {!hasEmptySlot && !targetReplaceUid
                          ? 'Нет слота'
                          : targetReplaceUid
                            ? `Замена · ${formatNum(cost)}`
                            : `${formatNum(cost)} мёда`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Synergies */}
            <section className="space-y-2 pt-2 border-t-2 border-[#D97706]/30">
              <h3 className="text-sm font-display font-extrabold text-[#3B2313] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Синергии роя ({activeSynergies.length}/{SWARM_SYNERGIES.length})</span>
              </h3>
              <div className="space-y-2">
                {SWARM_SYNERGIES.map((syn) => {
                  const isActive = activeSynIds.has(syn.id);
                  const pairText = `${BEE_SPECIES[syn.speciesPair[0]].name} + ${BEE_SPECIES[syn.speciesPair[1]].name}`;
                  return (
                    <div
                      key={syn.id}
                      className={`p-3 rounded-2xl border-2 text-xs ${
                        isActive
                          ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                          : 'bg-white border-[#D6D3D1] text-[#57534E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-extrabold">
                        <span>{syn.name}</span>
                        <span className="font-bold">
                          {isActive ? 'Активно' : pairText}
                        </span>
                      </div>
                      <div className="mt-0.5 leading-snug font-medium">
                        {syn.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Swarm & Gear Stat Summary */}
            <section className="space-y-2 pt-2 border-t-2 border-[#D97706]/30">
              <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
                Характеристики роя
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs font-num">
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Вместимость</span>
                  <span className="font-extrabold text-[#3B2313]">{formatNum(statSummary.capacity)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Конвертация</span>
                  <span className="font-extrabold text-[#0284C7]">{formatNum(statSummary.convertRatePerSec)}/с</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Сбор</span>
                  <span className="font-extrabold text-[#047857]">×{statSummary.gatherCoeff.toFixed(2)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Скорость</span>
                  <span className="font-extrabold text-[#B45309]">×{statSummary.speedMult.toFixed(2)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Урон роя</span>
                  <span className="font-extrabold text-[#BE123C]">×{statSummary.attackMult.toFixed(2)}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Защита</span>
                  <span className="font-extrabold text-[#047857]">
                    {Math.round(statSummary.defenseRatio * 100)}% · {statSummary.maxHp}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Цвета</span>
                  <span className="font-extrabold">
                    <span className="text-[#475569]">×{statSummary.whiteMult.toFixed(1)}</span>{' '}
                    <span className="text-[#0284C7]">×{statSummary.blueMult.toFixed(1)}</span>{' '}
                    <span className="text-[#E11D48]">×{statSummary.redMult.toFixed(1)}</span>
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#78350F]">Крит</span>
                  <span className="font-extrabold text-[#B45309]">
                    {Math.round(statSummary.critChance * 100)}% · ×{statSummary.critMultiplier.toFixed(1)}
                  </span>
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB 2: SHOP */}
        {tab === 'shop' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1 p-1.5 rounded-2xl bg-[#FFF8E1] border-2 border-[#D97706]">
              <button
                type="button"
                onClick={() => setShopSection('tools')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'tools'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Инстр. ({save.unlockedTools.length}/{TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('backpacks')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'backpacks'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Рюкзак ({save.unlockedBackpacks.length}/{BACKPACKS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('sprinklers')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'sprinklers'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Спринкл. ({save.unlockedSprinklers.length}/{SPRINKLERS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('gear')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'gear'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Броня ({gearUnlockedCount}/{gearTotalCount})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('planters')}
                className={`relative py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'planters'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Плантат. ({(save.planters ?? []).length}/{MAX_ACTIVE_PLANTERS})
                {(save.planters ?? []).some((p) => isPlanterReady(p)) && (
                  <span className="ml-1 inline-block w-2 h-2 rounded-full bg-emerald-500 align-middle" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShopSection('blender')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'blender'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Блендер
              </button>
              <button
                type="button"
                onClick={() => setShopSection('items')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'items'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Угощ. и Бил.
              </button>
              <button
                type="button"
                onClick={() => setShopSection('beequips')}
                className={`py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'beequips'
                    ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                    : 'text-[#78350F] hover:bg-white'
                }`}
              >
                Биквипы ({(save.beequips ?? []).length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('robo')}
                className={`relative py-2 px-1 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors truncate ${
                  shopSection === 'robo'
                    ? 'bg-cyan-400 text-[#082F49] shadow-2xs'
                    : 'text-[#0369A1] hover:bg-white'
                }`}
              >
                Робо-арена
                {save.roboChallenge?.activeRun?.phase === 'upgrade_choice' && (
                  <span className="ml-1 inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping align-middle" />
                )}
              </button>
            </div>

            {shopSection === 'tools' && (
              <section className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
                  <ShoppingBag className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>Инструмент собирает пыльцу перед героем.</span>
                </div>
                {TOOLS.map((tool) => {
                  const unlocked = save.unlockedTools.includes(tool.id);
                  const equipped = save.toolId === tool.id;
                  const canAfford = save.honey >= tool.cost;
                  return (
                    <div
                      key={tool.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-[0_3px_0_rgba(45,27,14,0.12)] ${
                        equipped
                          ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                          : unlocked
                            ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                            : 'border-[#D97706]/65 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-13 h-13 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                          <ToolSvgIcon toolId={tool.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                            {tool.name}
                          </div>
                          <div className="text-xs font-extrabold text-[#047857] font-num">
                            Сила {tool.power} · {tool.cooldown.toFixed(2)}с
                          </div>
                          <div className="text-xs font-medium text-[#78350F] leading-snug">
                            {tool.shapeLabel}
                          </div>
                          {tool.passiveDesc && (
                            <div className="text-[11px] font-bold text-[#7C3AED] leading-snug mt-0.5">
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
              <section className="space-y-3">
                <div className="text-xs font-bold text-[#78350F]">
                  Текущая вместимость: <span className="font-extrabold text-[#3B2313] font-num">{formatNum(capacity)}</span> пыльцы.
                </div>
                {BACKPACKS.map((bp, idx) => {
                  const unlocked = save.unlockedBackpacks.includes(bp.id);
                  const equipped = save.backpackId === bp.id;
                  const canAfford = save.honey >= bp.cost;
                  const prevCap = idx > 0 ? BACKPACKS[idx - 1].capacity : bp.capacity;
                  const ratioLabel = idx > 0 ? `×${(bp.capacity / prevCap).toFixed(1)}` : 'Старт';
                  return (
                    <div
                      key={bp.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-[0_3px_0_rgba(45,27,14,0.12)] ${
                        equipped
                          ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                          : unlocked
                            ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                            : 'border-[#D97706]/65 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-13 h-13 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                          <BackpackSvgIcon backpackId={bp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                            {bp.name}
                          </div>
                          <div className="text-xs font-extrabold text-[#047857] font-num">
                            {formatNum(bp.capacity)} ({ratioLabel})
                          </div>
                          <div className="text-xs font-medium text-[#78350F] leading-snug">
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
              <section className="space-y-3">
                <div className="text-xs font-bold text-[#0369A1]">
                  Ставьте спринклер в поле клавишей <span className="font-extrabold">[1]</span> — он поливает и собирает пыльцу.
                </div>
                {SPRINKLERS.map((sp) => {
                  const unlocked = save.unlockedSprinklers.includes(sp.id);
                  const equipped = save.sprinklerId === sp.id;
                  const canAfford = save.honey >= sp.cost;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-[0_3px_0_rgba(45,27,14,0.12)] ${
                        equipped
                          ? 'border-[#0284C7] bg-gradient-to-b from-[#EFF6FF] to-[#DBEAFE]'
                          : unlocked
                            ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                            : 'border-[#D97706]/65 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-13 h-13 rounded-2xl bg-[#EFF6FF] border-2 border-[#38BDF8] flex items-center justify-center shrink-0">
                          <SprinklerSvgIcon sprinklerId={sp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                            {sp.name}
                          </div>
                          <div className="text-xs font-extrabold text-[#0284C7] font-num">
                            Лимит {sp.maxPlaced} шт. · {sp.powerPerSec}/с · Рост ×{sp.regrowBoost}
                          </div>
                          <div className="text-xs font-medium text-[#78350F] leading-snug">
                            {sp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3.5 py-2 rounded-2xl bg-[#EFF6FF] text-[#0369A1] border-2 border-[#38BDF8] text-xs font-display font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                <div className="text-xs font-bold text-[#78350F]">
                  Снаряжение усиливает сбор, скорость, атаку роя, защиту и вместимость.
                </div>

                {/* Active Equipment Sets Banner */}
                {(() => {
                  const activeSets = getActiveEquipmentSets(save);
                  return (
                    <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-1.5 text-xs">
                      <div className="font-display font-extrabold text-[#92400E] flex items-center justify-between">
                        <span>Комплекты экипировки</span>
                        <span className="font-num text-[#047857]">Активно: {activeSets.length}/4</span>
                      </div>
                      {activeSets.length === 0 ? (
                        <div className="text-[#78350F] font-medium">
                          Надевайте сочетающиеся маски, щиты, пояса и ботинки для бонуса комплекта!
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {activeSets.map((s) => (
                            <div key={s.id} className="px-2.5 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#10B981] text-[#065F46] font-bold">
                              <span className="font-extrabold">{s.name}:</span> {s.description}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Shoulder Guards */}
                <div className="space-y-2.5 pt-1">
                  <h3 className="text-sm font-display font-extrabold text-[#DC2626] flex items-center gap-1.5">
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
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-2xs ${
                          equipped
                            ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                            : unlocked
                              ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                              : 'border-[#D97706]/65 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-13 h-13 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                            <GuardSvgIcon guardId={guard.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                              {guard.name}
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug mt-0.5">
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
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#B45309]">
                    Маски ({save.unlockedMasks.length}/{MASKS.length})
                  </h3>
                  {MASKS.map((mask) => {
                    const unlocked = save.unlockedMasks.includes(mask.id);
                    const equipped = save.maskId === mask.id;
                    const canAfford = save.honey >= mask.cost;
                    return (
                      <div
                        key={mask.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-2xs ${
                          equipped
                            ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                            : unlocked
                              ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                              : 'border-[#D97706]/65 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-13 h-13 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                            <MaskSvgIcon maskId={mask.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                              {mask.name}
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug mt-0.5">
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
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#0369A1]">
                    Ботинки ({save.unlockedBoots.length}/{BOOTS.length})
                  </h3>
                  {BOOTS.map((boots) => {
                    const unlocked = save.unlockedBoots.includes(boots.id);
                    const equipped = save.bootsId === boots.id;
                    const canAfford = save.honey >= boots.cost;
                    return (
                      <div
                        key={boots.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-2xs ${
                          equipped
                            ? 'border-[#0284C7] bg-gradient-to-b from-[#EFF6FF] to-[#DBEAFE]'
                            : unlocked
                              ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                              : 'border-[#D97706]/65 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-13 h-13 rounded-2xl bg-[#EFF6FF] border-2 border-[#38BDF8] flex items-center justify-center shrink-0">
                            <BootsSvgIcon bootsId={boots.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                              {boots.name}
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug mt-0.5">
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
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#047857]">
                    Пояса ({save.unlockedBelts.length}/{BELTS.length})
                  </h3>
                  {BELTS.map((belt) => {
                    const unlocked = save.unlockedBelts.includes(belt.id);
                    const equipped = save.beltId === belt.id;
                    const canAfford = save.honey >= belt.cost;
                    return (
                      <div
                        key={belt.id}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-2xs ${
                          equipped
                            ? 'border-[#10B981] bg-gradient-to-b from-[#ECFDF5] to-[#D1FAE5]'
                            : unlocked
                              ? 'border-[#10B981] bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                              : 'border-[#D97706]/65 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-13 h-13 rounded-2xl bg-[#ECFDF5] border-2 border-[#34D399] flex items-center justify-center shrink-0">
                            <BeltSvgIcon beltId={belt.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] leading-snug">
                              {belt.name}
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug mt-0.5">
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
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#7C3AED] flex items-center justify-between">
                    <span>Амулеты пасеки</span>
                    <span className="text-[11px] font-num text-[#5B21B6]">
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
                        className="p-3 rounded-2xl border-2 bg-white flex items-center justify-between gap-2.5"
                        style={{ borderColor: meta.color }}
                      >
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                            <span>{meta.name}</span>
                            {equipped && (
                              <span className="px-1.5 py-0.5 rounded bg-[#F3E8FF] text-[#6B21A8] font-num">
                                {equipped.tierName} (ролл #{equipped.rolls})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-[#047857] mt-0.5">
                            {equipped ? formatAmuletBonusesSummary(equipped.bonuses) : eligibleText}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canForge}
                          onClick={() => onForgeAmulet(kind)}
                          className={canForge ? BUY_BTN_READY : BUY_BTN_DISABLED}
                        >
                          {equipped ? `Реролл · ${costLabel}` : costLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {shopSection === 'planters' && (() => {
              const activePlanters = save.planters ?? [];
              const curField = currentFieldId ? FIELD_BY_ID[currentFieldId] : null;
              const curFieldNectar = curField ? NECTAR_BY_ID[FIELD_NECTAR_MAP[curField.id]] : null;
              const fieldHasPlanter = Boolean(
                currentFieldId && activePlanters.some((p) => p.fieldId === currentFieldId),
              );
              const fieldUnlocked = Boolean(curField && save.bees.length >= curField.requiredBees);
              const hasFreeSlot = activePlanters.length < MAX_ACTIVE_PLANTERS;

              return (
                <section className="space-y-4">
                  {/* Location & Active Planters Summary */}
                  <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#10B981] space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 font-display font-extrabold text-[#047857]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sprout className="w-4 h-4 shrink-0" />
                        <span>Активные плантаторы: {activePlanters.length}/{MAX_ACTIVE_PLANTERS}</span>
                      </span>
                      {curField && curFieldNectar ? (
                        <span className="text-[11px] font-bold text-[#78350F]">
                          Поле: {curField.shortName} ({curFieldNectar.shortName})
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-[#B45309]">
                          Выйдите на поле для посадки
                        </span>
                      )}
                    </div>

                    {activePlanters.length === 0 ? (
                      <div className="text-[#78350F] font-medium">
                        Посадите плантатор на любом открытом поле — он растёт даже оффлайн и ускоряется от сбора на поле!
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
                          return (
                            <div
                              key={entry.slot}
                              className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2 ${
                                ready
                                  ? 'bg-[#ECFDF5] border-[#10B981]'
                                  : 'bg-[#FFFBEB] border-[#D97706]/50'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-[#3B2313]">
                                  <span className="truncate">
                                    {pDef?.name ?? entry.planterId} · {fDef?.shortName ?? entry.fieldId}
                                  </span>
                                  <span className="font-num text-[#047857] shrink-0">
                                    {ready ? 'Готово!' : `${remSec}с (${pct}%)`}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/25">
                                  <div
                                    className="h-full transition-[width] duration-200"
                                    style={{
                                      width: `${pct}%`,
                                      backgroundColor: ready ? '#10B981' : (nDef?.color ?? '#F59E0B'),
                                    }}
                                  />
                                </div>
                                <div className="text-[11px] font-semibold text-[#78350F]">
                                  Нектар: {nDef?.name ?? 'Нектар'}
                                </div>
                              </div>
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
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Nectars Overview */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
                      Нектары (до {Math.round(NECTAR_CAP_SEC / 3600)} ч запаса)
                    </h3>
                    <div className="grid grid-cols-1 gap-1.5">
                      {NECTARS.map((nec) => {
                        const sec = Math.max(0, save.nectars?.[nec.id] ?? 0);
                        const mins = Math.floor(sec / 60);
                        const pct = Math.min(100, Math.round((sec / NECTAR_CAP_SEC) * 100));
                        return (
                          <div
                            key={nec.id}
                            className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/45 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-display font-extrabold text-[#3B2313] flex items-center gap-1.5">
                                <span
                                  className="w-3 h-3 rounded-full inline-block border border-[#2D1B0E]/30"
                                  style={{ backgroundColor: nec.color }}
                                />
                                <span>{nec.name}</span>
                              </span>
                              <span className="font-num font-extrabold text-[#92400E]">
                                {sec > 0 ? `${mins} мин (${pct}%)` : 'Нет'}
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-[#E7DEC8] rounded-full overflow-hidden">
                              <div
                                className="h-full"
                                style={{ width: `${pct}%`, backgroundColor: nec.color }}
                              />
                            </div>
                            <div className="text-[11px] font-medium text-[#78350F]">
                              {nec.description}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Planter Catalog */}
                  <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                    <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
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
                        Boolean(curField) &&
                        fieldUnlocked &&
                        !fieldHasPlanter &&
                        hasFreeSlot;

                      const priceParts: string[] = [];
                      if (p.costHoney > 0) priceParts.push(`${formatNum(p.costHoney)} мёда`);
                      if ((p.costTickets ?? 0) > 0) priceParts.push(`${p.costTickets} 🎫`);

                      return (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-2xl border-[2.5px] bg-white space-y-2 shadow-2xs"
                          style={{ borderColor: p.accentColor }}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="w-3.5 h-3.5 rounded-md inline-block border border-[#2D1B0E]/40 shrink-0"
                                  style={{ backgroundColor: p.color }}
                                />
                                <span>{p.name}</span>
                                <span className="text-[11px] font-num font-bold px-1.5 py-0.5 rounded bg-[#FFF8E1] border border-[#D97706]/40 text-[#92400E]">
                                  {p.consumable ? `В сумке: ${owned}` : planted ? 'Посажен' : owned > 0 ? 'Куплен' : 'Многораз.'}
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[#78350F] mt-0.5">
                                {p.description}
                              </div>
                              <div className="text-[11px] font-num font-bold text-[#047857] mt-1">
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
                                setRecentActionNotice(`Посажен: ${p.name}`);
                                onPlantPlanter(p.id);
                              }}
                              title={
                                !curField
                                  ? 'Встаньте на цветочное поле'
                                  : fieldHasPlanter
                                    ? 'На этом поле уже есть плантатор'
                                    : !hasFreeSlot
                                      ? `Максимум ${MAX_ACTIVE_PLANTERS} плантатора одновременно`
                                      : 'Посадить на текущем поле'
                              }
                              className={canPlant ? EQUIP_BTN : BUY_BTN_DISABLED}
                            >
                              Посадить здесь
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
                  {/* Science Bear Lab Header + Active Blender Queue */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#F0F9FF] to-[#E0F2FE] border-[2.5px] border-[#0284C7] space-y-2.5 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <ScienceBearAvatarIcon className="w-12 h-12" />
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-extrabold text-sm text-[#075985] flex items-center justify-between gap-2">
                          <span>Лаборатория Научного Медведя</span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#0284C7] text-[11px] font-num text-[#0369A1]">
                            Скорость +{speedPct}%
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[#0C4A6E]">
                          Блендер варит бусты в реальном времени и оффлайн. Одарённые пчёлы ускоряют варку!
                        </div>
                      </div>
                    </div>

                    {job && jobOutDef && jobRecipe && (
                      <div className="p-3 rounded-xl bg-white border-2 border-[#0EA5E9] space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-display font-extrabold text-[#3B2313]">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="w-3 h-3 rounded-full border border-[#2D1B0E]/40"
                              style={{ backgroundColor: jobOutDef.color }}
                            />
                            <span>
                              {jobOutDef.name} ×{jobRecipe.outputCount * job.count}
                            </span>
                          </span>
                          <span className="font-num text-[#0284C7]">
                            {jobReady ? 'Готово!' : `${Math.ceil(jobRemSec)}с (${jobPct}%)`}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#E2E8F0] rounded-full overflow-hidden border border-[#0284C7]/35">
                          <div
                            className="h-full transition-[width] duration-200"
                            style={{
                              width: `${jobReady ? 100 : jobPct}%`,
                              backgroundColor: jobReady ? '#10B981' : '#0EA5E9',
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
                  <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-1.5 text-xs">
                    <div className="font-display font-extrabold text-[#92400E]">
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
                            className="px-2 py-1 rounded-lg bg-[#FFF8E1] border border-[#D97706]/40 font-bold text-[#3B2313]"
                            title={def.description}
                          >
                            {def.shortName}: <b className="text-[#047857]">{count}</b>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Blender Crafting Recipes */}
                  <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                    <div className="flex items-center gap-2 text-sm font-display font-extrabold text-[#3B2313]">
                      <FlaskConical className="w-4 h-4 text-[#D97706] shrink-0" />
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
                          className="p-3.5 rounded-2xl border-[2.5px] border-[#D97706]/65 bg-white space-y-2 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="w-3.5 h-3.5 rounded-full inline-block border border-[#2D1B0E]/30 shrink-0"
                                  style={{ backgroundColor: outDef.color }}
                                />
                                <span>
                                  {outDef.name} ×{recipe.outputCount}
                                </span>
                                <span className="text-xs font-num text-[#047857]">
                                  (есть {ownedOut})
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-num px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1]">
                                  <Clock className="w-3 h-3" />
                                  {adjSec}с
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[#78350F] mt-0.5">
                                {recipe.description}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-num font-bold">
                            <span
                              className={`px-2 py-0.5 rounded-lg border ${
                                save.honey >= recipe.honeyCost
                                  ? 'bg-[#ECFDF5] border-[#10B981]/50 text-[#047857]'
                                  : 'bg-[#FFF1F2] border-[#FB7185] text-[#BE123C]'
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
                                  className={`px-2 py-0.5 rounded-lg border ${
                                    met
                                      ? 'bg-[#ECFDF5] border-[#10B981]/50 text-[#047857]'
                                      : 'bg-[#FFF1F2] border-[#FB7185] text-[#BE123C]'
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
                <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] text-xs font-bold text-[#78350F] flex items-center justify-between">
                  <span>Угощения:</span>
                  <span className="font-num font-extrabold text-[#047857] text-sm">
                    {formatNum(save.treats)} шт. · ★ {save.starTreats ?? 0}
                  </span>
                </div>

                {TREAT_PACKS.map((pack) => {
                  const canAfford = save.honey >= pack.cost;
                  return (
                    <div
                      key={pack.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] border-[#D97706]/65 bg-white shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                          <TreatSvgIcon className="w-9 h-9" />
                        </div>
                        <div>
                          <div className="font-display font-extrabold text-sm text-[#3B2313]">
                            {pack.label}
                          </div>
                          <div className="text-xs font-medium text-[#78350F]">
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

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] border-[#CA8A04] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#CA8A04] flex items-center justify-center shrink-0">
                      <TreatSvgIcon star className="w-9 h-9" />
                    </div>
                    <div>
                      <div className="font-display font-extrabold text-sm text-[#3B2313]">
                        Звёздное угощение ★
                      </div>
                      <div className="text-xs font-semibold text-[#78350F]">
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
                <div className="pt-2 border-t-2 border-[#D97706]/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-extrabold text-[#6B21A8]">
                      Желе, мутации и Волшебные бобы
                    </span>
                    <span className="font-num font-bold text-[#78350F]">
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
                        className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl border-[2.5px] bg-white shadow-2xs"
                        style={{ borderColor: item.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-[#2D1B0E]/40 shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5">
                              <span className="truncate">{item.name}</span>
                              <span className="text-xs font-num text-[#047857] shrink-0">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug">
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
                <div className="pt-2 border-t-2 border-[#D97706]/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-extrabold text-[#92400E] flex items-center gap-1.5">
                      <TicketIcon className="w-4 h-4" />
                      <span>За билеты (слоты 3–7)</span>
                    </span>
                    <span className="font-num font-extrabold text-[#3B2313]">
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
                        className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl border-[2.5px] border-[#D97706]/65 bg-white shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-[#FFFBEB] border-2 border-[#D97706]/50 flex items-center justify-center shrink-0">
                            <HotbarItemSvgIcon itemId={itemId} className="w-7 h-7" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5">
                              <span>{meta.name}</span>
                              <span className="text-xs font-num text-[#047857]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug">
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
                            className={`px-3 py-2 rounded-xl font-display font-extrabold text-xs font-num cursor-pointer border-2 ${
                              canBuy1
                                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#92400E]'
                                : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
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
                            className={`px-2.5 py-2 rounded-xl font-display font-extrabold text-xs font-num cursor-pointer border-2 ${
                              canBuy5
                                ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#92400E]'
                                : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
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
                <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-display font-extrabold text-[#92400E]">
                    <span className="inline-flex items-center gap-1.5">
                      <Gem className="w-4 h-4 text-[#D97706]" />
                      <span>Биквипы и Воски</span>
                    </span>
                    <span className={`font-num ${storageFull ? 'text-rose-600' : 'text-[#3B2313]'}`}>
                      Сумка: {ownedList.length}/{MAX_BEEQUIP_STORAGE}
                    </span>
                  </div>
                  <div className="text-[#78350F] font-medium">
                    Надевайте биквипы на подходящих пчёл, усиливайте восками до Ур. {MAX_BEEQUIP_LEVEL} и реролльте Вихревым воском.
                  </div>
                </div>

                {/* Owned Beequips */}
                {sortedOwned.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
                        Ваши биквипы ({sortedOwned.length}/{MAX_BEEQUIP_STORAGE})
                      </h3>
                      <div className="flex items-center gap-1 text-[11px]">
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
                            className={`px-2 py-0.5 rounded-lg border font-display font-extrabold cursor-pointer ${
                              beequipSort === mode
                                ? 'bg-amber-400 text-[#3B2313] border-[#92400E]'
                                : 'bg-white text-[#78350F] border-[#D97706]/50'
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
                          className="p-3 rounded-2xl border-[2.5px] bg-white space-y-2 shadow-2xs"
                          style={{ borderColor: def.color }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                                <span>{def.name}</span>
                                <span className="text-[11px] font-num px-1.5 py-0.5 rounded bg-[#FFF8E1] border border-[#D97706]/40 text-[#B45309]">
                                  Ур. {entry.level}/{MAX_BEEQUIP_LEVEL}
                                </span>
                                {assignedSp ? (
                                  <span className="text-[11px] font-bold text-[#047857]">
                                    На: {assignedSp.name}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-bold text-[#78350F]">
                                    Свободен
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-bold text-[#047857] font-num mt-0.5">
                                {formatBeequipBonusSummary(def, entry.level)}
                              </div>
                              {entry.rolls && entry.rolls.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {entry.rolls.map((r, ri) => (
                                    <span
                                      key={`${r.key}-${ri}`}
                                      className="px-1.5 py-0.5 rounded bg-[#F5F3FF] border border-[#C084FC]/60 text-[10px] font-num font-bold text-[#6B21A8]"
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
                                  className="px-2.5 py-1.5 rounded-xl bg-[#FFF8E1] hover:bg-amber-100 border-2 border-[#92400E] text-xs font-display font-extrabold text-[#3B2313] cursor-pointer"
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

                          <div className="flex flex-wrap gap-1">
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
                                  className="px-2 py-1 rounded-lg bg-[#FFF8E1] hover:bg-amber-100 disabled:opacity-40 border border-[#D97706] text-[10px] font-display font-extrabold font-num text-[#3B2313] cursor-pointer disabled:cursor-not-allowed"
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
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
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
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] bg-white shadow-2xs"
                        style={{ borderColor: bq.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-xl border-2 border-[#2D1B0E]/30 shrink-0 flex items-center justify-center font-display font-extrabold text-xs"
                            style={{ backgroundColor: bq.accentColor, color: '#1E293B' }}
                          >
                            ✦
                          </span>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                              <span>{bq.name}</span>
                              {ownedCount > 0 && (
                                <span className="text-xs font-num text-[#047857]">
                                  ({ownedCount} шт.)
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-[#B45309] font-num">
                              Пчела Ур.{bq.minBeeLevel}+ · {colorReqLabel}
                            </div>
                            <div className="text-xs font-medium text-[#78350F] leading-snug">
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
                          {storageFull ? 'Сумка 24/24' : `${formatNum(bq.costHoney)} мёда`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Wax Shop */}
                <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                  <h3 className="text-sm font-display font-extrabold text-[#B45309]">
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
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border-[2.5px] bg-white shadow-2xs"
                        style={{ borderColor: def.color }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-[#2D1B0E]/40 shrink-0"
                            style={{ backgroundColor: def.color }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5">
                              <span>{def.name}</span>
                              <span className="text-xs font-num text-[#047857]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[11px] font-bold text-[#92400E]">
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
                  {/* Robo Bear Header & Pass Controls */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#1E293B] border-[2.5px] border-[#06B6D4] text-white space-y-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <RoboBearAvatarIcon className="w-12 h-12" />
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-extrabold text-sm text-[#67E8F9] flex items-center justify-between gap-2 flex-wrap">
                          <span>Арена Робо-Медведя (Раунды 1–{ROBO_MAX_ROUNDS})</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#082F49] border border-[#22D3EE] text-xs font-num text-[#FACC15]">
                            <CogIcon className="w-3.5 h-3.5" />
                            {formatNum(cogsHave)} шест.
                          </span>
                        </div>
                        <div className="text-xs font-medium text-slate-300 mt-0.5">
                          Рекорд: <b className="text-white font-num">Р{bestRound}</b> · Пропуски:{' '}
                          <b className="text-[#22D3EE] font-num">{passCount}</b> · Улей:{' '}
                          <b className="font-num">{save.bees.length}/{ROBO_REQUIRED_BEES}</b> пчёл
                        </div>
                      </div>
                    </div>

                    {!beesUnlocked && (
                      <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-400/60 text-xs font-bold text-rose-200">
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
                        className={`px-3 py-1.5 rounded-xl text-xs font-display font-extrabold font-num border-2 transition-colors ${
                          canClaimFree
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-[#052E16] border-emerald-200 cursor-pointer'
                            : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed'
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
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-display font-extrabold font-num border-2 ${
                          save.tickets >= ROBO_PASS_TICKET_COST
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#3B2313] border-amber-100 cursor-pointer'
                            : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed'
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
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-display font-extrabold font-num border-2 ${
                          save.honey >= ROBO_PASS_HONEY_COST
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#3B2313] border-amber-100 cursor-pointer'
                            : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed'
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
                        className={`w-full py-2.5 rounded-2xl font-display font-extrabold text-sm border-2 transition-transform active:translate-y-0.5 ${
                          canStartRun
                            ? 'bg-gradient-to-b from-[#22D3EE] to-[#0891B2] hover:brightness-110 text-[#082F49] border-[#CFFAFE] cursor-pointer shadow-[0_3px_0_#0E7490]'
                            : 'bg-slate-700 text-slate-400 border-slate-600 cursor-not-allowed'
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
                    <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#0891B2] space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-extrabold text-sm text-[#0E7490] flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 shrink-0" />
                          <span>
                            Забег: Раунд {run.round}/{ROBO_MAX_ROUNDS}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#ECFEFF] border border-[#06B6D4] text-xs font-num font-extrabold text-[#0369A1]">
                          {run.phase === 'upgrade_choice'
                            ? 'Выбор модуля'
                            : `Осталось ${run.remainingSec}с`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-num">
                        <div className="p-2 rounded-xl bg-[#F0F9FF] border border-[#7DD3FC]">
                          <div className="text-[10px] font-bold text-[#0369A1]">Поле раунда</div>
                          <div className="font-extrabold text-[#0C4A6E] truncate">
                            {FIELD_BY_ID[run.targetFieldId]?.name ?? run.targetFieldId}
                          </div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#F0F9FF] border border-[#7DD3FC]">
                          <div className="text-[10px] font-bold text-[#0369A1]">Шестерёнок в забеге</div>
                          <div className="font-extrabold text-[#B45309]">+{run.cogsInRun}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#F0F9FF] border border-[#7DD3FC]">
                          <div className="text-[10px] font-bold text-[#0369A1]">Пыльца</div>
                          <div className="font-extrabold text-[#047857]">
                            {formatNum(run.pollenCollected)} / {formatNum(run.targetPollen)}
                          </div>
                        </div>
                        <div className="p-2 rounded-xl bg-[#F0F9FF] border border-[#7DD3FC]">
                          <div className="text-[10px] font-bold text-[#0369A1]">Роботы</div>
                          <div className="font-extrabold text-[#BE123C]">
                            {run.mobsDefeated} / {run.targetMobs}
                          </div>
                        </div>
                      </div>

                      {run.selectedUpgrades.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[11px] font-display font-extrabold text-[#0369A1]">
                            Активные модули ({run.selectedUpgrades.length}):
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {run.selectedUpgrades.map((uId, idx) => {
                              const def = ROBO_UPGRADE_BY_ID[uId];
                              return (
                                <span
                                  key={`${uId}-${idx}`}
                                  className="px-2 py-0.5 rounded-lg bg-[#ECFEFF] border border-[#06B6D4]/50 text-[10px] font-bold text-[#0E7490]"
                                >
                                  {def?.name ?? uId}
                                </span>
                              );
                            })}
                          </div>
                          {(activeBonuses.pollenBonus > 0 || activeBonuses.attackBonus > 0) && (
                            <div className="text-[10px] font-num font-bold text-[#047857]">
                              Суммарно в забеге: +{Math.round(activeBonuses.pollenBonus * 100)}% пыльцы · +{Math.round(activeBonuses.attackBonus * 100)}% атаки
                            </div>
                          )}
                        </div>
                      )}

                      {run.phase === 'upgrade_choice' && (
                        <div className="space-y-2 pt-2 border-t-2 border-[#06B6D4]/30">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-xs text-[#0E7490]">
                              Выберите 1 из 3 модулей для Раунда {run.round + 1}:
                            </span>
                            <button
                              type="button"
                              disabled={cogsHave < getRoboRerollCost(run)}
                              onClick={() => {
                                setRecentActionNotice('Модули обновлены!');
                                onRerollRoboUpgrades();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FEF3C7] hover:bg-amber-200 disabled:opacity-45 border border-[#D97706] text-[11px] font-display font-extrabold font-num text-[#3B2313] cursor-pointer disabled:cursor-not-allowed"
                            >
                              <RefreshCw className="w-3 h-3" />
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
                                  className="p-2.5 rounded-xl border-2 bg-[#F8FAFC] flex items-center justify-between gap-2"
                                  style={{ borderColor: upDef.color }}
                                >
                                  <div className="min-w-0">
                                    <div className="font-display font-extrabold text-xs text-[#0F172A]">
                                      {upDef.name}
                                    </div>
                                    <div className="text-[11px] font-medium text-[#475569]">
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
                            className="w-full py-2 rounded-xl bg-[#E0F2FE] hover:bg-sky-200 border-2 border-[#0284C7] text-xs font-display font-extrabold text-[#075985] cursor-pointer"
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
                          className="px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-[11px] font-display font-extrabold text-rose-700 cursor-pointer"
                        >
                          Завершить забег
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Digital Bee Unlock & Drive Enhancements */}
                  <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#0EA5E9] space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BeeAvatarIcon speciesId="digital" className="w-11 h-11 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm text-[#0C4A6E] flex items-center gap-1.5 flex-wrap">
                            <span>Цифровая пчела (Event)</span>
                            {digitalInHive && (
                              <span className="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857] text-[10px] border border-[#10B981]">
                                В улье
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-[#475569]">
                            Способность «Взлом поля» + вечные бонусы от скормленных Драйвов (до {DIGITAL_BEE_MAX_DRIVES_PER_COLOR} каждого типа).
                          </div>
                        </div>
                      </div>
                    </div>

                    {!digitalInHive ? (
                      <div className="space-y-2 pt-1">
                        {!digitalAlreadyBought && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-num font-bold">
                            <span className={`px-2 py-0.5 rounded-lg border ${bestRound >= DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound ? 'bg-[#ECFDF5] border-[#10B981]/50 text-[#047857]' : 'bg-[#FFF1F2] border-[#FB7185] text-[#BE123C]'}`}>
                              Рекорд Р{bestRound}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound}
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg border ${cogsHave >= DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost ? 'bg-[#ECFDF5] border-[#10B981]/50 text-[#047857]' : 'bg-[#FFF1F2] border-[#FB7185] text-[#BE123C]'}`}>
                              {cogsHave}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost} шест.
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg border ${glitchedOwned >= DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost ? 'bg-[#ECFDF5] border-[#10B981]/50 text-[#047857]' : 'bg-[#FFF1F2] border-[#FB7185] text-[#BE123C]'}`}>
                              Глючный драйв {glitchedOwned}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost}
                            </span>
                          </div>
                        )}
                        {!hasEmptySlot && !targetReplaceUid && (
                          <div className="text-[11px] font-bold text-[#B45309]">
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
                      <div className="space-y-2 pt-1 border-t border-[#E2E8F0]">
                        <div className="text-[11px] font-num font-bold text-[#047857]">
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
                                className={`p-2 rounded-xl border-2 text-left text-xs font-num transition-colors ${
                                  canFeed
                                    ? 'bg-[#F8FAFC] hover:bg-[#F0F9FF] cursor-pointer'
                                    : 'bg-slate-100 opacity-55 cursor-not-allowed'
                                }`}
                                style={{ borderColor: col }}
                              >
                                <div className="font-display font-extrabold text-[#0F172A] flex items-center justify-between">
                                  <span>+1 {lbl}</span>
                                  <span>{cnt}/{DIGITAL_BEE_MAX_DRIVES_PER_COLOR}</span>
                                </div>
                                <div className="text-[10px] font-bold text-[#475569]">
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
                  <div className="space-y-2.5 pt-2 border-t-2 border-[#D97706]/30">
                    <h3 className="text-sm font-display font-extrabold text-[#0369A1]">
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
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl border-[2.5px] bg-white shadow-2xs"
                          style={{ borderColor: def.color }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <HotbarItemSvgIcon itemId={offer.itemId} className="w-8 h-8 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5">
                                <span>{def.name}</span>
                                <span className="text-xs font-num text-[#047857]">({owned} шт.)</span>
                              </div>
                              <div className="text-[11px] font-medium text-[#475569] leading-snug">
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
              <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-extrabold text-[#3B2313] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#D97706]" />
                    <span>Панель 1–0 (перетащите или выберите слот)</span>
                  </span>
                  <span className="font-bold text-[#B45309]">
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
                        className={`relative h-12 rounded-xl border-[2.5px] flex flex-col items-center justify-center cursor-pointer transition-transform ${
                          selected
                            ? 'bg-[#FEF3C7] border-[#B45309] ring-2 ring-[#F59E0B]'
                            : 'bg-[#FFFDF7] border-[#D97706]/55 hover:bg-[#FFFBEB]'
                        }`}
                      >
                        <span className="absolute top-0.5 left-1 text-[9px] font-num font-extrabold text-[#92400E] leading-none">
                          {keyHint}
                        </span>
                        <HotbarItemSvgIcon
                          itemId={slotItemId}
                          sprinklerId={save.sprinklerId}
                          className="w-6 h-6"
                        />
                        <span className="absolute bottom-0.5 right-0.5 text-[9px] font-num font-extrabold px-1 rounded bg-[#3B2313] text-[#FEF3C7] leading-none">
                          {slotItemId === 'sprinkler' ? 'СПР' : count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#78350F]">
                  <span>Нажмите слот выше, затем «В [слот]» у нужного предмета.</span>
                  <button
                    type="button"
                    onClick={() => {
                      DEFAULT_HOTBAR_SLOTS.forEach((defId, i) => onAssignHotbarSlot(i, defId));
                      setRecentActionNotice('Панель сброшена на стандартную!');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[#FFF8E1] border border-[#D97706]/50 font-bold text-[#92400E] hover:bg-amber-100 cursor-pointer shrink-0"
                  >
                    Сброс
                  </button>
                </div>
              </div>

              {/* Category Filter */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#FFF8E1] border-2 border-[#D97706]">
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
                    className={`py-1.5 px-1 rounded-xl font-display font-extrabold text-[11px] cursor-pointer truncate ${
                      inventoryCategory === cat
                        ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                        : 'text-[#78350F] hover:bg-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {inventoryCategory === 'stickers' ? (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-gradient-to-b from-[#FDF4FF] to-[#FAE8FF] border-[2.5px] border-[#A855F7] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-display font-extrabold text-[#6B21A8]">
                      <span>Стопка наклеек (Sticker Stack)</span>
                      <span className="font-num">
                        {stickerBonuses.stackedCount} / {STICKERS.length} · +{stickerBonuses.stackedCount}% пыльцы
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-[#7E22CE] font-num">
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
                        className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border-2 shadow-2xs ${
                          stacked
                            ? 'bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5] border-[#10B981]'
                            : owned > 0
                              ? `${rStyle.bg} ${rStyle.border}`
                              : 'bg-[#F5F5F4]/80 border-[#D6D3D1] opacity-80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <StickerSvgIcon stickerId={sticker.id} className="w-10 h-10 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                              <span>{sticker.name}</span>
                              <span className={`text-[10px] font-bold ${rStyle.labelColor}`}>
                                {sticker.rarityLabel}
                              </span>
                              {owned > 0 && (
                                <span className="font-num text-[#047857]">×{owned}</span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-[#047857]">
                              Бонус: {sticker.stackBonusLabel} (+1% пыльцы)
                            </div>
                            <div className="text-[10px] font-medium text-[#78350F]">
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
                <div className="space-y-2">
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
                        className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border-2 shadow-2xs ${
                          count > 0
                            ? 'bg-white border-[#D97706]/65'
                            : 'bg-[#F5F5F4]/80 border-[#D6D3D1] opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] border border-[#D97706]/40 flex items-center justify-center shrink-0">
                            {canAssign ? (
                              <HotbarItemSvgIcon
                                itemId={itemId as HotbarAssignableId}
                                sprinklerId={save.sprinklerId}
                                className="w-7 h-7"
                              />
                            ) : itemId === 'robo_pass' ? (
                              <HotbarItemSvgIcon
                                itemId={'robo_pass' as HotbarAssignableId}
                                sprinklerId={save.sprinklerId}
                                className="w-7 h-7"
                              />
                            ) : (
                              <span
                                className="w-5 h-5 rounded-full border border-[#2D1B0E]/40"
                                style={{ backgroundColor: def.color }}
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                              <span>{def.name}</span>
                              <span className="font-num text-[#047857]">×{count}</span>
                              {assignedIdx >= 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706]/50 text-[10px] font-num text-[#92400E]">
                                  Слот [{assignedIdx === 9 ? '0' : assignedIdx + 1}]
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-medium text-[#78350F] leading-snug">
                              {def.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {canUseDirect && (
                            <button
                              type="button"
                              onClick={() => {
                                setRecentActionNotice(`Использовано: ${def.name}`);
                                onUseBoostItem(itemId);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-2 border-[#14532D] text-[11px] font-display font-extrabold cursor-pointer"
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
                              className="px-2.5 py-1.5 rounded-xl bg-[#FFF8E1] hover:bg-amber-100 border-2 border-[#D97706] text-[11px] font-display font-extrabold text-[#3B2313] cursor-pointer"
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
            onPlantMagicBean={onPlantMagicBean}
            onStartHoneystorm={onStartHoneystorm}
            onStartStickBug={onStartStickBug}
            onStartMeteorShower={onStartMeteorShower}
            onStartGumdropRain={onStartGumdropRain}
            onToggleBeesmas={onToggleBeesmas}
            onClaimBeesmasGift={onClaimBeesmasGift}
            onOpenMemoryMatch={onOpenMemoryMatch}
            onClaimFreeAntPass={onClaimFreeAntPass}
            onBuyAntPass={onBuyAntPass}
            onStartAntChallenge={onStartAntChallenge}
          />
        )}

        {/* TAB 4: NPC BEARS, QUESTS, BADGES & MASTERY */}
        {tab === 'quests' && (() => {
          const claimableBadges = getClaimableBadgesCount(save);
          const badgeViews = getBadgeViews(save);
          const badgeBonuses = getBadgeBonuses(save);
          const masterySummary = getMasteryRankSummary(save);
          const milestoneViews = getMetaMilestoneViews(save);
          const collection = getCollectionProgress(save);
          const playerStats = getPlayerStatSummary(save);

          return (
            <div className="space-y-3.5">
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#FFF8E1] border-2 border-[#D97706]">
                <button
                  type="button"
                  onClick={() => setQuestsSection('bears')}
                  className={`py-2 px-1.5 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors ${
                    questsSection === 'bears'
                      ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                      : 'text-[#78350F] hover:bg-white'
                  }`}
                >
                  Квесты
                </button>
                <button
                  type="button"
                  onClick={() => setQuestsSection('badges')}
                  className={`relative py-2 px-1.5 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
                    questsSection === 'badges'
                      ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                      : 'text-[#78350F] hover:bg-white'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>Значки ({badgeBonuses.claimedTiersCount}/40)</span>
                  {claimableBadges > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-num leading-none">
                      +{claimableBadges}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setQuestsSection('mastery')}
                  className={`relative py-2 px-1.5 rounded-xl font-display font-extrabold text-xs cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
                    questsSection === 'mastery'
                      ? 'bg-amber-400 text-[#3B2313] shadow-2xs'
                      : 'text-[#78350F] hover:bg-white'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>Мастерство</span>
                  {masterySummary.claimableMilestones > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-num leading-none">
                      +{masterySummary.claimableMilestones}
                    </span>
                  )}
                </button>
              </div>

              {questsSection === 'bears' ? (
                <>
                  <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] grid grid-cols-3 gap-2 text-xs font-num shadow-2xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#78350F]">
                      <ScrollText className="w-4 h-4 text-[#D97706] shrink-0" />
                      <span>Квестов: <b className="text-[#3B2313]">{save.stats.questsCompleted ?? 0}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5 font-bold text-[#78350F]">
                      <Swords className="w-4 h-4 text-[#E11D48] shrink-0" />
                      <span>Мобов: <b className="text-[#3B2313]">{save.stats.mobsDefeated ?? 0}</b></span>
                    </div>
                    <div className="text-right font-bold text-[#78350F]">
                      Боссы: <b className="text-[#B45309]">{save.stats.bossesDefeated ?? 0}</b>
                    </div>
                  </div>

                  {BEARS.map((bear) => {
                    const view = getBearQuestView(save, bear.id);
                    return (
                      <div
                        key={bear.id}
                        className="p-4 rounded-2xl border-[2.5px] bg-white space-y-3 shadow-[0_3px_0_rgba(45,27,14,0.12)]"
                        style={{ borderColor: view.isComplete ? '#10B981' : bear.accentColor }}
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <BearAvatarIcon bearId={bear.id} className="w-12 h-12" />
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-base text-[#3B2313] truncate">
                                {bear.name}
                              </div>
                              <div className="text-xs font-extrabold text-[#92400E]">
                                {bear.role} · Сдано: {view.completedCount}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenBearDialog(bear.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#FFFBEB] hover:bg-amber-100 border-2 border-[#D97706] text-[#3B2313] text-xs font-display font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Диалог</span>
                          </button>
                        </div>

                        {view.quest ? (
                          <>
                            <div className="text-sm font-display font-extrabold text-[#B45309]">
                              {view.quest.title}
                            </div>

                            <div className="space-y-2">
                              {view.objectives.map((obj) => {
                                const cur = Math.min(
                                  obj.target,
                                  Math.floor(view.progress[obj.id] ?? 0),
                                );
                                const pct = Math.min(
                                  100,
                                  Math.round((cur / Math.max(1, obj.target)) * 100),
                                );
                                const done = cur >= obj.target;
                                return (
                                  <div key={obj.id} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className={done ? 'text-[#047857] font-extrabold' : 'text-[#3B2313] font-bold'}>
                                        {obj.label}
                                      </span>
                                      <span className="font-num font-extrabold text-[#92400E] shrink-0">
                                        {formatNum(cur)} / {formatNum(obj.target)}
                                      </span>
                                    </div>
                                    <div className="w-full h-2 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/25">
                                      <div
                                        className={`h-full ${done ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1 text-xs font-num">
                              <div className="font-bold text-[#78350F] truncate">
                                Награда:{' '}
                                {[
                                  view.quest.reward.honey
                                    ? `+${formatNum(view.quest.reward.honey)} мёда`
                                    : null,
                                  view.quest.reward.treats
                                    ? `+${view.quest.reward.treats} угощ.`
                                    : null,
                                  view.quest.reward.tickets
                                    ? `+${view.quest.reward.tickets} 🎫`
                                    : null,
                                  view.quest.reward.eggId
                                    ? EGG_BY_ID[view.quest.reward.eggId].name
                                    : null,
                                  view.quest.reward.starTreats ? '★ Звёздн.' : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                              {view.isComplete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRecentActionNotice(
                                      `Квест «${view.quest?.title}» выполнен!`,
                                    );
                                    onClaimBearQuest(bear.id);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-2 border-[#14532D] font-display font-extrabold text-xs shrink-0 cursor-pointer"
                                >
                                  Забрать!
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="text-xs text-[#047857] font-extrabold">
                            Все задания этого медведя выполнены!
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              ) : questsSection === 'badges' ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] text-xs space-y-1">
                    <div className="flex items-center justify-between font-display font-extrabold text-[#3B2313]">
                      <span>Значки пасеки (Кадет → Грандмастер)</span>
                      <span className="font-num text-[#047857]">
                        {badgeBonuses.claimedTiersCount} / 40 рангов
                      </span>
                    </div>
                    <div className="text-[#78350F] font-medium">
                      Забирайте достигнутые ранги значков ради билетов, редких предметов и постоянных пассивных бонусов!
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

                    return (
                      <div
                        key={v.badge.id}
                        className="p-3.5 rounded-2xl border-[2.5px] bg-white space-y-2 shadow-2xs"
                        style={{
                          borderColor: v.nextClaimableTier ? '#10B981' : v.badge.color,
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display font-extrabold text-sm text-[#3B2313] flex items-center gap-1.5 flex-wrap">
                              <span
                                className="w-3.5 h-3.5 rounded-full inline-block border border-[#2D1B0E]/30 shrink-0"
                                style={{ backgroundColor: v.badge.color }}
                              />
                              <span>{v.badge.name}</span>
                              <span className="text-[11px] font-num px-1.5 py-0.5 rounded bg-[#FFF8E1] border border-[#D97706]/40 text-[#B45309]">
                                {v.activeTierDef ? v.activeTierDef.rankName : 'Новичок'}
                              </span>
                            </div>
                            <div className="text-xs font-medium text-[#78350F] mt-0.5">
                              {v.badge.description}
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                            {v.badge.tiers.map((t) => {
                              const claimed = t.tier <= v.claimedTier;
                              const reached = t.tier <= v.unlockedTier;
                              return (
                                <span
                                  key={t.tier}
                                  title={`${t.rankName} (${formatNum(t.target)}): ${t.bonusLabel}`}
                                  className={`text-sm leading-none ${
                                    claimed
                                      ? 'text-amber-500'
                                      : reached
                                        ? 'text-emerald-500'
                                        : 'text-[#D6D3D1]'
                                  }`}
                                >
                                  ★
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-num">
                            <span className="font-bold text-[#78350F]">
                              {allClaimed
                                ? 'Все ранги получены!'
                                : `Цель (${displayTier.rankName}): ${displayTier.bonusLabel}`}
                            </span>
                            <span className="font-extrabold text-[#3B2313]">
                              {formatNum(v.value)} / {formatNum(displayTier.target)}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/25">
                            <div
                              className="h-full transition-[width] duration-200"
                              style={{
                                width: `${allClaimed ? 100 : pct}%`,
                                backgroundColor: v.nextClaimableTier
                                  ? '#10B981'
                                  : v.badge.color,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-num">
                          <div className="font-bold text-[#047857]">
                            {v.activeTierDef
                              ? `Активно: ${v.activeTierDef.bonusLabel}`
                              : 'Активно: пока нет'}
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
                  <div className="p-4 rounded-2xl bg-gradient-to-b from-[#FFFBEB] to-[#FEF3C7] border-[2.5px] border-[#D97706] space-y-2.5 shadow-2xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-display font-extrabold text-[#92400E] uppercase tracking-wide">
                          Ранг Пчеловода ({masterySummary.rank.rank}/10)
                        </div>
                        <div className="font-display font-extrabold text-lg text-[#3B2313]">
                          {masterySummary.rank.title}
                        </div>
                      </div>
                      <div className="px-2.5 py-1 rounded-xl bg-white border-2 border-[#D97706] text-xs font-num font-extrabold text-[#B45309] shrink-0">
                        {masterySummary.points} MP
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-num">
                        <span className="font-bold text-[#78350F]">
                          {masterySummary.nextRank
                            ? `До ранга ${masterySummary.nextRank.rank} («${masterySummary.nextRank.title}»)`
                            : 'Максимальный ранг мастерства достигнут!'}
                        </span>
                        <span className="font-extrabold text-[#3B2313]">
                          {masterySummary.nextRank
                            ? `${masterySummary.points} / ${masterySummary.nextRank.requiredPoints} MP`
                            : 'MAX'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/30">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-[width] duration-200"
                          style={{ width: `${Math.round(masterySummary.progressRatio * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-num">
                      <div className="px-2 py-1.5 rounded-xl bg-white border border-[#D97706]/50 font-bold text-[#047857]">
                        +{Math.round(masterySummary.bonuses.pollenBonus * 100)}% пыльца
                      </div>
                      <div className="px-2 py-1.5 rounded-xl bg-white border border-[#D97706]/50 font-bold text-[#0284C7]">
                        +{Math.round(masterySummary.bonuses.capacityBonus * 100)}% рюкзак
                      </div>
                      <div className="px-2 py-1.5 rounded-xl bg-white border border-[#D97706]/50 font-bold text-[#B45309]">
                        +{Math.round(masterySummary.bonuses.convertBonus * 100)}% конверт.
                      </div>
                      <div className="px-2 py-1.5 rounded-xl bg-white border border-[#D97706]/50 font-bold text-[#BE123C]">
                        +{Math.round(masterySummary.bonuses.attackBonus * 100)}% атака
                      </div>
                    </div>
                  </div>

                  {/* Collection Index Card */}
                  <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-sm text-[#3B2313]">
                        Индекс коллекции
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-500 text-xs font-num font-extrabold text-emerald-800">
                        {collection.overallPercent}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-num">
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Виды пчёл</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.uniqueBeesOwned}/{collection.totalBeesSpecies} (★{collection.uniqueGiftedOwned})
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Поля</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.unlockedFieldsCount}/{collection.totalFieldsCount}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Снаряжение</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.unlockedGearCount}/{collection.totalGearCount}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Амулеты</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.amuletsOwned}/{collection.totalAmulets}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Значки</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.claimedBadgeTiers}/{collection.totalBadgeTiers}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/35 flex items-center justify-between">
                        <span className="font-bold text-[#78350F]">Стикеры</span>
                        <span className="font-extrabold text-[#3B2313]">
                          {collection.stackedStickers}/{collection.totalStickers}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Swarm Stat Summary */}
                  <div className="p-3.5 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2 shadow-2xs">
                    <div className="font-display font-extrabold text-sm text-[#3B2313]">
                      Итоговые характеристики роя
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-num">
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>Рюкзак</span>
                        <b className="text-[#3B2313]">{formatNum(playerStats.capacity)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>Конверт./с</span>
                        <b className="text-[#3B2313]">{formatNum(playerStats.convertRatePerSec)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>Коэф. сбора</span>
                        <b className="text-[#3B2313]">×{playerStats.gatherCoeff.toFixed(2)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>Атака роя</span>
                        <b className="text-[#BE123C]">×{playerStats.attackMult.toFixed(2)}</b>
                      </div>
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>HP / Защита</span>
                        <b className="text-[#047857]">
                          {playerStats.maxHp} · {Math.round(playerStats.defenseRatio * 100)}%
                        </b>
                      </div>
                      <div className="flex items-center justify-between text-[#78350F]">
                        <span>Крит</span>
                        <b className="text-[#B45309]">
                          {Math.round(playerStats.critChance * 100)}% (×{playerStats.critMultiplier.toFixed(1)})
                        </b>
                      </div>
                      <div className="col-span-2 flex items-center justify-between pt-1 border-t border-amber-100 text-[11px] font-bold">
                        <span className="text-[#57534E]">Белая ×{playerStats.whiteMult.toFixed(2)}</span>
                        <span className="text-[#0284C7]">Синяя ×{playerStats.blueMult.toFixed(2)}</span>
                        <span className="text-[#E11D48]">Красная ×{playerStats.redMult.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* 16 Meta Milestones */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="font-display font-extrabold text-sm text-[#3B2313]">
                        Вехи мастерства ({masterySummary.claimedMilestones}/{masterySummary.totalMilestones})
                      </span>
                      <span className="text-[11px] font-num font-bold text-[#78350F]">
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
                          className="p-3.5 rounded-2xl border-[2.5px] bg-white space-y-2 shadow-2xs"
                          style={{
                            borderColor: v.claimed
                              ? '#A8A29E'
                              : v.reached
                                ? '#10B981'
                                : '#D97706',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-sm text-[#3B2313]">
                                {v.def.title}
                              </div>
                              <div className="text-xs font-medium text-[#78350F]">
                                {v.def.description}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-[#FFFBEB] border border-[#D97706]/50 text-[11px] font-num font-extrabold text-[#B45309] shrink-0">
                              +{v.def.masteryPoints} MP
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-num">
                              <span className="font-bold text-[#78350F]">Прогресс</span>
                              <span className="font-extrabold text-[#3B2313]">
                                {formatNum(Math.min(v.value, v.def.target))} / {formatNum(v.def.target)}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/25">
                              <div
                                className={`h-full transition-[width] duration-200 ${
                                  v.reached ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs font-num">
                            <div className="font-bold text-[#78350F] truncate">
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
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-stone-100 border border-stone-300 text-stone-600 font-display font-extrabold text-[11px] shrink-0">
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
                              <span className="text-[11px] font-bold text-[#92400E] shrink-0">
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
