import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Cookie,
  Egg,
  Gauge,
  Gem,
  Sparkles,
  Swords,
  Wand2,
  X,
} from 'lucide-react';
import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  EGG_BY_ID,
  EGGS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_HIVE_SLOTS,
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
  getHiveSlotMap,
  getItemCount,
  getTreatsNeededForNextLevel,
} from '../game/logic';
import type {
  AutoJellyResult,
  AutoJellyTarget,
  BeequipId,
  EggId,
  GameSaveState,
  RarityTier,
  WaxItemId,
} from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';

interface BeeInspectorPanelProps {
  save: GameSaveState;
  beeUid: string;
  swapSourceUid: string | null;
  replaceSelectedSlot: boolean;
  onSetReplaceSelectedSlot: (value: boolean) => void;
  onStartSwap: (uid: string) => void;
  onFeedBee: (beeUid: string, count: number) => void;
  onGiveStarTreat: (beeUid: string) => void;
  onHatchInventoryEgg?: (eggId: EggId, replaceUid?: string) => void;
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
    border: 'border-[#BFA882]',
    bg: 'bg-[#F7EFE0]',
    labelColor: 'text-[#4A3E31]',
  },
  rare: {
    border: 'border-sky-400',
    bg: 'bg-gradient-to-b from-[#F7EFE0] to-[#DCEEF8]/80',
    labelColor: 'text-[#0369A1]',
  },
  epic: {
    border: 'border-amber-500',
    bg: 'bg-gradient-to-b from-[#F7EFE0] to-[#FDEFC8]/85',
    labelColor: 'text-[#8A4200]',
  },
  legendary: {
    border: 'border-cyan-500',
    bg: 'bg-gradient-to-b from-[#F7EFE0] to-[#D6F3F6]/85',
    labelColor: 'text-[#0E7490]',
  },
  mythic: {
    border: 'border-purple-500',
    bg: 'bg-gradient-to-b from-[#F7EFE0] to-[#ECDEF9]/85',
    labelColor: 'text-[#6B21A8]',
  },
  event: {
    border: 'border-emerald-500',
    bg: 'bg-gradient-to-b from-[#F7EFE0] to-[#D6F3E1]/85',
    labelColor: 'text-[#046C4E]',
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
  onHatchInventoryEgg,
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
  const [customTreatAmt, setCustomTreatAmt] = useState('10');
  const [pendingEggId, setPendingEggId] = useState<EggId | null>(null);
  const [lastAutoJellyFeedback, setLastAutoJellyFeedback] = useState<{
    matched: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setPendingEggId(null);
  }, [beeUid]);

  const slotMap = getHiveSlotMap(save.bees, MAX_HIVE_SLOTS);
  const mappedSlot = slotMap.findIndex((b) => b?.uid === beeUid);
  const fallbackIndex = save.bees.findIndex((b) => b.uid === beeUid);
  const slotIndex = mappedSlot >= 0 ? mappedSlot : fallbackIndex;
  const bee = save.bees.find((b) => b.uid === beeUid) ?? null;
  if (!bee) return null;

  const ownedEggs = EGGS.filter((egg) => getItemCount(save, egg.id) > 0);
  const parsedCustomTreat = Math.max(0, Math.floor(Number(customTreatAmt) || 0));
  const pendingEggDef = pendingEggId ? EGG_BY_ID[pendingEggId] : null;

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
      className="fixed top-[88px] md:top-[96px] bottom-20 right-2.5 md:right-3.5 z-20 w-[calc(50%-18px)] max-w-[490px] max-sm:w-[calc(100%-20px)] sheet-shell rounded-2xl flex flex-col overflow-hidden pointer-events-auto text-[#1A130C]"
    >
      {/* Classic BSS Dark Charcoal Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#26201B] border-b border-black/50 text-white bss-gloss shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-black/50 border border-white/20 font-num font-bold text-xs text-amber-300 shrink-0">
            Сота #{slotIndex + 1}
          </span>
          <h2 className="font-display font-extrabold text-base md:text-lg text-white hud-text-shadow">
            {species.name}
          </h2>
          {bee.gifted && (
            <span className="px-2 py-0.5 rounded-md bg-amber-400 text-[#1A130C] font-display font-extrabold text-xs shrink-0">
              ★ Gifted
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инспектор пчелы"
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-gradient-to-b from-rose-500 to-red-600 hover:brightness-110 active:translate-y-0.5 border border-red-900 text-white cursor-pointer shrink-0 transition-[filter,transform] duration-150 shadow-sm bss-gloss"
        >
          <X className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto ui-scroll p-3.5 md:p-4 space-y-3.5">
        <section
          className={`p-3.5 rounded-2xl border-[1.5px] space-y-3 shadow-xs ${rarity.border} ${rarity.bg}`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <BeeAvatarIcon
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-16 h-16 shrink-0"
              />
              <div className="min-w-0">
                <div className={`text-[13px] font-bold ${rarity.labelColor}`}>
                  {species.rarityLabel} · {species.colorLabel}
                </div>
                <div className="font-display font-extrabold text-lg text-[#1A130C] leading-tight">
                  {species.name}
                </div>
                <div className="text-[13px] font-medium text-[#4A3E31] font-num mt-0.5">
                  Ур.{' '}
                  <span className="font-bold text-[#1A130C]">
                    {bee.level}/{MAX_BEE_LEVEL}
                  </span>{' '}
                  · Сбор{' '}
                  {Math.round(
                    species.gatherAmount * getBeePowerMultiplier(bee, save),
                  )}
                  {species.color !== 'neutral' && (
                    <span className="text-[#046C4E] font-semibold">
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
                className={`px-3 py-1.5 rounded-xl border text-[13px] font-display font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                  swapSourceUid === bee.uid
                    ? 'bg-cyan-700 text-white border-cyan-900'
                    : 'bg-[#EADCC4] text-[#1A130C] border-[#BFA882] hover:bg-[#DFCFAF]'
                }`}
                title="Переставить эту пчелу в другую соту улья"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{swapSourceUid === bee.uid ? 'Выбор...' : 'Места'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[13px] font-num">
            <div className="px-2 py-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
              <div className="text-xs font-semibold text-[#4A3E31] inline-flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span>Атака</span>
              </div>
              <div className="font-bold text-[#B91C1C]">
                {Math.max(
                  5,
                  Math.round(
                    species.gatherAmount *
                      0.65 *
                      getBeePowerMultiplier(bee, save) *
                      (bee.speciesId === 'brave' ? 2.0 : bee.speciesId === 'vicious' ? 1.75 : 1.0),
                  ),
                )}
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
              <div className="text-xs font-semibold text-[#4A3E31] inline-flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#0369A1]" />
                <span>Скорость</span>
              </div>
              <div className="font-bold text-[#0369A1]">
                {species.gatherSpeed.toFixed(2)}×
              </div>
            </div>
            <div className="px-2 py-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
              <div className="text-xs font-semibold text-[#4A3E31] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#046C4E]" />
                <span>Способн.</span>
              </div>
              <div className="font-bold text-[#046C4E]">
                {species.abilityCooldown.toFixed(1)}с
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-sm text-[#1A130C] leading-snug">
            <div>
              <span className="font-bold">Способность:</span>{' '}
              {species.abilityDesc}
            </div>
            <div
              className={`px-3 py-2 rounded-xl border text-[13px] ${
                bee.gifted
                  ? 'bg-amber-100 border-amber-500 text-[#1A130C] font-semibold'
                  : 'bg-[#EADCC4] border-[#BFA882] text-[#4A3E31]'
              }`}
            >
              <span className="font-bold text-[#1A130C]">★ Бонус улья (Gifted):</span>{' '}
              {species.giftedBonusDesc}
            </div>
          </div>

          {/* Level XP Progress 1..25 */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[13px] font-num">
              <span className="font-medium text-[#4A3E31]">
                Опыт ({bee.level} → {Math.min(MAX_BEE_LEVEL, bee.level + 1)})
              </span>
              <span className="font-bold text-[#1A130C]">
                {bee.level >= MAX_BEE_LEVEL
                  ? 'Макс. уровень 25!'
                  : `${xp} / ${xpNeed}`}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#DFCEB0] rounded-full overflow-hidden border border-[#BFA882]">
              <div
                className="h-full bg-[#15803D] transition-[width] duration-150"
                style={{
                  width:
                    bee.level >= MAX_BEE_LEVEL
                      ? '100%'
                      : `${Math.min(100, Math.round((xp / Math.max(1, xpNeed)) * 100))}%`,
                }}
              />
            </div>
          </div>

          {/* Treat Feeding Controls + Custom Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] font-num text-[#4A3E31]">
              <span className="font-bold text-[#1A130C] inline-flex items-center gap-1.5">
                <Cookie className="w-4 h-4 text-[#8A4200]" />
                <span>Угощения для этой пчелы</span>
              </span>
              <span className="font-bold text-[#046C4E]">{formatNum(save.treats)} шт.</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 1)}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#1A130C] border border-amber-500 text-[13px] font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +1
              </button>
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 10)}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#1A130C] border border-amber-500 text-[13px] font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +10
              </button>
              <button
                type="button"
                disabled={bee.level >= MAX_BEE_LEVEL || save.treats < 1}
                onClick={() => onFeedBee(bee.uid, 100)}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#1A130C] border border-amber-500 text-[13px] font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                +100
              </button>
              {bee.level < MAX_BEE_LEVEL && (
                <button
                  type="button"
                  disabled={save.treats < treatsToNext}
                  onClick={() => onFeedBee(bee.uid, treatsToNext)}
                  className="px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] border border-[#064E3B] text-white text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  Ур.+1 ({treatsToNext})
                </button>
              )}
              {!bee.gifted && starTreatCount > 0 && (
                <button
                  type="button"
                  onClick={() => onGiveStarTreat(bee.uid)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] hover:brightness-105 text-[#1A130C] border border-[#78350F] text-[13px] font-display font-bold cursor-pointer whitespace-nowrap"
                >
                  ★ Звёздное ({starTreatCount})
                </button>
              )}
            </div>

            {save.treats >= 1 && bee.level < MAX_BEE_LEVEL && (
              <div className="flex items-center gap-1.5 pt-0.5">
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, save.treats)}
                  aria-label="Своё количество угощений"
                  data-testid="custom-treat-input"
                  value={customTreatAmt}
                  onChange={(e) => setCustomTreatAmt(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882] text-[13px] font-num font-bold text-[#1A130C] focus:outline-none focus:border-[#8A4200]"
                />
                <button
                  type="button"
                  data-testid="custom-treat-btn"
                  disabled={parsedCustomTreat <= 0 || save.treats < 1}
                  onClick={() => {
                    if (parsedCustomTreat > 0) {
                      onFeedBee(bee.uid, Math.min(save.treats, parsedCustomTreat));
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:bg-[#DDD0B8] disabled:text-[#524434] text-white text-[13px] font-display font-bold cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Покормить
                </button>
              </div>
            )}
          </div>

          {/* Use Inventory Egg directly on this Bee with Yes/No Confirmation */}
          {onHatchInventoryEgg && ownedEggs.length > 0 && (
            <div className="pt-3 border-t border-[#BFA882] space-y-2">
              <div className="text-[13px] font-display font-bold text-[#1A130C] flex items-center gap-1.5">
                <Egg className="w-4 h-4 text-[#8A4200]" />
                <span>Заменить пчелу яйцом из сумки</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ownedEggs.map((egg) => (
                  <button
                    key={`replace-egg-${egg.id}`}
                    type="button"
                    data-testid={`use-egg-on-bee-${egg.id}`}
                    onClick={() => setPendingEggId(egg.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[13px] font-display font-bold font-num cursor-pointer transition-colors ${
                      pendingEggId === egg.id
                        ? 'bg-amber-200 border-amber-600 text-[#1A130C]'
                        : 'bg-[#EADCC4] hover:bg-[#DFCFAF] border-[#BFA882] text-[#1A130C]'
                    }`}
                  >
                    <EggSvgIcon eggId={egg.id} className="w-5 h-5 shrink-0" />
                    <span>
                      {egg.name} ({getItemCount(save, egg.id)})
                    </span>
                  </button>
                ))}
              </div>
              {pendingEggDef && (
                <div
                  data-testid="egg-replace-confirm"
                  className="p-3 rounded-xl bg-[#E4D3B3] border border-amber-600 space-y-2 text-[13px]"
                >
                  <div className="font-semibold text-[#1A130C] leading-snug">
                    Заменить <b>{species.name}</b> новым выведением из <b>{pendingEggDef.name}</b>? Текущая пчела исчезнет навсегда.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="egg-replace-confirm-yes"
                      onClick={() => {
                        onHatchInventoryEgg(pendingEggDef.id, bee.uid);
                        setPendingEggId(null);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white font-display font-bold text-[13px] cursor-pointer"
                    >
                      Да
                    </button>
                    <button
                      type="button"
                      data-testid="egg-replace-confirm-no"
                      onClick={() => setPendingEggId(null)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#F7EFE0] hover:bg-[#EADCC4] border border-[#BFA882] text-[#1A130C] font-display font-bold text-[13px] cursor-pointer"
                    >
                      Нет
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mutation Status + Jellies, Berries & Auto-Jelly */}
          <div className="pt-3 border-t border-[#D5C3A2] space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
              {mut ? (
                <span
                  className="px-2.5 py-0.5 rounded-lg border border-black/20 text-[#1A130C]"
                  style={{ backgroundColor: mut.color }}
                >
                  Мутация: {mut.label}
                </span>
              ) : (
                <span className="text-[#4A3E31]">Мутации нет</span>
              )}
              {bee.radioactive && (
                <span className="px-2.5 py-0.5 rounded-lg bg-cyan-50 border border-cyan-400 text-[#164E63]">
                  ☢ Радиоактивна (×3 шанс мутации)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={isEventBee || royalCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'royal_jelly')}
                className="px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#4C1D95] border border-purple-400 text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Корол. желе ({royalCount})
              </button>
              <button
                type="button"
                disabled={isEventBee || starJellyCount <= 0}
                onClick={() => onTransformBeeWithJelly(bee.uid, 'star_jelly')}
                className="px-3 py-1.5 rounded-xl bg-fuchsia-100 hover:bg-fuchsia-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#701A75] border border-fuchsia-400 text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Звёзд. желе ({starJellyCount})
              </button>
              <button
                type="button"
                disabled={neonCount <= 0 || Boolean(bee.radioactive)}
                onClick={() => onFeedNeonberry(bee.uid)}
                className="px-3 py-1.5 rounded-xl bg-cyan-100 hover:bg-cyan-200 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] text-[#164E63] border border-cyan-400 text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Неоновая ({neonCount})
              </button>
              <button
                type="button"
                disabled={bitterCount <= 0}
                onClick={() => onFeedBitterberry(bee.uid)}
                className="px-3 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:bg-[#DDD0B8] disabled:text-[#524434] text-white text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Горькая ({bitterCount})
              </button>
            </div>

            {/* Auto-Jelly Section */}
            <div className="p-3 rounded-xl bg-[#EADCC4] border border-[#BFA882] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-display font-bold text-[#4C1D95] inline-flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4 text-[#6D28D9]" />
                  <span>Авто-желе (до цели)</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAutoJellyKind('royal_jelly')}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-display font-bold border cursor-pointer ${
                      autoJellyKind === 'royal_jelly'
                        ? 'bg-purple-700 text-white border-purple-900'
                        : 'bg-[#F7EFE0] text-[#4C1D95] border-purple-400'
                    }`}
                  >
                    Корол. ({royalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoJellyKind('star_jelly')}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-display font-bold border cursor-pointer ${
                      autoJellyKind === 'star_jelly'
                        ? 'bg-fuchsia-700 text-white border-fuchsia-900'
                        : 'bg-[#F7EFE0] text-[#701A75] border-fuchsia-400'
                    }`}
                  >
                    Звёзд. ({starJellyCount})
                  </button>
                </div>
              </div>

              {isEventBee ? (
                <div className="text-[13px] font-medium text-[#4A3E31]">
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
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#F7EFE0] border border-purple-400 text-[13px] font-semibold text-[#1A130C] cursor-pointer"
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
                      className="px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:bg-[#DDD0B8] disabled:text-[#524434] text-white text-[13px] font-display font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      Авто-желе!
                    </button>
                  </div>
                  {lastAutoJellyFeedback && (
                    <div
                      className={`px-2.5 py-1.5 rounded-lg text-[13px] font-semibold border ${
                        lastAutoJellyFeedback.matched
                          ? 'bg-emerald-50 border-emerald-400 text-[#064E3B]'
                          : 'bg-amber-50 border-amber-400 text-[#78350F]'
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
          <div className="pt-3 border-t border-[#BFA882] space-y-2">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="font-display font-bold text-[#1A130C] flex items-center gap-1.5">
                <Gem className="w-4 h-4 text-[#8A4200]" />
                <span>Биквип пчелы</span>
              </span>
              {equippedBq && equippedDef && (
                <button
                  type="button"
                  onClick={() => onUnequipBeequip(equippedBq.uid)}
                  className="px-2.5 py-0.5 rounded-lg bg-[#EADCC4] border border-[#BFA882] text-[13px] font-bold text-[#1A130C] hover:bg-[#DFCFAF] cursor-pointer"
                >
                  Снять
                </button>
              )}
            </div>

            {equippedBq && equippedDef ? (
              <div
                className="p-3 rounded-xl bg-[#EADCC4] border-[1.5px] space-y-2"
                style={{ borderColor: `${equippedDef.color}99` }}
              >
                <div className="flex items-center justify-between gap-2 text-sm font-display font-bold text-[#1A130C]">
                  <span>{equippedDef.name}</span>
                  <span className="font-num text-[#8A4200]">
                    Воск Ур. {equippedBq.level}/{MAX_BEEQUIP_LEVEL}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-[#046C4E] font-num">
                  {formatBeequipBonusSummary(equippedDef, equippedBq.level)}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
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
                        className="px-2.5 py-1 rounded-lg bg-[#F7EFE0] hover:bg-[#EADCC4] disabled:bg-[#DDD0B8] disabled:text-[#524434] border border-[#BFA882] text-xs font-display font-bold font-num text-[#1A130C] cursor-pointer disabled:cursor-not-allowed"
                      >
                        {wDef.shortName} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : freeBeequips.length === 0 ? (
              <div className="text-[13px] font-medium text-[#4A3E31]">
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
                      className={`px-3 py-1.5 rounded-xl border text-[13px] font-display font-bold font-num cursor-pointer disabled:cursor-not-allowed ${
                        compat.ok
                          ? 'bg-[#F7EFE0] hover:bg-emerald-100 text-[#1A130C]'
                          : 'bg-[#DDD0B8] text-[#524434]'
                      }`}
                      style={{ borderColor: `${bqDef.color}99` }}
                    >
                      + {bqDef.name} Ур.{bq.level}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!hasEmptySlot && (
            <label className="flex items-center gap-2 text-[13px] font-semibold text-[#4A3E31] pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceSelectedSlot}
                onChange={(e) => onSetReplaceSelectedSlot(e.target.checked)}
                className="accent-amber-600 w-4 h-4"
              />
              <span>Заменить эту пчелу при выведении нового яйца</span>
            </label>
          )}
        </section>
      </div>
    </aside>
  );
};
