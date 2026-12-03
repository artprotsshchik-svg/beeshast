import React from 'react';
import { TITLE_MEADOW_IMAGE } from '../assets/gameImages';
import { BEE_SPECIES_LIST } from '../game/catalog';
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
      {/* Main Hero Row: Title + Bee Swarm Showcase + Framed 2.5D Meadow Key Art */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pt-2 md:pt-4">
        <div className="max-w-xl pointer-events-auto">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <HoneyJarIcon className="w-10 h-10 drop-shadow" />
            {BEE_SPECIES_LIST.map((sp) => (
              <BeeAvatarIcon
                key={sp.id}
                speciesId={sp.id}
                className="w-10 h-10 md:w-11 md:h-11 drop-shadow-md"
              />
            ))}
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
              stroke="#2D1B0E"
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
              fontSize="16"
              fill="#FFFBEB"
              stroke="#2D1B0E"
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              Сотовый Улей · Именные поля цветов · Автономный рой пчёл
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-4 mt-2">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-stone-950 font-display font-bold text-lg shadow-[0_6px_0_#92400E] border-2 border-[#2D1B0E] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              {hasSavedProgress ? 'Продолжить игру' : 'Начать сбор'}
            </button>
          </div>
        </div>

        {/* Framed 2.5D Meadow Key Art Card */}
        <div className="hidden md:block w-full max-w-[380px] rounded-3xl overflow-hidden border-3 border-amber-400/90 bg-[#120A05]/90 shadow-[0_18px_42px_rgba(0,0,0,0.65)] pointer-events-auto shrink-0">
          <div className="relative aspect-video w-full overflow-hidden">
            <img
              src={TITLE_MEADOW_IMAGE}
              alt="Поля цветов и большой сотовый улей"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#120A05] via-[#120A05]/65 to-transparent" />
            <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-extrabold text-amber-200">
              <span>Улей и 6 цветочных полей</span>
              <span className="text-emerald-300">2.5D луг</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom safe margin */}
      <div className="flex items-center justify-between text-xs md:text-sm font-semibold text-amber-50 text-stroke-sm pointer-events-none">
        <span className="hidden md:inline">
          WASD / стрелки / клик — ходьба по лугу · Авто-сбор пыльцы · E или Улей — в мёд
        </span>
        <span className="md:hidden">
          Тап или палец — ходьба по лугу · Авто-сбор пыльцы · Кнопка «В мёд»
        </span>
      </div>
    </div>
  );
};
