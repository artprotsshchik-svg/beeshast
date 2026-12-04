import React from 'react';
import { ArrowRight } from 'lucide-react';
import { BEE_SPECIES_LIST } from '../game/catalog';
import { BackpackSvgIcon, BeeAvatarIcon, HoneyJarIcon, ToolSvgIcon } from './Icons';

interface TitleScreenProps {
  onStart: () => void;
  hasSavedProgress: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  hasSavedProgress,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none bg-gradient-to-r from-[#0A140E]/82 via-[#0A140E]/42 to-transparent">
      {/* Main Hero & Unboxed Loop Overview */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 my-auto max-w-6xl w-full mx-auto">
        <div className="max-w-xl pointer-events-auto space-y-6">
          {/* Swarm Roster Preview Strip */}
          <div className="inline-flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center backdrop-blur-xs">
              <HoneyJarIcon className="w-6 h-6" />
            </div>
            <div className="flex items-center -space-x-1.5">
              {BEE_SPECIES_LIST.slice(0, 6).map((sp) => (
                <BeeAvatarIcon
                  key={sp.id}
                  speciesId={sp.id}
                  className="w-9 h-9 ring-2 ring-[#0A140E]/80 rounded-xl shadow-md"
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-display font-extrabold text-5xl sm:text-6xl md:text-7xl tracking-tight leading-[0.95] text-white [text-wrap:balance] drop-shadow-[0_6px_24px_rgba(0,0,0,0.5)]">
              Рой <span className="text-[#FACC15]">и Мёд</span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg font-medium text-emerald-50/85 max-w-md leading-relaxed">
              Собирайте пыльцу с 17 цветочных полей, перерабатывайте мёд у улья, выводите редких пчёл и открывайте горные ярусы.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="group inline-flex items-center gap-3 px-7 py-3.5 rounded-xl bss-gloss bg-gradient-to-b from-[#FDE047] to-[#EA8C00] hover:brightness-105 active:translate-y-0.5 text-[#1F150A] border-[1.5px] border-[#78350F] font-display font-extrabold text-lg shadow-[0_10px_28px_rgba(245,158,11,0.38)] transition-[transform,filter] duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              <span>{hasSavedProgress ? 'Продолжить игру' : 'Начать сбор'}</span>
              <ArrowRight className="w-5 h-5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* Clean Unboxed 3-Step Loop Guide (BSS Charcoal Bar Surface) */}
        <div className="hidden md:block w-full max-w-[340px] bss-bar-shell rounded-2xl p-5 pointer-events-auto shrink-0 text-white">
          <div className="text-[11px] font-display font-bold tracking-widest text-[#FDE047] uppercase mb-3">
            Игровой цикл
          </div>
          <div className="divide-y divide-white/10">
            <div className="flex items-center gap-3.5 py-3 first:pt-0">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center shrink-0">
                <ToolSvgIcon toolId="rake" className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">
                  1. Собирай пыльцу
                </div>
                <div className="text-xs text-slate-300/85">
                  Инструмент работает перед героем
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 py-3">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center shrink-0">
                <BackpackSvgIcon backpackId="backpack" className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">
                  2. Заполняй рюкзак
                </div>
                <div className="text-xs text-slate-300/85">
                  От базовой сумки до топ-ёмкостей
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 py-3 last:pb-0">
              <div className="w-10 h-10 rounded-xl bg-white/8 border border-white/10 flex items-center justify-center shrink-0">
                <HoneyJarIcon className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">
                  3. Вари мёд у Улья [E]
                </div>
                <div className="text-xs text-slate-300/85">
                  Выводи пчёл и открывай поля горы
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex items-center justify-between text-xs font-medium text-emerald-100/75 hud-text-shadow pointer-events-none max-w-6xl w-full mx-auto">
        <span className="hidden md:inline">
          WASD / стрелки — движение (клик-ходьба в настройках) · Авто-сбор на поле · [E] у улья — сделать мёд · [F] — объекты
        </span>
        <span className="md:hidden">
          Тап по экрану — ходьба · У улья кнопка «Сделать мёд»
        </span>
      </div>
    </div>
  );
};
