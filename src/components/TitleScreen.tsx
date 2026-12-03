import React from 'react';
import { BEE_SPECIES_LIST } from '../game/catalog';
import { BeeAvatarIcon, HoneyJarIcon, ToolSvgIcon, BackpackSvgIcon } from './Icons';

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
      {/* Main Hero Row */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pt-2 md:pt-4">
        <div className="max-w-xl pointer-events-auto">
          <div className="inline-flex items-center gap-2 mb-3">
            <HoneyJarIcon className="w-10 h-10 drop-shadow" />
            {BEE_SPECIES_LIST.slice(0, 7).map((sp) => (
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
              fontWeight="800"
              fontSize="16"
              fill="#FFFBEB"
              stroke="#2D1B0E"
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              Собери пыльцу в рюкзак · Отнеси в Улей · Улучши инструмент
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-4 mt-2">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="px-9 py-4 rounded-2xl bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 active:translate-y-0.5 text-[#3B2313] font-display font-extrabold text-xl shadow-[0_6px_0_#92400E,0_12px_28px_rgba(45,27,14,0.35)] border-[3px] border-[#78350F] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              {hasSavedProgress ? 'Продолжить игру' : 'Начать сбор'}
            </button>
          </div>
        </div>

        {/* Procedural BSS Cycle Preview Plaque */}
        <div className="hidden md:block w-full max-w-[360px] rounded-3xl border-[3px] border-[#92400E] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb p-4 shadow-[0_6px_0_rgba(146,64,14,0.4),0_18px_40px_rgba(45,27,14,0.32)] pointer-events-auto shrink-0 text-[#3B2313]">
          <div className="text-xs font-display font-extrabold tracking-wider text-[#92400E] mb-3 uppercase">
            Как играть
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border-[2px] border-[#D97706]">
              <ToolSvgIcon toolId="rake" className="w-9 h-9 shrink-0" />
              <div>
                <div className="font-display font-extrabold text-[#3B2313]">1. Собирай пыльцу</div>
                <div className="text-xs font-semibold text-[#78350F]">Инструмент бьёт зоной перед тобой</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border-[2px] border-[#D97706]">
              <BackpackSvgIcon backpackId="backpack" className="w-9 h-9 shrink-0" />
              <div>
                <div className="font-display font-extrabold text-[#3B2313]">2. Заполняй рюкзак</div>
                <div className="text-xs font-semibold text-[#78350F]">От Сумки на 200 до Компрессора</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border-[2px] border-[#D97706]">
              <HoneyJarIcon className="w-9 h-9 shrink-0" />
              <div>
                <div className="font-display font-extrabold text-[#3B2313]">3. Вари мёд у Улья [E]</div>
                <div className="text-xs font-semibold text-[#78350F]">Выводи новых пчёл и открывай поля</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom safe margin */}
      <div className="flex items-center justify-between text-xs md:text-sm font-bold text-white text-stroke-sm pointer-events-none">
        <span className="hidden md:inline">
          WASD / стрелки / клик — движение · Авто-сбор перед героем · [E] у улья — сделать мёд
        </span>
        <span className="md:hidden">
          Тап по экрану — ходьба · Авто-сбор пыльцы · У улья кнопка «Сделать мёд»
        </span>
      </div>
    </div>
  );
};
