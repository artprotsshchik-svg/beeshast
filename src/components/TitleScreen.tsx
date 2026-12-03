import React from 'react';
import { BeeAvatarIcon, HoneyJarIcon } from './Icons';

interface TitleScreenProps {
  onStart: () => void;
  hasSavedProgress: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  hasSavedProgress,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Upper calm sky region: Emblem + Primary CTA */}
      <div className="max-w-2xl pt-2 md:pt-4 pointer-events-auto">
        <div className="inline-flex items-center gap-3 mb-3">
          <HoneyJarIcon className="w-9 h-9 drop-shadow" />
          <BeeAvatarIcon speciesId="basic" className="w-9 h-9 drop-shadow" />
          <BeeAvatarIcon speciesId="shocked" className="w-9 h-9 drop-shadow" />
        </div>

        <svg
          viewBox="0 0 540 105"
          className="w-full max-w-[460px] h-auto mb-4 drop-shadow-[0_6px_14px_rgba(20,14,6,0.45)]"
          role="img"
          aria-label="Рой и Мёд"
        >
          <text
            x="6"
            y="72"
            fontFamily="Rubik, sans-serif"
            fontWeight="800"
            fontSize="74"
            fill="#FDE047"
            stroke="#291A08"
            strokeWidth="10"
            paintOrder="stroke fill"
            letterSpacing="-1"
          >
            РОЙ И МЁД
          </text>
          <text
            x="10"
            y="98"
            fontFamily="Manrope, sans-serif"
            fontWeight="700"
            fontSize="17"
            fill="#FFFBEB"
            stroke="#1C1917"
            strokeWidth="4.5"
            paintOrder="stroke fill"
          >
            Бегите по полянам · Собирайте пыльцу · Развивайте рой
          </text>
        </svg>

        <div className="flex flex-wrap items-center gap-4 mt-2">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-stone-950 font-display font-bold text-lg shadow-[0_6px_0_#92400E] border-2 border-stone-950 transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            {hasSavedProgress ? 'Продолжить забег' : 'Начать сбор'}
          </button>
        </div>
      </div>

      {/* Bottom safe margin: single flat borderless control hint */}
      <div className="flex items-center justify-between text-xs md:text-sm font-semibold text-amber-50 text-stroke-sm pointer-events-none">
        <span className="hidden md:inline">
          WASD или стрелки — движение по поляне · Пробел или клик — взмах сачком · E — в мёд · P — пауза
        </span>
        <span className="md:hidden">
          Тап по поляне — взмах сачком · Проведите пальцем — движение · Кнопка «В мёд» — переработка
        </span>
      </div>
    </div>
  );
};
