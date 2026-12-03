import React from 'react';
import { X, Crown, Sparkles, Merge } from 'lucide-react';
import {
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  NET_GEARS,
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
  getPendingRoyalJelly,
  getPrestigeMultiplier,
  PRESTIGE_HONEY_THRESHOLD,
} from '../game/logic';
import type {
  BeeSpeciesId,
  GameSaveState,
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
  onBuyNet: (netId: string) => void;
  onPrestige: () => void;
}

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
  onBuyNet,
  onPrestige,
}) => {
  const titles: Record<WorkshopTab, string> = {
    swarm: 'Яйца, Рой и Слияние',
    upgrades: 'Дерево умений',
    gear: 'Сачки и Снаряжение',
    queen: 'Новая королева',
  };

  const mergeableGroups = getMergeableGroups(save.bees);
  const activeSynergies = getActiveSynergies(save.bees);
  const activeSynIds = new Set(activeSynergies.map((s) => s.id));
  const pendingJelly = getPendingRoyalJelly(save);
  const currentPrestigeMult = getPrestigeMultiplier(save);
  const nextPrestigeMult = 1 + (save.royalJelly + pendingJelly) * 0.25;
  const runHoney = save.stats.runHoney ?? 0;
  const prestigePct = Math.min(
    100,
    Math.round((runHoney / PRESTIGE_HONEY_THRESHOLD) * 100),
  );

  return (
    <aside
      aria-label={titles[tab]}
      className="fixed top-16 md:top-20 bottom-20 right-3 md:right-5 z-20 w-[calc(100%-24px)] max-w-[440px] bg-[#21170C]/96 border border-amber-500/45 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-amber-500/25">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display font-bold text-base md:text-lg text-amber-100 truncate">
            {titles[tab]}
          </h2>
          <span className="text-xs font-mono-num text-amber-300 shrink-0">
            · {formatNum(save.honey)} мёда
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="w-9 h-9 flex items-center justify-center rounded-lg text-amber-200 hover:bg-amber-900/40 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Sub-navigation: clean icon tabs with purchase badges (no text clipping) */}
      <div className="grid grid-cols-4 gap-1.5 px-4 pt-2.5 pb-2 border-b border-amber-500/15">
        {TAB_META.map(({ id, label, Icon }) => {
          const badge = tabBadges[id];
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => onSwitchTab(id)}
              className={`relative h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-900/60 text-amber-200/85 hover:bg-amber-900/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-stone-950 font-mono-num font-extrabold text-[10px] flex items-center justify-center leading-none">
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
            {/* 3-to-1 Bee Merge Panel */}
            {mergeableGroups.length > 0 && (
              <section className="p-3 rounded-xl bg-amber-950/50 border border-amber-400/50 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Merge className="w-4 h-4" />
                  <span>Доступно слияние 3 → 1 (ранг выше!)</span>
                </div>
                <div className="space-y-2">
                  {mergeableGroups.map((g) => {
                    const sp = BEE_SPECIES[g.speciesId];
                    return (
                      <div
                        key={`${g.speciesId}-${g.tier}`}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-stone-950/60"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <BeeAvatarIcon
                            speciesId={g.speciesId}
                            className="w-7 h-7 shrink-0"
                          />
                          <div className="text-xs text-amber-50 truncate">
                            3× {sp.name} ★{g.tier} → ★{g.tier + 1}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onMergeBees(g.speciesId, g.tier)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Слить 3 → ★{g.tier + 1}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Swarm Synergies */}
            <section className="space-y-2">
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
                      className={`p-2.5 rounded-xl border text-xs ${
                        isActive
                          ? 'bg-emerald-950/40 border-emerald-400/45 text-amber-50'
                          : 'bg-stone-900/50 border-stone-800 text-stone-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span className={isActive ? 'text-emerald-300' : 'text-stone-300'}>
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

            {/* Hatch new bee */}
            <section className="pt-2 border-t border-amber-500/15">
              <h3 className="text-xs font-bold text-amber-300/90 mb-2.5">
                Вывести новую пчелу из яйца (3 одинаковых сливаются в ★ выше)
              </h3>
              <div className="space-y-2.5">
                {BEE_SPECIES_LIST.map((sp) => {
                  const cost = getEggCost(save, sp.id);
                  const canAfford = save.honey >= cost;
                  return (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-900/75 border border-amber-500/20"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <BeeAvatarIcon
                          speciesId={sp.id}
                          className="w-10 h-10 shrink-0 mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-amber-50">
                            {sp.eggName} · {sp.name}
                          </div>
                          <div className="text-[11px] text-emerald-300/90 mt-0.5">
                            Полёт: {sp.flightStyleLabel} · Абилка: {sp.abilityName}
                          </div>
                          <div className="text-xs text-amber-200/75 leading-snug mt-0.5">
                            {sp.abilityDesc}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyEgg(sp.id)}
                        className={`px-3 py-2 rounded-lg font-display font-bold text-xs font-mono-num whitespace-nowrap shrink-0 cursor-pointer ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {formatNum(cost)} мёда
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Owned Swarm list (infinite levels + 10/25/50 milestones) */}
            <section className="pt-2 border-t border-amber-500/15">
              <h3 className="text-xs font-bold text-amber-300/90 mb-2.5">
                Ваш рой ({save.bees.length}) — бесконечная прокачка (вехи 10 / 25 / 50)
              </h3>
              <div className="space-y-2">
                {save.bees.map((bee, index) => {
                  const sp = BEE_SPECIES[bee.speciesId];
                  const cost = getBeeLevelUpCost(bee);
                  const canAfford = save.honey >= cost;
                  const nextMile = getNextMilestone(bee.level);
                  const tier = bee.tier ?? 1;
                  const power = Math.round(sp.gatherAmount * getBeePowerMultiplier(bee));
                  return (
                    <div
                      key={bee.uid}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-stone-900/60 border border-stone-700/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BeeAvatarIcon
                          speciesId={bee.speciesId}
                          className="w-8 h-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-amber-50 truncate">
                            #{index + 1} {sp.name} ★{tier} · Ур. {bee.level}
                          </div>
                          <div className="text-[11px] text-amber-300/80 font-mono-num">
                            Сбор: {power}
                            {nextMile ? ` · Веха ${bee.level}/${nextMile}` : ' · Все вехи!'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeBee(bee.uid)}
                        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs font-mono-num whitespace-nowrap shrink-0 cursor-pointer ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        Улучшить · {formatNum(cost)}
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

        {tab === 'gear' && (
          <section>
            <h3 className="text-xs font-bold text-amber-300/90 mb-2.5">
              Сачки (усиливают взмах и коэффициент сбора)
            </h3>
            <div className="space-y-2.5">
              {NET_GEARS.map((net) => {
                const owned = save.unlockedNets.includes(net.id);
                const equipped = save.netId === net.id;
                const canAfford = save.honey >= net.cost;
                return (
                  <div
                    key={net.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-900/75 border border-amber-500/20"
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-amber-50">
                        {net.name}
                      </div>
                      <div className="text-xs text-emerald-300 font-mono-num mt-0.5">
                        Баф коэфа: +{net.coeffBonus.toFixed(1)} · Сила: {net.power} · Радиус: {net.range}px
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={equipped || (!owned && !canAfford)}
                      onClick={() => onBuyNet(net.id)}
                      className={`px-3 py-2 rounded-lg font-display font-bold text-xs font-mono-num whitespace-nowrap shrink-0 cursor-pointer ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : owned
                            ? 'bg-stone-700 hover:bg-stone-600 text-amber-100'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                              : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {equipped
                        ? 'Надето'
                        : owned
                          ? 'Надеть'
                          : `${formatNum(net.cost)} мёда`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'queen' && (
          <section className="space-y-4">
            <div className="p-4 rounded-xl bg-fuchsia-950/35 border border-fuchsia-400/40 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-base text-fuchsia-200">
                  <Crown className="w-5 h-5 text-fuchsia-300" />
                  <span>Королевское желе</span>
                </div>
                <span className="font-mono-num font-bold text-lg text-fuchsia-300">
                  {save.royalJelly}
                </span>
              </div>
              <div className="text-xs text-amber-100/85">
                Постоянный множитель всего сбора и мёда:{' '}
                <span className="font-mono-num font-bold text-emerald-300">
                  x{currentPrestigeMult.toFixed(2)}
                </span>{' '}
                (Престижей: {save.prestigeCount})
              </div>
            </div>

            <div className="p-4 rounded-xl bg-stone-900/75 border border-amber-500/25 space-y-3">
              <div className="font-display font-bold text-sm text-amber-100">
                Прогресс до «Новой королевы»
              </div>
              <div className="text-xs text-amber-200/80 font-mono-num">
                Мёд за забег: {formatNum(runHoney)} / {formatNum(PRESTIGE_HONEY_THRESHOLD)}
              </div>
              <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-fuchsia-400 transition-[width] duration-200"
                  style={{ width: `${prestigePct}%` }}
                />
              </div>

              <div className="text-xs text-amber-100/85 leading-relaxed">
                Сбросит мёд, пыльцу, пчёл, дерево умений и сачки текущего забега, но выдаст{' '}
                <span className="font-bold text-fuchsia-300 font-mono-num">
                  +{pendingJelly} Королевского желе
                </span>{' '}
                (+25% к доходу навсегда за каждую каплю).
                {pendingJelly > 0 && (
                  <span className="block mt-1 text-emerald-300 font-semibold">
                    Новый множитель после перерождения: x{nextPrestigeMult.toFixed(2)}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={pendingJelly < 1}
                onClick={onPrestige}
                className={`w-full py-3 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
                  pendingJelly >= 1
                    ? 'bg-fuchsia-400 hover:bg-fuchsia-300 text-stone-950'
                    : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                }`}
              >
                {pendingJelly >= 1
                  ? `Новая королева (+${pendingJelly} желе)`
                  : `Накопите ${formatNum(PRESTIGE_HONEY_THRESHOLD)} мёда за забег`}
              </button>
            </div>
          </section>
        )}
      </div>
    </aside>
  );
};
