import React from 'react';
import { formatNum } from '../game/logic';
import type { GameSaveState } from '../game/types';

interface PauseModalProps {
  save: GameSaveState;
  onResume: () => void;
  onTitle: () => void;
  onReset: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  save,
  onResume,
  onTitle,
  onReset,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-stone-950/65"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#21170C] border-2 border-amber-500/50 p-6 shadow-2xl text-amber-50">
        <h2
          id="pause-title"
          className="font-display font-bold text-2xl text-amber-300 mb-1"
        >
          Пауза
        </h2>
        <p className="text-sm text-amber-100/75 mb-5">
          Прогресс автоматически сохраняется на этом устройстве.
        </p>

        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="p-3 rounded-xl bg-stone-900/80 border border-amber-500/20">
            <div className="text-[11px] font-bold text-amber-300/80">МЁД</div>
            <div className="font-display font-bold text-lg font-mono-num">
              {formatNum(save.honey)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-stone-900/80 border border-amber-500/20">
            <div className="text-[11px] font-bold text-amber-300/80">ПЧЁЛ</div>
            <div className="font-display font-bold text-lg font-mono-num">
              {save.bees.length}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-stone-900/80 border border-amber-500/20">
            <div className="text-[11px] font-bold text-amber-300/80">АБИЛОК</div>
            <div className="font-display font-bold text-lg font-mono-num">
              {save.stats.abilitiesTriggered}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-bold text-base cursor-pointer"
          >
            Продолжить
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-100 font-display font-semibold text-sm cursor-pointer"
          >
            На главный экран
          </button>
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/30 text-rose-200 font-display font-semibold text-sm cursor-pointer"
          >
            Сбросить прогресс
          </button>
        </div>
      </div>
    </div>
  );
};
