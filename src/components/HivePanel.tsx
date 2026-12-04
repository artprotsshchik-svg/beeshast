import React, { useEffect, useState } from 'react';
import {
  Egg,
  Gauge,
  Grid3x3,
  Lock,
  Plus,
  Shield,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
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
  getHiveSlotMap,
  getPlayerStatSummary,
} from '../game/logic';
import type {
  BeequipId,
  EggId,
  GameSaveState,
} from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';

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
  onMoveBeeToHiveSlot?: (beeUid: string, targetSlot: number) => void;
  onNotice?: (message: string) => void;
}

const HEX_CLIP_CLASS =
  '[clip-path:polygon(22%_0%,78%_0%,100%_50%,78%_100%,22%_100%,0%_50%)]';

const BUY_BTN_READY =
  'px-4 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 active:translate-y-0.5 text-[#1A130C] border border-[#78350F] shadow-[0_2px_6px_rgba(245,158,11,0.28)] font-display font-bold text-[13px] font-num whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';
const BUY_BTN_DISABLED =
  'px-4 py-2 rounded-xl bg-[#DDD0B8] text-[#524434] border border-[#B8A382] font-display font-bold text-[13px] font-num whitespace-nowrap shrink-0 cursor-not-allowed';
const EQUIP_BTN =
  'px-4 py-2 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-110 active:translate-y-0.5 text-white border border-[#064E3B] shadow-[0_2px_6px_rgba(21,128,61,0.28)] font-display font-bold text-[13px] whitespace-nowrap shrink-0 cursor-pointer transition-[transform,filter] duration-150';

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
  onMoveBeeToHiveSlot,
  onNotice,
}) => {
  const [internalSelectedBeeUid, setInternalSelectedBeeUid] = useState<string | null>(null);
  const [internalSwapSourceUid, setInternalSwapSourceUid] = useState<string | null>(null);
  const [showAllLockedSlots, setShowAllLockedSlots] = useState(false);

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

  const slotMap = getHiveSlotMap(save.bees, MAX_HIVE_SLOTS);
  const selectedSlotIndex = selectedBeeUid
    ? slotMap.findIndex((b) => b?.uid === selectedBeeUid)
    : -1;
  const selectedBee = selectedSlotIndex >= 0 ? slotMap[selectedSlotIndex] : null;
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
      <div className="sheet-card rounded-2xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#D5C3A2] text-[13px] font-num">
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A3E31]">
            Слоты
          </div>
          <div className="font-bold text-[#1A130C] text-base mt-0.5">
            {save.bees.length}/{save.hiveSlots}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A3E31]">
            Ср. ур.
          </div>
          <div className="font-bold text-[#8A4200] text-base mt-0.5">{avgLevel}</div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A3E31]">
            ★ Типов
          </div>
          <div className="font-bold text-[#8A4200] text-base mt-0.5">
            {giftedBonuses.uniqueGiftedSpeciesCount}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A3E31]">
            Конв.
          </div>
          <div className="font-bold text-[#0369A1] text-base mt-0.5">
            {formatNum(convertRate)}/с
          </div>
        </div>
      </div>

      {/* Spacious Staggered 5-Column Honeycomb Hive Wall */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h3 className="text-base font-display font-bold text-[#1A130C] flex items-center gap-1.5">
              <Grid3x3 className="w-4.5 h-4.5 text-[#8A4200] shrink-0" />
              <span>Улей роя ({save.hiveSlots}/{MAX_HIVE_SLOTS} сот)</span>
            </h3>
            <p className="text-[13px] font-medium text-[#4A3E31]">
              Клик по соте или перетаскивание меняют ячейку · Угощений:{' '}
              <span className="font-bold font-num text-[#046C4E]">
                {formatNum(save.treats)}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {save.hiveSlots < MAX_HIVE_SLOTS && (
              <button
                type="button"
                onClick={() => setShowAllLockedSlots((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#EADCC4] hover:bg-[#DFCEB0] border border-[#BFA882] text-[13px] font-display font-bold text-[#1A130C] cursor-pointer transition-colors"
              >
                {showAllLockedSlots ? 'Скрыть закрытые' : `Все ${MAX_HIVE_SLOTS}`}
              </button>
            )}
            {save.hiveSlots < MAX_HIVE_SLOTS ? (
              <button
                type="button"
                disabled={!canExpandHive}
                onClick={() => {
                  notify(`Открыт слот улья #${save.hiveSlots + 1}!`);
                  onBuyHiveSlot();
                }}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold font-num inline-flex items-center gap-1 shrink-0 transition-[transform,background-color] duration-150 border ${
                  canExpandHive
                    ? 'bg-[#15803D] hover:bg-[#166534] border-[#064E3B] text-white shadow-sm cursor-pointer active:translate-y-0.5'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Слот: {formatNum(nextSlotCost)}</span>
              </button>
            ) : (
              <span className="text-[13px] font-bold text-[#046C4E] shrink-0">
                Макс. 100/100
              </span>
            )}
          </div>
        </div>

        {swapSourceUid && (
          <div className="px-3.5 py-2 rounded-xl bg-cyan-50 border border-cyan-400 flex items-center justify-between gap-2 text-[13px]">
            <span className="font-semibold text-[#164E63]">
              Перемещение: нажмите на любую открытую соту (свободную или занятую)
            </span>
            <button
              type="button"
              onClick={() => setSwapSourceUid(null)}
              className="px-2.5 py-1 rounded-lg bg-[#F7EFE0] border border-cyan-500 text-[#164E63] font-bold text-xs cursor-pointer shrink-0 hover:bg-[#EADCC4]"
            >
              Отмена
            </button>
          </div>
        )}

        {/* Large Roomy 5-Column Honeycomb Frame */}
        {(() => {
          const visibleSlotCount = showAllLockedSlots
            ? MAX_HIVE_SLOTS
            : Math.min(MAX_HIVE_SLOTS, Math.ceil((save.hiveSlots + 1) / 5) * 5);
          return (
            <div className="p-2.5 sm:p-3 pb-5 rounded-2xl bg-gradient-to-b from-[#231B16] to-[#17120F] border-2 border-[#3E3228] shadow-inner">
              <div className="grid grid-cols-5 gap-x-2 gap-y-3">
                {Array.from({ length: visibleSlotCount }, (_, idx) => {
                  const col = idx % 5;
                  const staggerClass = col % 2 === 1 ? 'translate-y-3 sm:translate-y-3.5' : '';
                  const unlocked = idx < save.hiveSlots;
                  const bee = slotMap[idx];
                  const sp = bee ? BEE_SPECIES[bee.speciesId] : null;
                  const isSelected = Boolean(bee && bee.uid === selectedBee?.uid);
                  const isSwapSource = Boolean(bee && bee.uid === swapSourceUid);

                  if (!unlocked) {
                    return (
                      <div
                        key={`slot-${idx}`}
                        className={`relative h-[86px] sm:h-[96px] md:h-[104px] flex items-center justify-center ${staggerClass}`}
                        title={`Слот #${idx + 1} (закрыт)`}
                      >
                        <div
                          className={`w-full h-full p-[2px] bg-[#3E3228] ${HEX_CLIP_CLASS}`}
                        >
                          <div
                            className={`w-full h-full bg-[#191410] flex flex-col items-center justify-center gap-0.5 text-[#8A7560] ${HEX_CLIP_CLASS}`}
                          >
                            <Lock className="w-5 h-5" />
                            <span className="text-xs font-num font-bold leading-none">
                              #{idx + 1}
                            </span>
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
                        data-testid={`hive-empty-slot-${idx}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const uid = e.dataTransfer.getData('text/bee-uid');
                          if (uid) {
                            onMoveBeeToHiveSlot?.(uid, idx);
                            setSelectedBeeUid(uid);
                            setSwapSourceUid(null);
                            notify(`Пчела перемещена в соту #${idx + 1}!`);
                          }
                        }}
                        onClick={() => {
                          if (swapSourceUid) {
                            onMoveBeeToHiveSlot?.(swapSourceUid, idx);
                            setSelectedBeeUid(swapSourceUid);
                            setSwapSourceUid(null);
                            notify(`Пчела перемещена в соту #${idx + 1}!`);
                            return;
                          }
                          setSwapSourceUid(null);
                          setSelectedBeeUid(null);
                        }}
                        className={`relative h-[86px] sm:h-[96px] md:h-[104px] flex items-center justify-center cursor-pointer group ${staggerClass} ${
                          swapSourceUid ? 'animate-pulse' : ''
                        }`}
                        title={
                          swapSourceUid
                            ? `Переместить сюда (Сота #${idx + 1})`
                            : `Пустая сота #${idx + 1} — выведите яйцо ниже или перетащите пчелу`
                        }
                      >
                        <div
                          className={`w-full h-full p-[2.5px] transition-colors ${HEX_CLIP_CLASS} ${
                            swapSourceUid
                              ? 'bg-cyan-400'
                              : 'bg-amber-500/75 group-hover:bg-amber-400'
                          }`}
                        >
                          <div
                            className={`w-full h-full bg-[#2E2218] group-hover:bg-[#3D2D20] flex flex-col items-center justify-center text-amber-300 ${HEX_CLIP_CLASS}`}
                          >
                            <Plus className="w-6 h-6 stroke-[2.5]" />
                            <span className="text-xs font-num font-bold text-amber-200 leading-none mt-0.5">
                              #{idx + 1}
                            </span>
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
                      draggable
                      data-testid={`hive-cell-${idx}`}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/bee-uid', bee.uid);
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const uid = e.dataTransfer.getData('text/bee-uid');
                        if (uid && uid !== bee.uid) {
                          if (onMoveBeeToHiveSlot) {
                            onMoveBeeToHiveSlot(uid, idx);
                          } else {
                            onSwapHiveBees(uid, bee.uid);
                          }
                          setSelectedBeeUid(uid);
                          setSwapSourceUid(null);
                          notify('Пчёлы поменялись сотами в улье!');
                        }
                      }}
                      onClick={() => {
                        if (swapSourceUid) {
                          if (swapSourceUid === bee.uid) {
                            setSwapSourceUid(null);
                            return;
                          }
                          if (onMoveBeeToHiveSlot) {
                            onMoveBeeToHiveSlot(swapSourceUid, idx);
                          } else {
                            onSwapHiveBees(swapSourceUid, bee.uid);
                          }
                          setSelectedBeeUid(swapSourceUid);
                          setSwapSourceUid(null);
                          notify('Пчёлы поменялись сотами в улье!');
                          return;
                        }
                        setSelectedBeeUid(bee.uid);
                      }}
                      className={`relative h-[86px] sm:h-[96px] md:h-[104px] flex items-center justify-center transition-transform duration-150 cursor-pointer ${staggerClass} ${
                        isSwapSource
                          ? 'scale-[1.08] z-10'
                          : isSelected
                            ? 'scale-[1.06] z-10'
                            : 'hover:scale-[1.04]'
                      }`}
                      title={`#${idx + 1} ${sp.name} · Ур. ${bee.level}${bee.gifted ? ' · ★ Одарённая' : ''}`}
                    >
                      {/* Hex Outer Rim */}
                      <div
                        className={`w-full h-full p-[3px] ${HEX_CLIP_CLASS}`}
                        style={{
                          backgroundColor: isSwapSource
                            ? '#22D3EE'
                            : isSelected
                              ? '#FFF8DC'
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
                              ? 'linear-gradient(180deg, #FEF08A 0%, #FACC15 100%)'
                              : 'linear-gradient(180deg, #F7EFE0 0%, #E7D6B6 100%)',
                          }}
                        >
                          <BeeAvatarIcon
                            speciesId={bee.speciesId}
                            gifted={bee.gifted}
                            className="w-11 h-11 sm:w-13 sm:h-13 md:w-14 md:h-14 shrink-0 drop-shadow-xs"
                          />
                          <span className="text-xs font-num font-black text-[#1A130C] leading-none mt-0.5">
                            Ур.{bee.level}
                          </span>
                        </div>
                      </div>

                      {/* Unclipped Corner Markers */}
                      {bee.gifted && (
                        <span className="absolute -top-1 right-1 text-sm leading-none text-[#FACC15] drop-shadow-xs pointer-events-none">
                          ★
                        </span>
                      )}
                      {bee.radioactive && (
                        <span
                          className="absolute -top-0.5 left-1 w-3 h-3 rounded-full bg-cyan-400 border border-[#0E7490] pointer-events-none"
                          title="Радиоактивна"
                        />
                      )}
                      {mut && (
                        <span
                          className="absolute -bottom-0.5 right-1 w-3 h-3 rounded-full border border-[#1A130C] pointer-events-none"
                          style={{ backgroundColor: mut.color }}
                          title={mut.label}
                        />
                      )}
                      {cellBqDef && (
                        <span
                          className="absolute -bottom-0.5 left-1 w-3 h-3 rounded-full border border-[#1A130C] pointer-events-none"
                          style={{ backgroundColor: cellBqDef.color }}
                          title={`${cellBqDef.name} (Ур. ${cellBq?.level ?? 1})`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="px-3.5 py-2.5 rounded-xl bg-[#EADCC4] border border-[#BFA882] text-[13px] font-medium text-[#4A3E31] flex items-center justify-between gap-2">
          {selectedBee && selectedSpecies ? (
            <>
              <span>
                Сота #{selectedSlotIndex + 1}: <b className="text-[#1A130C]">{selectedSpecies.name}</b> — открыта в правой панели
              </span>
              <button
                type="button"
                onClick={() => setSelectedBeeUid(null)}
                className="text-[13px] font-bold text-[#8A4200] hover:text-[#1A130C] cursor-pointer shrink-0"
              >
                Скрыть
              </button>
            </>
          ) : (
            <span>Нажмите на соту (или улей на карте), чтобы покормить пчелу или заменить яйцом</span>
          )}
        </div>
      </section>

      {/* Free Egg Inventory */}
      {inventoryEggs.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-base font-display font-bold text-[#046C4E]">
            Яйца в инвентаре (бесплатно)
          </h3>
          <div className="space-y-2">
            {inventoryEggs.map(({ egg, count }) => {
              const canHatchInv = hasEmptySlot || Boolean(targetReplaceUid);
              return (
                <div
                  key={`inv-${egg.id}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[1.5px] border-emerald-400 bg-emerald-50/75"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EggSvgIcon eggId={egg.id} className="w-14 h-14 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-base text-[#1A130C] flex items-center gap-1.5 flex-wrap">
                        <span>{egg.name}</span>
                        <span className="text-[#046C4E] font-num">×{count}</span>
                      </div>
                      <div className="text-sm font-medium text-[#064E3B]">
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
        <h3 className="text-base font-display font-bold text-[#1A130C] flex items-center gap-1.5">
          <Egg className="w-4.5 h-4.5 text-[#8A4200]" />
          <span>Яйца пасеки</span>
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
                style={{ borderColor: `${egg.accentColor}99` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EggSvgIcon eggId={egg.id} className="w-14 h-14 shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-display font-bold text-base text-[#1A130C] leading-snug">
                      {egg.name}
                    </div>
                    <div className="text-[13px] font-bold text-[#8A4200] leading-snug">
                      {oddsText}
                    </div>
                    <div className="text-sm font-medium text-[#4A3E31] leading-snug">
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
      <section className="space-y-2.5 pt-3 border-t border-[#D5C3A2]">
        <h3 className="text-base font-display font-bold text-[#1A130C] flex items-center gap-1.5">
          <Sparkles className="w-4.5 h-4.5 text-[#8A4200]" />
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
                className={`p-3 rounded-xl border-[1.5px] text-sm ${
                  isActive
                    ? 'bg-emerald-50 border-emerald-400 text-[#064E3B]'
                    : 'bg-[#F7EFE0] border-[#BFA882] text-[#4A3E31]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="text-[#1A130C]">{syn.name}</span>
                  <span className={`text-[13px] ${isActive ? 'text-[#046C4E]' : 'text-[#4A3E31]'}`}>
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
      <section className="space-y-2.5 pt-3 border-t border-[#BFA882]">
        <h3 className="text-base font-display font-bold text-[#1A130C] flex items-center gap-1.5">
          <TrendingUp className="w-4.5 h-4.5 text-[#046C4E]" />
          <span>Характеристики роя</span>
        </h3>
        <div className="grid grid-cols-2 gap-2 text-[13px] font-num">
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31]">Вместимость</span>
            <span className="font-bold text-[#1A130C]">
              {formatNum(statSummary.capacity)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31]">Конвертация</span>
            <span className="font-bold text-[#0369A1]">
              {formatNum(statSummary.convertRatePerSec)}/с
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31]">Сбор</span>
            <span className="font-bold text-[#046C4E]">
              ×{statSummary.gatherCoeff.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31] inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#8A4200]" />
              <span>Скорость</span>
            </span>
            <span className="font-bold text-[#8A4200]">
              ×{statSummary.speedMult.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31]">Урон роя</span>
            <span className="font-bold text-[#B91C1C]">
              ×{statSummary.attackMult.toFixed(2)}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31] inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-[#046C4E]" />
              <span>Защита</span>
            </span>
            <span className="font-bold text-[#046C4E]">
              {Math.round(statSummary.defenseRatio * 100)}% · {statSummary.maxHp}
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31]">Цвета</span>
            <span className="font-bold">
              <span className="text-[#4A3E31]">×{statSummary.whiteMult.toFixed(1)}</span>{' '}
              <span className="text-[#0369A1]">×{statSummary.blueMult.toFixed(1)}</span>{' '}
              <span className="text-[#B91C1C]">×{statSummary.redMult.toFixed(1)}</span>
            </span>
          </div>
          <div className="sheet-card px-3 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <span className="font-medium text-[#4A3E31] inline-flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-[#8A4200]" />
              <span>Крит</span>
            </span>
            <span className="font-bold text-[#8A4200]">
              {Math.round(statSummary.critChance * 100)}% · ×
              {statSummary.critMultiplier.toFixed(1)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
