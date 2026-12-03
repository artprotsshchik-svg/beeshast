import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  Check,
  ShoppingBag,
  ScrollText,
  Lock,
  Plus,
} from 'lucide-react';
import {
  BACKPACKS,
  BEE_SPECIES,
  EGGS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  STAR_TREAT_COST_HONEY,
  SWARM_SYNERGIES,
  TOOLS,
  TREAT_PACKS,
} from '../game/catalog';
import {
  formatNum,
  getActiveSynergies,
  getBackpackCapacity,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getConvertRatePerSec,
  getEggPrice,
  getHiveSlotCost,
  getTreatsNeededForNextLevel,
} from '../game/logic';
import type {
  BackpackId,
  EggId,
  FieldId,
  GameSaveState,
  RarityTier,
  TabBadgeCounts,
  ToolId,
} from '../game/types';
import {
  BackpackSvgIcon,
  BeeAvatarIcon,
  EggSvgIcon,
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
  onBuyHiveSlot: () => void;
  onBuyTreats: (amount: number, cost: number) => void;
  onBuyStarTreat: () => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onBuyOrEquipTool: (toolId: ToolId) => void;
  onBuyOrEquipBackpack: (backpackId: BackpackId) => void;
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
  onBuyHiveSlot,
  onBuyTreats,
  onBuyStarTreat,
  onFeedBee,
  onGiveStarTreat,
  onBuyOrEquipTool,
  onBuyOrEquipBackpack,
}) => {
  const [recentActionNotice, setRecentActionNotice] = useState<string | null>(null);
  const [shopSection, setShopSection] = useState<'tools' | 'backpacks' | 'treats'>('tools');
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
    quests: 'Квесты медведей',
  };

  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));
  const convertRate = getConvertRatePerSec(save);
  const capacity = getBackpackCapacity(save);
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

  return (
    <aside
      aria-label={titles[tab]}
      className="fixed top-16 md:top-20 bottom-24 right-3 md:right-24 z-20 w-[calc(100%-24px)] max-w-[470px] bg-[#120A05]/96 backdrop-blur-md bg-honeycomb border-2 border-amber-400/85 rounded-3xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-amber-400/35 bg-[#0D0703]">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display font-bold text-base md:text-lg text-white truncate">
            {titles[tab]}
          </h2>
          <span className="text-xs font-extrabold font-num text-amber-300 shrink-0">
            · {formatNum(save.honey)} мёда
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
                    <span>Заменить эту пчелу при покупке нового яйца</span>
                  </label>
                )}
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
                  const targetReplaceUid =
                    !hasEmptySlot && replaceSelectedSlot ? selectedBee?.uid : undefined;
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
          </>
        )}

        {/* TAB 2: SHOP (Tools, Backpacks, Treats) */}
        {tab === 'shop' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#1C1109] border border-amber-400/35">
              <button
                type="button"
                onClick={() => setShopSection('tools')}
                className={`py-2 px-2 rounded-xl font-display font-bold text-xs cursor-pointer transition-colors ${
                  shopSection === 'tools'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Инструменты ({save.unlockedTools.length}/{TOOLS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('backpacks')}
                className={`py-2 px-2 rounded-xl font-display font-bold text-xs cursor-pointer transition-colors ${
                  shopSection === 'backpacks'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Рюкзаки ({save.unlockedBackpacks.length}/{BACKPACKS.length})
              </button>
              <button
                type="button"
                onClick={() => setShopSection('treats')}
                className={`py-2 px-2 rounded-xl font-display font-bold text-xs cursor-pointer transition-colors ${
                  shopSection === 'treats'
                    ? 'bg-amber-400 text-[#120A05]'
                    : 'text-amber-100 hover:bg-[#2B1D13]'
                }`}
              >
                Угощения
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

            {shopSection === 'treats' && (
              <section className="space-y-2.5">
                <div className="p-3 rounded-2xl bg-[#1C1109] border border-amber-400/35 text-xs text-amber-100 flex items-center justify-between">
                  <span>В запасе угощений:</span>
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
                            Кормите пчёл во вкладке «Рой» для уровней 1–25.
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
                        Делает выбранную пчелу Одарённой (Gifted): свечение и бонус рою!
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

        {/* TAB 4: QUESTS */}
        {tab === 'quests' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#1C1109] border-2 border-amber-400/50 space-y-2">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                <ScrollText className="w-4 h-4 shrink-0" />
                <span>Базовый путь пчеловода</span>
              </div>
              <p className="text-xs text-amber-50/90 leading-relaxed">
                Расширяй соты улья (5 → 50), выводи новых пчёл из яиц, корми их угощениями (1–25) и открывай ворота полей 5 / 10 / 15 / 25 / 35 пчёл.
              </p>
            </div>

            <div className="space-y-2">
              {[
                {
                  title: 'Собрать первую тысячу пыльцы',
                  done: save.stats.totalPollen >= 1000,
                  progress: `${formatNum(Math.min(1000, save.stats.totalPollen))} / 1 000`,
                },
                {
                  title: 'Открыть ворота 5 пчёл (Паук / Клубника / Бамбук)',
                  done: save.bees.length >= 5,
                  progress: `${Math.min(5, save.bees.length)} / 5 пчёл`,
                },
                {
                  title: 'Открыть ворота 10 пчёл (Ананас / Пень)',
                  done: save.bees.length >= 10,
                  progress: `${Math.min(10, save.bees.length)} / 10 пчёл`,
                },
                {
                  title: 'Вывести первую Одарённую (Gifted) пчелу',
                  done: save.bees.some((b) => b.gifted),
                  progress: save.bees.some((b) => b.gifted) ? 'Готово ★' : 'Яйцо или ★ Угощение',
                },
                {
                  title: 'Улучшить рюкзак',
                  done: save.unlockedBackpacks.length > 1,
                  progress: save.unlockedBackpacks.length > 1 ? 'Готово' : 'Купи Банку в Магазине',
                },
              ].map((goal) => (
                <div
                  key={goal.title}
                  className={`flex items-center justify-between gap-2 p-3 rounded-2xl border-2 text-xs ${
                    goal.done
                      ? 'border-emerald-400/65 bg-[#122219] text-emerald-200'
                      : 'border-amber-400/35 bg-[#1C120A] text-amber-50'
                  }`}
                >
                  <span className="font-bold">{goal.title}</span>
                  <span className="font-num font-extrabold shrink-0">
                    {goal.progress}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
