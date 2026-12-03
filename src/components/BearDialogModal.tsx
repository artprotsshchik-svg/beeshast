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
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={bear.name}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-[#120A05] bg-honeycomb border-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
        style={{ borderColor: bear.accentColor }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#0D0703] border-b border-amber-400/25">
          <div className="flex items-center gap-3.5 min-w-0">
            <BearAvatarIcon bearId={bearId} className="w-14 h-14" />
            <div className="min-w-0">
              <div
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: bear.accentColor }}
              >
                {bear.role} · Выполнено: {view.completedCount}
              </div>
              <h2 className="font-display font-bold text-xl text-white truncate">
                {bear.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть диалог"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-amber-100 hover:bg-amber-400/20 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#1E130B] border border-amber-400/35 text-sm text-amber-50 leading-relaxed">
            «{dialogueText}»
          </div>

          {view.quest ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display font-bold text-base text-white">
                  Задание: {view.quest.title}
                </div>
                {view.isComplete && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400 text-emerald-300 text-xs font-extrabold">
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
                      className={`p-3 rounded-2xl border ${
                        done
                          ? 'bg-[#112419] border-emerald-400/60'
                          : 'bg-[#191008] border-amber-400/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className={done ? 'font-bold text-emerald-200' : 'font-bold text-amber-100'}>
                          {obj.label}
                        </span>
                        <span className="font-num font-extrabold text-white shrink-0">
                          {formatNum(cur)} / {formatNum(obj.target)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#0D0703] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-150 ${
                            done ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rewards */}
              <div className="p-3 rounded-2xl bg-[#160E07] border border-amber-400/25 space-y-1.5">
                <div className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Награда за выполнение</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs font-bold font-num">
                  {view.quest.reward.honey ? (
                    <span className="px-2.5 py-1 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200">
                      +{formatNum(view.quest.reward.honey)} мёда
                    </span>
                  ) : null}
                  {view.quest.reward.treats ? (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-400/15 border border-emerald-400/40 text-emerald-200">
                      +{view.quest.reward.treats} угощ.
                    </span>
                  ) : null}
                  {view.quest.reward.tickets ? (
                    <span className="px-2.5 py-1 rounded-xl bg-yellow-400/15 border border-yellow-400/40 text-yellow-200">
                      +{view.quest.reward.tickets} билетов
                    </span>
                  ) : null}
                  {view.quest.reward.eggId ? (
                    <span className="px-2.5 py-1 rounded-xl bg-sky-400/15 border border-sky-400/50 text-sky-200">
                      🥚 {EGG_BY_ID[view.quest.reward.eggId].name}
                    </span>
                  ) : null}
                  {view.quest.reward.starTreats ? (
                    <span className="px-2.5 py-1 rounded-xl bg-yellow-300/20 border border-yellow-300 text-yellow-200">
                      ★ Звёздное угощение ×{view.quest.reward.starTreats}
                    </span>
                  ) : null}
                  {rewardItems.map((label) => (
                    <span
                      key={label}
                      className="px-2.5 py-1 rounded-xl bg-rose-400/15 border border-rose-400/40 text-rose-200"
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
              className="px-4 py-2.5 rounded-xl bg-[#24160C] hover:bg-[#311E10] border border-amber-400/35 text-amber-100 text-xs font-display font-bold cursor-pointer"
            >
              Закрыть
            </button>
            {view.quest && view.isComplete && (
              <button
                type="button"
                onClick={() => onClaimQuest(bearId)}
                className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-[#052E16] text-xs font-display font-extrabold cursor-pointer shadow-lg"
              >
                Сдать квест и забрать награду!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
