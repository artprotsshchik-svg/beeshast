import React, { useState } from 'react';
import { ArrowLeftRight, Gem, Wand2, X } from 'lucide-react';
import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  REGULAR_BEE_SPECIES_LIST,
  UNIFIED_ITEM_DEFS,
  WAX_SHOP_OFFERS,
} from '../game/catalog';
import {
  canEquipBeequipOnBee,
  formatBeequipBonusSummary,
  formatNum,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getEquippedBeequipForBee,
  getItemCount,
  getTreatsNeededForNextLevel,
} from '../game/logic';
import type {
  AutoJellyResult,
  AutoJellyTarget,
  BeequipId,
  GameSaveState,
  RarityTier,
  WaxItemId,
} from '../game/types';
import { BeeAvatarIcon } from './Icons';

interface BeeInspectorPanelProps {
  save: GameSaveState;
  beeUid: string;
  swapSourceUid: string | null;
  replaceSelectedSlot: boolean;
  onSetReplaceSelectedSlot: (value: boolean) => void;
  onStartSwap: (uid: string) => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onTransformBeeWithJelly: (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
  ) => void;
  onAutoTransformBeeWithJelly: (
    beeUid: string,
    jellyId: 'royal_jelly' | 'star_jelly',
    target: AutoJellyTarget,
  ) => AutoJellyResult | void;
  onFeedNeonberry: (beeUid: string) => void;
  onFeedBitterberry: (beeUid: string) => void;
  onEquipBeequip: (beequipUid: string, beeUid: string) => void;
  onUnequipBeequip: (beequipUid: string) => void;
  onApplyWax: (beequipUid: string, waxId: WaxItemId) => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  RarityTier,
  { border: string; bg: string; labelColor: string }
> = {
  common: {
    border: 'border-[#DDD6C8]',
    bg: 'bg-white',
    labelColor: 'text-stone-600',
  },
  rare: {
    border: 'border-sky-300',
    bg: 'bg-gradient-to-b from-white to-sky-50/40',
    labelColor: 'text-sky-700',
  },
  epic: {
    border: 'border-amber-300',
    bg: 'bg-gradient-to-b from-white to-amber-50/45',
    labelColor: 'text-amber-700',
  },
  legendary: {
    border: 'border-cyan-300',
    bg: 'bg-gradient-to-b from-white to-cyan-50/45',
    labelColor: 'text-cyan-700',
  },
  mythic: {
    border: 'border-purple-300',
    bg: 'bg-gradient-to-b from-white to-purple-50/45',
    labelColor: 'text-purple-700',
  },
  event: {
    border: 'border-emerald-300',
    bg: 'bg-gradient-to-b from-white to-emerald-50/45',
    labelColor: 'text-emerald-700',
  },
};

export const BeeInspectorPanel: React.FC<BeeInspectorPanelProps> = ({
  save,
  beeUid,
  swapSourceUid,
  replaceSelectedSlot,
  onSetReplaceSelectedSlot,
  onStartSwap,
  onFeedBee,
  onGiveStarTreat,
  onTransformBeeWithJelly,
  onAutoTransformBeeWithJelly,
  onFeedNeonberry,
  onFeedBitterberry,
  onEquipBeequip,
  onUnequipBeequip,
  onApplyWax,
  onClose,
}) => {
  const [autoJellyKind, setAutoJellyKind] = useState<'royal_jelly' | 'star_jelly'>(
    'royal_jelly',
  );
  const [autoJellyTarget, setAutoJellyTarget] = useState<AutoJellyTarget>('legendary_plus');
  const [lastAutoJellyFeedback, setLastAutoJellyFeedback] = useState<{
    matched: boolean;
    message: string;
  } | null>(null);

  const slotIndex = save.bees.findIndex((b) => b.uid === beeUid);
  const bee = slotIndex >= 0 ? save.bees[slotIndex] : null;
  if (!bee) return null;

  const species = BEE_SPECIES[bee.speciesId];
  const rarity = RARITY_STYLES[species.rarity];
  const xp = bee.xp ?? 0;
  const xpNeed = getBeeXpForNextLevel(bee.level);
  const treatsToNext = getTreatsNeededForNextLevel(bee);
  const hasEmptySlot = save.bees.length < save.hiveSlots;

  const starTreatCount = getItemCount(save, 'star_treat');
  const royalCount = getItemCount(save, 'royal_jelly');
  const starJellyCount = getItemCount(save, 'star_jelly');
  const neonCount = getItemCount(save, 'neonberry');
  const bitterCount = getItemCount(save, 'bitterberry');

  const mut = getBeeMutationSummary(bee);
  const isEventBee = species.rarity === 'event';
  const selectedAutoJellyCount =
    autoJellyKind === 'royal_jelly' ? royalCount : starJellyCount;

  const equippedBq = getEquippedBeequipForBee(save, bee.uid);
  const equippedDef = equippedBq
    ? BEEQUIP_BY_ID[equippedBq.beequipId as BeequipId]
    : null;
  const freeBeequips = (save.beequips ?? []).filter((bq) => !bq.equippedBeeUid);

  const handleRunAutoJelly = () => {
    const res = onAutoTransformBeeWithJelly(bee.uid, autoJellyKind, autoJellyTarget);
    if (!res) return;
    if (!res.ok) {
      const msg =
        res.reason === 'is_event_bee'
          ? 'Ивентовые пчёлы не меняются желе.'
          : res.reason === 'no_item'
            ? 'Недостаточно выбранного желе.'
            : 'Не удалось запустить Авто-желе.';
      setLastAutoJellyFeedback({ matched: false, message: msg });
      return;
    }
    const speciesName = res.finalSpecies?.name ?? 'новая пчела';
    const giftedText = res.becameGifted ? ' ★ Одарённая' : '';
    const msg = res.matched
      ? `Цель выпала за ${res.attempts} поп.: ${speciesName}${giftedText}!`
      : `Потрачено ${res.attempts} желе — сейчас ${speciesName}${giftedText}.`;
    setLastAutoJellyFeedback({ matched: res.matched, message: msg });
  };

  return (
    <aside
      aria-label={`Инспектор пчелы: ${species.name}`}
      data-testid="bee-inspector-panel"
      className="fixed top-[88px] md:top-[96px] bottom-20 right-2.5 md:right-3.5 z-20 w-[calc(50%-18px)] max-w-[490px] max-sm:w-[calc(100%-20px)] sheet-shell rounded-2xl flex flex-col overflow-hidden pointer-events-auto text-[#1E1813]"
    >
      {/* Classic BSS Dark Charcoal Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#26201B] border-b border-black/50 text-white bss-gloss shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-black/45 border border-white/15 font-num font-bold text-xs text-amber-300 shrink-0">
            Сота #{slotIndex + 1}
          </span>
          <h2 className="font-display font-extrabold text-base md:text-lg text-white hud-text-shadow truncate">
            {species.name}
          </h2>
          {bee.gifted && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-[#1F150A] font-display font-extrabold text-[10px] shrink-0">
              ★ Gifted
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инспектор пчелы"
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-gradient-to-b from-rose-500 to-red-600 hover:brightness-110 active:translate-y-0.5 border border-red-900 text-white cursor-pointer shrink-0 transition-[filter,transform] duration-150 shadow-sm bss-gloss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto ui-scroll p-3.5 md:p-4 space-y-3.5">
        <section
          className={`p-3.5 rounded-2xl border space-y-3 shadow-xs ${rarity.border} ${rarity.bg}`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <BeeAvatarIcon
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-14 h-14 shrink-0"
              />
              <div className="min-w-0">
                <div className={`text-[11px] font-bold ${rarity.labelColor}`}>
                  {species.rarityLabel} · {species.colorLabel}
                </div>
                <div className="font-display font-extrabold text-lg text-[#1E1813] truncate leading-tight">
                  {species.name}
                </div>
                <div className="text-xs font-medium text-[#6B5E50] font-num mt-0.5">
                  Ур.{' '}
                  <span className="font-bold text-[#1E1813]">
                    {bee.level}/{MAX_BEE_LEVEL}
                  </span>{' '}
                  · Сбор{' '}
                  {Math.round(
                    species.gatherAmount * getBeePowerMultiplier(bee, save),
                  )}
                  {species.color !== 'neutral' && (
                    <span className="text-emerald-700 font-semibold">
                      {' '}
                      (+50% свой цвет)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {save.bees.length > 1 && (
              <button
                type="button"
                onClick={() => onStartSwap(bee.uid)}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-display font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                  swapSourceUid === bee.uid
                    ? 'bg-cyan-500 text-white border-cyan-600'
                    : 'bg-white text-[#1E1813] border-[#DDD6C8] hover:bg-[#F5F1E8]'
                }`}
                title="Переставить эту пчелу в другую соту улья"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{swapSourceUid === bee.uid ? 'Выбор...' : 'Места'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-num">
            <div className="px-2 py-1.5 rounded-xl bg-white/85 border border-[#E6DFD0]">
              <div className="text-[10px] font-semibold text-[#6B5E50]">Атака</div>
              <div className="font-bold text-rose-700">
                {Math.round(species.attack * (1 + (bee.level - 1) * 0.14))}
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-xl bg-white/85 border border-[#E6DFD0]">
              <div className="text-[10px] font-semibold text-[#6B5E50]">Конв./с</div>
              <div className="font-bold text-sky-700">
                {Math.round(species.convertRate * (1 + (bee.level - 1) * 0.12))}
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-xl bg-white/85 border border-[#E6DFD0]">
              <div className="text-[10px] font-semibold text-[#6B5E50]">Энергия</div>
              <div className="font-bold text-emerald-700">
                {species.energyMax}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-[#4A4036] leading-snug">
            <div>
              <span className="font-bold text-[#1E1813]">Способность:</span>{' '}
              {species.abilityDesc}
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl border text-[11px] ${
                bee.gifted
                  ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                  : 'bg-[#FAF8F4] border-[#E6DFD0] text-[#6B5E50]'
              }`}
            >
              <span className="font-bold">★ Бонус улья (Gifted):</span>{' '}
              {species.giftedBonusDesc}
            </div>
          </div>

          {/* Level XP Progress 1..25 */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-num">
              <span className="font-medium text-[#6B5E50]">
                Опыт ({bee.level} → {Math.min(MAX_BEE_LEVEL, bee.level + 1)})
              </span>
              <span className="font-bold text-[#1E1813]">
                {bee.level >= MAX_BEE_LEVEL
                  ? 'Макс. уровень 25!'
                  : `${xp} / ${xpNeed}`}
              </span>
            </div>
            <div className="w-full h-2 bg-[#ECE6DA] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-[width] duration-150"
                style={{
                  width:
                    bee.level >= MAX_BEE_LEVEL
                      ? '100%'
                      : `${Math.min(100, Math.round((xp / Math.max(1, xpNeed)) * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* Treat Feeding Controls */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-num text-[#6B5E50]">
              <span className="font-bold text-[#1E1813]">Угощения в сумке</span>
              <span className="font-bold text-emerald-700">{formatNum(save.treats)} шт.</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 1)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-950 border border-amber-300 text-xs font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +1
              </button>
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 10)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-950 border border-amber-300 text-xs font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +10
              </button>
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 50)}
                className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-950 border border-amber-300 text-xs font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +50
              </button>
              {bee.level < MAX_BEE_LEVEL && (
                <button
                  type="button"
                  disabled={save.treats < treatsToNext}
                  onClick={() => onFeedBee(bee.uid, treatsToNext)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Ур.+1 ({treatsToNext})
                </button>
              )}
              {!bee.gifted && starTreatCount > 0 && (
                <button
                  type="button"
                  onClick={() => onGiveStarTreat(bee.uid)}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] hover:brightness-105 text-[#1F150A] border border-amber-400 text-xs font-display font-bold cursor-pointer whitespace-nowrap"
                >
                  ★ Звёздное ({starTreatCount})
                </button>
              )}
            </div>
          </div>

          {/* Mutation Status + Jellies, Berries & Auto-Jelly */}
          <div className="pt-3 border-t border-[#E6DFD0] space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              {mut ? (
                <span
                  className="px-2 py-0.5 rounded-lg border border-black/10 text-slate-900"
                  style={{ backgroundColor: mut.color }}
                >
                  Мутация: {mut.label}
                </span>
              ) : (
                <span className="text-[#6B5E50]">Мутации нет</span>
              )}
              {bee.radioactive && (
                <span className="px-2 py-0.5 rounded-lg bg-cyan-50 border border-cyan-300 text-cyan-900">
                  ☢ Радиоактивна (×3 шанс мутации)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={isEventBee || royalCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'royal_jelly')}
                className="px-2.5 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200/80 disabled:opacity-40 text-purple-950 border border-purple-300 text-xs font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Корол. желе ({royalCount})
              </button>
              <button
                type="button"
                disabled={isEventBee || starJellyCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'star_jelly')}
                className="px-2.5 py-1.5 rounded-xl bg-fuchsia-100 hover:bg-fuchsia-200/80 disabled:opacity-40 text-fuchsia-950 border border-fuchsia-300 text-xs font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Звёзд. желе ({starJellyCount})
              </button>
              <button
                type="button"
                disabled={neonCount <= 0 || Boolean(bee.radioactive)}
                onClick={() => onFeedNeonberry(bee.uid)}
                className="px-2.5 py-1.5 rounded-xl bg-cyan-100 hover:bg-cyan-200/80 disabled:opacity-40 text-cyan-950 border border-cyan-300 text-xs font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Неоновая ({neonCount})
              </button>
              <button
                type="button"
                disabled={bitterCount <= 0}
                onClick={() => onFeedBitterberry(bee.uid)}
                className="px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white text-xs font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Горькая ({bitterCount})
              </button>
            </div>

            {/* Auto-Jelly Section */}
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E6DFD0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-bold text-purple-900 inline-flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>Авто-желе (до цели)</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAutoJellyKind('royal_jelly')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-bold border cursor-pointer ${
                      autoJellyKind === 'royal_jelly'
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white text-purple-800 border-purple-200'
                    }`}
                  >
                    Корол. ({royalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoJellyKind('star_jelly')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-bold border cursor-pointer ${
                      autoJellyKind === 'star_jelly'
                        ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                        : 'bg-white text-fuchsia-800 border-fuchsia-200'
                    }`}
                  >
                    Звёзд. ({starJellyCount})
                  </button>
                </div>
              </div>

              {isEventBee ? (
                <div className="text-[11px] font-medium text-[#6B5E50]">
                  Ивентовые пчёлы не меняются желе — переставьте её в другую соту или дайте Звёздное угощение.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Цель Авто-желе"
                      value={autoJellyTarget}
                      onChange={(e) =>
                        setAutoJellyTarget(e.target.value as AutoJellyTarget)
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white border border-purple-300 text-xs font-semibold text-[#1E1813] cursor-pointer"
                    >
                      <option value="gifted">★ Любая Одарённая (Gifted)</option>
                      <option value="legendary_plus">Легендарная или Мифическая</option>
                      <option value="mythic">Мифическая пчела</option>
                      <option value="gifted_or_mythic">★ Одарённая или Мифик</option>
                      <optgroup label="Конкретный вид пчелы">
                        {REGULAR_BEE_SPECIES_LIST.map((spOption) => (
                          <option key={spOption.id} value={spOption.id}>
                            {spOption.name} ({spOption.rarityLabel})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    <button
                      type="button"
                      disabled={selectedAutoJellyCount <= 0}
                      onClick={handleRunAutoJelly}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white text-xs font-display font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      Авто-желе!
                    </button>
                  </div>
                  {lastAutoJellyFeedback && (
                    <div
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
                        lastAutoJellyFeedback.matched
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}
                    >
                      {lastAutoJellyFeedback.message}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Equipped Beequip & Quick Equip/Wax */}
          <div className="pt-3 border-t border-[#E6DFD0] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-[#1E1813] flex items-center gap-1.5">
                <Gem className="w-3.5 h-3.5 text-amber-600" />
                <span>Биквип пчелы</span>
              </span>
              {equippedBq && equippedDef && (
                <button
                  type="button"
                  onClick={() => onUnequipBeequip(equippedBq.uid)}
                  className="px-2 py-0.5 rounded-lg bg-[#FAF8F4] border border-[#DDD6C8] text-[11px] font-bold text-[#6B5E50] hover:text-[#1E1813] cursor-pointer"
                >
                  Снять
                </button>
              )}
            </div>

            {equippedBq && equippedDef ? (
              <div
                className="p-2.5 rounded-xl bg-[#FAF8F4] border space-y-1.5"
                style={{ borderColor: `${equippedDef.color}88` }}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-display font-bold text-[#1E1813]">
                  <span>{equippedDef.name}</span>
                  <span className="font-num text-amber-700">
                    Воск Ур. {equippedBq.level}/{MAX_BEEQUIP_LEVEL}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 font-num">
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
                        className="px-2 py-1 rounded-lg bg-white hover:bg-amber-50 disabled:opacity-40 border border-[#DDD6C8] text-[10px] font-display font-bold font-num text-[#1E1813] cursor-pointer disabled:cursor-not-allowed"
                      >
                        {wDef.shortName} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : freeBeequips.length === 0 ? (
              <div className="text-[11px] font-medium text-[#6B5E50]">
                Нет свободных биквипов. Купите их в Магазине → Биквипы.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {freeBeequips.map((bq) => {
                  const bqDef = BEEQUIP_BY_ID[bq.beequipId as BeequipId];
                  if (!bqDef) return null;
                  const compat = canEquipBeequipOnBee(bq.beequipId, bee);
                  return (
                    <button
                      key={bq.uid}
                      type="button"
                      disabled={!compat.ok}
                      onClick={() => onEquipBeequip(bq.uid, bee.uid)}
                      title={
                        compat.ok
                          ? formatBeequipBonusSummary(bqDef, bq.level)
                          : compat.reason === 'need_level'
                            ? `Нужен Ур. пчелы ${bqDef.minBeeLevel}+`
                            : 'Нужен другой цвет пчелы'
                      }
                      className={`px-2.5 py-1 rounded-xl border text-[11px] font-display font-bold font-num cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        compat.ok
                          ? 'bg-white hover:bg-emerald-50 text-[#1E1813]'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                      style={{ borderColor: `${bqDef.color}88` }}
                    >
                      + {bqDef.name} Ур.{bq.level}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!hasEmptySlot && (
            <label className="flex items-center gap-2 text-xs font-semibold text-[#6B5E50] pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceSelectedSlot}
                onChange={(e) => onSetReplaceSelectedSlot(e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
              <span>Заменить эту пчелу при выведении нового яйца</span>
            </label>
          )}
        </section>
      </div>
    </aside>
  );
};
