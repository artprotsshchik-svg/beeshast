import React from 'react';
import {
  formatNum,
  getBackpackCapacity,
  getCurrentTool,
  getPlayerStatSummary,
} from '../game/logic';
import type { GameSaveState } from '../game/types';
import {
  BackpackSvgIcon,
  BeeAvatarIcon,
  BeltSvgIcon,
  BootsSvgIcon,
  HoneyJarIcon,
  MaskSvgIcon,
  ToolSvgIcon,
} from './Icons';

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
  const tool = getCurrentTool(save);
  const capacity = getBackpackCapacity(save);
  const stats = getPlayerStatSummary(save);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#120A05]/96 bg-honeycomb border-2 border-amber-400/85 overflow-hidden shadow-[0_20px_56px_rgba(0,0,0,0.85)] text-white my-auto">
        <div className="px-6 py-4 border-b-2 border-amber-400/35 bg-[#0D0703] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HoneyJarIcon className="w-7 h-7" />
            <h2
              id="pause-title"
              className="font-display font-bold text-2xl text-amber-300"
            >
              Пауза
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <ToolSvgIcon toolId={tool.id} className="w-7 h-7" />
            <BackpackSvgIcon backpackId={save.backpackId} className="w-7 h-7" />
            {save.maskId && <MaskSvgIcon maskId={save.maskId} className="w-7 h-7" />}
            {save.bootsId && <BootsSvgIcon bootsId={save.bootsId} className="w-7 h-7" />}
            {save.beltId && <BeltSvgIcon beltId={save.beltId} className="w-7 h-7" />}
          </div>
        </div>

        <div className="p-6 pt-4">
          <p className="text-sm text-amber-50/90 mb-3.5">
            Собирайте пыльцу с цветов, следите за объёмом рюкзака и возвращайтесь к Улью, чтобы сделать мёд.
          </p>

          {/* Active Swarm Portraits Strip */}
          <div className="flex items-center gap-1.5 flex-wrap mb-4">
            {save.bees.slice(0, 8).map((bee) => (
              <BeeAvatarIcon
                key={bee.uid}
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-9 h-9"
              />
            ))}
            {save.bees.length > 8 && (
              <span className="px-2 py-1 rounded-xl bg-[#1E120A] border border-amber-400/40 text-xs font-num font-bold text-amber-300">
                +{save.bees.length - 8}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 mb-2.5">
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">МЁД</div>
              <div className="font-display font-bold text-lg font-num text-white">
                {formatNum(save.honey)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">РЮКЗАК</div>
              <div className="font-display font-bold text-sm font-num text-white">
                {formatNum(save.pollen)}/{formatNum(capacity)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[#1E120A] border-2 border-amber-400/35">
              <div className="text-[11px] font-extrabold text-amber-300">ПЧЁЛ</div>
              <div className="font-display font-bold text-lg font-num text-white">
                {save.bees.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-5 text-xs font-num">
            <div className="px-2.5 py-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between">
              <span className="text-amber-200/80">Защита</span>
              <span className="font-extrabold text-emerald-300">
                {Math.round(stats.defenseRatio * 100)}%
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between">
              <span className="text-amber-200/80">Квестов</span>
              <span className="font-extrabold text-white">
                {save.stats.questsCompleted ?? 0}
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-[#180F08] border border-amber-400/25 flex items-center justify-between">
              <span className="text-amber-200/80">Мобов</span>
              <span className="font-extrabold text-rose-300">
                {save.stats.mobsDefeated ?? 0}
              </span>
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
