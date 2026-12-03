import React from 'react';
import { TITLE_MEADOW_IMAGE } from '../assets/gameImages';
import { formatNum } from '../game/logic';
import type { GameSaveState } from '../game/types';
import { BeeAvatarIcon } from './Icons';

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
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#120A05]/96 bg-honeycomb border-2 border-amber-400/85 overflow-hidden shadow-[0_20px_56px_rgba(0,0,0,0.85)] text-white my-auto">
        <div className="relative h-28 w-full overflow-hidden border-b-2 border-amber-400/40">
          <img
            src={TITLE_MEADOW_IMAGE}
            alt="Пасека и цветочные поля"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120A05] via-[#120A05]/30 to-transparent" />
          <h2
            id="pause-title"
            className="absolute bottom-2.5 left-6 font-display font-bold text-2xl text-amber-300 drop-shadow"
          >
            Пауза
          </h2>
        </div>

        <div className="p-6 pt-4">
          <p className="text-sm text-amber-50/90 mb-3.5">
            Собирайте нектар на огороженных полях и сдавайте пыльцу в сотовый Улей в центре.
          </p>

          {/* Active Swarm Portraits Strip */}
          <div className="flex items-center gap-1.5 flex-wrap mb-4">
            {save.bees.slice(0, 7).map((bee) => (
              <BeeAvatarIcon
                key={bee.uid}
                speciesId={bee.speciesId}
                className="w-9 h-9"
              />
            ))}
            {save.bees.length > 7 && (
              <span className="px-2 py-1 rounded-xl bg-[#1E120A] border border-amber-400/40 text-xs font-num font-bold text-amber-300">
                +{save.bees.length - 7}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 mb-5">
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">МЁД</div>
              <div className="font-display font-bold text-lg font-num text-white">
                {formatNum(save.honey)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">ПЧЁЛ</div>
              <div className="font-display font-bold text-lg font-num text-white">
                {save.bees.length}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">АБИЛОК</div>
              <div className="font-display font-bold text-lg font-num text-white">
                {save.stats.abilitiesTriggered}
              </div>
            </div>
          </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#120A05] font-display font-extrabold text-base cursor-pointer"
          >
            Продолжить
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 rounded-2xl bg-stone-800 hover:bg-stone-700 text-amber-100 font-display font-semibold text-sm cursor-pointer"
          >
            На главный экран
          </button>
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2.5 rounded-2xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/30 text-rose-200 font-display font-semibold text-sm cursor-pointer"
          >
            Сбросить прогресс
          </button>
          </div>
        </div>
      </div>
    </div>
  );
};
