import React, { useState } from 'react';
import {
  Lock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Zap,
  Droplets,
  Compass,
  Award,
} from 'lucide-react';
import { SKILL_TREE_NODES } from '../game/catalog';
import {
  formatNum,
  getGatherCoefficient,
  getNextMilestone,
  getSkillCost,
  getSkillCurrentAndNextLabel,
  getSkillDef,
  getSkillLevel,
  getSkillModifiers,
  isSkillUnlocked,
} from '../game/logic';
import type { GameSaveState, SkillNodeDef, SkillNodeId } from '../game/types';

interface SkillTreeViewProps {
  save: GameSaveState;
  onBuySkill: (id: SkillNodeId) => void;
}

const BRANCH_META: Record<
  SkillNodeDef['branch'],
  {
    label: string;
    cardClass: string;
    badgeClass: string;
    stroke: string;
    accentText: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  core: {
    label: 'Улей',
    cardClass: 'border-amber-400 bg-[#271909]',
    badgeClass: 'bg-amber-400/20 text-amber-200 border-amber-400/50',
    stroke: '#FBBF24',
    accentText: 'text-amber-300',
    Icon: Sparkles,
  },
  net: {
    label: 'Сбор',
    cardClass: 'border-emerald-400 bg-[#0F241A]',
    badgeClass: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/50',
    stroke: '#34D399',
    accentText: 'text-emerald-300',
    Icon: Compass,
  },
  swarm: {
    label: 'Рой',
    cardClass: 'border-sky-400 bg-[#0F1F2E]',
    badgeClass: 'bg-sky-400/20 text-sky-200 border-sky-400/50',
    stroke: '#38BDF8',
    accentText: 'text-sky-300',
    Icon: Zap,
  },
  nectar: {
    label: 'Нектар',
    cardClass: 'border-purple-400 bg-[#20122E]',
    badgeClass: 'bg-purple-400/20 text-purple-200 border-purple-400/50',
    stroke: '#C084FC',
    accentText: 'text-purple-300',
    Icon: Droplets,
  },
};

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({
  save,
  onBuySkill,
}) => {
  const [selectedId, setSelectedId] = useState<SkillNodeId>('hive_core');
  const [lastBought, setLastBought] = useState<SkillNodeId | null>(null);
  const mods = getSkillModifiers(save);
  const gatherCoeff = getGatherCoefficient(save);

  const nodeCenter = (node: SkillNodeDef) => ({
    x: node.col * 100 + 50,
    y: node.row * 100 + 50,
  });

  const handleBuy = (id: SkillNodeId) => {
    setSelectedId(id);
    setLastBought(id);
    onBuySkill(id);
  };

  const selectedNode = getSkillDef(selectedId);
  const selectedLvl = getSkillLevel(save, selectedId);
  const selectedUnlocked = isSkillUnlocked(save, selectedId);
  const selectedCost = getSkillCost(save, selectedId);
  const selectedCanAfford = selectedUnlocked && save.honey >= selectedCost;
  const selectedPreview = getSkillCurrentAndNextLabel(save, selectedId);
  const selectedBranch = BRANCH_META[selectedNode.branch];
  const SelectedIcon = selectedBranch.Icon;
  const selectedNextMile = getNextMilestone(selectedLvl);
  const prevMileFloor =
    selectedNextMile === 10
      ? 0
      : selectedNextMile === 25
        ? 10
        : selectedNextMile === 50
          ? 25
          : 50;
  const mileRatio = selectedNextMile
    ? Math.max(
        0,
        Math.min(
          1,
          (selectedLvl - prevMileFloor) / (selectedNextMile - prevMileFloor),
        ),
      )
    : 1;

  const boughtNode = lastBought ? getSkillDef(lastBought) : null;
  const boughtPreview = lastBought
    ? getSkillCurrentAndNextLabel(save, lastBought)
    : null;

  const totalTreeLevels = SKILL_TREE_NODES.reduce(
    (sum, n) => sum + getSkillLevel(save, n.id),
    0,
  );

  return (
    <div className="space-y-3.5">
      {/* Compact Tree Summary Banner (zero tool references) */}
      <div className="p-3 rounded-2xl bg-[#1C1109] border-2 border-amber-400/50 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-amber-300">
            Сводка древа умений (уровней: {totalTreeLevels})
          </span>
          <span className="text-[11px] font-num font-extrabold text-emerald-300">
            Коэф сбора: x{gatherCoeff.toFixed(2)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-num text-white">
          <div>
            Общий сбор:{' '}
            <span className="font-extrabold text-amber-300">
              x{mods.globalGatherMult.toFixed(2)}
            </span>
          </div>
          <div>
            Волна сбора:{' '}
            <span className="font-extrabold text-emerald-300">
              x{mods.netPowerMult.toFixed(2)} (+{mods.netRangeBonus}px)
            </span>
          </div>
          <div>
            Скорость роя:{' '}
            <span className="font-extrabold text-sky-300">
              x{mods.wingSpeedMult.toFixed(2)}
            </span>
          </div>
          <div>
            Выход мёда:{' '}
            <span className="font-extrabold text-purple-300">
              x{mods.alchemyMult.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Live purchase feedback */}
      {boughtNode && boughtPreview && (
        <div
          data-testid="skill-bought-current"
          className="px-3 py-2 rounded-xl bg-emerald-950/65 border border-emerald-400/55 text-xs text-emerald-100 flex items-center justify-between gap-2"
        >
          <span className="font-bold truncate">
            {boughtNode.name} · Ур. {getSkillLevel(save, boughtNode.id)}
          </span>
          <span className="font-num font-extrabold text-emerald-300 shrink-0">
            Сейчас: {boughtPreview.current}
          </span>
        </div>
      )}

      {/* Selected Node Interactive Inspector Card */}
      <div
        className={`p-3.5 rounded-2xl border-2 ${selectedBranch.cardClass} shadow-[0_10px_24px_rgba(0,0,0,0.45)] space-y-2.5`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${selectedBranch.badgeClass}`}
              >
                <SelectedIcon className="w-3 h-3" />
                {selectedBranch.label}
              </span>
              <span className="text-[11px] font-num font-extrabold text-amber-300">
                Ур. {selectedLvl}
              </span>
            </div>
            <h3 className="font-display font-bold text-base text-white mt-1 leading-tight">
              {selectedNode.name}
            </h3>
            <p className="text-xs text-amber-50/90 mt-1 leading-snug">
              {selectedNode.description}
            </p>
          </div>

          {selectedUnlocked ? (
            <button
              type="button"
              disabled={!selectedCanAfford}
              onClick={() => handleBuy(selectedNode.id)}
              className={`px-3.5 py-2 rounded-xl font-display font-extrabold text-xs font-num whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCanAfford
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05] shadow-md'
                  : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
              }`}
            >
              Улучшить · {formatNum(selectedCost)}
            </button>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-[#251A12] border border-stone-600 text-amber-100/80 text-[11px] font-bold flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              Закрыто
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-num bg-[#0E0703]/65 rounded-xl px-3 py-2 border border-white/10">
          <div className="text-amber-100">
            Сейчас:{' '}
            <span className="font-extrabold text-emerald-300">
              {selectedPreview.current}
            </span>
          </div>
          <div className="inline-flex items-center gap-1 text-amber-300 font-bold">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>След. ур.: {selectedPreview.next}</span>
          </div>
        </div>

        {/* Milestones 10 / 25 / 50 checklist for selected skill */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-num">
            <span className="inline-flex items-center gap-1 font-bold text-amber-200">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              {selectedNextMile
                ? `До вехи ${selectedNextMile}: ${selectedLvl}/${selectedNextMile}`
                : 'Все вехи открыты!'}
            </span>
            <span className="text-amber-200/80">{selectedNode.bonusPerLevelLabel}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#120A05] overflow-hidden border border-white/10">
            <div
              className="h-full bg-amber-400 transition-[width] duration-150"
              style={{ width: `${Math.round(mileRatio * 100)}%` }}
            />
          </div>
          <div className="grid grid-cols-1 gap-1 pt-0.5">
            {selectedNode.milestones.map((m) => {
              const reached = selectedLvl >= m.level;
              return (
                <div
                  key={m.level}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg text-[11px] border ${
                    reached
                      ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#140C07]/80 border-stone-700/70 text-stone-300'
                  }`}
                >
                  <span className="font-bold">
                    {reached ? '✓ ' : ''}Ур.{m.level} · {m.title}
                  </span>
                  <span className="text-right opacity-90">{m.description}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5-Row Visual Skill Tree Graph (11 Nodes) */}
      <div className="relative p-1.5 rounded-2xl bg-[#110904]/85 border border-amber-500/25">
        <svg
          viewBox="0 0 300 500"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-0"
        >
          {SKILL_TREE_NODES.map((node) =>
            (node.requires ?? []).map((req) => {
              const parent = SKILL_TREE_NODES.find((n) => n.id === req.id);
              if (!parent) return null;
              const p1 = nodeCenter(parent);
              const p2 = nodeCenter(node);
              const unlocked = isSkillUnlocked(save, node.id);
              const active = getSkillLevel(save, node.id) > 0;
              const stroke = active
                ? BRANCH_META[node.branch].stroke
                : unlocked
                  ? '#FBBF24'
                  : '#57534E';
              const midY = (p1.y + p2.y) * 0.5;
              const d = `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
              return (
                <path
                  key={`${req.id}-${node.id}`}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={active ? 0.92 : unlocked ? 0.72 : 0.45}
                  strokeWidth={active ? 3.5 : unlocked ? 2.5 : 2}
                  strokeDasharray={unlocked ? undefined : '5 5'}
                  strokeLinecap="round"
                />
              );
            }),
          )}
        </svg>

        <div className="relative z-10 grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4].map((row) =>
            [0, 1, 2].map((col) => {
              const node = SKILL_TREE_NODES.find(
                (n) => n.row === row && n.col === col,
              );
              if (!node) {
                return <div key={`empty-${row}-${col}`} aria-hidden="true" />;
              }
              const lvl = getSkillLevel(save, node.id);
              const unlocked = isSkillUnlocked(save, node.id);
              const cost = getSkillCost(save, node.id);
              const canAfford = unlocked && save.honey >= cost;
              const isSelected = selectedId === node.id;
              const branch = BRANCH_META[node.branch];
              const BranchIcon = branch.Icon;
              const { current, next } = getSkillCurrentAndNextLabel(
                save,
                node.id,
              );
              const reqNames = (node.requires ?? [])
                .map((r) => {
                  const p = SKILL_TREE_NODES.find((x) => x.id === r.id);
                  return `${p?.name ?? r.id} ${r.minLevel}`;
                })
                .join(' + ');

              return (
                <div
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  className={`rounded-2xl border-2 p-2 flex flex-col justify-between gap-1.5 min-h-[120px] transition-all cursor-pointer select-none ${
                    unlocked
                      ? canAfford
                        ? `${branch.cardClass} shadow-[0_0_16px_rgba(251,191,36,0.16)]`
                        : 'border-amber-500/35 bg-[#1B1109]'
                      : 'border-stone-700 bg-[#140E0A] opacity-80'
                  } ${
                    isSelected
                      ? 'ring-2 ring-amber-200 scale-[1.01]'
                      : lastBought === node.id
                        ? 'ring-2 ring-emerald-400'
                        : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex items-center gap-1 min-w-0">
                        <BranchIcon
                          className={`w-3 h-3 shrink-0 ${branch.accentText}`}
                        />
                        <div className="font-display font-bold text-[11px] leading-tight text-white line-clamp-2">
                          {node.name}
                        </div>
                      </div>
                      <span className="font-num text-[10px] font-extrabold text-amber-300 shrink-0">
                        {lvl}
                      </span>
                    </div>

                    <div className="text-[10px] text-amber-50 leading-tight mt-1 font-num">
                      <span className="font-extrabold text-emerald-300">
                        {current}
                      </span>
                      {unlocked && (
                        <span className="text-amber-300 font-semibold">
                          {' '}
                          → {next}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3 Milestone Pips (10 / 25 / 50) */}
                  <div className="flex items-center gap-1" title="Вехи 10 / 25 / 50">
                    {[10, 25, 50].map((m) => (
                      <span
                        key={m}
                        className={`h-1.5 flex-1 rounded-full ${
                          lvl >= m ? 'bg-emerald-400' : 'bg-stone-700'
                        }`}
                      />
                    ))}
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuy(node.id);
                      }}
                      className={`w-full py-1.5 px-1.5 rounded-xl font-display font-extrabold text-[10px] font-num cursor-pointer transition-colors ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05]'
                          : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
                      }`}
                    >
                      {formatNum(cost)} мёда
                    </button>
                  ) : (
                    <div className="w-full py-1 px-1.5 rounded-xl bg-[#251A12] border border-stone-700 text-amber-100/80 text-[10px] flex items-center gap-1 leading-tight">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="truncate" title={reqNames}>
                        {reqNames}
                      </span>
                    </div>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>

      {/* Quick Milestone Legend */}
      <div className="flex items-center justify-between text-[11px] text-amber-200/75 px-1">
        <span>Нажмите на узел выше для подробностей и вех</span>
        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          10 / 25 / 50
        </span>
      </div>
    </div>
  );
};
