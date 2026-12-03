import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Gem, Lock, Plus, Sparkles, Wand2 } from 'lucide-react';
import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  EGGS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_HIVE_SLOTS,
  REGULAR_BEE_SPECIES_LIST,
  SWARM_SYNERGIES,
  UNIFIED_ITEM_DEFS,
  WAX_SHOP_OFFERS,
} from '../game/catalog';
import {
  canEquipBeequipOnBee,
  formatBeequipBonusSummary,
  formatNum,
  getActiveSynergies,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getConvertRatePerSec,
  getEquippedBeequipForBee,
  getEggPrice,
  getGiftedBonuses,
  getHiveSlotCost,
  getItemCount,
  getPlayerStatSummary,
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

interface HivePanelProps {
  save: GameSaveState;
  selectedBeeUid?: string | null;
  onSelectBeeUid?: (uid: string | null) => void;
  replaceSelectedSlot?: boolean;
  onSetReplaceSelectedSlot?: (value: boolean) => void;
  onBuyAndHatchEgg: (eggId: EggId, replaceUid?: string) => void;
  onHatchInventoryEgg: (eggId: EggId, replaceUid?: string) => void;
  onBuyHiveSlot: () => void;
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
  onSwapHiveBees: (uidA: string, uidB: string) => void;
  onFeedNeonberry: (beeUid: string) => void;
  onFeedBitterberry: (beeUid: string) => void;
  onEquipBeequip: (beequipUid: string, beeUid: string) => void;
  onUnequipBeequip: (beequipUid: string) => void;
  onApplyWax: (beequipUid: string, waxId: WaxItemId) => void;
  onNotice?: (message: string) => void;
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

const HEX_CLIP_CLASS =
  '[clip-path:polygon(22%_0%,78%_0%,100%_50%,78%_100%,22%_100%,0%_50%)]';

const BUY_BTN_READY =
  'px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#3B2313] border-[2.5px] border-[#92400E] shadow-[0_3px_0_#B45309] active:translate-y-0.5 font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer';
const BUY_BTN_DISABLED =
  'px-4 py-2.5 rounded-2xl bg-[#E7DEC8] text-[#786552] border-[2.5px] border-[#C4B59B] font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-not-allowed';
const EQUIP_BTN =
  'px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[2.5px] border-[#14532D] shadow-[0_3px_0_#166534] active:translate-y-0.5 font-display font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer';

export const HivePanel: React.FC<HivePanelProps> = ({
  save,
  selectedBeeUid: controlledSelectedBeeUid,
  onSelectBeeUid,
  replaceSelectedSlot: controlledReplaceSlot,
  onSetReplaceSelectedSlot,
  onBuyAndHatchEgg,
  onHatchInventoryEgg,
  onBuyHiveSlot,
  onFeedBee,
  onGiveStarTreat,
  onTransformBeeWithJelly,
  onAutoTransformBeeWithJelly,
  onSwapHiveBees,
  onFeedNeonberry,
  onFeedBitterberry,
  onEquipBeequip,
  onUnequipBeequip,
  onApplyWax,
  onNotice,
}) => {
  const [internalSelectedBeeUid, setInternalSelectedBeeUid] = useState<string | null>(
    save.bees[0]?.uid ?? null,
  );
  const [internalReplaceSlot, setInternalReplaceSlot] = useState(false);
  const selectedBeeUid =
    controlledSelectedBeeUid !== undefined
      ? controlledSelectedBeeUid
      : internalSelectedBeeUid;
  const setSelectedBeeUid = (uid: string | null) => {
    setInternalSelectedBeeUid(uid);
    onSelectBeeUid?.(uid);
  };
  const replaceSelectedSlot =
    controlledReplaceSlot !== undefined
      ? controlledReplaceSlot
      : internalReplaceSlot;
  const setReplaceSelectedSlot = (value: boolean) => {
    setInternalReplaceSlot(value);
    onSetReplaceSelectedSlot?.(value);
  };
  const [swapSourceUid, setSwapSourceUid] = useState<string | null>(null);
  const [autoJellyKind, setAutoJellyKind] = useState<'royal_jelly' | 'star_jelly'>(
    'royal_jelly',
  );
  const [autoJellyTarget, setAutoJellyTarget] = useState<AutoJellyTarget>('legendary_plus');
  const [lastAutoJellyFeedback, setLastAutoJellyFeedback] = useState<{
    matched: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedBeeUid || !save.bees.some((b) => b.uid === selectedBeeUid)) {
      const fallback = save.bees[0]?.uid ?? null;
      setInternalSelectedBeeUid(fallback);
      onSelectBeeUid?.(fallback);
    }
    if (swapSourceUid && !save.bees.some((b) => b.uid === swapSourceUid)) {
      setSwapSourceUid(null);
    }
  }, [save.bees, selectedBeeUid, swapSourceUid, onSelectBeeUid]);

  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));
  const convertRate = getConvertRatePerSec(save);
  const statSummary = getPlayerStatSummary(save);
  const giftedBonuses = getGiftedBonuses(save.bees);
  const nextSlotCost = getHiveSlotCost(save.hiveSlots);
  const hasEmptySlot = save.bees.length < save.hiveSlots;
  const canExpandHive = save.hiveSlots < MAX_HIVE_SLOTS && save.honey >= nextSlotCost;
  const avgLevel =
    save.bees.length > 0
      ? (save.bees.reduce((sum, b) => sum + b.level, 0) / save.bees.length).toFixed(1)
      : '0';

  const selectedBee =
    save.bees.find((b) => b.uid === selectedBeeUid) ?? save.bees[0] ?? null;
  const selectedSlotIndex = selectedBee
    ? save.bees.findIndex((b) => b.uid === selectedBee.uid)
    : -1;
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

  const starTreatCount = getItemCount(save, 'star_treat');
  const royalCount = getItemCount(save, 'royal_jelly');
  const starJellyCount = getItemCount(save, 'star_jelly');
  const neonCount = getItemCount(save, 'neonberry');
  const bitterCount = getItemCount(save, 'bitterberry');

  const notify = (msg: string) => {
    onNotice?.(msg);
  };

  const handleRunAutoJelly = () => {
    if (!selectedBee) return;
    const res = onAutoTransformBeeWithJelly(
      selectedBee.uid,
      autoJellyKind,
      autoJellyTarget,
    );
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
      : `Потрачено ${res.attempts} желе (лимит/запас исчерпан) — сейчас ${speciesName}${giftedText}.`;
    setLastAutoJellyFeedback({ matched: res.matched, message: msg });
    notify(msg);
  };

  return (
    <div className="space-y-4">
      {/* Top Hive Summary Strip */}
      <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-num shadow-2xs">
        <div>
          <div className="text-[10px] font-bold uppercase text-[#92400E]">Слоты</div>
          <div className="font-extrabold text-[#3B2313] text-sm">
            {save.bees.length}/{save.hiveSlots}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase text-[#92400E]">Ср. ур.</div>
          <div className="font-extrabold text-[#B45309] text-sm">{avgLevel}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase text-[#92400E]">★ Типов</div>
          <div className="font-extrabold text-[#D97706] text-sm">
            {giftedBonuses.uniqueGiftedSpeciesCount}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase text-[#92400E]">Конв.</div>
          <div className="font-extrabold text-[#0284C7] text-sm">
            {formatNum(convertRate)}/с
          </div>
        </div>
      </div>

      {/* Staggered 5x10 Honeycomb Hive Wall */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-extrabold text-[#3B2313]">
              Стена улья (5×10 · {MAX_HIVE_SLOTS} сот)
            </h3>
            <p className="text-[11px] font-semibold text-[#78350F]">
              Угощений: <span className="font-extrabold font-num text-[#047857]">{formatNum(save.treats)}</span> · Выберите соту или переставьте пчёл
            </p>
          </div>
          {save.hiveSlots < MAX_HIVE_SLOTS ? (
            <button
              type="button"
              disabled={!canExpandHive}
              onClick={() => {
                notify(`Открыт слот улья #${save.hiveSlots + 1}!`);
                onBuyHiveSlot();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-display font-extrabold font-num inline-flex items-center gap-1 cursor-pointer border-2 shrink-0 ${
                canExpandHive
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] shadow-[0_2px_0_#166534]'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Слот: {formatNum(nextSlotCost)}</span>
            </button>
          ) : (
            <span className="text-xs font-extrabold text-[#047857] shrink-0">
              Макс. 50/50
            </span>
          )}
        </div>

        {swapSourceUid && (
          <div className="px-3 py-2 rounded-xl bg-[#ECFEFF] border-2 border-[#06B6D4] flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#0E7490]">
              Перестановка: нажмите на любую другую пчелу, чтобы поменять местами
            </span>
            <button
              type="button"
              onClick={() => setSwapSourceUid(null)}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#0891B2] text-[#0E7490] font-extrabold text-[11px] cursor-pointer shrink-0"
            >
              Отмена
            </button>
          </div>
        )}

        {/* Dark Wood & Gold Honeycomb Frame */}
        <div className="p-3 pb-6 rounded-2xl bg-gradient-to-b from-[#3B2313] to-[#24140A] border-[3px] border-[#92400E] shadow-[inset_0_2px_10px_rgba(0,0,0,0.45),0_4px_0_rgba(45,27,14,0.28)]">
          <div className="grid grid-cols-5 gap-x-1.5 gap-y-2">
            {Array.from({ length: MAX_HIVE_SLOTS }, (_, idx) => {
              const col = idx % 5;
              const staggerClass = col % 2 === 1 ? 'translate-y-3' : '';
              const unlocked = idx < save.hiveSlots;
              const bee = save.bees[idx];
              const sp = bee ? BEE_SPECIES[bee.speciesId] : null;
              const isSelected = Boolean(bee && bee.uid === selectedBee?.uid);
              const isSwapSource = Boolean(bee && bee.uid === swapSourceUid);

              if (!unlocked) {
                return (
                  <div
                    key={`slot-${idx}`}
                    className={`relative h-12 flex items-center justify-center ${staggerClass}`}
                    title={`Слот #${idx + 1} (закрыт)`}
                  >
                    <div
                      className={`w-full h-full p-[2px] bg-[#5C3A21] ${HEX_CLIP_CLASS}`}
                    >
                      <div
                        className={`w-full h-full bg-[#24140A]/90 flex flex-col items-center justify-center text-[#92400E]/60 ${HEX_CLIP_CLASS}`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                );
              }

              if (!bee || !sp) {
                return (
                  <button
                    key={`slot-${idx}`}
                    type="button"
                    onClick={() => {
                      setSwapSourceUid(null);
                      setReplaceSelectedSlot(false);
                    }}
                    className={`relative h-12 flex items-center justify-center cursor-pointer group ${staggerClass}`}
                    title={`Пустая сота #${idx + 1} — выведите яйцо ниже`}
                  >
                    <div
                      className={`w-full h-full p-[2px] bg-[#D97706] group-hover:bg-[#FACC15] transition-colors ${HEX_CLIP_CLASS}`}
                    >
                      <div
                        className={`w-full h-full bg-[#4A2C17] group-hover:bg-[#5C371D] flex flex-col items-center justify-center text-sm font-extrabold text-[#FDE047] ${HEX_CLIP_CLASS}`}
                      >
                        +
                      </div>
                    </div>
                  </button>
                );
              }

              const mut = getBeeMutationSummary(bee);
              const cellBq = getEquippedBeequipForBee(save, bee.uid);
              const cellBqDef = cellBq
                ? BEEQUIP_BY_ID[cellBq.beequipId as BeequipId]
                : null;

              return (
                <button
                  key={bee.uid}
                  type="button"
                  onClick={() => {
                    if (swapSourceUid) {
                      if (swapSourceUid === bee.uid) {
                        setSwapSourceUid(null);
                        return;
                      }
                      onSwapHiveBees(swapSourceUid, bee.uid);
                      setSelectedBeeUid(swapSourceUid);
                      setSwapSourceUid(null);
                      notify('Пчёлы поменялись сотами в улье!');
                      return;
                    }
                    setSelectedBeeUid(bee.uid);
                  }}
                  className={`relative h-12 flex items-center justify-center transition-transform cursor-pointer ${staggerClass} ${
                    isSwapSource
                      ? 'scale-[1.08] z-10'
                      : isSelected
                        ? 'scale-[1.07] z-10'
                        : 'hover:scale-[1.04]'
                  }`}
                  title={`#${idx + 1} ${sp.name} · Ур. ${bee.level}${bee.gifted ? ' · ★ Одарённая' : ''}`}
                >
                  {/* Hex Outer Rim */}
                  <div
                    className={`w-full h-full p-[2.5px] ${HEX_CLIP_CLASS}`}
                    style={{
                      backgroundColor: isSwapSource
                        ? '#22D3EE'
                        : isSelected
                          ? '#FFFFFF'
                          : bee.gifted
                            ? '#FACC15'
                            : sp.accentColor,
                    }}
                  >
                    {/* Hex Inner Cell */}
                    <div
                      className={`w-full h-full flex flex-col items-center justify-center ${HEX_CLIP_CLASS}`}
                      style={{
                        background: bee.gifted
                          ? 'linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)'
                          : 'linear-gradient(180deg, #FFFDF7 0%, #FEF3C7 100%)',
                      }}
                    >
                      {/* Mini Cube Bee Emblem */}
                      <div
                        className="w-6 h-4 rounded-[4px] border border-[#2D1B0E] relative overflow-hidden shadow-2xs"
                        style={{ backgroundColor: sp.bodyColor }}
                      >
                        <div
                          className="absolute inset-y-0 left-1 w-1.5 opacity-90"
                          style={{ backgroundColor: sp.stripeColor }}
                        />
                        <div className="absolute right-1 top-1 w-1 h-1 rounded-full bg-[#1C1917]" />
                      </div>
                      <span className="text-[10px] font-num font-extrabold text-[#3B2313] leading-none mt-0.5">
                        {bee.level}
                      </span>
                    </div>
                  </div>

                  {/* Unclipped Corner Markers */}
                  {bee.gifted && (
                    <span className="absolute -top-1 right-0.5 text-[11px] leading-none text-[#FACC15] drop-shadow-[0_1px_1px_#78350F] pointer-events-none">
                      ★
                    </span>
                  )}
                  {bee.radioactive && (
                    <span
                      className="absolute -top-0.5 left-0.5 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-[#0E7490] pointer-events-none"
                      title="Радиоактивна"
                    />
                  )}
                  {mut && (
                    <span
                      className="absolute -bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-[#2D1B0E] pointer-events-none"
                      style={{ backgroundColor: mut.color }}
                      title={mut.label}
                    />
                  )}
                  {cellBqDef && (
                    <span
                      className="absolute -bottom-0.5 left-0.5 w-2.5 h-2.5 rounded-full border border-[#2D1B0E] pointer-events-none"
                      style={{ backgroundColor: cellBqDef.color }}
                      title={`${cellBqDef.name} (Ур. ${cellBq?.level ?? 1})`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Selected Bee Inspector */}
      {selectedBee && selectedSpecies && selectedRarity && (
        <section
          className={`p-4 rounded-2xl border-[3px] space-y-3 shadow-sm ${selectedRarity.border} ${selectedRarity.bg}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <BeeAvatarIcon
                speciesId={selectedBee.speciesId}
                gifted={selectedBee.gifted}
                className="w-15 h-15 shrink-0"
              />
              <div className="min-w-0">
                <div className={`text-xs font-extrabold ${selectedRarity.labelColor}`}>
                  Сота #{selectedSlotIndex + 1} · {selectedSpecies.rarityLabel} ·{' '}
                  {selectedSpecies.colorLabel}
                  {selectedBee.gifted ? ' · ★ Gifted' : ''}
                </div>
                <div className="font-display font-extrabold text-lg text-[#3B2313] truncate">
                  {selectedSpecies.name}
                </div>
                <div className="text-xs font-bold text-[#5C3A21] font-num">
                  Ур.{' '}
                  <span className="font-extrabold text-[#B45309]">
                    {selectedBee.level}/{MAX_BEE_LEVEL}
                  </span>{' '}
                  · Сбор{' '}
                  {Math.round(
                    selectedSpecies.gatherAmount *
                      getBeePowerMultiplier(selectedBee, save),
                  )}
                  {selectedSpecies.color !== 'neutral' && (
                    <span className="text-[#047857]"> (+50% свой цвет)</span>
                  )}
                </div>
              </div>
            </div>

            {save.bees.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSwapSourceUid((prev) =>
                    prev === selectedBee.uid ? null : selectedBee.uid,
                  )
                }
                className={`px-2.5 py-1.5 rounded-xl border-2 text-[11px] font-display font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                  swapSourceUid === selectedBee.uid
                    ? 'bg-[#06B6D4] text-white border-[#0E7490]'
                    : 'bg-white text-[#3B2313] border-[#D97706] hover:bg-amber-50'
                }`}
                title="Переставить эту пчелу в другую соту"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{swapSourceUid === selectedBee.uid ? 'Выбор...' : 'Места'}</span>
              </button>
            )}
          </div>

          <div className="space-y-1 text-xs font-semibold text-[#5C3A21] leading-snug">
            <div>
              <span className="font-extrabold text-[#92400E]">Жетоны:</span>{' '}
              {selectedSpecies.abilityDesc}
            </div>
            <div
              className={`px-2.5 py-1 rounded-xl border text-[11px] ${
                selectedBee.gifted
                  ? 'bg-[#FEF9C3] border-[#EAB308] text-[#713F12] font-bold'
                  : 'bg-white/70 border-[#D97706]/30 text-[#78350F]'
              }`}
            >
              <span className="font-extrabold">★ Бонус улья (Gifted):</span>{' '}
              {selectedSpecies.giftedBonusDesc}
            </div>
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
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
              onClick={() => onFeedBee(selectedBee.uid, 1)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
            >
              +1 угощ.
            </button>
            <button
              type="button"
              disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
              onClick={() => onFeedBee(selectedBee.uid, 10)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
            >
              +10
            </button>
            <button
              type="button"
              disabled={selectedBee.level >= MAX_BEE_LEVEL || save.treats < 1}
              onClick={() => onFeedBee(selectedBee.uid, 50)}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer disabled:cursor-not-allowed"
            >
              +50
            </button>
            {selectedBee.level < MAX_BEE_LEVEL && (
              <button
                type="button"
                disabled={save.treats < selectedTreatsToNext}
                onClick={() => {
                  notify(
                    `${selectedSpecies.name}: повышена до Ур. ${selectedBee.level + 1}!`,
                  );
                  onFeedBee(selectedBee.uid, selectedTreatsToNext);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 disabled:opacity-40 text-white text-stroke-sm border-2 border-[#14532D] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
              >
                Ур.+1 ({selectedTreatsToNext})
              </button>
            )}
            {!selectedBee.gifted && starTreatCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  notify(`★ ${selectedSpecies.name} стала Одарённой (Gifted)!`);
                  onGiveStarTreat(selectedBee.uid);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FEF08A] to-[#FACC15] hover:brightness-105 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold cursor-pointer"
              >
                ★ Звёздное ({starTreatCount})
              </button>
            )}
          </div>

          {/* Mutation Status + Single Jellies, Berries & Auto-Jelly */}
          {(() => {
            const mut = getBeeMutationSummary(selectedBee);
            const isEventBee = selectedSpecies.rarity === 'event';
            const selectedAutoJellyCount =
              autoJellyKind === 'royal_jelly' ? royalCount : starJellyCount;

            return (
              <div className="pt-2 border-t-2 border-[#D97706]/25 space-y-2.5">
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
                    disabled={isEventBee || royalCount <= 0}
                    onClick={() => {
                      notify('Применено Королевское желе!');
                      onTransformBeeWithJelly(selectedBee.uid, 'royal_jelly');
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#E9D5FF] to-[#C084FC] hover:brightness-105 disabled:opacity-40 text-[#3B0764] border-2 border-[#6B21A8] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                  >
                    Корол. желе ({royalCount})
                  </button>
                  <button
                    type="button"
                    disabled={isEventBee || starJellyCount <= 0}
                    onClick={() => {
                      notify('Применено Звёздное желе!');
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
                      notify(`${selectedSpecies.name} заряжена Неоновой ягодой!`);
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
                      notify(`${selectedSpecies.name}: скормлена Горькая ягода!`);
                      onFeedBitterberry(selectedBee.uid);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#DDD6FE] to-[#8B5CF6] hover:brightness-105 disabled:opacity-40 text-white text-stroke-sm border-2 border-[#4C1D95] text-xs font-display font-extrabold font-num cursor-pointer disabled:cursor-not-allowed"
                  >
                    Горькая ({bitterCount})
                  </button>
                </div>

                {/* BSS Auto-Jelly Box */}
                <div className="p-2.5 rounded-xl bg-white/85 border-2 border-[#A855F7]/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-display font-extrabold text-[#581C87] inline-flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5 text-[#9333EA]" />
                      <span>Авто-желе (до цели)</span>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAutoJellyKind('royal_jelly')}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold border cursor-pointer ${
                          autoJellyKind === 'royal_jelly'
                            ? 'bg-[#C084FC] text-[#3B0764] border-[#6B21A8]'
                            : 'bg-[#FAF5FF] text-[#6B21A8] border-[#D8B4FE]'
                        }`}
                      >
                        Корол. ({royalCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoJellyKind('star_jelly')}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold border cursor-pointer ${
                          autoJellyKind === 'star_jelly'
                            ? 'bg-[#E879F9] text-[#4A044E] border-[#86198F]'
                            : 'bg-[#FDF4FF] text-[#86198F] border-[#F0ABFC]'
                        }`}
                      >
                        Звёзд. ({starJellyCount})
                      </button>
                    </div>
                  </div>

                  {isEventBee ? (
                    <div className="text-[11px] font-semibold text-[#78350F]">
                      Ивентовые пчёлы не меняются желе — переставьте её в другую соту кнопкой «Места» или дайте Звёздное угощение.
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
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-[#FAF5FF] border-2 border-[#C084FC] text-xs font-bold text-[#3B0764] cursor-pointer"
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
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#C084FC] to-[#9333EA] hover:brightness-105 disabled:opacity-40 text-white text-stroke-sm border-2 border-[#581C87] text-xs font-display font-extrabold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                        >
                          Авто-желе!
                        </button>
                      </div>
                      {lastAutoJellyFeedback && (
                        <div
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                            lastAutoJellyFeedback.matched
                              ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                              : 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
                          }`}
                        >
                          {lastAutoJellyFeedback.message}
                        </div>
                      )}
                    </>
                  )}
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
            const freeBeequips = (save.beequips ?? []).filter((bq) => !bq.equippedBeeUid);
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
                        notify(`Снят биквип: ${equippedDef.name}`);
                        onUnequipBeequip(equippedBq.uid);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-white border border-[#92400E]/50 text-[11px] font-extrabold text-[#92400E] hover:bg-amber-50 cursor-pointer"
                    >
                      Снять
                    </button>
                  )}
                </div>

                {equippedBq && equippedDef ? (
                  <div
                    className="p-2.5 rounded-xl bg-white border-2 space-y-1.5"
                    style={{ borderColor: equippedDef.color }}
                  >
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
                            notify(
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

      {/* Free Egg Inventory */}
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
          <span>
            Синергии роя ({activeSynergies.length}/{SWARM_SYNERGIES.length})
          </span>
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
            <span className="font-extrabold text-[#3B2313]">
              {formatNum(statSummary.capacity)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
            <span className="font-bold text-[#78350F]">Конвертация</span>
            <span className="font-extrabold text-[#0284C7]">
              {formatNum(statSummary.convertRatePerSec)}/с
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
            <span className="font-bold text-[#78350F]">Сбор</span>
            <span className="font-extrabold text-[#047857]">
              ×{statSummary.gatherCoeff.toFixed(2)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
            <span className="font-bold text-[#78350F]">Скорость</span>
            <span className="font-extrabold text-[#B45309]">
              ×{statSummary.speedMult.toFixed(2)}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white border-2 border-[#D97706]/60 flex items-center justify-between gap-2">
            <span className="font-bold text-[#78350F]">Урон роя</span>
            <span className="font-extrabold text-[#BE123C]">
              ×{statSummary.attackMult.toFixed(2)}
            </span>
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
              {Math.round(statSummary.critChance * 100)}% · ×
              {statSummary.critMultiplier.toFixed(1)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
