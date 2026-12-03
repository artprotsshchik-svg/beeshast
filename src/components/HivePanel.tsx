import React, { useEffect, useState } from 'react';
import { Lock, Plus, Sparkles } from 'lucide-react';
import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  EGGS,
  MAX_HIVE_SLOTS,
  SWARM_SYNERGIES,
} from '../game/catalog';
import {
  formatNum,
  getActiveSynergies,
  getBeeMutationSummary,
  getConvertRatePerSec,
  getEggPrice,
  getEquippedBeequipForBee,
  getGiftedBonuses,
  getHiveSlotCost,
  getPlayerStatSummary,
} from '../game/logic';
import type {
  BeequipId,
  EggId,
  GameSaveState,
} from '../game/types';
import { EggSvgIcon } from './Icons';

interface HivePanelProps {
  save: GameSaveState;
  selectedBeeUid?: string | null;
  onSelectBeeUid?: (uid: string | null) => void;
  swapSourceUid?: string | null;
  onSetSwapSourceUid?: (uid: string | null) => void;
  replaceSelectedSlot?: boolean;
  onBuyAndHatchEgg: (eggId: EggId, replaceUid?: string) => void;
  onHatchInventoryEgg: (eggId: EggId, replaceUid?: string) => void;
  onBuyHiveSlot: () => void;
  onSwapHiveBees: (uidA: string, uidB: string) => void;
  onNotice?: (message: string) => void;
}

const HEX_CLIP_CLASS =
  '[clip-path:polygon(22%_0%,78%_0%,100%_50%,78%_100%,22%_100%,0%_50%)]';

const BUY_BTN_READY =
  'px-3.5 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 active:translate-y-0.5 text-[#1F150A] border border-[#92400E]/40 shadow-[0_2px_6px_rgba(245,158,11,0.28)] font-display font-bold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';
const BUY_BTN_DISABLED =
  'px-3.5 py-2 rounded-xl bg-[#EAE2D3] text-[#9A8D7D] border border-[#D9CEB9] font-display font-bold text-xs font-num whitespace-nowrap shrink-0 cursor-not-allowed';
const EQUIP_BTN =
  'px-3.5 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 active:translate-y-0.5 text-white border border-[#14532D]/40 shadow-[0_2px_6px_rgba(16,185,129,0.25)] font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';

export const HivePanel: React.FC<HivePanelProps> = ({
  save,
  selectedBeeUid: controlledSelectedBeeUid,
  onSelectBeeUid,
  swapSourceUid: controlledSwapSourceUid,
  onSetSwapSourceUid,
  replaceSelectedSlot = false,
  onBuyAndHatchEgg,
  onHatchInventoryEgg,
  onBuyHiveSlot,
  onSwapHiveBees,
  onNotice,
}) => {
  const [internalSelectedBeeUid, setInternalSelectedBeeUid] = useState<string | null>(null);
  const [internalSwapSourceUid, setInternalSwapSourceUid] = useState<string | null>(null);

  const selectedBeeUid =
    controlledSelectedBeeUid !== undefined
      ? controlledSelectedBeeUid
      : internalSelectedBeeUid;
  const setSelectedBeeUid = (uid: string | null) => {
    setInternalSelectedBeeUid(uid);
    onSelectBeeUid?.(uid);
  };

  const swapSourceUid =
    controlledSwapSourceUid !== undefined
      ? controlledSwapSourceUid
      : internalSwapSourceUid;
  const setSwapSourceUid = (uid: string | null) => {
    setInternalSwapSourceUid(uid);
    onSetSwapSourceUid?.(uid);
  };

  useEffect(() => {
    if (selectedBeeUid && !save.bees.some((b) => b.uid === selectedBeeUid)) {
      setInternalSelectedBeeUid(null);
      onSelectBeeUid?.(null);
    }
    if (swapSourceUid && !save.bees.some((b) => b.uid === swapSourceUid)) {
      setInternalSwapSourceUid(null);
      onSetSwapSourceUid?.(null);
    }
  }, [save.bees, selectedBeeUid, swapSourceUid, onSelectBeeUid, onSetSwapSourceUid]);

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

  const selectedSlotIndex = selectedBeeUid
    ? save.bees.findIndex((b) => b.uid === selectedBeeUid)
    : -1;
  const selectedBee = selectedSlotIndex >= 0 ? save.bees[selectedSlotIndex] : null;
  const selectedSpecies = selectedBee ? BEE_SPECIES[selectedBee.speciesId] : null;

  const targetReplaceUid =
    !hasEmptySlot && replaceSelectedSlot ? selectedBee?.uid : undefined;

  const inventoryEggs = EGGS.filter(
    (e) => (save.eggInventory?.[e.id] ?? 0) > 0,
  ).map((e) => ({
    egg: e,
    count: save.eggInventory?.[e.id] ?? 0,
  }));

  const notify = (msg: string) => {
    onNotice?.(msg);
  };

  return (
    <div className="space-y-5">
      {/* Top Hive Summary Strip */}
      <div className="sheet-card rounded-2xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6DFD0] text-xs font-num">
        <div className="px-3.5 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E50]">
            Слоты
          </div>
          <div className="font-bold text-[#1E1813] text-sm mt-0.5">
            {save.bees.length}/{save.hiveSlots}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E50]">
            Ср. ур.
          </div>
          <div className="font-bold text-amber-700 text-sm mt-0.5">{avgLevel}</div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E50]">
            ★ Типов
          </div>
          <div className="font-bold text-amber-600 text-sm mt-0.5">
            {giftedBonuses.uniqueGiftedSpeciesCount}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B5E50]">
            Конв.
          </div>
          <div className="font-bold text-sky-700 text-sm mt-0.5">
            {formatNum(convertRate)}/с
          </div>
        </div>
      </div>

      {/* Staggered 5x10 Honeycomb Hive Wall */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-bold text-[#1E1813]">
              Стена улья (5×10 · {MAX_HIVE_SLOTS} сот)
            </h3>
            <p className="text-xs font-medium text-[#6B5E50]">
              Нажмите на соту — инспектор откроется справа · Угощений:{' '}
              <span className="font-bold font-num text-emerald-700">
                {formatNum(save.treats)}
              </span>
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
              className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold font-num inline-flex items-center gap-1 shrink-0 transition-[transform,background-color] duration-150 ${
                canExpandHive
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm cursor-pointer active:translate-y-0.5'
                  : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Слот: {formatNum(nextSlotCost)}</span>
            </button>
          ) : (
            <span className="text-xs font-bold text-emerald-700 shrink-0">
              Макс. 50/50
            </span>
          )}
        </div>

        {swapSourceUid && (
          <div className="px-3.5 py-2 rounded-xl bg-cyan-50 border border-cyan-300 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-cyan-900">
              Перестановка: нажмите на любую другую пчелу, чтобы поменять местами
            </span>
            <button
              type="button"
              onClick={() => setSwapSourceUid(null)}
              className="px-2.5 py-1 rounded-lg bg-white border border-cyan-300 text-cyan-800 font-bold text-[11px] cursor-pointer shrink-0 hover:bg-cyan-100/50"
            >
              Отмена
            </button>
          </div>
        )}

        {/* Dark Slate-Walnut Honeycomb Frame */}
        <div className="p-3.5 pb-6 rounded-2xl bg-gradient-to-b from-[#231B16] to-[#17120F] border border-[#3E3228] shadow-inner">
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
                      className={`w-full h-full p-[1.5px] bg-[#3E3228] ${HEX_CLIP_CLASS}`}
                    >
                      <div
                        className={`w-full h-full bg-[#191410] flex flex-col items-center justify-center text-[#5C4C3E] ${HEX_CLIP_CLASS}`}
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
                      setSelectedBeeUid(null);
                    }}
                    className={`relative h-12 flex items-center justify-center cursor-pointer group ${staggerClass}`}
                    title={`Пустая сота #${idx + 1} — выведите яйцо ниже`}
                  >
                    <div
                      className={`w-full h-full p-[1.5px] bg-amber-500/60 group-hover:bg-amber-400 transition-colors ${HEX_CLIP_CLASS}`}
                    >
                      <div
                        className={`w-full h-full bg-[#2E2218] group-hover:bg-[#3A2B1E] flex flex-col items-center justify-center text-sm font-bold text-amber-300 ${HEX_CLIP_CLASS}`}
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
                  className={`relative h-12 flex items-center justify-center transition-transform duration-150 cursor-pointer ${staggerClass} ${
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
                    className={`w-full h-full p-[2px] ${HEX_CLIP_CLASS}`}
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
                          : 'linear-gradient(180deg, #FFFFFF 0%, #F8F4EC 100%)',
                      }}
                    >
                      {/* Mini Cube Bee Emblem */}
                      <div
                        className="w-6 h-4 rounded-[4px] border border-[#2D1B0E]/70 relative overflow-hidden"
                        style={{ backgroundColor: sp.bodyColor }}
                      >
                        <div
                          className="absolute inset-y-0 left-1 w-1.5 opacity-90"
                          style={{ backgroundColor: sp.stripeColor }}
                        />
                        <div className="absolute right-1 top-1 w-1 h-1 rounded-full bg-[#1C1917]" />
                      </div>
                      <span className="text-[10px] font-num font-bold text-[#1E1813] leading-none mt-0.5">
                        {bee.level}
                      </span>
                    </div>
                  </div>

                  {/* Unclipped Corner Markers */}
                  {bee.gifted && (
                    <span className="absolute -top-1 right-0.5 text-[11px] leading-none text-[#FACC15] drop-shadow-xs pointer-events-none">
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
                      className="absolute -bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-[#1E1813] pointer-events-none"
                      style={{ backgroundColor: mut.color }}
                      title={mut.label}
                    />
                  )}
                  {cellBqDef && (
                    <span
                      className="absolute -bottom-0.5 left-0.5 w-2.5 h-2.5 rounded-full border border-[#1E1813] pointer-events-none"
                      style={{ backgroundColor: cellBqDef.color }}
                      title={`${cellBqDef.name} (Ур. ${cellBq?.level ?? 1})`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] border border-[#E6DFD0] text-xs font-medium text-[#6B5E50] flex items-center justify-between gap-2">
          {selectedBee && selectedSpecies ? (
            <>
              <span>
                Сота #{selectedSlotIndex + 1}: <b className="text-[#1E1813]">{selectedSpecies.name}</b> — открыта в правой панели
              </span>
              <button
                type="button"
                onClick={() => setSelectedBeeUid(null)}
                className="text-[11px] font-bold text-amber-800 hover:text-amber-950 cursor-pointer shrink-0"
              >
                Скрыть
              </button>
            </>
          ) : (
            <span>Выберите пчелу в соте (или на улье на карте), чтобы открыть её характеристики справа</span>
          )}
        </div>
      </section>

      {/* Free Egg Inventory */}
      {inventoryEggs.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-display font-bold text-emerald-700">
            Яйца в инвентаре (бесплатно)
          </h3>
          <div className="space-y-2">
            {inventoryEggs.map(({ egg, count }) => {
              const canHatchInv = hasEmptySlot || Boolean(targetReplaceUid);
              return (
                <div
                  key={`inv-${egg.id}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-emerald-300 bg-emerald-50/45"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EggSvgIcon eggId={egg.id} className="w-11 h-11 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#1E1813] flex items-center gap-1.5">
                        <span>{egg.name}</span>
                        <span className="text-emerald-700 font-num">×{count}</span>
                      </div>
                      <div className="text-xs font-medium text-emerald-800/80">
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
        <h3 className="text-sm font-display font-bold text-[#1E1813]">
          Яйца пасеки
        </h3>
        <div className="space-y-2">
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
                className="sheet-card flex items-center justify-between gap-3 p-3.5 rounded-2xl"
                style={{ borderColor: `${egg.accentColor}66` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EggSvgIcon eggId={egg.id} className="w-11 h-11 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[#1E1813] leading-snug">
                      {egg.name}
                    </div>
                    <div className="text-xs font-semibold text-amber-700 leading-snug">
                      {oddsText}
                    </div>
                    <div className="text-xs font-medium text-[#6B5E50] leading-snug">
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
                      ? 'Нет свободных слотов — купите слот улья или выберите пчелу и включите замену'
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
      <section className="space-y-2.5 pt-3 border-t border-[#E6DFD0]">
        <h3 className="text-sm font-display font-bold text-[#1E1813] flex items-center gap-1.5">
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
                className={`p-3 rounded-xl border text-xs ${
                  isActive
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                    : 'bg-white border-[#E6DFD0] text-[#6B5E50]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="text-[#1E1813]">{syn.name}</span>
                  <span className={isActive ? 'text-emerald-700' : 'text-[#6B5E50]'}>
                    {isActive ? 'Активно' : pairText}
                  </span>
                </div>
                <div className="mt-0.5 leading-snug">{syn.description}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Swarm & Gear Stat Summary */}
      <section className="space-y-2.5 pt-3 border-t border-[#E6DFD0]">
        <h3 className="text-sm font-display font-bold text-[#1E1813]">
          Характеристики роя
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs font-num">
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Вместимость</span>
            <span className="font-bold text-[#1E1813]">
              {formatNum(statSummary.capacity)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Конвертация</span>
            <span className="font-bold text-sky-700">
              {formatNum(statSummary.convertRatePerSec)}/с
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Сбор</span>
            <span className="font-bold text-emerald-700">
              ×{statSummary.gatherCoeff.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Скорость</span>
            <span className="font-bold text-amber-700">
              ×{statSummary.speedMult.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Урон роя</span>
            <span className="font-bold text-rose-700">
              ×{statSummary.attackMult.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Защита</span>
            <span className="font-bold text-emerald-700">
              {Math.round(statSummary.defenseRatio * 100)}% · {statSummary.maxHp}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Цвета</span>
            <span className="font-bold">
              <span className="text-slate-600">×{statSummary.whiteMult.toFixed(1)}</span>{' '}
              <span className="text-sky-600">×{statSummary.blueMult.toFixed(1)}</span>{' '}
              <span className="text-rose-600">×{statSummary.redMult.toFixed(1)}</span>
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#6B5E50]">Крит</span>
            <span className="font-bold text-amber-700">
              {Math.round(statSummary.critChance * 100)}% · ×
              {statSummary.critMultiplier.toFixed(1)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
