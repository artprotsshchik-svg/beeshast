import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Merge,
  Compass,
  Check,
} from 'lucide-react';
import { TITLE_MEADOW_IMAGE } from '../assets/gameImages';
import {
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BIOMES,
  SWARM_SYNERGIES,
} from '../game/catalog';
import {
  formatNum,
  getActiveSynergies,
  getBeeLevelUpCost,
  getBeePowerMultiplier,
  getEggCost,
  getMergeableGroups,
  getNextMilestone,
} from '../game/logic';
import type {
  BeeSpeciesId,
  GameSaveState,
  RarityTier,
  SkillNodeId,
  TabBadgeCounts,
} from '../game/types';
import { BeeAvatarIcon } from './Icons';
import { TAB_META, type WorkshopTab } from './HudOverlay';
import { SkillTreeView } from './SkillTreeView';

interface WorkshopDrawerProps {
  tab: WorkshopTab;
  save: GameSaveState;
  tabBadges: TabBadgeCounts;
  onClose: () => void;
  onSwitchTab: (tab: WorkshopTab) => void;
  onBuyEgg: (speciesId: BeeSpeciesId) => void;
  onUpgradeBee: (beeUid: string) => void;
  onMergeBees: (speciesId: BeeSpeciesId, tier: number) => void;
  onBuySkill: (skillId: SkillNodeId) => void;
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
  uncommon: {
    border: 'border-emerald-400',
    bg: 'bg-[#0F241A]',
    labelColor: 'text-emerald-300',
  },
  rare: {
    border: 'border-sky-400',
    bg: 'bg-[#0E1E2E]',
    labelColor: 'text-sky-300',
  },
  epic: {
    border: 'border-purple-400',
    bg: 'bg-[#1E112E]',
    labelColor: 'text-purple-300',
  },
  legendary: {
    border: 'border-amber-300',
    bg: 'bg-[#2A1B08]',
    labelColor: 'text-amber-300',
  },
};

export const WorkshopDrawer: React.FC<WorkshopDrawerProps> = ({
  tab,
  save,
  tabBadges,
  onClose,
  onSwitchTab,
  onBuyEgg,
  onUpgradeBee,
  onMergeBees,
  onBuySkill,
}) => {
  const [recentActionNotice, setRecentActionNotice] = useState<string | null>(null);

  const titles: Record<WorkshopTab, string> = {
    swarm: 'Яйца, Рой и Слияние',
    upgrades: 'Дерево умений',
    world: 'Биомы мира',
  };

  const mergeableGroups = getMergeableGroups(save.bees);
  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));

  const totalSwarmBasePower = save.bees.reduce((sum, b) => {
    const sp = BEE_SPECIES[b.speciesId];
    return sum + Math.round(sp.gatherAmount * getBeePowerMultiplier(b));
  }, 0);

  return (
    <aside
      aria-label={titles[tab]}
      className="fixed top-16 md:top-20 bottom-22 right-3 md:right-5 z-20 w-[calc(100%-24px)] max-w-[460px] bg-[#120A05]/96 backdrop-blur-md bg-honeycomb border-2 border-amber-400/85 rounded-3xl shadow-[0_18px_50px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden pointer-events-auto"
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

      {/* 3 Large Icon Sub-Tabs */}
      <div className="grid grid-cols-3 gap-2 px-4 pt-2.5 pb-2.5 border-b border-amber-400/25 bg-[#170D06]">
        {TAB_META.map(({ id, label, Icon }) => {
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
              className={`relative h-11 flex items-center justify-center rounded-2xl transition-colors cursor-pointer border-2 ${
                active
                  ? 'bg-amber-400 text-[#120A05] border-[#FEF08A]'
                  : 'bg-[#22150B] text-amber-100 border-amber-400/35 hover:bg-[#332010]'
              }`}
            >
              <Icon className="w-5 h-5" />
              {badge > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[#052E16] border border-[#120A05] font-num font-extrabold text-[10px] flex items-center justify-center leading-none">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'swarm' && (
          <>
            {/* Current Swarm Stats Summary */}
            <div className="p-3 rounded-2xl bg-[#1C1109] border-2 border-amber-400/45 flex items-center justify-between gap-2 text-xs font-num">
              <div className="text-amber-50">
                Пчёл: <span className="font-extrabold text-amber-300">{save.bees.length}</span>
              </div>
              <div className="text-amber-50">
                Сила: <span className="font-extrabold text-emerald-300">{formatNum(totalSwarmBasePower)}</span>
              </div>
              <div className="text-amber-50">
                Синергий: <span className="font-extrabold text-sky-300">{activeSynergies.length}/{SWARM_SYNERGIES.length}</span>
              </div>
            </div>

            {recentActionNotice && (
              <div className="px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-xs font-bold text-emerald-200 font-num">
                {recentActionNotice}
              </div>
            )}

            {/* 3-to-1 Bee Merge Panel */}
            {mergeableGroups.length > 0 && (
              <section className="p-3 rounded-2xl bg-amber-950/55 border-2 border-amber-400/60 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Merge className="w-4 h-4" />
                  <span>Доступно слияние 3 → 1 (ранг выше)</span>
                </div>
                <div className="space-y-2">
                  {mergeableGroups.map((g) => {
                    const sp = BEE_SPECIES[g.speciesId];
                    return (
                      <div
                        key={`${g.speciesId}-${g.tier}`}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-stone-950/60"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <BeeAvatarIcon
                            speciesId={g.speciesId}
                            className="w-10 h-10 shrink-0"
                          />
                          <div className="text-xs font-bold text-amber-50 truncate font-num">
                            3× {sp.name} ★{g.tier} → ★{g.tier + 1}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRecentActionNotice(
                              `Слито: ${sp.name} ★${g.tier + 1} · Сила x2.35 за ранг`,
                            );
                            onMergeBees(g.speciesId, g.tier);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Слить 3 → ★{g.tier + 1}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Hatch new bee */}
            <section>
              <h3 className="text-xs font-bold text-amber-300/90 mb-2.5">
                Яйца пчёл (3 одинаковых сливаются в ★ выше)
              </h3>
              <div className="space-y-2.5">
                {BEE_SPECIES_LIST.map((sp) => {
                  const cost = getEggCost(save, sp.id);
                  const canAfford = save.honey >= cost;
                  const rarity = RARITY_STYLES[sp.rarity];
                  const ownedCount = save.bees.filter((b) => b.speciesId === sp.id).length;
                  return (
                    <div
                      key={sp.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 ${rarity.border} ${rarity.bg}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BeeAvatarIcon
                          speciesId={sp.id}
                          className="w-16 h-16 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className={`text-[11px] font-extrabold ${rarity.labelColor}`}>
                            {sp.rarityLabel} · {sp.flightStyleLabel}
                          </div>
                          <div className="font-display font-bold text-sm text-white leading-snug">
                            {sp.name}
                          </div>
                          <div className="text-xs text-amber-50 leading-snug mt-0.5 font-num">
                            В рое: <span className="font-extrabold text-emerald-300">{ownedCount} шт.</span> · Сбор {sp.gatherAmount}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          setRecentActionNotice(
                            `Выведена ${sp.name}: теперь в рое ${ownedCount + 1} шт.`,
                          );
                          onBuyEgg(sp.id);
                        }}
                        className={`px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                            : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                        }`}
                      >
                        {formatNum(cost)} мёда
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Swarm Synergies */}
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

            {/* Owned Swarm list with Current -> Next stats */}
            <section className="pt-2 border-t border-amber-500/15">
              <h3 className="text-xs font-bold text-amber-300/90 mb-2.5">
                Ваш рой ({save.bees.length}) — прокачка (вехи 10 / 25 / 50)
              </h3>
              <div className="space-y-2">
                {save.bees.map((bee, index) => {
                  const sp = BEE_SPECIES[bee.speciesId];
                  const cost = getBeeLevelUpCost(bee);
                  const canAfford = save.honey >= cost;
                  const nextMile = getNextMilestone(bee.level);
                  const tier = bee.tier ?? 1;
                  const power = Math.round(sp.gatherAmount * getBeePowerMultiplier(bee));
                  const nextPower = Math.round(
                    sp.gatherAmount * getBeePowerMultiplier({ ...bee, level: bee.level + 1 }),
                  );
                  const rarity = RARITY_STYLES[sp.rarity];
                  return (
                    <div
                      key={bee.uid}
                      className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl border-2 ${rarity.border} bg-[#1C120A]`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BeeAvatarIcon
                          speciesId={bee.speciesId}
                          className="w-11 h-11 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate font-num">
                            #{index + 1} {sp.name} ★{tier} · Ур. {bee.level} → {bee.level + 1}
                          </div>
                          <div className="text-xs text-amber-100 font-num">
                            Сбор: <span className="font-extrabold text-emerald-300">{power}</span> → {nextPower}
                            {nextMile ? ` · Веха ${bee.level}/${nextMile}` : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          setRecentActionNotice(
                            `#${index + 1} ${sp.name}: Ур. ${bee.level + 1} · Сейчас сбор ${nextPower}`,
                          );
                          onUpgradeBee(bee.uid);
                        }}
                        className={`px-3 py-2 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                            : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                        }`}
                      >
                        {formatNum(cost)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'upgrades' && (
          <SkillTreeView save={save} onBuySkill={onBuySkill} />
        )}

        {tab === 'world' && (
          <div className="space-y-4">
            {/* Illustrated 2.5D Meadow Park Banner */}
            <div className="relative rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-lg">
              <img
                src={TITLE_MEADOW_IMAGE}
                alt="Карта парковых полей и Улья"
                referrerPolicy="no-referrer"
                className="w-full h-32 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120A05] via-transparent to-transparent" />
              <div className="absolute bottom-2 left-3 right-3 text-xs font-extrabold text-amber-100">
                Парк полей и сотовый Улей в центре (0, 0)
              </div>
            </div>

            {/* Compact Run Stats Summary */}
            <section className="p-3.5 rounded-2xl bg-[#1C1109] border-2 border-amber-400/45 grid grid-cols-2 gap-2.5 text-xs font-num">
              <div className="text-amber-50">
                Всего мёда: <span className="font-extrabold text-amber-300">{formatNum(save.stats.totalHoney)}</span>
              </div>
              <div className="text-amber-50">
                Пыльцы собрано: <span className="font-extrabold text-yellow-300">{formatNum(save.stats.totalPollen)}</span>
              </div>
              <div className="text-amber-50">
                Абилок поймано: <span className="font-extrabold text-sky-300">{formatNum(save.stats.abilitiesTriggered)}</span>
              </div>
              <div className="text-amber-50">
                Боссов побеждено: <span className="font-extrabold text-emerald-300">{formatNum(save.stats.bearBossDefeats ?? 0)}</span>
              </div>
            </section>

            {/* Infinite 2D Uniform Biome Regions + Mini-Biome Fields Guide */}
            <section className="space-y-2.5 pt-2 border-t border-amber-400/25">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Биомы мира и мини-поляны цветов</span>
                </h3>
              </div>

              <div className="space-y-2">
                {BIOMES.map((biome, idx) => {
                  const discovered = save.seenBiomes.includes(biome.id);
                  const current = save.biomeId === biome.id;
                  return (
                    <div
                      key={biome.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border-2 transition-colors ${
                        current
                          ? 'border-amber-300 bg-[#2A1B08]'
                          : discovered
                            ? 'border-emerald-400/65 bg-[#122219]'
                            : 'border-amber-400/30 bg-[#1C120A]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl border-2 border-[#2D1B0E] shrink-0 overflow-hidden flex flex-col"
                          aria-hidden="true"
                        >
                          <div
                            className="h-1/2 w-full"
                            style={{
                              background: `linear-gradient(${biome.skyTop}, ${biome.skyBottom})`,
                            }}
                          />
                          <div
                            className="h-1/2 w-full"
                            style={{
                              background: `linear-gradient(${biome.groundTop}, ${biome.groundBottom})`,
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white truncate">
                            {idx + 1}. {biome.name}
                          </div>
                          <div className="text-xs font-bold text-emerald-300 leading-snug">
                            {biome.bonusLabel}
                          </div>
                          <div className="text-[11px] text-amber-50/90 leading-snug mt-0.5">
                            {biome.description}
                          </div>
                        </div>
                      </div>

                      {current ? (
                        <span className="px-3 py-1.5 rounded-xl bg-amber-400/25 text-amber-200 border border-amber-300 text-xs font-extrabold inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Здесь
                        </span>
                      ) : discovered ? (
                        <span className="px-2.5 py-1.5 rounded-xl bg-emerald-950 text-emerald-200 border border-emerald-400/60 text-xs font-bold shrink-0">
                          Найден
                        </span>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-xl bg-[#2B1D13] text-amber-200 border border-amber-500/30 text-xs font-bold shrink-0">
                          На лугу
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
