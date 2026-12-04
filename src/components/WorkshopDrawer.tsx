import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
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
  getBackpackCapacity,
  getBeequipScale,
  getBlenderSpeedMultiplier,
  getBlenderSpeedupTicketCost,
  getClaimableBadgesCount,
  getCogAmuletEligibleTier,
  getCollectionProgress,
  getCurrentBackpack,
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
  AmuletSvgIcon,
  BackpackSvgIcon,
  BadgeMedalSvgIcon,
  BeeAvatarIcon,
  BeequipSvgIcon,
  BeequipTabSvgIcon,
  BeltSvgIcon,
  BlenderTabSvgIcon,
  BootsSvgIcon,
  CogIcon,
  GuardSvgIcon,
  HotbarItemSvgIcon,
  ItemSvgIcon,
  MaskSvgIcon,
  PlanterSvgIcon,
  PlanterTabSvgIcon,
  SprinklerSvgIcon,
  StickerSvgIcon,
  TicketIcon,
  ToolSvgIcon,
  TreatSvgIcon,
} from './Icons';
import { HivePanel } from './HivePanel';
import { TAB_META, type WorkshopTab } from './HudOverlay';
import {
  Badge,
  BUY_BTN_DISABLED,
  BUY_BTN_READY,
  Button,
  Card,
  Chip,
  EQUIP_BTN,
  EQUIPPED_BADGE,
  ProgressBar,
  SectionTitle,
  StatRow,
  type CardTone,
} from './ui';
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
  { tone: CardTone; labelColor: string }
> = {
  common: {
    tone: 'default',
    labelColor: 'text-[#CDB68A]',
  },
  rare: {
    tone: 'info',
    labelColor: 'text-[#4DB8FF]',
  },
  epic: {
    tone: 'gold',
    labelColor: 'text-[#FFC83D]',
  },
  legendary: {
    tone: 'info',
    labelColor: 'text-[#75CAFF]',
  },
  mythic: {
    tone: 'mythic',
    labelColor: 'text-[#D58CFF]',
  },
  event: {
    tone: 'success',
    labelColor: 'text-[#3DDC6B]',
  },
};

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
    <motion.aside
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      aria-label={titles[tab]}
      className={`fixed top-[92px] md:top-[102px] bottom-20 left-2.5 md:left-3.5 z-20 w-[calc(100%-20px)] ${
        hasSelectedInspector
          ? 'md:w-[calc(50%-18px)] lg:w-[min(740px,calc(100%-520px))] max-w-[740px]'
          : 'max-w-[760px]'
      } chunky-panel rounded-2xl flex flex-col overflow-hidden pointer-events-auto text-[#FFF4D6]`}
    >
      {/* Chunky Honeycomb Header + Red Close Button */}
      <div className="chunky-header flex items-center justify-between px-5 py-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-display font-extrabold text-base md:text-lg text-[#FFF4D6] hud-text-shadow tracking-tight">
            {titles[tab]}
          </h2>
          <Badge tone="gold" size="md">
            {formatNum(save.honey)} мёда · {save.tickets} 🎫
          </Badge>
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="!px-2 !py-1.5"
        >
          <X className="w-4.5 h-4.5" />
        </Button>
      </div>

      {/* 4 Main Sub-Tabs */}
      <div className="px-4 pt-2.5 pb-2.5 border-b-2 border-[#6E4B2E] bg-[#23150C] shrink-0">
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#180E08] border border-[#6E4B2E]/60">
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
                    ? 'bg-gradient-to-b from-[#FFE066] to-[#F5B731] text-[#2A1809] shadow-[0_2px_0_#9E6B10] font-extrabold'
                    : 'text-[#CDB68A] hover:text-[#FFF4D6] hover:bg-[#2F1D11]'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? 'text-[#2A1809]' : ''}`} />
                <span className="text-[13px] font-display font-bold truncate hidden sm:inline">
                  {shortLabel}
                </span>
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#3DDC6B] text-[#0C2B14] font-num font-black text-xs flex items-center justify-center leading-none shadow-sm border-2 border-[#23150C]">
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
          <Card tone="success" radius="md" className="px-3.5 py-2.5 text-[13px] font-bold text-[#3DDC6B] font-num">
            {recentActionNotice}
          </Card>
        )}

        {/* TAB 1: SWARM & ENLARGED HIVE */}
        {tab === 'swarm' && (
          <HivePanel
            save={save}
            currentFieldId={currentFieldId}
            hud={hud}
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
            <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#1A0F08] border-2 border-[#6E4B2E]">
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
                          ? 'bg-[#0C2538] text-[#75CAFF] shadow-sm ring-2 ring-[#4DB8FF]'
                          : 'bg-[#162133] text-[#75CAFF] hover:bg-[#0C2538]'
                        : active
                          ? 'bg-[#3D2717] text-[#FFF4D6] shadow-[0_2px_0_#1D1108] ring-2 ring-[#FFC83D]'
                          : 'bg-[#28180E] text-[#CDB68A] hover:bg-[#352113] hover:text-[#FFF4D6]'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        st.roboStyle
                          ? 'bg-[#082F49] border border-[#4DB8FF]/45'
                          : active
                            ? 'bg-[#54341C] border border-[#FFC83D]/70'
                            : 'bg-[#1C1009] border border-[#6E4B2E]'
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
                              ? 'text-[#4DB8FF]'
                              : active
                                ? 'text-[#FFC83D]'
                                : 'text-[#CDB68A]'
                          }`}
                        >
                          {st.meta}
                        </div>
                      )}
                    </div>
                    {st.alert && (
                      <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#3DDC6B] ring-2 ring-[#23150C]" />
                    )}
                  </button>
                );
              })}
            </div>

            {shopSection === 'tools' && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#CDB68A]">
                  <ShoppingBag className="w-4 h-4 text-[#FFC83D] shrink-0" />
                  <span>Инструмент собирает пыльцу перед героем.</span>
                </div>
                {TOOLS.map((tool) => {
                  const unlocked = save.unlockedTools.includes(tool.id);
                  const equipped = save.toolId === tool.id;
                  const canAfford = save.honey >= tool.cost;
                  return (
                    <Card
                      key={tool.id}
                      tone={equipped ? 'gold' : unlocked ? 'success' : 'default'}
                      className="flex items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                          <ToolSvgIcon toolId={tool.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-[15px] text-[#FFF4D6] leading-snug">
                            {tool.name}
                          </div>
                          <div className="text-[13px] font-bold text-[#3DDC6B] font-num">
                            Сила {tool.power} · {tool.cooldown.toFixed(2)}с
                          </div>
                          <div className="text-[13px] text-[#CDB68A] leading-snug">
                            {tool.shapeLabel}
                          </div>
                          {tool.passiveDesc && (
                            <div className="text-[13px] font-bold text-[#D58CFF] leading-snug mt-0.5">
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
                    </Card>
                  );
                })}
              </section>
            )}

            {shopSection === 'backpacks' && (() => {
              const currentBp = getCurrentBackpack(save);
              const totalCapacity = getBackpackCapacity(save);
              const maxBpCapacity = BACKPACKS[BACKPACKS.length - 1]?.capacity ?? 1;

              return (
                <section className="space-y-3" data-testid="shop-backpacks-section">
                  <Card tone="gold" className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#F5B731]/70 flex items-center justify-center shrink-0">
                        <BackpackSvgIcon backpackId={currentBp.id} className="w-9 h-9" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-display font-bold text-[#FFC83D] uppercase tracking-wider">
                          Текущий рюкзак: {currentBp.name}
                        </div>
                        <div className="font-display font-extrabold text-sm text-[#FFF4D6] font-num">
                          База: {formatNum(currentBp.capacity)} · С бонусами: {formatNum(totalCapacity)}
                        </div>
                      </div>
                    </div>
                    <Badge tone="gold" size="md" className="font-num">
                      Открыто {save.unlockedBackpacks.length}/{BACKPACKS.length}
                    </Badge>
                  </Card>

                  {BACKPACKS.map((bp, idx) => {
                    const unlocked = save.unlockedBackpacks.includes(bp.id);
                    const equipped = save.backpackId === bp.id;
                    const canAfford = save.honey >= bp.cost;
                    const honeyShortfall = Math.max(0, bp.cost - save.honey);
                    const prevCap = idx > 0 ? BACKPACKS[idx - 1].capacity : bp.capacity;
                    const ratioLabel =
                      idx > 0
                        ? `×${(bp.capacity / Math.max(1, prevCap)).toFixed(1)} к пред.`
                        : 'Старт';
                    const deltaFromCurrent = bp.capacity - currentBp.capacity;
                    const maxSharePct = Math.max(
                      0,
                      Math.min(100, (bp.capacity / Math.max(1, maxBpCapacity)) * 100),
                    );
                    const maxShareLabel =
                      maxSharePct >= 1 ? `${Math.round(maxSharePct)}%` : `${maxSharePct.toFixed(2)}%`;

                    return (
                      <Card
                        key={bp.id}
                        tone={equipped ? 'gold' : unlocked ? 'success' : 'default'}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0 shadow-inner">
                            <BackpackSvgIcon
                              backpackId={bp.id}
                              className="w-12 h-12 sm:w-14 sm:h-14"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display font-extrabold text-[15px] text-[#FFF4D6] leading-snug">
                                {bp.name}
                              </span>
                              <Badge tone={idx > 0 ? 'info' : 'neutral'} size="sm" className="font-num">
                                {ratioLabel}
                              </Badge>
                              {!equipped && (
                                <Badge
                                  tone={deltaFromCurrent > 0 ? 'success' : 'neutral'}
                                  size="sm"
                                  className="font-num"
                                >
                                  {deltaFromCurrent > 0
                                    ? `+${formatNum(deltaFromCurrent)} к текущему`
                                    : deltaFromCurrent < 0
                                      ? `${formatNum(deltaFromCurrent)} к текущему`
                                      : 'Равно текущему'}
                                </Badge>
                              )}
                            </div>

                            <div className="text-[13px] font-bold text-[#3DDC6B] font-num">
                              Вместимость: {formatNum(bp.capacity)} пыльцы
                            </div>

                            <div className="space-y-1">
                              <ProgressBar
                                value={bp.capacity}
                                max={maxBpCapacity}
                                tone={equipped ? 'gold' : unlocked ? 'success' : 'info'}
                                height="sm"
                              />
                              <div className="flex items-center justify-between text-[11px] font-num text-[#CDB68A]">
                                <span>Прогресс до макс. рюкзака</span>
                                <span className="font-bold text-[#FFF4D6]">{maxShareLabel}</span>
                              </div>
                            </div>

                            <div className="text-[13px] text-[#CDB68A] leading-snug">
                              {bp.description}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
                          {equipped ? (
                            <Badge tone="gold" size="md">
                              <Check className="w-3.5 h-3.5" />
                              Надето
                            </Badge>
                          ) : unlocked ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setRecentActionNotice(
                                  `Надет рюкзак: ${bp.name} (${formatNum(bp.capacity)})`,
                                );
                                onBuyOrEquipBackpack(bp.id);
                              }}
                            >
                              Надеть
                            </Button>
                          ) : (
                            <>
                              <Button
                                variant="buy"
                                size="sm"
                                disabled={!canAfford}
                                onClick={() => {
                                  setRecentActionNotice(
                                    `Куплен рюкзак ${bp.name}: ${formatNum(bp.capacity)} пыльцы!`,
                                  );
                                  onBuyOrEquipBackpack(bp.id);
                                }}
                              >
                                {formatNum(bp.cost)} мёда
                              </Button>
                              {!canAfford && (
                                <span className="text-[11px] font-num font-bold text-[#FF8A8E] text-right">
                                  Не хватает {formatNum(honeyShortfall)} мёда
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </section>
              );
            })()}

            {shopSection === 'sprinklers' && (
              <section className="space-y-2.5">
                <div className="text-[13px] font-semibold text-[#4DB8FF]">
                  Ставьте спринклер в поле клавишей <span className="font-bold text-[#FFF4D6]">[1]</span> — он поливает и собирает пыльцу.
                </div>
                {SPRINKLERS.map((sp) => {
                  const unlocked = save.unlockedSprinklers.includes(sp.id);
                  const equipped = save.sprinklerId === sp.id;
                  const canAfford = save.honey >= sp.cost;
                  return (
                    <Card
                      key={sp.id}
                      tone={equipped ? 'info' : unlocked ? 'success' : 'default'}
                      className="flex items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-[#0D2134] border-2 border-[#4DB8FF]/60 flex items-center justify-center shrink-0">
                          <SprinklerSvgIcon sprinklerId={sp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-[15px] text-[#FFF4D6] leading-snug">
                            {sp.name}
                          </div>
                          <div className="text-[13px] font-bold text-[#4DB8FF] font-num">
                            Лимит {sp.maxPlaced} шт. · {sp.powerPerSec}/с · Рост ×{sp.regrowBoost}
                          </div>
                          <div className="text-[13px] text-[#CDB68A] leading-snug">
                            {sp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <Badge tone="info" size="md">
                          <Check className="w-3.5 h-3.5" />
                          Выбран
                        </Badge>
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
                    </Card>
                  );
                })}
              </section>
            )}

            {shopSection === 'gear' && (
              <section className="space-y-4">
                <div className="text-[13px] font-semibold text-[#CDB68A]">
                  Снаряжение усиливает сбор, скорость, атаку роя, защиту и вместимость.
                </div>

                {/* Active Equipment Sets Banner */}
                {(() => {
                  const activeSets = getActiveEquipmentSets(save);
                  return (
                    <Card tone={activeSets.length > 0 ? 'success' : 'subtle'} className="p-3.5 space-y-2 text-[13px]">
                      <div className="font-display font-bold text-[#FFF4D6] flex items-center justify-between gap-2">
                        <span>Комплекты экипировки</span>
                        <Badge tone={activeSets.length > 0 ? 'success' : 'neutral'} className="font-num">
                          Активно: {activeSets.length}/4
                        </Badge>
                      </div>
                      {activeSets.length === 0 ? (
                        <div className="text-[#CDB68A]">
                          Надевайте сочетающиеся маски, щиты, пояса и ботинки для бонуса комплекта!
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {activeSets.map((s) => (
                            <div
                              key={s.id}
                              className="px-2.5 py-1.5 rounded-lg bg-[#0C2616] border border-[#3DDC6B]/45 text-[#86EFAC] font-semibold"
                            >
                              <span className="font-bold text-[#FFF4D6]">{s.name}:</span> {s.description}
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })()}

                {/* Shoulder Guards */}
                <div className="space-y-2 pt-1">
                  <SectionTitle
                    icon={<Shield className="w-4 h-4 text-[#FF8A8E]" />}
                    className="text-[#FF8A8E]"
                  >
                    Наплечники / Щиты ({(save.unlockedGuards ?? []).length}/{GUARDS.length})
                  </SectionTitle>
                  {GUARDS.map((guard) => {
                    const unlocked = (save.unlockedGuards ?? []).includes(guard.id);
                    const equipped = save.guardId === guard.id;
                    const canAfford = save.honey >= guard.cost;
                    const priceParts = [`${formatNum(guard.cost)} мёда`];
                    return (
                      <Card
                        key={guard.id}
                        tone={equipped ? 'gold' : unlocked ? 'success' : 'default'}
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <GuardSvgIcon guardId={guard.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] leading-snug">
                              {guard.name}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug mt-0.5">
                              {guard.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <Badge tone="gold" className="shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </Badge>
                        ) : unlocked ? (
                          <Button
                            variant="info"
                            size="sm"
                            onClick={() => {
                              setRecentActionNotice(`Надет щит: ${guard.name}`);
                              onBuyOrEquipGuard(guard.id);
                            }}
                          >
                            Надеть
                          </Button>
                        ) : (
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплен и надет: ${guard.name}`);
                              onBuyOrEquipGuard(guard.id);
                            }}
                          >
                            {priceParts.join(' + ')}
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>

                {/* Masks */}
                <div className="space-y-2 pt-3 border-t-2 border-[#6E4B2E]">
                  <SectionTitle className="text-[#FFC83D]">
                    Маски ({save.unlockedMasks.length}/{MASKS.length})
                  </SectionTitle>
                  {MASKS.map((mask) => {
                    const unlocked = save.unlockedMasks.includes(mask.id);
                    const equipped = save.maskId === mask.id;
                    const canAfford = save.honey >= mask.cost;
                    return (
                      <Card
                        key={mask.id}
                        tone={equipped ? 'gold' : unlocked ? 'success' : 'default'}
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <MaskSvgIcon maskId={mask.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] leading-snug">
                              {mask.name}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug mt-0.5">
                              {mask.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <Badge tone="gold" className="shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </Badge>
                        ) : unlocked ? (
                          <Button
                            variant="info"
                            size="sm"
                            onClick={() => {
                              setRecentActionNotice(`Надета маска: ${mask.name}`);
                              onBuyOrEquipMask(mask.id);
                            }}
                          >
                            Надеть
                          </Button>
                        ) : (
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплена и надета: ${mask.name}`);
                              onBuyOrEquipMask(mask.id);
                            }}
                          >
                            {formatNum(mask.cost)} мёда
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>

                {/* Boots */}
                <div className="space-y-2 pt-3 border-t-2 border-[#6E4B2E]">
                  <SectionTitle className="text-[#4DB8FF]">
                    Ботинки ({save.unlockedBoots.length}/{BOOTS.length})
                  </SectionTitle>
                  {BOOTS.map((boots) => {
                    const unlocked = save.unlockedBoots.includes(boots.id);
                    const equipped = save.bootsId === boots.id;
                    const canAfford = save.honey >= boots.cost;
                    return (
                      <Card
                        key={boots.id}
                        tone={equipped ? 'info' : unlocked ? 'success' : 'default'}
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#0D2134] border-2 border-[#4DB8FF]/60 flex items-center justify-center shrink-0">
                            <BootsSvgIcon bootsId={boots.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] leading-snug">
                              {boots.name}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug mt-0.5">
                              {boots.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <Badge tone="info" className="shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </Badge>
                        ) : unlocked ? (
                          <Button
                            variant="info"
                            size="sm"
                            onClick={() => {
                              setRecentActionNotice(`Надеты: ${boots.name}`);
                              onBuyOrEquipBoots(boots.id);
                            }}
                          >
                            Надеть
                          </Button>
                        ) : (
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплены и надеты: ${boots.name}`);
                              onBuyOrEquipBoots(boots.id);
                            }}
                          >
                            {formatNum(boots.cost)} мёда
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>

                {/* Belts */}
                <div className="space-y-2 pt-3 border-t-2 border-[#6E4B2E]">
                  <SectionTitle className="text-[#3DDC6B]">
                    Пояса ({save.unlockedBelts.length}/{BELTS.length})
                  </SectionTitle>
                  {BELTS.map((belt) => {
                    const unlocked = save.unlockedBelts.includes(belt.id);
                    const equipped = save.beltId === belt.id;
                    const canAfford = save.honey >= belt.cost;
                    return (
                      <Card
                        key={belt.id}
                        tone={equipped ? 'success' : unlocked ? 'success' : 'default'}
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-[#0C2616] border-2 border-[#3DDC6B]/60 flex items-center justify-center shrink-0">
                            <BeltSvgIcon beltId={belt.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] leading-snug">
                              {belt.name}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug mt-0.5">
                              {belt.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <Badge tone="success" className="shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Надето
                          </Badge>
                        ) : unlocked ? (
                          <Button
                            variant="info"
                            size="sm"
                            onClick={() => {
                              setRecentActionNotice(`Надет пояс: ${belt.name}`);
                              onBuyOrEquipBelt(belt.id);
                            }}
                          >
                            Надеть
                          </Button>
                        ) : (
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canAfford}
                            onClick={() => {
                              setRecentActionNotice(`Куплен и надет: ${belt.name}`);
                              onBuyOrEquipBelt(belt.id);
                            }}
                          >
                            {formatNum(belt.cost)} мёда
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>

                {/* Amulets Forge & Summary */}
                <div className="space-y-2 pt-3 border-t-2 border-[#6E4B2E]">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <SectionTitle className="text-[#D58CFF]">
                      Амулеты пасеки
                    </SectionTitle>
                    <span className="text-[12px] font-num font-bold text-[#CDB68A]">
                      {formatAmuletBonusesSummary(getAmuletBonuses(save))}
                    </span>
                  </div>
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
                      <Card
                        key={kind}
                        tone={equipped ? 'mythic' : 'default'}
                        className="p-3.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <AmuletSvgIcon
                              kind={kind}
                              tier={equipped?.tier ?? 1}
                              color={equipped ? undefined : meta.color}
                              className="w-9 h-9"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{meta.name}</span>
                              {equipped && (
                                <Badge tone="mythic" className="font-num">
                                  {equipped.tierName} (ролл #{equipped.rolls})
                                </Badge>
                              )}
                            </div>
                            <div className="text-[13px] font-semibold text-[#3DDC6B] mt-0.5">
                              {equipped ? formatAmuletBonusesSummary(equipped.bonuses) : eligibleText}
                            </div>
                          </div>
                        </div>
                        {kind === 'shell' ? (
                          <Badge tone={equipped ? 'success' : 'neutral'} className="whitespace-nowrap shrink-0">
                            {equipped ? 'Трофей босса' : 'Дроп с боссов'}
                          </Badge>
                        ) : (
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canForge}
                            onClick={() => onForgeAmulet(kind)}
                          >
                            {equipped ? `Реролл · ${costLabel}` : costLabel}
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>

                {/* Stickers Ticket Shop */}
                <div
                  data-testid="shop-stickers-section"
                  className="pt-3 border-t-2 border-[#6E4B2E] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <SectionTitle
                      icon={<TicketIcon className="w-4 h-4 text-[#D58CFF]" />}
                      className="text-[#D58CFF]"
                    >
                      Стикеры коллекции (за билеты)
                    </SectionTitle>
                    <Badge tone="mythic" className="font-num">
                      В стопке: {save.stickers?.stacked?.length ?? 0}/{STICKERS.length}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {STICKERS.map((st) => {
                      const cost = getStickerTicketPrice(st);
                      const owned = getStickerCount(save, st.id);
                      const stacked = isStickerStacked(save, st.id);
                      const canBuy = save.tickets >= cost;
                      const rarityTone =
                        st.rarity === 'legendary'
                          ? 'text-[#4DB8FF]'
                          : st.rarity === 'epic'
                            ? 'text-[#D58CFF]'
                            : st.rarity === 'rare'
                              ? 'text-[#7DD3FC]'
                              : 'text-[#CDB68A]';

                      return (
                        <Card
                          key={st.id}
                          tone={stacked ? 'success' : 'default'}
                          className="p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 flex items-center justify-center shrink-0"
                              style={{ borderColor: st.color }}
                            >
                              <StickerSvgIcon stickerId={st.id} className="w-8 h-8" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[14px] text-[#FFF4D6] truncate">
                                {st.name}
                              </div>
                              <div className={`text-[11px] font-bold ${rarityTone}`}>
                                {st.rarityLabel} · {st.stackBonusLabel}
                              </div>
                              <div className="text-[11px] font-num font-semibold text-[#3DDC6B]">
                                {stacked
                                  ? `В стопке${owned > 0 ? ` · запас ${owned}` : ''}`
                                  : owned > 0
                                    ? `В сумке: ${owned} шт.`
                                    : 'Ещё не собран'}
                              </div>
                            </div>
                          </div>

                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!canBuy || !onBuySticker}
                            onClick={() => {
                              setRecentActionNotice(`Куплен стикер: ${st.name}`);
                              onBuySticker?.(st.id);
                            }}
                            className="font-num shrink-0"
                          >
                            {cost} 🎫
                          </Button>
                        </Card>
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
                  <Card tone="default" className="p-3.5 space-y-2.5 text-[13px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-display font-bold text-[#3DDC6B]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sprout className="w-4 h-4 shrink-0" />
                        <span>Активные плантаторы: {activePlanters.length}/{MAX_ACTIVE_PLANTERS}</span>
                      </span>
                      {curField && targetFieldNectar ? (
                        <span className="text-[13px] font-semibold text-[#CDB68A]">
                          Текущее поле: {curField.shortName} ({targetFieldNectar.shortName})
                        </span>
                      ) : unlockedFreeFields.length > 0 && targetField ? (
                        <label className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#CDB68A]">
                          <span>Поле:</span>
                          <select
                            aria-label="Поле для посадки плантатора"
                            value={targetField.id}
                            onChange={(e) => setSelectedPlanterFieldId(e.target.value as FieldId)}
                            className="px-2 py-1 rounded-lg bg-[#1C1009] border-2 border-[#6E4B2E] text-[#FFF4D6] font-display font-bold text-xs cursor-pointer focus:outline-none focus:border-[#FFC83D]"
                          >
                            {unlockedFreeFields.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.shortName} ({NECTAR_BY_ID[FIELD_NECTAR_MAP[f.id]].shortName})
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <span className="text-[13px] font-semibold text-[#FFC83D]">
                          Нет свободных полей для посадки
                        </span>
                      )}
                    </div>

                    {activePlanters.length === 0 ? (
                      <div className="text-[#CDB68A]">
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
                            <Card
                              key={entry.slot}
                              tone={ready ? 'success' : 'subtle'}
                              className="p-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                                <PlanterSvgIcon
                                  planterId={entry.planterId as PlanterId}
                                  ready={ready}
                                  className="w-8 h-8"
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center justify-between gap-1 text-[13px] font-bold text-[#FFF4D6]">
                                  <span>
                                    {pDef?.name ?? entry.planterId} · {fDef?.shortName ?? entry.fieldId}
                                  </span>
                                  <span className={`font-num shrink-0 ${ready ? 'text-[#3DDC6B]' : 'text-[#FFC83D]'}`}>
                                    {ready ? 'Готово!' : `${remSec}с (${pct}%)`}
                                  </span>
                                </div>
                                <ProgressBar
                                  value={pct}
                                  max={100}
                                  tone={ready ? 'success' : 'gold'}
                                  height="sm"
                                />
                                <div className="text-xs text-[#CDB68A] font-semibold">
                                  Нектар: {nDef?.name ?? 'Нектар'} · Бонус поля: <span className="text-[#3DDC6B]">+{bonusPct}%</span> пыльцы
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {ready && (
                                  <Button
                                    variant="info"
                                    size="sm"
                                    onClick={() => {
                                      setRecentActionNotice(`Собран ${pDef?.name ?? 'плантатор'}!`);
                                      onHarvestPlanter(entry.slot);
                                    }}
                                  >
                                    Собрать!
                                  </Button>
                                )}
                                {onReclaimPlanter && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setRecentActionNotice(`Убран плантатор: ${pDef?.name ?? 'плантатор'}`);
                                      onReclaimPlanter(entry.slot);
                                    }}
                                    title={
                                      pDef?.consumable
                                        ? 'Убрать одноразовый плантатор с поля (без урожая)'
                                        : 'Вернуть многоразовый плантатор в инвентарь'
                                    }
                                  >
                                    Убрать
                                  </Button>
                                )}
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  {/* Nectars Overview */}
                  <div className="space-y-2">
                    <SectionTitle>
                      Нектары (до {Math.round(NECTAR_CAP_SEC / 3600)} ч запаса)
                    </SectionTitle>
                    <Card tone="subtle" className="divide-y divide-[#6E4B2E] p-0 overflow-hidden">
                      {NECTARS.map((nec) => {
                        const sec = Math.max(0, save.nectars?.[nec.id] ?? 0);
                        const mins = Math.floor(sec / 60);
                        const pct = Math.min(100, Math.round((sec / NECTAR_CAP_SEC) * 100));
                        return (
                          <div key={nec.id} className="p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[13px]">
                              <span className="font-display font-bold text-[#FFF4D6] flex items-center gap-1.5">
                                <span
                                  className="w-3 h-3 rounded-full inline-block shrink-0 border border-white/30"
                                  style={{ backgroundColor: nec.color }}
                                />
                                <span>{nec.name}</span>
                              </span>
                              <span className="font-num font-bold text-[#FFC83D]">
                                {sec > 0 ? `${mins} мин (${pct}%)` : 'Нет'}
                              </span>
                            </div>
                            <ProgressBar
                              value={pct}
                              max={100}
                              tone={sec > 0 ? 'gold' : 'info'}
                              height="sm"
                            />
                            <div className="text-[13px] text-[#CDB68A]">
                              {nec.description}
                            </div>
                          </div>
                        );
                      })}
                    </Card>
                  </div>

                  {/* Planter Catalog */}
                  <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                    <SectionTitle>
                      Магазин плантаторов
                    </SectionTitle>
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
                        <Card
                          key={p.id}
                          tone={planted ? 'success' : reusableOwned ? 'gold' : 'default'}
                          className="p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-13 h-13 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                              <PlanterSvgIcon planterId={p.id} className="w-10 h-10" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                                <span>{p.name}</span>
                                <Badge tone={planted ? 'success' : owned > 0 ? 'gold' : 'neutral'} className="font-num">
                                  {p.consumable ? `В сумке: ${owned}` : planted ? 'Посажен' : owned > 0 ? 'Куплен' : 'Многораз.'}
                                </Badge>
                              </div>
                              <div className="text-[13px] text-[#CDB68A] mt-0.5">
                                {p.description}
                              </div>
                              <div className="text-[13px] font-num font-bold text-[#3DDC6B] mt-1">
                                Рост {p.durationSec}с · Нектар ×{p.nectarMult} · Добыча ×{p.lootMult}
                                {ingLabels.length > 0 ? ` · ${ingLabels.join(', ')}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {reusableOwned ? (
                              <Badge tone={planted ? 'success' : 'gold'}>
                                <Check className="w-3.5 h-3.5" />
                                {planted ? 'На поле' : 'В наличии'}
                              </Badge>
                            ) : (
                              <Button
                                variant="buy"
                                size="sm"
                                disabled={!canBuy}
                                onClick={() => {
                                  setRecentActionNotice(`Куплен плантатор: ${p.name}`);
                                  onBuyPlanter(p.id);
                                }}
                              >
                                {priceParts.join(' + ')}
                              </Button>
                            )}

                            <Button
                              variant="info"
                              size="sm"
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
                            >
                              {curField
                                ? 'Посадить здесь'
                                : targetField
                                  ? `Посадить (${targetField.shortName})`
                                  : 'Посадить'}
                            </Button>
                          </div>
                        </Card>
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
                  <Card tone="info" className="p-3.5 space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#0D2134] border-2 border-[#4DB8FF]/60 flex items-center justify-center shrink-0">
                        <BlenderTabSvgIcon className="w-9 h-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center justify-between gap-2">
                          <span>Лаборатория Блендера</span>
                          <Badge tone="info" className="font-num">
                            Скорость +{speedPct}%
                          </Badge>
                        </div>
                        <div className="text-[13px] text-[#CDB68A]">
                          Блендер варит бусты в реальном времени и оффлайн. Одарённые пчёлы ускоряют варку!
                        </div>
                      </div>
                    </div>

                    {job && jobOutDef && jobRecipe && (
                      <Card tone={jobReady ? 'success' : 'subtle'} className="p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[13px] font-display font-bold text-[#FFF4D6]">
                          <span className="flex items-center gap-2">
                            <ItemSvgIcon itemId={jobRecipe.outputItemId} className="w-6 h-6 shrink-0" />
                            <span>
                              {jobOutDef.name} ×{jobRecipe.outputCount * job.count}
                            </span>
                          </span>
                          <span className={`font-num ${jobReady ? 'text-[#3DDC6B]' : 'text-[#4DB8FF]'}`}>
                            {jobReady ? 'Готово!' : `${Math.ceil(jobRemSec)}с (${jobPct}%)`}
                          </span>
                        </div>
                        <ProgressBar
                          value={jobReady ? 100 : jobPct}
                          max={100}
                          tone={jobReady ? 'success' : 'info'}
                          height="sm"
                        />
                        <div className="flex items-center justify-end gap-2">
                          {jobReady ? (
                            <Button
                              variant="info"
                              size="sm"
                              onClick={() => {
                                setRecentActionNotice(
                                  `Забрано из блендера: ${jobOutDef.name} ×${jobRecipe.outputCount * job.count}`,
                                );
                                onCollectBlenderCraft();
                              }}
                            >
                              Забрать!
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={save.tickets < speedupTickets}
                              onClick={() => {
                                setRecentActionNotice('Блендер ускорен мгновенно!');
                                onSpeedUpBlender();
                              }}
                              className="font-num"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Ускорить · {speedupTickets} 🎫</span>
                            </Button>
                          )}
                        </div>
                      </Card>
                    )}
                  </Card>

                  {/* Crafting Materials Strip */}
                  <Card tone="subtle" className="p-3.5 space-y-2 text-[13px]">
                    <SectionTitle>
                      Материалы и ресурсы в сумке
                    </SectionTitle>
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
                          <Chip
                            key={matId}
                            tone={count > 0 ? 'gold' : 'neutral'}
                            title={def.description}
                          >
                            <ItemSvgIcon itemId={matId} className="w-4 h-4 shrink-0" />
                            <span>{def.shortName}: <b className={count > 0 ? 'text-[#3DDC6B]' : 'text-[#CDB68A]'}>{count}</b></span>
                          </Chip>
                        );
                      })}
                    </div>
                  </Card>

                  {/* Blender Crafting Recipes */}
                  <div className="space-y-2.5 pt-2 border-t-2 border-[#6E4B2E]">
                    <SectionTitle
                      icon={<FlaskConical className="w-4 h-4 text-[#FFC83D]" />}
                    >
                      Блендер — Крафт ({BLENDER_RECIPES.length} рецептов)
                    </SectionTitle>

                    {BLENDER_RECIPES.map((recipe) => {
                      const outDef = UNIFIED_ITEM_DEFS[recipe.outputItemId];
                      const ownedOut = getItemCount(save, recipe.outputItemId);
                      const busy = Boolean(job);
                      const can1 = !busy && canCraftRecipe(save, recipe.id, 1);
                      const can5 = !busy && canCraftRecipe(save, recipe.id, 5);
                      const adjSec = Math.max(2, Math.round(recipe.durationSec / speedMult));
                      return (
                        <Card
                          key={recipe.id}
                          tone={can1 ? 'default' : 'subtle'}
                          className="p-3.5 space-y-2"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                              <ItemSvgIcon itemId={recipe.outputItemId} className="w-8 h-8" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                                <span>
                                  {outDef.name} ×{recipe.outputCount}
                                </span>
                                <span className="text-[13px] font-num text-[#3DDC6B]">
                                  (есть {ownedOut})
                                </span>
                                <Badge tone="info" className="font-num">
                                  <Clock className="w-3 h-3" />
                                  {adjSec}с
                                </Badge>
                              </div>
                              <div className="text-[13px] text-[#CDB68A] mt-0.5">
                                {recipe.description}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-num font-bold">
                            <Chip tone={save.honey >= recipe.honeyCost ? 'success' : 'danger'}>
                              {formatNum(recipe.honeyCost)} мёда
                            </Chip>
                            {Object.entries(recipe.ingredients).map(([ingId, req]) => {
                              if (!req) return null;
                              const have = getItemCount(save, ingId);
                              const iDef = UNIFIED_ITEM_DEFS[ingId as ItemId];
                              const met = have >= req;
                              return (
                                <Chip key={ingId} tone={met ? 'success' : 'danger'}>
                                  <ItemSvgIcon itemId={ingId as ItemId} className="w-3.5 h-3.5 shrink-0" />
                                  <span>{iDef?.shortName ?? ingId} {have}/{req}</span>
                                </Chip>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="buy"
                              size="sm"
                              disabled={!can1}
                              onClick={() => {
                                setRecentActionNotice(
                                  `Запущено в блендере: ${outDef.name} ×${recipe.outputCount}`,
                                );
                                onStartBlenderCraft(recipe.id, 1);
                              }}
                            >
                              Варить ×1
                            </Button>
                            <Button
                              variant="buy"
                              size="sm"
                              disabled={!can5}
                              onClick={() => {
                                setRecentActionNotice(
                                  `Запущено в блендере: ${outDef.name} ×${recipe.outputCount * 5}`,
                                );
                                onStartBlenderCraft(recipe.id, 5);
                              }}
                            >
                              ×5
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {shopSection === 'items' && (
              <section className="space-y-3">
                {/* Honey Treats */}
                <Card tone="subtle" className="p-3.5 text-[13px] font-semibold text-[#CDB68A] flex items-center justify-between">
                  <span>Угощения:</span>
                  <span className="font-num font-bold text-[#3DDC6B] text-[15px]">
                    {formatNum(save.treats)} шт. · ★ {save.starTreats ?? 0}
                  </span>
                </Card>

                {TREAT_PACKS.map((pack) => {
                  const canAfford = save.honey >= pack.cost;
                  return (
                    <Card
                      key={pack.id}
                      tone="default"
                      className="flex items-center justify-between gap-3 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                          <TreatSvgIcon className="w-10 h-10" />
                        </div>
                        <div>
                          <div className="font-display font-bold text-[15px] text-[#FFF4D6]">
                            {pack.label}
                          </div>
                          <div className="text-[13px] text-[#CDB68A]">
                            Для прокачки пчёл и слота [2]
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="buy"
                        size="sm"
                        disabled={!canAfford}
                        onClick={() => {
                          setRecentActionNotice(`Куплено: ${pack.label}`);
                          onBuyTreats(pack.amount, pack.cost);
                        }}
                      >
                        {formatNum(pack.cost)} мёда
                      </Button>
                    </Card>
                  );
                })}

                <Card tone="gold" className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-[#1C1009] border-2 border-[#F5B731] flex items-center justify-center shrink-0">
                      <TreatSvgIcon star className="w-10 h-10" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-[15px] text-[#FFF4D6]">
                        Звёздное угощение ★
                      </div>
                      <div className="text-[13px] font-semibold text-[#FFC83D]">
                        Делает пчелу Одарённой (Gifted)
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="buy"
                    size="sm"
                    disabled={save.honey < STAR_TREAT_COST_HONEY}
                    onClick={() => {
                      setRecentActionNotice('Куплено Звёздное угощение ★!');
                      onBuyStarTreat();
                    }}
                  >
                    {formatNum(STAR_TREAT_COST_HONEY)}
                  </Button>
                </Card>

                {/* Jellies, Mutations & Magic Beans */}
                <div className="pt-2 border-t-2 border-[#6E4B2E] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <SectionTitle className="text-[#D58CFF]">
                      Желе, мутации и Волшебные бобы
                    </SectionTitle>
                    <span className="font-num font-bold text-[#FFC83D]">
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
                      <Card
                        key={item.id}
                        tone="default"
                        className="flex items-center justify-between gap-2.5 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <ItemSvgIcon itemId={item.id} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{item.name}</span>
                              <span className="text-[13px] font-num text-[#3DDC6B] shrink-0">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug">
                              {item.description}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.id === 'magic_bean' && owned > 0 && (
                            <Button
                              variant="info"
                              size="sm"
                              disabled={Boolean(hud?.activeSprout) || !currentFieldId}
                              onClick={() => {
                                setRecentActionNotice('Волшебный боб посажен!');
                                onPlantMagicBean();
                              }}
                            >
                              Посадить
                            </Button>
                          )}
                          <Button
                            variant={item.ticketCost !== undefined ? 'primary' : 'buy'}
                            size="sm"
                            disabled={!canBuy}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${item.name}`);
                              onBuySpecialItem(item.id);
                            }}
                          >
                            {priceText}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                {/* Ticket Shop for Hotbar Slots 3-7 */}
                <div className="pt-2 border-t-2 border-[#6E4B2E] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <SectionTitle
                      icon={<TicketIcon className="w-4 h-4 text-[#FFC83D]" />}
                      className="text-[#FFC83D]"
                    >
                      За билеты (слоты 3–7)
                    </SectionTitle>
                    <Badge tone="gold" className="font-num">
                      У вас: {save.tickets} билет.
                    </Badge>
                  </div>

                  {CONSUMABLE_ITEMS.map((itemId) => {
                    const meta = HOTBAR_ITEMS.find((h) => h.id === itemId)!;
                    const cost = meta.ticketCost ?? 2;
                    const owned = save.items[itemId] ?? 0;
                    const canBuy1 = save.tickets >= cost;
                    const canBuy5 = save.tickets >= cost * 5;
                    return (
                      <Card
                        key={itemId}
                        tone="default"
                        className="flex items-center justify-between gap-2.5 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <HotbarItemSvgIcon itemId={itemId} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{meta.name}</span>
                              <span className="text-[13px] font-num text-[#3DDC6B]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug">
                              [{meta.slot}] {meta.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!canBuy1}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${meta.name} ×1`);
                              onBuyConsumable(itemId, 1);
                            }}
                            className="font-num"
                          >
                            {cost} 🎫
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!canBuy5}
                            onClick={() => {
                              setRecentActionNotice(`Куплено: ${meta.name} ×5`);
                              onBuyConsumable(itemId, 5);
                            }}
                            title={`Купить 5 шт. за ${cost * 5} билетов`}
                            className="font-num"
                          >
                            ×5
                          </Button>
                        </div>
                      </Card>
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
                <Card tone="default" className="p-3.5 space-y-1.5 text-[13px]">
                  <div className="flex items-center justify-between font-display font-bold text-[#FFF4D6]">
                    <span className="inline-flex items-center gap-1.5">
                      <Gem className="w-4 h-4 text-[#FFC83D]" />
                      <span>Биквипы и Воски</span>
                    </span>
                    <Badge tone={storageFull ? 'danger' : 'gold'} className="font-num">
                      Сумка: {ownedList.length}/{MAX_BEEQUIP_STORAGE}
                    </Badge>
                  </div>
                  <div className="text-[#CDB68A]">
                    Надевайте биквипы на подходящих пчёл, усиливайте восками до Ур. {MAX_BEEQUIP_LEVEL} и реролльте Вихревым воском.
                  </div>
                </Card>

                {/* Owned Beequips */}
                {sortedOwned.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <SectionTitle>
                        Ваши биквипы ({sortedOwned.length}/{MAX_BEEQUIP_STORAGE})
                      </SectionTitle>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] text-xs">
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
                            aria-label={`Сортировка биквипов: ${lbl}`}
                            onClick={() => setBeequipSort(mode)}
                            className={`px-2.5 py-1 rounded-lg font-display font-bold cursor-pointer transition-colors ${
                              beequipSort === mode
                                ? 'bg-[#FFC83D] text-[#1A1006]'
                                : 'text-[#CDB68A] hover:text-[#FFF4D6]'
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
                        <Card
                          key={entry.uid}
                          tone={assignedBee ? 'success' : 'default'}
                          className="p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                                <BeequipSvgIcon beequipId={def.id} className="w-8 h-8" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                                  <span>{def.name}</span>
                                  <Badge tone="gold" className="font-num">
                                    Ур. {entry.level}/{MAX_BEEQUIP_LEVEL}
                                  </Badge>
                                  {assignedSp ? (
                                    <span className="text-[13px] font-bold text-[#3DDC6B]">
                                      На: {assignedSp.name}
                                    </span>
                                  ) : (
                                    <span className="text-[13px] font-semibold text-[#CDB68A]">
                                      Свободен
                                    </span>
                                  )}
                                </div>
                                <div className="text-[13px] font-bold text-[#3DDC6B] font-num mt-0.5">
                                  {formatBeequipBonusSummary(def, entry.level)}
                                </div>
                                {entry.rolls && entry.rolls.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {entry.rolls.map((r, ri) => (
                                      <Chip key={`${r.key}-${ri}`} tone="mythic" className="font-num">
                                        +{Math.round(r.value * getBeequipScale(entry.level) * 100)}% {BEEQUIP_STAT_LABEL[r.key] ?? r.key}
                                      </Chip>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="shrink-0">
                              {assignedBee ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => onUnequipBeequip(entry.uid)}
                                >
                                  Снять
                                </Button>
                              ) : selectedBee && selectedSpecies ? (
                                <Button
                                  variant="info"
                                  size="sm"
                                  disabled={!compatSelected.ok}
                                  onClick={() => onEquipBeequip(entry.uid, selectedBee.uid)}
                                  title={
                                    compatSelected.ok
                                      ? `Надеть на ${selectedSpecies.name}`
                                      : `Выберите в Улье совместимую пчелу (${def.minBeeLevel}+ ур.)`
                                  }
                                >
                                  На {selectedSpecies.name.split(' ')[0]}
                                </Button>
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
                                <Button
                                  key={offer.itemId}
                                  variant="ghost"
                                  size="sm"
                                  disabled={!canUse}
                                  onClick={() => onApplyWax(entry.uid, offer.itemId)}
                                  title={`${wDef.name}: ${offer.effectLabel}`}
                                  className="font-num text-xs"
                                >
                                  {wDef.shortName} ({count})
                                </Button>
                              );
                            })}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}

                {/* Beequips Shop */}
                <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                  <SectionTitle>
                    Магазин биквипов
                  </SectionTitle>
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
                      <Card
                        key={bq.id}
                        tone="default"
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <BeequipSvgIcon beequipId={bq.id} className="w-9 h-9" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{bq.name}</span>
                              {ownedCount > 0 && (
                                <span className="text-[13px] font-num text-[#3DDC6B]">
                                  ({ownedCount} шт.)
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] font-bold text-[#FFC83D] font-num">
                              Пчела Ур.{bq.minBeeLevel}+ · {colorReqLabel}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug">
                              {bq.description}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="buy"
                          size="sm"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен биквип: ${bq.name}!`);
                            onBuyBeequip(bq.id);
                          }}
                        >
                          {storageFull
                            ? `Сумка ${ownedList.length}/${MAX_BEEQUIP_STORAGE}`
                            : `${formatNum(bq.costHoney)} мёда`}
                        </Button>
                      </Card>
                    );
                  })}
                </div>

                {/* Wax Shop */}
                <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                  <SectionTitle>
                    Воски и Скипидар
                  </SectionTitle>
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
                      <Card
                        key={offer.itemId}
                        tone="default"
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <ItemSvgIcon itemId={offer.itemId} className="w-8 h-8" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{def.name}</span>
                              <span className="text-[13px] font-num text-[#3DDC6B]">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[13px] font-semibold text-[#CDB68A]">
                              {offer.successChanceLabel} · {offer.effectLabel}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant={offer.ticketCost !== undefined ? 'primary' : 'buy'}
                          size="sm"
                          disabled={!canAfford}
                          onClick={() => {
                            setRecentActionNotice(`Куплен: ${def.name}`);
                            onBuyWax(offer.itemId);
                          }}
                        >
                          {priceText}
                        </Button>
                      </Card>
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
                  <Card tone="info" className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#0D2134] border-2 border-[#4DB8FF]/60 flex items-center justify-center shrink-0">
                        <CogIcon className="w-7 h-7" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-sm text-[#4DB8FF] flex items-center justify-between gap-2 flex-wrap">
                          <span>Робо-Арена (Раунды 1–{ROBO_MAX_ROUNDS})</span>
                          <Badge tone="gold" className="font-num">
                            <CogIcon className="w-3.5 h-3.5" />
                            {formatNum(cogsHave)} шест.
                          </Badge>
                        </div>
                        <div className="text-xs text-[#CDB68A] mt-0.5">
                          Рекорд: <b className="text-[#FFF4D6] font-num">Р{bestRound}</b> · Пропуски:{' '}
                          <b className="text-[#4DB8FF] font-num">{passCount}</b> · Улей:{' '}
                          <b className="text-[#FFF4D6] font-num">{save.bees.length}/{ROBO_REQUIRED_BEES}</b> пчёл
                        </div>
                      </div>
                    </div>

                    {!beesUnlocked && (
                      <Card tone="danger" className="p-2.5 text-xs font-semibold text-[#FCA5A5]">
                        Требуется минимум {ROBO_REQUIRED_BEES} пчёл в улье, чтобы войти на Робо-арену.
                      </Card>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="info"
                        size="sm"
                        disabled={!canClaimFree}
                        onClick={() => {
                          setRecentActionNotice('Получен бесплатный Робо-пропуск!');
                          onClaimFreeRoboPass();
                        }}
                        className="font-num"
                      >
                        {freePassCd > 0
                          ? `Бесплатно через ${Math.ceil(freePassCd / 60)}м`
                          : 'Взять пропуск'}
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        disabled={save.tickets < ROBO_PASS_TICKET_COST}
                        onClick={() => {
                          setRecentActionNotice('Куплен Робо-пропуск за билеты!');
                          onBuyRoboPass('tickets');
                        }}
                        className="font-num"
                      >
                        +{ROBO_PASS_TICKET_COST} 🎫
                      </Button>

                      <Button
                        variant="buy"
                        size="sm"
                        disabled={save.honey < ROBO_PASS_HONEY_COST}
                        onClick={() => {
                          setRecentActionNotice('Куплен Робо-пропуск за мёд!');
                          onBuyRoboPass('honey');
                        }}
                        className="font-num"
                      >
                        {formatNum(ROBO_PASS_HONEY_COST)} мёда
                      </Button>
                    </div>

                    {!run?.active && (
                      <Button
                        variant="info"
                        size="md"
                        className="w-full"
                        disabled={!canStartRun}
                        onClick={() => {
                          setRecentActionNotice('Робо-Челлендж запущен! Бегите на целевое поле!');
                          onStartRoboChallenge();
                        }}
                      >
                        {passCount < 1
                          ? 'Нужен Робо-пропуск для старта'
                          : 'Начать Робо-Челлендж (1 пропуск)!'}
                      </Button>
                    )}
                  </Card>

                  {/* Active Run & Upgrade Selection */}
                  {run?.active && (
                    <Card tone="info" className="p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-bold text-sm text-[#4DB8FF] flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 shrink-0" />
                          <span>
                            Забег: Раунд {run.round}/{ROBO_MAX_ROUNDS}
                          </span>
                        </div>
                        <Badge tone="info" className="font-num">
                          {run.phase === 'upgrade_choice'
                            ? 'Выбор модуля'
                            : `Осталось ${run.remainingSec}с`}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
                        <Card tone="subtle" className="p-2.5">
                          <div className="text-xs font-semibold text-[#4DB8FF]">Поле раунда</div>
                          <div className="font-bold text-[#FFF4D6]">
                            {FIELD_BY_ID[run.targetFieldId]?.name ?? run.targetFieldId}
                          </div>
                        </Card>
                        <Card tone="subtle" className="p-2.5">
                          <div className="text-xs font-semibold text-[#4DB8FF]">Шестерёнок в забеге</div>
                          <div className="font-bold text-[#FFC83D]">+{run.cogsInRun}</div>
                        </Card>
                        <Card tone="subtle" className="p-2.5">
                          <div className="text-xs font-semibold text-[#4DB8FF]">Пыльца</div>
                          <div className="font-bold text-[#3DDC6B]">
                            {formatNum(run.pollenCollected)} / {formatNum(run.targetPollen)}
                          </div>
                        </Card>
                        <Card tone="subtle" className="p-2.5">
                          <div className="text-xs font-semibold text-[#4DB8FF]">Роботы</div>
                          <div className="font-bold text-[#FF8A8E]">
                            {run.mobsDefeated} / {run.targetMobs}
                          </div>
                        </Card>
                      </div>

                      {run.selectedUpgrades.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-[13px] font-display font-bold text-[#4DB8FF]">
                            Активные модули ({run.selectedUpgrades.length}):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {run.selectedUpgrades.map((uId, idx) => {
                              const def = ROBO_UPGRADE_BY_ID[uId];
                              return (
                                <Chip key={`${uId}-${idx}`} tone="info">
                                  {def?.name ?? uId}
                                </Chip>
                              );
                            })}
                          </div>
                          {(activeBonuses.pollenBonus > 0 || activeBonuses.attackBonus > 0) && (
                            <div className="text-xs font-num font-bold text-[#3DDC6B]">
                              Суммарно в забеге: +{Math.round(activeBonuses.pollenBonus * 100)}% пыльцы · +{Math.round(activeBonuses.attackBonus * 100)}% атаки
                            </div>
                          )}
                        </div>
                      )}

                      {run.phase === 'upgrade_choice' && (
                        <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-display font-bold text-[13px] text-[#4DB8FF]">
                              Выберите 1 из 3 модулей для Раунда {run.round + 1}:
                            </span>
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={cogsHave < getRoboRerollCost(run)}
                              onClick={() => {
                                setRecentActionNotice('Модули обновлены!');
                                onRerollRoboUpgrades();
                              }}
                              className="font-num"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Реролл ({getRoboRerollCost(run)} шест.)
                            </Button>
                          </div>

                          <div className="space-y-2">
                            {run.offeredUpgrades.map((upId) => {
                              const upDef = ROBO_UPGRADE_BY_ID[upId];
                              if (!upDef) return null;
                              const canBuy = cogsHave >= upDef.cogCost;
                              return (
                                <Card
                                  key={upId}
                                  tone="subtle"
                                  className="p-3 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-display font-bold text-sm text-[#FFF4D6] flex items-center gap-1.5">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                                        style={{ backgroundColor: upDef.color }}
                                      />
                                      <span>{upDef.name}</span>
                                    </div>
                                    <div className="text-[13px] text-[#CDB68A]">
                                      {upDef.description}
                                    </div>
                                  </div>
                                  <Button
                                    variant="buy"
                                    size="sm"
                                    disabled={!canBuy}
                                    onClick={() => {
                                      setRecentActionNotice(`Модуль «${upDef.name}» установлен!`);
                                      onBuyRoboUpgrade(upId);
                                    }}
                                  >
                                    {upDef.cogCost} шест.
                                  </Button>
                                </Card>
                              );
                            })}
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full"
                            onClick={() => {
                              setRecentActionNotice(`Запущен Раунд ${run.round + 1}!`);
                              onSkipRoboUpgrade();
                            }}
                          >
                            Пропустить покупку и перейти к Раунду {run.round + 1}
                          </Button>
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setRecentActionNotice('Забег Робо-Челленджа завершён');
                            onAbandonRoboChallenge();
                          }}
                        >
                          Завершить забег
                        </Button>
                      </div>
                    </Card>
                  )}

                  {/* Digital Bee Unlock & Drive Enhancements */}
                  <Card tone={digitalInHive ? 'success' : 'info'} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BeeAvatarIcon speciesId="digital" className="w-14 h-14 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                            <span>Цифровая пчела (Event)</span>
                            {digitalInHive && (
                              <Badge tone="success">В улье</Badge>
                            )}
                          </div>
                          <div className="text-[13px] text-[#CDB68A]">
                            Способность «Взлом поля» + вечные бонусы от скормленных Драйвов (до {DIGITAL_BEE_MAX_DRIVES_PER_COLOR} каждого типа).
                          </div>
                        </div>
                      </div>
                    </div>

                    {!digitalInHive ? (
                      <div className="space-y-2 pt-1">
                        {!digitalAlreadyBought && (
                          <div className="flex flex-wrap gap-1.5 text-xs font-num font-bold">
                            <Chip tone={bestRound >= DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound ? 'success' : 'danger'}>
                              Рекорд Р{bestRound}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound}
                            </Chip>
                            <Chip tone={cogsHave >= DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost ? 'success' : 'danger'}>
                              {cogsHave}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost} шест.
                            </Chip>
                            <Chip tone={glitchedOwned >= DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost ? 'success' : 'danger'}>
                              Глючный драйв {glitchedOwned}/{DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost}
                            </Chip>
                          </div>
                        )}
                        {!hasEmptySlot && !targetReplaceUid && (
                          <div className="text-[13px] font-semibold text-[#FFC83D]">
                            Улей полон — купите слот или включите замену выбранной пчелы во вкладке «Рой».
                          </div>
                        )}
                        <Button
                          variant="info"
                          size="sm"
                          disabled={!canUnlockDigital}
                          onClick={() => {
                            setRecentActionNotice('Цифровая пчела призвана в улей!');
                            onUnlockDigitalBee(targetReplaceUid);
                          }}
                        >
                          {digitalAlreadyBought
                            ? targetReplaceUid
                              ? 'Заменить выбранную пчелу'
                              : 'Вернуть в улей бесплатно'
                            : 'Призвать Цифровую пчелу!'}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                        <div className="text-[13px] font-num font-bold text-[#3DDC6B]">
                          Бонусы драйвов: +{Math.round(digitalBonuses.redPollenBonus * 100)}% красн. · +{Math.round(digitalBonuses.bluePollenBonus * 100)}% син. · +{Math.round(digitalBonuses.whitePollenBonus * 100)}% бел. · +{Math.round(digitalBonuses.pollenBonus * 100)}% всей пыльцы · +{Math.round(digitalBonuses.attackBonus * 100)}% атаки
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['red_drive', 'Красный', enh.redDrives, '#EF4444'],
                              ['blue_drive', 'Синий', enh.blueDrives, '#3B82F6'],
                              ['white_drive', 'Белый', enh.whiteDrives, '#94A3B8'],
                              ['glitched_drive', 'Глючный', enh.glitchedDrives, '#D58CFF'],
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
                                className={`p-2.5 rounded-xl border-2 text-left text-[13px] font-num transition-colors ${
                                  canFeed
                                    ? 'bg-[#1C1009] hover:bg-[#3A2415] cursor-pointer'
                                    : 'bg-[#1A120C] opacity-60 cursor-not-allowed'
                                }`}
                                style={{ borderColor: col }}
                              >
                                <div className="font-display font-bold text-[#FFF4D6] flex items-center justify-between">
                                  <span>+1 {lbl}</span>
                                  <span style={{ color: col }}>{cnt}/{DIGITAL_BEE_MAX_DRIVES_PER_COLOR}</span>
                                </div>
                                <div className="text-xs text-[#CDB68A]">
                                  В сумке: {owned} шт.
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </Card>

                  {/* Drives Cog Shop */}
                  <div className="space-y-2 pt-2 border-t-2 border-[#6E4B2E]">
                    <SectionTitle className="text-[#4DB8FF]">
                      Магазин Драйвов (за шестерёнки)
                    </SectionTitle>
                    {ROBO_DRIVE_OFFERS.map((offer) => {
                      const def = UNIFIED_ITEM_DEFS[offer.itemId];
                      const owned = getItemCount(save, offer.itemId);
                      const unlocked = bestRound >= offer.minBestRound;
                      const canBuy = unlocked && cogsHave >= offer.cogCost;
                      return (
                        <Card
                          key={offer.itemId}
                          tone="default"
                          className="flex items-center justify-between gap-3 p-3.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                              <HotbarItemSvgIcon itemId={offer.itemId} className="w-8 h-8" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                                <span>{def.name}</span>
                                <span className="text-[13px] font-num text-[#3DDC6B]">({owned} шт.)</span>
                              </div>
                              <div className="text-[13px] text-[#CDB68A] leading-snug">
                                {offer.description}
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="buy"
                            size="sm"
                            disabled={!canBuy}
                            onClick={() => {
                              setRecentActionNotice(`Куплен ${def.name}!`);
                              onBuyRoboDrive(offer.itemId);
                            }}
                          >
                            {!unlocked
                              ? `Р${offer.minBestRound}+`
                              : `${offer.cogCost} шест.`}
                          </Button>
                        </Card>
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
              <Card tone="default" className="p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-display font-bold text-[#FFF4D6] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#FFC83D]" />
                    <span>Панель 1–0 (перетащите или выберите слот)</span>
                  </span>
                  <Badge tone="gold" className="font-num">
                    Цель: [{targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]
                  </Badge>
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
                        aria-label={`Слот быстрого доступа ${keyHint}`}
                        title={
                          slotItemId === 'sprinkler'
                            ? 'Спринклер'
                            : (def?.name ?? slotItemId)
                        }
                        className={`relative h-14 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#463119] border-[#FFC83D] ring-2 ring-[#FFC83D]/50'
                            : 'bg-[#1C1009] border-[#6E4B2E] hover:border-[#A47A50]'
                        }`}
                      >
                        <span className="absolute top-0.5 left-1.5 text-xs font-num font-bold text-[#FFC83D] leading-none">
                          {keyHint}
                        </span>
                        <HotbarItemSvgIcon
                          itemId={slotItemId}
                          sprinklerId={save.sprinklerId}
                          className="w-7 h-7"
                        />
                        <span className="absolute bottom-0.5 right-0.5 text-[11px] font-num font-bold px-1 rounded bg-[#2B1A10] border border-[#6E4B2E] text-[#FFF4D6] leading-none">
                          {slotItemId === 'sprinkler' ? 'СПР' : count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2 text-[13px] text-[#CDB68A]">
                  <span>Нажмите слот выше, затем «В [слот]» у нужного предмета.</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      DEFAULT_HOTBAR_SLOTS.forEach((defId, i) => onAssignHotbarSlot(i, defId));
                      setRecentActionNotice('Панель сброшена на стандартную!');
                    }}
                    className="shrink-0"
                  >
                    Сброс
                  </Button>
                </div>
              </Card>

              {/* Category Filter */}
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E]">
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
                    className={`py-2 px-1.5 rounded-lg font-display font-bold text-xs cursor-pointer truncate transition-colors ${
                      inventoryCategory === cat
                        ? 'bg-[#FFC83D] text-[#1A1006]'
                        : 'text-[#CDB68A] hover:text-[#FFF4D6] hover:bg-[#2B1A10]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {inventoryCategory === 'stickers' ? (
                <div className="space-y-2.5">
                  <Card tone="mythic" className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px] font-display font-bold text-[#D58CFF]">
                      <span>Стопка наклеек (Sticker Stack)</span>
                      <span className="font-num text-[#FFF4D6]">
                        {stickerBonuses.stackedCount} / {STICKERS.length} · +{(stickerBonuses.stackedCount * 0.7).toFixed(1)}% пыльцы
                      </span>
                    </div>
                    <div className="text-[13px] text-[#CDB68A] font-num">
                      Накоплено в сумке: {stickerBonuses.totalOwnedCount} шт. · Вложите каждый уникальный стикер в стопку ради награды и вечного баффа!
                    </div>
                  </Card>

                  {STICKERS.map((sticker) => {
                    const owned = getStickerCount(save, sticker.id);
                    const stacked = isStickerStacked(save, sticker.id);
                    const canStack = !stacked && owned >= 1;
                    const rStyle = RARITY_STYLES[sticker.rarity];
                    const cardTone: CardTone = stacked
                      ? 'success'
                      : owned > 0
                        ? rStyle.tone
                        : 'subtle';
                    return (
                      <Card
                        key={sticker.id}
                        tone={cardTone}
                        className={`flex items-center justify-between gap-2.5 p-3.5 ${!stacked && owned === 0 ? 'opacity-75' : ''}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <StickerSvgIcon stickerId={sticker.id} className="w-9 h-9" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{sticker.name}</span>
                              <span className={`text-xs font-bold ${rStyle.labelColor}`}>
                                {sticker.rarityLabel}
                              </span>
                              {owned > 0 && (
                                <span className="font-num text-[#3DDC6B]">×{owned}</span>
                              )}
                            </div>
                            <div className="text-[13px] font-semibold text-[#3DDC6B]">
                              Бонус: {sticker.stackBonusLabel} (+0.7% пыльцы)
                            </div>
                            <div className="text-xs text-[#CDB68A]">
                              Где найти: {sticker.sourceHint}
                            </div>
                          </div>
                        </div>

                        {stacked ? (
                          <Badge tone="success" className="shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            В стопке
                          </Badge>
                        ) : (
                          <Button
                            variant="info"
                            size="sm"
                            disabled={!canStack}
                            onClick={() => {
                              setRecentActionNotice(
                                `Стикер «${sticker.name}» добавлен в стопку! (+${formatNum(sticker.stackRewardHoney)} мёда, +${sticker.stackRewardTickets}🎫)`,
                              );
                              onStackSticker(sticker.id);
                            }}
                            title={`Награда за вклейку: +${formatNum(sticker.stackRewardHoney)} мёда и +${sticker.stackRewardTickets}🎫`}
                          >
                            {canStack
                              ? `В стопку (+${sticker.stackRewardTickets}🎫)`
                              : 'Не найден'}
                          </Button>
                        )}
                      </Card>
                    );
                  })}
                </div>
              ) : (
                /* Inventory Items List */
                <Card tone="subtle" className="divide-y divide-[#6E4B2E] p-0 overflow-hidden">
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
                          count > 0 ? '' : 'opacity-60'
                        } ${canAssign ? 'cursor-grab active:cursor-grabbing hover:bg-[#3A2415]/60' : ''}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {canAssign && (
                            <GripVertical className="w-4 h-4 text-[#CDB68A] shrink-0" />
                          )}
                          <div className="w-12 h-12 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E] flex items-center justify-center shrink-0">
                            <ItemSvgIcon
                              itemId={itemId}
                              sprinklerId={save.sprinklerId}
                              className="w-8 h-8"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                              <span>{def.name}</span>
                              <span className="font-num text-[#3DDC6B]">×{count}</span>
                              {assignedIdx >= 0 && (
                                <Badge tone="gold" className="font-num">
                                  Слот [{assignedIdx === 9 ? '0' : assignedIdx + 1}]
                                </Badge>
                              )}
                            </div>
                            <div className="text-[13px] text-[#CDB68A] leading-snug">
                              {def.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {canUseDirect && (
                            <Button
                              variant="buy"
                              size="sm"
                              onClick={() => {
                                setRecentActionNotice(`Использовано: ${def.name}`);
                                onUseBoostItem(itemId);
                              }}
                            >
                              Прим.
                            </Button>
                          )}
                          {canAssign && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                onAssignHotbarSlot(targetHotbarSlot, itemId as HotbarAssignableId);
                                setRecentActionNotice(
                                  `${def.shortName} → слот [${targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]`,
                                );
                              }}
                            >
                              В [{targetHotbarSlot === 9 ? '0' : targetHotbarSlot + 1}]
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </Card>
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
          const playerStats = hud?.liveStats ?? getPlayerStatSummary(save, undefined, 0, currentFieldId);

          return (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[#1C1009] border-2 border-[#6E4B2E]">
                <button
                  type="button"
                  onClick={() => setRanksSection('badges')}
                  className={`relative py-2 px-2 rounded-lg font-display font-bold text-[13px] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
                    ranksSection === 'badges'
                      ? 'bg-[#FFC83D] text-[#1A1006]'
                      : 'text-[#CDB68A] hover:text-[#FFF4D6] hover:bg-[#2B1A10]'
                  }`}
                >
                  <Award className={`w-4 h-4 shrink-0 ${ranksSection === 'badges' ? 'text-[#1A1006]' : 'text-[#FFC83D]'}`} />
                  <span>Значки ({badgeBonuses.claimedTiersCount}/40)</span>
                  {claimableBadges > 0 && (
                    <Badge tone="success" className="font-num leading-none">
                      +{claimableBadges}
                    </Badge>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setRanksSection('mastery')}
                  className={`relative py-2 px-2 rounded-lg font-display font-bold text-[13px] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
                    ranksSection === 'mastery'
                      ? 'bg-[#FFC83D] text-[#1A1006]'
                      : 'text-[#CDB68A] hover:text-[#FFF4D6] hover:bg-[#2B1A10]'
                  }`}
                >
                  <Trophy className={`w-4 h-4 shrink-0 ${ranksSection === 'mastery' ? 'text-[#1A1006]' : 'text-[#FFC83D]'}`} />
                  <span>Мастерство</span>
                  {masterySummary.claimableMilestones > 0 && (
                    <Badge tone="success" className="font-num leading-none">
                      +{masterySummary.claimableMilestones}
                    </Badge>
                  )}
                </button>
              </div>

              {ranksSection === 'badges' ? (
                <div className="space-y-3">
                  <Card tone="gold" className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between font-display font-bold text-[13px]">
                      <span className="text-[#FFC83D]">Значки пасеки (Кадет → Грандмастер)</span>
                      <Badge tone="success" className="font-num">
                        {badgeBonuses.claimedTiersCount} / {badgeViews.length * 5}
                      </Badge>
                    </div>
                    <div className="text-xs text-[#CDB68A]">
                      Собирайте ранги ради билетов и постоянных бонусов к сбору, меду и атаке!
                    </div>
                  </Card>

                  {badgeViews.map((v) => {
                    const displayTier = v.nextClaimableTier ?? v.nextTargetTier!;
                    const pct = Math.min(
                      100,
                      Math.round((v.value / Math.max(1, displayTier.target)) * 100),
                    );
                    const allClaimed =
                      v.claimedTier === v.badge.tiers.length && !v.nextClaimableTier;
                    const rankBadgeTone =
                      v.claimedTier >= 5
                        ? 'mythic'
                        : v.claimedTier === 4
                          ? 'info'
                          : v.claimedTier === 3
                            ? 'gold'
                            : v.claimedTier === 2
                              ? 'neutral'
                              : v.claimedTier === 1
                                ? 'gold'
                                : 'neutral';

                    return (
                      <Card
                        key={v.badge.id}
                        tone={v.nextClaimableTier ? 'success' : v.claimedTier >= 4 ? 'info' : 'default'}
                        className="p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <BadgeMedalSvgIcon
                              color={v.badge.color}
                              tier={v.claimedTier}
                              className="w-12 h-12 shrink-0 drop-shadow-xs"
                            />
                            <div className="min-w-0">
                              <div className="font-display font-extrabold text-[15px] text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                                <span>{v.badge.name}</span>
                                <Badge tone={rankBadgeTone}>
                                  {v.activeTierDef ? v.activeTierDef.rankName : 'Без ранга'}
                                </Badge>
                              </div>
                              <div className="text-[13px] font-medium text-[#CDB68A] mt-0.5">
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
                                  className={`text-base leading-none ${
                                    claimed
                                      ? 'text-[#FFC83D]'
                                      : reached
                                        ? 'text-[#3DDC6B]'
                                        : 'text-[#6E4B2E]'
                                  }`}
                                >
                                  ★
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[13px] font-num">
                            <span className="font-semibold text-[#CDB68A]">
                              {allClaimed
                                ? 'Максимальный ранг!'
                                : `${displayTier.rankName}: ${displayTier.bonusLabel}`}
                            </span>
                            <span className="font-extrabold text-[#FFF4D6]">
                              {formatNum(v.value)} / {formatNum(displayTier.target)}
                            </span>
                          </div>
                          <ProgressBar
                            value={allClaimed ? 100 : pct}
                            max={100}
                            tone={v.nextClaimableTier ? 'success' : 'gold'}
                            height="sm"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[13px] font-num flex-wrap">
                          <Badge tone={v.activeTierDef ? 'gold' : 'neutral'}>
                            {v.activeTierDef
                              ? `Бонус: ${v.activeTierDef.bonusLabel}`
                              : 'Нет активного бонуса'}
                          </Badge>
                          {v.nextClaimableTier && (
                            <Button
                              variant="info"
                              size="sm"
                              onClick={() => {
                                setRecentActionNotice(
                                  `${v.badge.name}: получен ранг «${v.nextClaimableTier?.rankName}»!`,
                                );
                                onClaimBadge(v.badge.id);
                              }}
                            >
                              Забрать ({v.nextClaimableTier.rankName} · +{v.nextClaimableTier.rewardTickets}🎫)
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Mastery Rank Card */}
                  <Card tone="gold" className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-display font-bold text-[#FFC83D] uppercase tracking-wider">
                          Ранг Пчеловода ({masterySummary.rank.rank}/10)
                        </div>
                        <div className="font-display font-extrabold text-lg text-[#FFF4D6]">
                          {masterySummary.rank.title}
                        </div>
                      </div>
                      <Badge tone="gold" className="font-num shrink-0">
                        {masterySummary.points} MP
                      </Badge>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px] font-num">
                        <span className="text-[#CDB68A]">
                          {masterySummary.nextRank
                            ? `До ранга ${masterySummary.nextRank.rank} («${masterySummary.nextRank.title}»)`
                            : 'Максимальный ранг мастерства достигнут!'}
                        </span>
                        <span className="font-bold text-[#FFF4D6]">
                          {masterySummary.nextRank
                            ? `${masterySummary.points} / ${masterySummary.nextRank.requiredPoints} MP`
                            : 'MAX'}
                        </span>
                      </div>
                      <ProgressBar
                        value={Math.round(masterySummary.progressRatio * 100)}
                        max={100}
                        tone="gold"
                        height="sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-num">
                      <Card tone="subtle" className="px-2 py-1.5 font-bold text-[#3DDC6B]">
                        +{Math.round(masterySummary.bonuses.pollenBonus * 100)}% пыльца
                      </Card>
                      <Card tone="subtle" className="px-2 py-1.5 font-bold text-[#4DB8FF]">
                        +{Math.round(masterySummary.bonuses.capacityBonus * 100)}% рюкзак
                      </Card>
                      <Card tone="subtle" className="px-2 py-1.5 font-bold text-[#FFC83D]">
                        +{Math.round(masterySummary.bonuses.convertBonus * 100)}% конверт.
                      </Card>
                      <Card tone="subtle" className="px-2 py-1.5 font-bold text-[#FF8A8E]">
                        +{Math.round(masterySummary.bonuses.attackBonus * 100)}% атака
                      </Card>
                    </div>
                  </Card>

                  {/* Collection Index Card */}
                  <Card tone="default" className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <SectionTitle>Индекс коллекции</SectionTitle>
                      <Badge tone="success" className="font-num">
                        {collection.overallPercent}%
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Виды пчёл</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.uniqueBeesOwned}/{collection.totalBeesSpecies} (★{collection.uniqueGiftedOwned})
                        </span>
                      </Card>
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Поля</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.unlockedFieldsCount}/{collection.totalFieldsCount}
                        </span>
                      </Card>
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Снаряжение</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.unlockedGearCount}/{collection.totalGearCount}
                        </span>
                      </Card>
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Амулеты</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.amuletsOwned}/{collection.totalAmulets}
                        </span>
                      </Card>
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Значки</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.claimedBadgeTiers}/{collection.totalBadgeTiers}
                        </span>
                      </Card>
                      <Card tone="subtle" className="p-2.5 flex items-center justify-between">
                        <span className="text-[#CDB68A]">Стикеры</span>
                        <span className="font-bold text-[#FFF4D6]">
                          {collection.stackedStickers}/{collection.totalStickers}
                        </span>
                      </Card>
                    </div>
                  </Card>

                  {/* Swarm Stat Summary */}
                  <Card tone="default" className="p-3.5 space-y-2">
                    <SectionTitle>Итоговые характеристики роя</SectionTitle>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <StatRow label="Рюкзак" value={formatNum(playerStats.capacity)} />
                      <StatRow label="Конверт./с" value={formatNum(playerStats.convertRatePerSec)} />
                      <StatRow label="Коэф. сбора" value={`×${playerStats.gatherCoeff.toFixed(2)}`} />
                      <StatRow label="Атака роя" value={`×${playerStats.attackMult.toFixed(2)}`} valueTone="danger" />
                      <StatRow
                        label="HP / Защита"
                        value={`${playerStats.maxHp} · ${Math.round(playerStats.defenseRatio * 100)}%`}
                        valueTone="success"
                      />
                      <StatRow
                        label="Крит"
                        value={`${Math.round(playerStats.critChance * 100)}% (×${playerStats.critMultiplier.toFixed(1)})`}
                        valueTone="gold"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#6E4B2E] text-[13px] font-num font-bold">
                      <span className="text-[#FFF4D6]">Белая ×{playerStats.whiteMult.toFixed(2)}</span>
                      <span className="text-[#4DB8FF]">Синяя ×{playerStats.blueMult.toFixed(2)}</span>
                      <span className="text-[#FF8A8E]">Красная ×{playerStats.redMult.toFixed(2)}</span>
                    </div>
                  </Card>

                  {/* 16 Meta Milestones */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <SectionTitle>
                        Вехи мастерства ({masterySummary.claimedMilestones}/{masterySummary.totalMilestones})
                      </SectionTitle>
                      <Badge tone="gold" className="font-num">
                        +{milestoneViews.filter((v) => v.claimed).reduce((s, v) => s + v.def.masteryPoints, 0)} MP
                      </Badge>
                    </div>

                    {milestoneViews.map((v) => {
                      const pct = Math.round(v.ratio * 100);
                      const rewardItemDef = v.def.rewardItem
                        ? UNIFIED_ITEM_DEFS[v.def.rewardItem.itemId]
                        : null;
                      return (
                        <Card
                          key={v.def.id}
                          tone={v.claimed ? 'subtle' : v.reached ? 'success' : 'default'}
                          className="p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display font-bold text-[15px] text-[#FFF4D6]">
                                {v.def.title}
                              </div>
                              <div className="text-[13px] text-[#CDB68A]">
                                {v.def.description}
                              </div>
                            </div>
                            <Badge tone="gold" className="font-num shrink-0">
                              +{v.def.masteryPoints} MP
                            </Badge>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[13px] font-num">
                              <span className="text-[#CDB68A]">Прогресс</span>
                              <span className="font-bold text-[#FFF4D6]">
                                {formatNum(Math.min(v.value, v.def.target))} / {formatNum(v.def.target)}
                              </span>
                            </div>
                            <ProgressBar
                              value={pct}
                              max={100}
                              tone={v.reached ? 'success' : 'gold'}
                              height="sm"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[13px] font-num">
                            <div className="text-[#CDB68A]">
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
                              <Badge tone="neutral" className="shrink-0">
                                <Check className="w-3.5 h-3.5" />
                                Получено
                              </Badge>
                            ) : v.reached ? (
                              <Button
                                variant="info"
                                size="sm"
                                onClick={() => {
                                  setRecentActionNotice(`Веха «${v.def.title}» получена!`);
                                  onClaimMetaMilestone(v.def.id);
                                }}
                              >
                                Забрать!
                              </Button>
                            ) : (
                              <span className="text-[13px] font-bold text-[#FFC83D] shrink-0">
                                {pct}%
                              </span>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </motion.aside>
  );
};
