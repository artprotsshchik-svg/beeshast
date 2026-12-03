import React from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { BEAR_BY_ID, EGG_BY_ID, HOTBAR_ITEMS } from '../game/catalog';
import { formatNum, getBearQuestView } from '../game/logic';
import type { BearId, ConsumableItemId, GameSaveState } from '../game/types';
import { BearAvatarIcon } from './Icons';

interface BearDialogModalProps {
  bearId: BearId;
  save: GameSaveState;
  onClaimQuest: (bearId: BearId) => void;
  onClose: () => void;
}

export const BearDialogModal: React.FC<BearDialogModalProps> = ({
  bearId,
  save,
  onClaimQuest,
  onClose,
}) => {
  const bear = BEAR_BY_ID[bearId];
  const view = getBearQuestView(save, bearId);

  const hasAnyProgress =
    view.objectives.some((o) => (view.progress[o.id] ?? 0) > 0 && o.type !== 'bee_count');

  const dialogueText = !view.quest
    ? `${bear.greeting} Все мои задания уже выполнены — отличная работа, пчеловод!`
    : view.isComplete
      ? view.quest.completeDialogue
      : hasAnyProgress
        ? view.quest.progressDialogue
        : view.quest.introDialogue;

  const rewardItems = view.quest?.reward.items
    ? (Object.entries(view.quest.reward.items) as Array<[ConsumableItemId, number]>)
        .filter(([, count]) => count > 0)
        .map(([itemId, count]) => {
          const meta = HOTBAR_ITEMS.find((h) => h.id === itemId);
          return `${meta?.name ?? itemId} ×${count}`;
        })
    : [];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#1E3A1E]/45 backdrop-blur-xs p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={bear.name}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb border-[3px] shadow-[0_8px_0_rgba(146,64,14,0.42),0_24px_55px_rgba(45,27,14,0.4)] overflow-hidden text-[#3B2313]"
        style={{ borderColor: bear.accentColor }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-b from-[#FDE68A] to-[#FCD34D] border-b-[3px] border-[#D97706]">
          <div className="flex items-center gap-3.5 min-w-0">
            <BearAvatarIcon bearId={bearId} className="w-14 h-14" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
                {bear.role} · Выполнено: {view.completedCount}
              </div>
              <h2 className="font-display font-extrabold text-xl text-white text-stroke-dark truncate">
                {bear.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть диалог"
            className="w-10 h-10 flex items-center justify-center rounded-2xl bg-white border-2 border-[#92400E] text-[#3B2313] hover:bg-amber-50 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="p-4 rounded-2xl bg-white border-[2.5px] border-[#D97706] text-sm font-semibold text-[#3B2313] leading-relaxed shadow-2xs">
            «{dialogueText}»
          </div>

          {view.quest ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display font-extrabold text-base text-[#3B2313]">
                  Задание: {view.quest.title}
                </div>
                {view.isComplete && (
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-emerald-500 text-white border-2 border-[#14532D] text-xs font-extrabold">
                    <Check className="w-3.5 h-3.5" />
                    Готово!
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {view.objectives.map((obj) => {
                  const cur = Math.min(obj.target, Math.floor(view.progress[obj.id] ?? 0));
                  const pct = Math.min(100, Math.round((cur / Math.max(1, obj.target)) * 100));
                  const done = cur >= obj.target;
                  return (
                    <div
                      key={obj.id}
                      className={`p-3 rounded-2xl border-2 ${
                        done
                          ? 'bg-[#ECFDF5] border-emerald-500'
                          : 'bg-white border-[#D97706]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className={done ? 'font-extrabold text-emerald-900' : 'font-extrabold text-[#3B2313]'}>
                          {obj.label}
                        </span>
                        <span className="font-num font-extrabold text-[#92400E] shrink-0">
                          {formatNum(cur)} / {formatNum(obj.target)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/30">
                        <div
                          className={`h-full transition-[width] duration-150 ${
                            done ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rewards */}
              <div className="p-3.5 rounded-2xl bg-white border-2 border-[#D97706] space-y-2">
                <div className="text-xs font-display font-extrabold text-[#92400E] uppercase tracking-wide flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Награда</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs font-extrabold font-num">
                  {view.quest.reward.honey ? (
                    <span className="px-2.5 py-1 rounded-xl bg-amber-100 border-2 border-amber-400 text-[#78350F]">
                      +{formatNum(view.quest.reward.honey)} мёда
                    </span>
                  ) : null}
                  {view.quest.reward.treats ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-100 border-2 border-emerald-400 text-emerald-900">
                      +{view.quest.reward.treats} угощ.
                    </span>
                  ) : null}
                  {view.quest.reward.tickets ? (
                    <span className="px-2.5 py-1 rounded-xl bg-yellow-100 border-2 border-yellow-400 text-amber-900">
                      +{view.quest.reward.tickets} 🎫
                    </span>
                  ) : null}
                  {view.quest.reward.eggId ? (
                    <span className="px-2.5 py-1 rounded-xl bg-sky-100 border-2 border-sky-400 text-sky-900">
                      🥚 {EGG_BY_ID[view.quest.reward.eggId].name}
                    </span>
                  ) : null}
                  {view.quest.reward.starTreats ? (
                    <span className="px-2.5 py-1 rounded-xl bg-yellow-200 border-2 border-amber-500 text-amber-950">
                      ★ Звёздное угощение ×{view.quest.reward.starTreats}
                    </span>
                  ) : null}
                  {rewardItems.map((label) => (
                    <span
                      key={label}
                      className="px-2.5 py-1 rounded-xl bg-rose-100 border-2 border-rose-400 text-rose-900"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-amber-50 border-2 border-[#92400E] text-[#3B2313] text-xs font-display font-extrabold cursor-pointer"
            >
              Закрыть
            </button>
            {view.quest && view.isComplete && (
              <button
                type="button"
                onClick={() => onClaimQuest(bearId)}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[3px] border-[#14532D] shadow-[0_3px_0_#166534] text-xs font-display font-extrabold cursor-pointer"
              >
                Забрать награду!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
