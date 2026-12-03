import React from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { SKILL_TREE_NODES } from '../game/catalog';
import {
  formatNum,
  getNextMilestone,
  getSkillCost,
  getSkillLevel,
  isSkillUnlocked,
} from '../game/logic';
import type { GameSaveState, SkillNodeDef, SkillNodeId } from '../game/types';

interface SkillTreeViewProps {
  save: GameSaveState;
  onBuySkill: (id: SkillNodeId) => void;
}

const BRANCH_COLORS: Record<SkillNodeDef['branch'], string> = {
  core: 'border-amber-400/50 bg-amber-950/35',
  net: 'border-emerald-400/45 bg-emerald-950/30',
  swarm: 'border-sky-400/45 bg-sky-950/30',
  nectar: 'border-purple-400/45 bg-purple-950/30',
};

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({
  save,
  onBuySkill,
}) => {
  // Coordinates in SVG viewBox (0..300 x 0..400) aligned to 3x4 node grid centers
  const nodeCenter = (node: SkillNodeDef) => ({
    x: node.col * 100 + 50,
    y: node.row * 100 + 50,
  });

  return (
    <div className="space-y-3">
      <div className="text-xs text-amber-200/85 leading-relaxed">
        Бесконечное дерево умений: качайте узлы выше, открывая вехи на{' '}
        <span className="font-bold text-amber-300">10</span>,{' '}
        <span className="font-bold text-amber-300">25</span> и{' '}
        <span className="font-bold text-amber-300">50</span> уровне.
      </div>

      {/* Connected Node Graph Mini-Map + Interactive Nodes */}
      <div className="relative">
        <svg
          viewBox="0 0 300 400"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-0 opacity-75"
        >
          {SKILL_TREE_NODES.map((node) =>
            (node.requires ?? []).map((req) => {
              const parent = SKILL_TREE_NODES.find((n) => n.id === req.id);
              if (!parent) return null;
              const p1 = nodeCenter(parent);
              const p2 = nodeCenter(node);
              const unlocked = isSkillUnlocked(save, node.id);
              return (
                <line
                  key={`${req.id}-${node.id}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={unlocked ? '#FBBF24' : '#57534E'}
                  strokeWidth={unlocked ? 3 : 2}
                  strokeDasharray={unlocked ? undefined : '5 5'}
                  strokeLinecap="round"
                />
              );
            }),
          )}
        </svg>

        <div className="relative z-10 grid grid-cols-3 gap-2">
          {[0, 1, 2, 3].map((row) =>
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
              const nextMile = getNextMilestone(lvl);
              const reqNames = (node.requires ?? [])
                .map((r) => {
                  const p = SKILL_TREE_NODES.find((x) => x.id === r.id);
                  return `${p?.name ?? r.id} ${r.minLevel}`;
                })
                .join(' + ');

              return (
                <div
                  key={node.id}
                  className={`rounded-xl border p-2 flex flex-col justify-between gap-1.5 min-h-[104px] transition-colors ${
                    unlocked
                      ? canAfford
                        ? `${BRANCH_COLORS[node.branch]} ring-1 ring-amber-400/70`
                        : 'border-stone-600/80 bg-[#1B130B]/95'
                      : 'border-stone-800 bg-stone-950/90 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <div className="font-display font-bold text-[11px] leading-tight text-amber-50">
                        {node.name}
                      </div>
                      <span className="font-mono-num text-[10px] font-bold text-amber-300 shrink-0">
                        Ур.{lvl}
                      </span>
                    </div>
                    <div className="text-[10px] text-emerald-300/95 leading-tight mt-1">
                      {node.bonusPerLevelLabel}
                    </div>
                  </div>

                  {/* Milestone progress chip */}
                  <div className="text-[10px] leading-tight text-amber-200/75 font-mono-num">
                    {nextMile ? (
                      <span>Веха {lvl}/{nextMile}</span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        Все вехи
                      </span>
                    )}
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuySkill(node.id)}
                      className={`w-full py-1.5 px-1.5 rounded-lg font-display font-bold text-[11px] font-mono-num cursor-pointer transition-colors ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                          : 'bg-stone-800 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      {formatNum(cost)} мёда
                    </button>
                  ) : (
                    <div className="w-full py-1 px-1.5 rounded-lg bg-stone-900 text-stone-400 text-[10px] flex items-center gap-1 leading-tight">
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

      {/* Milestone Legend for Unlocked / Next Abilities */}
      <div className="pt-2 border-t border-amber-500/20 space-y-2">
        <div className="text-xs font-bold text-amber-300/90">
          Вехи способностей (10 / 25 / 50 уровень)
        </div>
        <div className="space-y-1.5">
          {SKILL_TREE_NODES.map((node) => {
            const lvl = getSkillLevel(save, node.id);
            if (lvl === 0 && !isSkillUnlocked(save, node.id)) return null;
            return (
              <div
                key={`mile-${node.id}`}
                className="p-2 rounded-lg bg-stone-900/70 border border-stone-800 text-[11px]"
              >
                <div className="font-bold text-amber-100 mb-1">
                  {node.name} (Ур. {lvl})
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-amber-200/75">
                  {node.milestones.map((m) => {
                    const reached = lvl >= m.level;
                    return (
                      <span
                        key={m.level}
                        className={
                          reached
                            ? 'text-emerald-300 font-semibold'
                            : 'text-stone-400'
                        }
                      >
                        {reached ? '✓ ' : ''}Ур.{m.level}: {m.title} ({m.description})
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
