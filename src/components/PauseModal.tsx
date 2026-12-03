import React from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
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
  onToggleMute?: () => void;
  onToggleScreenShake?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  save,
  onResume,
  onTitle,
  onReset,
  onToggleMute,
  onToggleScreenShake,
}) => {
  const tool = getCurrentTool(save);
  const capacity = getBackpackCapacity(save);
  const stats = getPlayerStatSummary(save);
  const shakeEnabled = save.screenShake !== false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1E3A1E]/45 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb border-[3px] border-[#92400E] overflow-hidden shadow-[0_8px_0_rgba(146,64,14,0.45),0_22px_50px_rgba(45,27,14,0.4)] text-[#3B2313] my-auto">
        <div className="px-6 py-4 border-b-[3px] border-[#D97706] bg-gradient-to-b from-[#FDE68A] to-[#FCD34D] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HoneyJarIcon className="w-8 h-8" />
            <h2
              id="pause-title"
              className="font-display font-extrabold text-2xl text-white text-stroke-dark"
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

        <div className="p-5 space-y-4">
          {/* Active Swarm Portraits Strip */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {save.bees.slice(0, 8).map((bee) => (
              <BeeAvatarIcon
                key={bee.uid}
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-9 h-9"
              />
            ))}
            {save.bees.length > 8 && (
              <span className="px-2.5 py-1 rounded-xl bg-white border-2 border-[#D97706] text-xs font-num font-extrabold text-[#92400E]">
                +{save.bees.length - 8}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Мёд</div>
              <div className="font-display font-extrabold text-lg font-num text-[#3B2313]">
                {formatNum(save.honey)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Рюкзак</div>
              <div className="font-display font-extrabold text-sm font-num text-[#3B2313] mt-0.5">
                {formatNum(save.pollen)}/{formatNum(capacity)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Пчёлы</div>
              <div className="font-display font-extrabold text-lg font-num text-[#3B2313]">
                {save.bees.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-num">
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Защита</span>
              <span className="font-extrabold text-[#047857]">
                {Math.round(stats.defenseRatio * 100)}%
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Квесты</span>
              <span className="font-extrabold text-[#3B2313]">
                {save.stats.questsCompleted ?? 0}
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Мобы</span>
              <span className="font-extrabold text-[#BE123C]">
                {save.stats.mobsDefeated ?? 0}
              </span>
            </div>
          </div>

          {/* Settings: Sound & Camera Shake */}
          {(onToggleMute || onToggleScreenShake) && (
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2">
              <div className="text-xs font-display font-extrabold text-[#92400E] uppercase tracking-wide">
                Настройки
              </div>
              <div className="grid grid-cols-2 gap-2">
                {onToggleMute && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-colors ${
                      !save.muted
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : 'bg-stone-100 border-stone-400 text-stone-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {save.muted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      <span>Звук</span>
                    </span>
                    <span>{save.muted ? 'Выкл' : 'Вкл'}</span>
                  </button>
                )}

                {onToggleScreenShake && (
                  <button
                    type="button"
                    onClick={onToggleScreenShake}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-colors ${
                      shakeEnabled
                        ? 'bg-amber-50 border-amber-500 text-amber-950'
                        : 'bg-stone-100 border-stone-400 text-stone-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Тряска</span>
                    </span>
                    <span>{shakeEnabled ? 'Вкл' : 'Выкл'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[3px] border-[#14532D] shadow-[0_4px_0_#166534] active:translate-y-0.5 font-display font-extrabold text-base cursor-pointer"
            >
              Продолжить
            </button>

            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#FEF3C7] hover:brightness-105 text-[#3B2313] border-[2.5px] border-[#92400E] shadow-[0_3px_0_rgba(146,64,14,0.3)] active:translate-y-0.5 font-display font-extrabold text-sm cursor-pointer"
            >
              На главный экран
            </button>
            <button
              type="button"
              onClick={onReset}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-b from-[#FFE4E6] to-[#FECDD3] hover:brightness-105 border-[2.5px] border-[#BE123C] text-[#881337] font-display font-extrabold text-sm cursor-pointer"
            >
              Сбросить прогресс
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
