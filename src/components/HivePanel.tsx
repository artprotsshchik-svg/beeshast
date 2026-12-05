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
  getPollenMultiplierBreakdown,
} from '../game/logic';
import type {
  BeequipId,
  EggId,
  FieldId,
  GameSaveState,
  HudSnapshot,
  PollenColor,
  PollenMultiplierBreakdown,
} from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';
import {
  Badge,
  Button,
  Card,
  SectionTitle,
  StatRow,
} from './ui';

interface HivePanelProps {
  save: GameSaveState;
  currentFieldId?: FieldId | null;
  hud?: HudSnapshot;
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

export const HivePanel: React.FC<HivePanelProps> = ({
  save,
  currentFieldId = null,
  hud,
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
  const [expandedColor, setExpandedColor] = useState<PollenColor | null>(null);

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
  const statSummary = hud?.liveStats ?? getPlayerStatSummary(save, undefined, 0, currentFieldId);
  const pollenBreakdowns: Record<PollenColor, PollenMultiplierBreakdown> =
    hud?.pollenBreakdowns ?? {
      white: getPollenMultiplierBreakdown(save, undefined, 'white', 0, currentFieldId),
      blue: getPollenMultiplierBreakdown(save, undefined, 'blue', 0, currentFieldId),
      red: getPollenMultiplierBreakdown(save, undefined, 'red', 0, currentFieldId),
    };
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
      <Card className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#6E4B2E]/60 text-[13px] font-num">
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#CDB68A]">
            Слоты
          </div>
          <div className="font-extrabold text-[#FFF4D6] text-base mt-0.5">
            {save.bees.length}/{save.hiveSlots}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#CDB68A]">
            Ср. ур.
          </div>
          <div className="font-extrabold text-[#FFC83D] text-base mt-0.5">{avgLevel}</div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#CDB68A]">
            ★ Типов
          </div>
          <div className="font-extrabold text-[#FFC83D] text-base mt-0.5">
            {giftedBonuses.uniqueGiftedSpeciesCount}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#CDB68A]">
            Конв.
          </div>
          <div className="font-extrabold text-[#4DB8FF] text-base mt-0.5">
            {formatNum(convertRate)}/с
          </div>
        </div>
      </Card>

      {/* Spacious Staggered 5-Column Honeycomb Hive Wall */}
      <section className="space-y-3">
        <SectionTitle
          icon={<Grid3x3 className="w-4.5 h-4.5 text-[#FFC83D]" />}
          subtitle={
            <>
              Клик по соте или перетаскивание меняют ячейку · Угощений:{' '}
              <span className="font-bold font-num text-[#3DDC6B]">
                {formatNum(save.treats)}
              </span>
            </>
          }
          right={
            <div className="flex items-center gap-1.5 shrink-0">
              {save.hiveSlots < MAX_HIVE_SLOTS && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAllLockedSlots((v) => !v)}
                >
                  {showAllLockedSlots ? 'Скрыть закрытые' : `Все ${MAX_HIVE_SLOTS}`}
                </Button>
              )}
              {save.hiveSlots < MAX_HIVE_SLOTS ? (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!canExpandHive}
                  onClick={() => {
                    notify(`Открыт слот улья #${save.hiveSlots + 1}!`);
                    onBuyHiveSlot();
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Слот: {formatNum(nextSlotCost)}</span>
                </Button>
              ) : (
                <Badge tone="success" size="md">
                  Макс. {MAX_HIVE_SLOTS}/{MAX_HIVE_SLOTS}
                </Badge>
              )}
            </div>
          }
        >
          Улей роя ({save.hiveSlots}/{MAX_HIVE_SLOTS} сот)
        </SectionTitle>

        {swapSourceUid && (
          <Card
            tone="info"
            radius="md"
            className="px-3.5 py-2 flex items-center justify-between gap-2 text-[13px]"
          >
            <span className="font-semibold text-[#FFF4D6]">
              Перемещение: нажмите на любую открытую соту (свободную или занятую)
            </span>
            <Button variant="ghost" size="sm" onClick={() => setSwapSourceUid(null)}>
              Отмена
            </Button>
          </Card>
        )}

        {/* Large Roomy 5-Column Honeycomb Frame */}
        {(() => {
          const visibleSlotCount = showAllLockedSlots
            ? MAX_HIVE_SLOTS
            : Math.min(MAX_HIVE_SLOTS, Math.ceil((save.hiveSlots + 1) / 5) * 5);
          return (
            <div className="p-2.5 sm:p-3 pb-5 rounded-2xl bg-gradient-to-b from-[#23160E] to-[#170E08] border-2 border-[#6E4B2E] shadow-inner">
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
                        aria-label={
                          swapSourceUid
                            ? `Переместить пчелу в пустую соту ${idx + 1}`
                            : `Пустая сота ${idx + 1}`
                        }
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
                      aria-label={`Сота ${idx + 1}: ${sp.name}, уровень ${bee.level}${bee.gifted ? ', одарённая' : ''}`}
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

        <Card
          tone="subtle"
          radius="md"
          className="px-3.5 py-2.5 text-[13px] font-semibold text-[#CDB68A] flex items-center justify-between gap-2"
        >
          {selectedBee && selectedSpecies ? (
            <>
              <span>
                Сота #{selectedSlotIndex + 1}:{' '}
                <b className="text-[#FFF4D6]">{selectedSpecies.name}</b> — открыта в правой панели
              </span>
              <Button variant="ghost" size="sm" onClick={() => setSelectedBeeUid(null)}>
                Скрыть
              </Button>
            </>
          ) : (
            <span>
              Нажмите на соту (или улей на карте), чтобы покормить пчелу или заменить яйцом
            </span>
          )}
        </Card>
      </section>

      {/* Free Egg Inventory */}
      {inventoryEggs.length > 0 && (
        <section className="space-y-2.5">
          <SectionTitle>Яйца в инвентаре (бесплатно)</SectionTitle>
          <div className="space-y-2">
            {inventoryEggs.map(({ egg, count }) => {
              const canHatchInv = hasEmptySlot || Boolean(targetReplaceUid);
              return (
                <Card
                  key={`inv-${egg.id}`}
                  tone="success"
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <EggSvgIcon eggId={egg.id} className="w-14 h-14 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-base text-[#FFF4D6] flex items-center gap-1.5 flex-wrap">
                        <span>{egg.name}</span>
                        <span className="text-[#3DDC6B] font-num">×{count}</span>
                      </div>
                      <div className="text-sm font-semibold text-[#CDB68A]">
                        Бесплатное выведение в улье
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="md"
                    disabled={!canHatchInv}
                    onClick={() => onHatchInventoryEgg(egg.id, targetReplaceUid)}
                  >
                    {!canHatchInv
                      ? 'Нет слота'
                      : targetReplaceUid
                        ? 'Заменить'
                        : 'Вывести!'}
                  </Button>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* 5 Egg Tiers with RNG Odds */}
      <section className="space-y-2.5">
        <SectionTitle icon={<Egg className="w-4.5 h-4.5 text-[#FFC83D]" />}>
          Яйца пасеки
        </SectionTitle>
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
              <Card
                key={egg.id}
                className="flex items-center justify-between gap-3 p-3.5"
                style={{ borderColor: `${egg.accentColor}99` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EggSvgIcon eggId={egg.id} className="w-14 h-14 shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-display font-extrabold text-base text-[#FFF4D6] leading-snug">
                      {egg.name}
                    </div>
                    <div className="text-[13px] font-bold text-[#FFC83D] leading-snug">
                      {oddsText}
                    </div>
                    <div className="text-sm font-medium text-[#CDB68A] leading-snug">
                      {egg.description}
                    </div>
                  </div>
                </div>
                <Button
                  variant="buy"
                  size="md"
                  disabled={!canHatchNow}
                  onClick={() => onBuyAndHatchEgg(egg.id, targetReplaceUid)}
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
                </Button>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Synergies */}
      <section className="space-y-2.5 pt-3 border-t border-[#6E4B2E]">
        <SectionTitle icon={<Sparkles className="w-4.5 h-4.5 text-[#FFC83D]" />}>
          Синергии роя ({activeSynergies.length}/{SWARM_SYNERGIES.length})
        </SectionTitle>
        <div className="space-y-2">
          {SWARM_SYNERGIES.map((syn) => {
            const isActive = activeSynIds.has(syn.id);
            const pairText = `${BEE_SPECIES[syn.speciesPair[0]].name} + ${BEE_SPECIES[syn.speciesPair[1]].name}`;
            return (
              <Card
                key={syn.id}
                tone={isActive ? 'success' : 'subtle'}
                radius="md"
                className="p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="text-[#FFF4D6]">{syn.name}</span>
                  <Badge tone={isActive ? 'success' : 'neutral'}>
                    {isActive ? 'Активно' : pairText}
                  </Badge>
                </div>
                <div className="mt-1 leading-snug text-[#CDB68A]">{syn.description}</div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Swarm & Gear Stat Summary */}
      <section className="space-y-2.5 pt-3 border-t border-[#6E4B2E]">
        <SectionTitle icon={<TrendingUp className="w-4.5 h-4.5 text-[#3DDC6B]" />}>
          Характеристики роя
        </SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <StatRow label="Вместимость" value={formatNum(statSummary.capacity)} />
          <StatRow
            label="Конвертация"
            value={`${formatNum(statSummary.convertRatePerSec)}/с`}
            valueTone="info"
          />
          <StatRow
            label="Сбор"
            value={`×${statSummary.gatherCoeff.toFixed(2)}`}
            valueTone="success"
          />
          <StatRow
            icon={<Zap className="w-3.5 h-3.5 text-[#FFC83D]" />}
            label="Скорость"
            value={`×${statSummary.speedMult.toFixed(2)}`}
            valueTone="gold"
          />
          <StatRow
            label="Урон роя"
            value={`×${statSummary.attackMult.toFixed(2)}`}
            valueTone="danger"
          />
          <StatRow
            icon={<Shield className="w-3.5 h-3.5 text-[#3DDC6B]" />}
            label="Защита"
            value={`${Math.round(statSummary.defenseRatio * 100)}% · ${statSummary.maxHp}`}
            valueTone="success"
          />
          <StatRow
            label="Цвета (разбивка)"
            value={
              <span className="inline-flex items-center gap-1 flex-wrap justify-end">
                {(
                  [
                    { color: 'white' as const, label: 'Бел.', val: statSummary.whiteMult, cls: 'text-[#FFF4D6] border-[#CDB68A]/50' },
                    { color: 'blue' as const, label: 'Син.', val: statSummary.blueMult, cls: 'text-[#4DB8FF] border-[#4DB8FF]/50' },
                    { color: 'red' as const, label: 'Кр.', val: statSummary.redMult, cls: 'text-[#FF8A8E] border-[#FF5A5F]/50' },
                  ] as const
                ).map((item) => {
                  const active = expandedColor === item.color;
                  return (
                    <button
                      key={item.color}
                      type="button"
                      aria-expanded={active}
                      title={`Показать разбивку множителя: ${item.label}`}
                      onClick={() =>
                        setExpandedColor((prev) => (prev === item.color ? null : item.color))
                      }
                      className={`px-1.5 py-0.5 rounded-md border text-xs font-num font-extrabold cursor-pointer transition-colors ${item.cls} ${
                        active ? 'bg-[#4E311C] ring-1 ring-[#FFC83D]' : 'bg-[#1D1109] hover:bg-[#352113]'
                      }`}
                    >
                      {item.label} ×{item.val.toFixed(2)}
                    </button>
                  );
                })}
              </span>
            }
          />
          <StatRow
            icon={<Gauge className="w-3.5 h-3.5 text-[#FFC83D]" />}
            label="Крит"
            value={`${Math.round(statSummary.critChance * 100)}% · ×${statSummary.critMultiplier.toFixed(1)}`}
            valueTone="gold"
          />
        </div>

        {expandedColor && (() => {
          const bd = pollenBreakdowns[expandedColor];
          const colorTitle =
            expandedColor === 'white'
              ? 'Белая пыльца'
              : expandedColor === 'blue'
                ? 'Синяя пыльца'
                : 'Красная пыльца';
          return (
            <Card tone="gold" radius="md" className="p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display font-extrabold text-[13px] text-[#FFF4D6]">
                  Разбивка множителя: {colorTitle}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone="gold" className="font-num">
                    Итого ×{bd.total.toFixed(2)}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpandedColor(null)}
                    aria-label="Свернуть разбивку множителя"
                    className="!px-2 !py-0.5 text-[11px]"
                  >
                    Скрыть
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {bd.categories.map((cat) => (
                  <Card key={cat.id} tone="subtle" radius="md" className="p-2 space-y-1">
                    <div className="flex items-center justify-between gap-1 font-display font-bold text-[11px] text-[#FFC83D]">
                      <span className="truncate">{cat.label}</span>
                      <span className="font-num shrink-0">
                        ×{cat.mult.toFixed(2)}
                        {cat.capped ? ` (кап ×${cat.cap.toFixed(1)})` : ''}
                      </span>
                    </div>
                    {cat.parts.length === 0 ? (
                      <div className="text-[11px] text-[#CDB68A]/80 font-num">База ×1.00</div>
                    ) : (
                      <ul className="space-y-0.5 text-[11px] font-num">
                        {cat.parts.map((part) => (
                          <li
                            key={part.id}
                            className="flex items-center justify-between gap-1 text-[#FFF4D6]"
                          >
                            <span className="truncate text-[#CDB68A]" title={`${part.label} (${part.source})`}>
                              {part.label}
                            </span>
                            <span className="font-bold text-[#3DDC6B] shrink-0">
                              +{Math.round(part.bonus * 100)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] font-num text-[#CDB68A] pt-1 border-t border-[#6E4B2E]/60 flex-wrap">
                <span>
                  Произведение категорий: ×{bd.rawTotal.toFixed(2)}
                </span>
                <span>
                  {bd.diminishingApplied
                    ? `Смягчение выше ×${bd.softCap.toFixed(1)} · потолок ×${bd.overallCap.toFixed(1)}`
                    : `Потолок бустов ×${bd.overallCap.toFixed(1)} (смягчение после ×${bd.softCap.toFixed(1)})`}
                </span>
              </div>
            </Card>
          );
        })()}
      </section>
    </div>
  );
};
