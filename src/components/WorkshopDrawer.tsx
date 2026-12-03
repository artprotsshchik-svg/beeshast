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
} from 'lucide-react';
import {
  BACKPACKS,
  BEARS,
  BEE_SPECIES,
  BELTS,
  BOOTS,
  CONSUMABLE_ITEMS,
  EGG_BY_ID,
  EGGS,
  HOTBAR_ITEMS,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  SPRINKLERS,
  STAR_TREAT_COST_HONEY,
  SWARM_SYNERGIES,
  TOOLS,
  TREAT_PACKS,
} from '../game/catalog';
import {
  formatNum,
  getActiveSynergies,
  getBackpackCapacity,
  getBearQuestView,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getConvertRatePerSec,
  getEggPrice,
  getHiveSlotCost,
  getPlayerStatSummary,
  getTreatsNeededForNextLevel,
} from '../game/logic';
import type {
  BackpackId,
  BearId,
  BeltId,
  BootsId,
  ConsumableItemId,
  EggId,
  FieldId,
  GameSaveState,
  MaskId,
  RarityTier,
  SprinklerId,
  TabBadgeCounts,
  ToolId,
} from '../game/types';
import {
  BackpackSvgIcon,
  BearAvatarIcon,
  BeeAvatarIcon,
  BeltSvgIcon,
  BootsSvgIcon,
  EggSvgIcon,
  HotbarItemSvgIcon,
  MaskSvgIcon,
  SprinklerSvgIcon,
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
  onClose: () => void;
  onSwitchTab: (tab: WorkshopTab) => void;
  onBuyAndHatchEgg: (eggId: EggId, replaceUid?: string) => void;
  onHatchInventoryEgg: (eggId: EggId, replaceUid?: string) => void;
  onBuyHiveSlot: () => void;
  onBuyTreats: (amount: number, cost: number) => void;
  onBuyStarTreat: () => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onBuyOrEquipTool: (toolId: ToolId) => void;
  onBuyOrEquipBackpack: (backpackId: BackpackId) => void;
  onBuyOrEquipSprinkler: (sprinklerId: SprinklerId) => void;
  onBuyOrEquipMask: (maskId: MaskId) => void;
  onBuyOrEquipBoots: (bootsId: BootsId) => void;
  onBuyOrEquipBelt: (beltId: BeltId) => void;
  onBuyConsumable: (itemId: ConsumableItemId, amount?: number) => void;
  onOpenBearDialog: (bearId: BearId) => void;
  onClaimBearQuest: (bearId: BearId) => void;
}

const RARITY_STYLES: Record<
  RarityTier,
  { border: string; bg: string; labelColor: string }
> = {
  common: {
    border: 'border-stone-300/80',
    bg: 'bg-[#1F150E]',
    labelColor: 'text-stone-200',
  },
  rare: {
    border: 'border-sky-400',
    bg: 'bg-[#0E1E2E]',
    labelColor: 'text-sky-300',
  },
  epic: {
    border: 'border-amber-400',
    bg: 'bg-[#261A0A]',
    labelColor: 'text-amber-300',
  },
  legendary: {
    border: 'border-cyan-300',
    bg: 'bg-[#08242C]',
    labelColor: 'text-cyan-300',
  },
  mythic: {
    border: 'border-fuchsia-400',
    bg: 'bg-[#230E2C]',
    labelColor: 'text-fuchsia-300',
  },
};

export const WorkshopDrawer: React.FC<WorkshopDrawerProps> = ({
  tab,
  save,
  tabBadges,
  currentFieldId,
  playerWorldPos,
  onClose,
  onSwitchTab,
  onBuyAndHatchEgg,
  onHatchInventoryEgg,
  onBuyHiveSlot,
  onBuyTreats,
  onBuyStarTreat,
  onFeedBee,
  onGiveStarTreat,
  onBuyOrEquipTool,
  onBuyOrEquipBackpack,
  onBuyOrEquipSprinkler,
  onBuyOrEquipMask,
  onBuyOrEquipBoots,
  onBuyOrEquipBelt,
  onBuyConsumable,
  onOpenBearDialog,
  onClaimBearQuest,
}) => {
  const [recentActionNotice, setRecentActionNotice] = useState<string | null>(null);
  const [shopSection, setShopSection] = useState<
    'tools' | 'backpacks' | 'sprinklers' | 'gear' | 'items'
  >('tools');
  const [selectedBeeUid, setSelectedBeeUid] = useState<string | null>(
    save.bees[0]?.uid ?? null,
  );
  const [replaceSelectedSlot, setReplaceSelectedSlot] = useState(false);

  useEffect(() => {
    if (!selectedBeeUid || !save.bees.some((b) => b.uid === selectedBeeUid)) {
      setSelectedBeeUid(save.bees[0]?.uid ?? null);
    }
  }, [save.bees, selectedBeeUid]);

  const titles: Record<WorkshopTab, string> = {
    swarm: 'Улей (5×10) и Яйца',
    shop: 'Магазин пасеки',
    map: 'Карта полей (14)',
    quests: 'Медведи и Квесты',
  };

  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));
  const convertRate = getConvertRatePerSec(save);
  const capacity = getBackpackCapacity(save);
  const statSummary = getPlayerStatSummary(save);
  const gearUnlockedCount =
    save.unlockedMasks.length + save.unlockedBoots.length + save.unlockedBelts.length;
  const gearTotalCount = MASKS.length + BOOTS.length + BELTS.length;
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
      className="fixed top-16 md:top-20 bottom-24 right-3 md:right-24 z-20 w-[calc(100%-24px)] max-w-[475px] bg-[#120A05]/96 backdrop-blur-md bg-honeycomb border-2 border-amber-400/85 rounded-3xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-amber-400/35 bg-[#0D0703]">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display font-bold text-base md:text-lg text-white truncate">
            {titles[tab]}
          </h2>
          <span className="text-xs font-extrabold font-num text-amber-300 shrink-0">
            · {formatNum(save.honey)} мёда · {save.tickets} 🎫
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="w-9 h-9 flex items-center justify-center rounded-xl text-amber-100 hover:bg-amber-400/20 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* 4 Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1.5 px-3.5 pt-2.5 pb-2.5 border-b border-amber-400/25 bg-[#170D06]">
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
              className={`relative h-10 flex items-center justify-center gap-1.5 px-2 rounded-xl transition-colors cursor-pointer border-2 ${
                active
                  ? 'bg-amber-400 text-[#120A05] border-[#FEF08A]'
                  : 'bg-[#22150B] text-amber-100 border-amber-400/35 hover:bg-[#332010]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-display font-bold truncate hidden sm:inline">
                {shortLabel}
              </span>
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-400 text-[#052E16] border border-[#120A05] font-num font-extrabold text-[10px] flex items-center justify-center leading-none">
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
          <div className="px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-xs font-bold text-emerald-200 font-num">
            {recentActionNotice}
          </div>
        )}

        {/* TAB 1: SWARM & 5x10 HIVE */}
        {tab === 'swarm' && (
          <>
            <div className="p-3 rounded-2xl bg-[#1C1109] border-2 border-amber-400/45 grid grid-cols-3 gap-2 text-xs font-num">
              <div className="text-amber-50">
                Слоты:{' '}
                <span className="font-extrabold text-amber-300">
                  {save.bees.length}/{save.hiveSlots}
                </span>
                <span className="text-stone-400">/{MAX_HIVE_SLOTS}</span>
              </div>
              <div className="text-amber-50">
                Угощения:{' '}
                <span className="font-extrabold text-emerald-300">{formatNum(save.treats)}</span>
              </div>
              <div className="text-amber-50">
                Конв.: <span className="font-extrabold text-sky-300">{formatNum(convertRate)}/с</span>
              </div>
            </div>

            {/* 5x10 Honeycomb Hive Grid */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-amber-300/90">
                  Сотовая сетка улья (5×10 · до 50 пчёл)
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
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold font-num inline-flex items-center gap-1 cursor-pointer ${
                      canExpandHive
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-[#052E16]'
                        : 'bg-[#2B1D13] text-amber-200/60 border border-amber-500/25 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Слот: {formatNum(nextSlotCost)}</span>
                  </button>
                ) : (
                  <span className="text-[11px] font-bold text-emerald-300">Макс. 50/50</span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1.5 p-2.5 rounded-2xl bg-[#160D06] border-2 border-amber-400/40">
                {Array.from({ length: MAX_HIVE_SLOTS }, (_, idx) => {
                  const unlocked = idx < save.hiveSlots;
                  const bee = save.bees[idx];
                  const sp = bee ? BEE_SPECIES[bee.speciesId] : null;
                  const isSelected = bee && bee.uid === selectedBee?.uid;

                  if (!unlocked) {
                    return (
                      <div
                        key={`slot-${idx}`}
                        className="h-11 rounded-xl bg-[#0D0703]/80 border border-amber-500/15 flex items-center justify-center text-amber-500/35"
                        title={`Слот #${idx + 1} (закрыт)`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    );
                  }

                  if (!bee || !sp) {
                    return (
                      <button
                        key={`slot-${idx}`}
                        type="button"
                        onClick={() => setReplaceSelectedSlot(false)}
                        className="h-11 rounded-xl bg-[#24160C] border-2 border-dashed border-amber-400/45 flex flex-col items-center justify-center text-[10px] font-bold text-amber-300/80 hover:bg-[#311F12] cursor-pointer"
                        title={`Пустой слот #${idx + 1} — выведите яйцо ниже`}
                      >
                        <span>+</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={bee.uid}
                      type="button"
                      onClick={() => setSelectedBeeUid(bee.uid)}
                      className={`relative h-11 rounded-xl border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-white scale-[1.04]'
                          : 'hover:brightness-110'
                      }`}
                      style={{
                        backgroundColor: `${sp.bodyColor}30`,
                        borderColor: bee.gifted ? '#FDE047' : sp.accentColor,
                      }}
                      title={`#${idx + 1} ${sp.name} · Ур. ${bee.level}${bee.gifted ? ' ★ Одарённая' : ''}`}
                    >
                      <span
                        className="w-4 h-3 rounded-sm border border-[#2D1B0E]"
                        style={{ backgroundColor: sp.bodyColor }}
                      />
                      <span className="text-[10px] font-num font-extrabold text-white leading-none mt-0.5">
                        Ур.{bee.level}
                      </span>
                      {bee.gifted && (
                        <span className="absolute -top-1 -right-1 text-[10px] text-yellow-300 drop-shadow">
                          ★
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Selected Bee Inspector & Treats Leveling 1-25 */}
            {selectedBee && selectedSpecies && selectedRarity && (
              <section
                className={`p-3.5 rounded-2xl border-2 space-y-3 ${selectedRarity.border} ${selectedRarity.bg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BeeAvatarIcon
                      speciesId={selectedBee.speciesId}
                      gifted={selectedBee.gifted}
                      className="w-14 h-14 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className={`text-[11px] font-extrabold ${selectedRarity.labelColor}`}>
                        {selectedSpecies.rarityLabel} · {selectedSpecies.colorLabel}
                        {selectedBee.gifted ? ' · ★ Gifted' : ''}
                      </div>
                      <div className="font-display font-bold text-base text-white truncate">
                        {selectedSpecies.name}
                      </div>
                      <div className="text-xs text-amber-100 font-num">
                        Ур. <span className="font-extrabold text-amber-300">{selectedBee.level}/{MAX_BEE_LEVEL}</span> ·
                        Сбор {Math.round(selectedSpecies.gatherAmount * getBeePowerMultiplier(selectedBee))}
                        {selectedSpecies.color !== 'neutral' && (
                          <span className="text-emerald-300"> (+50% свой цвет)</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-amber-50/90 leading-snug">
                  <span className="font-bold text-amber-300">Жетоны:</span>{' '}
                  {selectedSpecies.abilityDesc}
                </div>

                {/* Level XP Progress 1..25 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-num">
                    <span className="text-amber-200">
                      Опыт уровня ({selectedBee.level} → {Math.min(MAX_BEE_LEVEL, selectedBee.level + 1)})
                    </span>
                    <span className="font-extrabold text-white">
                      {selectedBee.level >= MAX_BEE_LEVEL
                        ? 'Макс. уровень 25!'
                        : `${selectedXp} / ${selectedXpNeed}`}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#120A05] rounded-full overflow-hidden border border-amber-400/25">
                    <div
                      className="h-full bg-emerald-400 transition-[width] duration-150"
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
                    onClick={() => onFeedBee(selectedBee.uid, 1)}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#120A05] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
                  >
                    +1 угощ.
                  </button>
                  <button
                    type="button"
                    disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
                    onClick={() => onFeedBee(selectedBee.uid, 10)}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-[#120A05] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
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
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-[#052E16] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                    >
                      Ур.+1 ({selectedTreatsToNext} у.)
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
                      className="px-2.5 py-1.5 rounded-xl bg-yellow-300 hover:bg-yellow-200 text-[#120A05] text-xs font-display font-extrabold cursor-pointer"
                    >
                      ★ Звёздное ({save.starTreats})
                    </button>
                  )}
                </div>

                {!hasEmptySlot && (
                  <label className="flex items-center gap-2 text-[11px] text-amber-200 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={replaceSelectedSlot}
                      onChange={(e) => setReplaceSelectedSlot(e.target.checked)}
                      className="accent-amber-400"
                    />
                    <span>Заменить эту пчелу при выведении нового яйца</span>
                  </label>
                )}
              </section>
            )}

            {/* Free Egg Inventory (from quests) */}
            {inventoryEggs.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold text-emerald-300">
                  Яйца в инвентаре (бесплатно из квестов!)
                </h3>
                <div className="space-y-2">
                  {inventoryEggs.map(({ egg, count }) => {
                    const canHatchInv = hasEmptySlot || Boolean(targetReplaceUid);
                    return (
                      <div
                        key={`inv-${egg.id}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border-2 border-emerald-400/70 bg-[#102418]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <EggSvgIcon eggId={egg.id} className="w-11 h-11 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                              <span>{egg.name}</span>
                              <span className="text-emerald-300 font-num text-xs">×{count}</span>
                            </div>
                            <div className="text-[11px] text-emerald-100/80">
                              Готово к выведению в улье без траты мёда.
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canHatchInv}
                          onClick={() => onHatchInventoryEgg(egg.id, targetReplaceUid)}
                          className={`px-3 py-2 rounded-xl font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                            canHatchInv
                              ? 'bg-emerald-400 hover:bg-emerald-300 text-[#052E16]'
                              : 'bg-[#2B1D13] text-amber-200/60 border border-amber-500/25 cursor-not-allowed'
                          }`}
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
            <section>
              <h3 className="text-xs font-bold text-amber-300/90 mb-2">
                Яйца пасеки (случайная пчела по шансам редкости)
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
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border-2 bg-[#1C120A]"
                      style={{ borderColor: egg.accentColor }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <EggSvgIcon eggId={egg.id} className="w-12 h-12 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white leading-snug">
                            {egg.name}
                          </div>
                          <div className="text-[11px] font-bold text-amber-300 leading-snug">
                            {oddsText}
                          </div>
                          <div className="text-[11px] text-amber-50/75 leading-snug">
                            {egg.description}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canHatchNow}
                        onClick={() => onBuyAndHatchEgg(egg.id, targetReplaceUid)}
                        className={`px-3 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          canHatchNow
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                            : 'bg-[#2B1D13] text-amber-200/60 border border-amber-500/25 cursor-not-allowed'
                        }`}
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
            <section className="space-y-2 pt-2 border-t border-amber-500/15">
              <h3 className="text-xs font-bold text-amber-300/90 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Синергии роя ({activeSynergies.length}/{SWARM_SYNERGIES.length})</span>
              </h3>
              <div className="space-y-1.5">
                {SWARM_SYNERGIES.map((syn) => {
                  const isActive = activeSynIds.has(syn.id);
                  const pairText = `${BEE_SPECIES[syn.speciesPair[0]].name} + ${BEE_SPECIES[syn.speciesPair[1]].name}`;
                  return (
                    <div
                      key={syn.id}
                      className={`p-2.5 rounded-2xl border text-xs ${
                        isActive
                          ? 'bg-emerald-950/45 border-emerald-400/50 text-amber-50'
                          : 'bg-stone-900/55 border-stone-700/70 text-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className={isActive ? 'text-emerald-300' : 'text-stone-200'}>
                          {syn.name}
                        </span>
                        <span className="text-[11px] font-normal">
                          {isActive ? 'Активно' : pairText}
                        </span>
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5 leading-snug">
                        {syn.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Swarm & Gear Stat Summary */}
            <section className="space-y-2 pt-2 border-t border-amber-500/15">
              <h3 className="text-xs font-bold text-amber-300/90">
                Сводка характеристик роя и снаряжения
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-num">
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Вместимость</span>
                  <span className="font-extrabold text-white">{formatNum(statSummary.capacity)}</span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Конвертация</span>
                  <span className="font-extrabold text-sky-300">{formatNum(statSummary.convertRatePerSec)}/с</span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Сбор инструм.</span>
                  <span className="font-extrabold text-emerald-300">×{statSummary.gatherCoeff.toFixed(2)}</span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Скорость бега</span>
                  <span className="font-extrabold text-amber-200">×{statSummary.speedMult.toFixed(2)}</span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Урон роя</span>
                  <span className="font-extrabold text-rose-300">×{statSummary.attackMult.toFixed(2)}</span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Защита / HP</span>
                  <span className="font-extrabold text-emerald-300">
                    {Math.round(statSummary.defenseRatio * 100)}% · {statSummary.maxHp}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Цвета пыльцы</span>
                  <span className="font-extrabold text-white">
                    <span className="text-stone-100">×{statSummary.whiteMult.toFixed(2)}</span>{' '}
                    <span className="text-sky-300">×{statSummary.blueMult.toFixed(2)}</span>{' '}
                    <span className="text-rose-300">×{statSummary.redMult.toFixed(2)}</span>
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between gap-2">
                  <span className="text-amber-100/80">Крит шанс / урон</span>
                  <span className="font-extrabold text-yellow-300">
                    {Math.round(statSummary.critChance * 100)}% · ×{statSummary.critMultiplier.toFixed(2)}
                  </span>
                </div>
              </div>
            </section>
          </>
        )}

        {/* TAB 2: SHOP (Tools, Backpacks, Sprinklers, Gear, Treats & Tickets) */}
        {tab === 'shop' && (
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-[#1C1109] border border-amber-400/35">
              <button
                type="button"
                onClick={() => setShopSection('tools')}
                className={`py-2 px-1 rounded-xl font-display font-bold text-[10px] sm:text-[11px] cursor-pointer transition-colors truncate ${
                  shopSection === 'tools'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Инстр. ({save.unlockedTools.length}/{TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('backpacks')}
                className={`py-2 px-1 rounded-xl font-display font-bold text-[10px] sm:text-[11px] cursor-pointer transition-colors truncate ${
                  shopSection === 'backpacks'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Рюкзак ({save.unlockedBackpacks.length}/{BACKPACKS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('sprinklers')}
                className={`py-2 px-1 rounded-xl font-display font-bold text-[10px] sm:text-[11px] cursor-pointer transition-colors truncate ${
                  shopSection === 'sprinklers'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Спринкл. ({save.unlockedSprinklers.length}/{SPRINKLERS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('gear')}
                className={`py-2 px-1 rounded-xl font-display font-bold text-[10px] sm:text-[11px] cursor-pointer transition-colors truncate ${
                  shopSection === 'gear'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Броня ({gearUnlockedCount}/{gearTotalCount})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('items')}
                className={`py-2 px-1 rounded-xl font-display font-bold text-[10px] sm:text-[11px] cursor-pointer transition-colors truncate ${
                  shopSection === 'items'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Товары
              </button>
            </div>

            {shopSection === 'tools' && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-amber-200">
                  <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>Инструмент определяет силу, темп взмаха и форму зоны перед героем.</span>
                </div>
                {TOOLS.map((tool) => {
                  const unlocked = save.unlockedTools.includes(tool.id);
                  const equipped = save.toolId === tool.id;
                  const canAfford = save.honey >= tool.cost;
                  return (
                    <div
                      key={tool.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                        equipped
                          ? 'border-amber-300 bg-[#2A1B08]'
                          : unlocked
                            ? 'border-emerald-400/60 bg-[#122219]'
                            : 'border-amber-400/35 bg-[#1C120A]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-amber-400/40 flex items-center justify-center shrink-0">
                          <ToolSvgIcon toolId={tool.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white leading-snug">
                            {tool.name}
                          </div>
                          <div className="text-[11px] font-bold text-emerald-300 font-num">
                            Сила {tool.power} · Взмах {tool.cooldown.toFixed(2)}с
                          </div>
                          <div className="text-[11px] text-amber-200/90 leading-snug">
                            {tool.shapeLabel}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-2 rounded-xl bg-amber-400/20 text-amber-200 border border-amber-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                          className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                          className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                              : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                          }`}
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
                <div className="text-xs text-amber-200">
                  Текущая вместимость: <span className="font-extrabold text-white font-num">{formatNum(capacity)}</span> пыльцы.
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
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                        equipped
                          ? 'border-amber-300 bg-[#2A1B08]'
                          : unlocked
                            ? 'border-emerald-400/60 bg-[#122219]'
                            : 'border-amber-400/35 bg-[#1C120A]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-amber-400/40 flex items-center justify-center shrink-0">
                          <BackpackSvgIcon backpackId={bp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white leading-snug">
                            {bp.name}
                          </div>
                          <div className="text-xs font-extrabold text-emerald-300 font-num">
                            Вместимость: {formatNum(bp.capacity)} ({ratioLabel})
                          </div>
                          <div className="text-[11px] text-amber-50/85 leading-snug mt-0.5">
                            {bp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-2 rounded-xl bg-amber-400/20 text-amber-200 border border-amber-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                          className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                          className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                              : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                          }`}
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
                <div className="text-xs text-sky-200">
                  Установите спринклер в поле клавишей <span className="font-extrabold text-white">[1]</span> — он пассивно собирает пыльцу и ускоряет рост цветов.
                </div>
                {SPRINKLERS.map((sp) => {
                  const unlocked = save.unlockedSprinklers.includes(sp.id);
                  const equipped = save.sprinklerId === sp.id;
                  const canAfford = save.honey >= sp.cost;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                        equipped
                          ? 'border-sky-300 bg-[#0D2130]'
                          : unlocked
                            ? 'border-emerald-400/60 bg-[#122219]'
                            : 'border-amber-400/35 bg-[#1C120A]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-sky-400/40 flex items-center justify-center shrink-0">
                          <SprinklerSvgIcon sprinklerId={sp.id} className="w-10 h-10" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white leading-snug">
                            {sp.name}
                          </div>
                          <div className="text-[11px] font-bold text-sky-300 font-num">
                            Лимит {sp.maxPlaced} шт. · {sp.powerPerSec}/с · Рост ×{sp.regrowBoost}
                          </div>
                          <div className="text-[11px] text-amber-50/80 leading-snug mt-0.5">
                            {sp.description}
                          </div>
                        </div>
                      </div>

                      {equipped ? (
                        <span className="px-3 py-2 rounded-xl bg-sky-400/20 text-sky-200 border border-sky-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                          className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                          className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                              : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                          }`}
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
                <div className="text-xs text-amber-200">
                  Снаряжение даёт постоянные бонусы к сбору по цветам, скорости, урону роя, защите и вместимости.
                </div>

                {/* Masks */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-amber-300">
                    Маски ({save.unlockedMasks.length}/{MASKS.length})
                  </h3>
                  {MASKS.map((mask) => {
                    const unlocked = save.unlockedMasks.includes(mask.id);
                    const equipped = save.maskId === mask.id;
                    const canAfford = save.honey >= mask.cost;
                    return (
                      <div
                        key={mask.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                          equipped
                            ? 'border-amber-300 bg-[#2A1B08]'
                            : unlocked
                              ? 'border-emerald-400/60 bg-[#122219]'
                              : 'border-amber-400/35 bg-[#1C120A]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-amber-400/40 flex items-center justify-center shrink-0">
                            <MaskSvgIcon maskId={mask.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white leading-snug">
                              {mask.name}
                            </div>
                            <div className="text-[11px] text-amber-100/85 leading-snug mt-0.5">
                              {mask.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className="px-3 py-2 rounded-xl bg-amber-400/20 text-amber-200 border border-amber-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                            className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                            className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                              canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                                : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                            }`}
                          >
                            {formatNum(mask.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Boots */}
                <div className="space-y-2 pt-2 border-t border-amber-500/20">
                  <h3 className="text-xs font-bold text-sky-300">
                    Ботинки ({save.unlockedBoots.length}/{BOOTS.length})
                  </h3>
                  {BOOTS.map((boots) => {
                    const unlocked = save.unlockedBoots.includes(boots.id);
                    const equipped = save.bootsId === boots.id;
                    const canAfford = save.honey >= boots.cost;
                    return (
                      <div
                        key={boots.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                          equipped
                            ? 'border-sky-300 bg-[#0D2130]'
                            : unlocked
                              ? 'border-emerald-400/60 bg-[#122219]'
                              : 'border-amber-400/35 bg-[#1C120A]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-sky-400/40 flex items-center justify-center shrink-0">
                            <BootsSvgIcon bootsId={boots.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white leading-snug">
                              {boots.name}
                            </div>
                            <div className="text-[11px] text-amber-100/85 leading-snug mt-0.5">
                              {boots.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className="px-3 py-2 rounded-xl bg-sky-400/20 text-sky-200 border border-sky-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                            className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                            className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                              canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                                : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                            }`}
                          >
                            {formatNum(boots.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Belts */}
                <div className="space-y-2 pt-2 border-t border-amber-500/20">
                  <h3 className="text-xs font-bold text-emerald-300">
                    Пояса ({save.unlockedBelts.length}/{BELTS.length})
                  </h3>
                  {BELTS.map((belt) => {
                    const unlocked = save.unlockedBelts.includes(belt.id);
                    const equipped = save.beltId === belt.id;
                    const canAfford = save.honey >= belt.cost;
                    return (
                      <div
                        key={belt.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${
                          equipped
                            ? 'border-emerald-300 bg-[#10261A]'
                            : unlocked
                              ? 'border-emerald-400/60 bg-[#122219]'
                              : 'border-amber-400/35 bg-[#1C120A]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#120A05] border border-emerald-400/40 flex items-center justify-center shrink-0">
                            <BeltSvgIcon beltId={belt.id} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white leading-snug">
                              {belt.name}
                            </div>
                            <div className="text-[11px] text-amber-100/85 leading-snug mt-0.5">
                              {belt.description}
                            </div>
                          </div>
                        </div>
                        {equipped ? (
                          <span className="px-3 py-2 rounded-xl bg-emerald-400/20 text-emerald-200 border border-emerald-300 text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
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
                            className="px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer"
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
                            className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                              canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                                : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                            }`}
                          >
                            {formatNum(belt.cost)} мёда
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {shopSection === 'items' && (
              <section className="space-y-3">
                {/* Honey Treats */}
                <div className="p-3 rounded-2xl bg-[#1C1109] border border-amber-400/35 text-xs text-amber-100 flex items-center justify-between">
                  <span>Угощения:</span>
                  <span className="font-num font-extrabold text-emerald-300">
                    {formatNum(save.treats)} шт. · ★ {save.starTreats ?? 0}
                  </span>
                </div>

                {TREAT_PACKS.map((pack) => {
                  const canAfford = save.honey >= pack.cost;
                  return (
                    <div
                      key={pack.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border-2 border-amber-400/35 bg-[#1C120A]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#120A05] border border-amber-400/40 flex items-center justify-center shrink-0">
                          <TreatSvgIcon className="w-9 h-9" />
                        </div>
                        <div>
                          <div className="font-display font-bold text-sm text-white">
                            {pack.label}
                          </div>
                          <div className="text-[11px] text-amber-100/80">
                            Уровни 1–25 во вкладке «Рой» или слотом [2].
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
                        className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                            : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                        }`}
                      >
                        {formatNum(pack.cost)} мёда
                      </button>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl border-2 border-yellow-300/75 bg-[#2A1E08]">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#120A05] border border-yellow-300/60 flex items-center justify-center shrink-0">
                      <TreatSvgIcon star className="w-9 h-9" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-yellow-200">
                        Звёздное угощение ★
                      </div>
                      <div className="text-[11px] text-amber-100/85">
                        Делает пчелу Одарённой (Gifted): свечение и бонус рою!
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
                    className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                      save.honey >= STAR_TREAT_COST_HONEY
                        ? 'bg-yellow-300 hover:bg-yellow-200 text-[#120A05]'
                        : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                    }`}
                  >
                    {formatNum(STAR_TREAT_COST_HONEY)}
                  </button>
                </div>

                {/* Ticket Shop for Hotbar Slots 3-7 */}
                <div className="pt-2 border-t border-amber-500/20 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-bold text-yellow-300 flex items-center gap-1.5">
                      <TicketIcon className="w-4 h-4" />
                      <span>Товары за билеты (слоты 3–7)</span>
                    </span>
                    <span className="font-num font-extrabold text-white">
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
                        className="flex items-center justify-between gap-2.5 p-3 rounded-2xl border-2 border-yellow-400/35 bg-[#1C120A]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#120A05] border border-amber-400/35 flex items-center justify-center shrink-0">
                            <HotbarItemSvgIcon itemId={itemId} className="w-7 h-7" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                              <span>{meta.name}</span>
                              <span className="text-[11px] font-num text-emerald-300">
                                ({owned} шт.)
                              </span>
                            </div>
                            <div className="text-[11px] text-amber-100/80 leading-snug">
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
                            className={`px-2.5 py-2 rounded-xl font-display font-extrabold text-xs font-num cursor-pointer ${
                              canBuy1
                                ? 'bg-yellow-400 hover:bg-yellow-300 text-[#120A05]'
                                : 'bg-[#2B1D13] text-amber-200/60 border border-amber-500/20 cursor-not-allowed'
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
                            className={`px-2 py-2 rounded-xl font-display font-extrabold text-[11px] font-num cursor-pointer ${
                              canBuy5
                                ? 'bg-amber-400/90 hover:bg-amber-300 text-[#120A05]'
                                : 'bg-[#2B1D13] text-amber-200/50 border border-amber-500/20 cursor-not-allowed'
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
          </div>
        )}

        {/* TAB 3: WORLD MAP */}
        {tab === 'map' && (
          <WorldMapPanel
            save={save}
            currentFieldId={currentFieldId}
            playerWorldPos={playerWorldPos}
          />
        )}

        {/* TAB 4: NPC BEARS & QUESTS */}
        {tab === 'quests' && (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-[#1C1109] border-2 border-amber-400/45 grid grid-cols-3 gap-2 text-xs font-num">
              <div className="flex items-center gap-1.5 text-amber-100">
                <ScrollText className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Квестов: <b className="text-white">{save.stats.questsCompleted ?? 0}</b></span>
              </div>
              <div className="flex items-center gap-1.5 text-amber-100">
                <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>Мобов: <b className="text-white">{save.stats.mobsDefeated ?? 0}</b></span>
              </div>
              <div className="text-right text-amber-100">
                Боссы: <b className="text-yellow-300">{save.stats.bossesDefeated ?? 0}</b>
              </div>
            </div>

            {BEARS.map((bear) => {
              const view = getBearQuestView(save, bear.id);
              return (
                <div
                  key={bear.id}
                  className="p-3.5 rounded-2xl border-2 bg-[#1B1109] space-y-2.5"
                  style={{ borderColor: view.isComplete ? '#34D399' : `${bear.accentColor}99` }}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BearAvatarIcon bearId={bear.id} className="w-11 h-11" />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-white truncate">
                          {bear.name}
                        </div>
                        <div className="text-[11px] font-bold" style={{ color: bear.accentColor }}>
                          {bear.role} · Сдано: {view.completedCount}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenBearDialog(bear.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#291A0E] hover:bg-[#3A2514] border border-amber-400/40 text-amber-100 text-xs font-display font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Диалог</span>
                    </button>
                  </div>

                  {view.quest ? (
                    <>
                      <div className="text-xs font-display font-bold text-amber-200">
                        {view.quest.title}
                      </div>

                      <div className="space-y-1.5">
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
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className={done ? 'text-emerald-300 font-bold' : 'text-amber-50/90'}>
                                  {obj.label}
                                </span>
                                <span className="font-num font-extrabold text-white shrink-0">
                                  {formatNum(cur)} / {formatNum(obj.target)}
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-[#0D0703] rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-num">
                        <div className="text-amber-200/90 truncate">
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
                            className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] font-display font-extrabold text-xs shrink-0 cursor-pointer"
                          >
                            Забрать награду!
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-emerald-300 font-bold">
                      Все задания этого медведя выполнены!
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
