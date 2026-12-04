import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { BEE_SPECIES_LIST } from '../game/catalog';
import { BackpackSvgIcon, BeeAvatarIcon, HoneyJarIcon, ToolSvgIcon } from './Icons';
import { Button, Panel } from './ui';

interface TitleScreenProps {
  onStart: () => void;
  hasSavedProgress: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  hasSavedProgress,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none bg-gradient-to-r from-[#120A05]/85 via-[#1C1009]/48 to-transparent"
    >
      {/* Main Hero & Unboxed Loop Overview */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 my-auto max-w-6xl w-full mx-auto">
        <div className="max-w-xl pointer-events-auto space-y-6">
          {/* Swarm Roster Preview Strip */}
          <div className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#2B1A10]/90 border-2 border-[#F5B731]/75 flex items-center justify-center shadow-md">
              <HoneyJarIcon className="w-6 h-6" />
            </div>
            <div className="flex items-center -space-x-1.5">
              {BEE_SPECIES_LIST.slice(0, 6).map((sp) => (
                <BeeAvatarIcon
                  key={sp.id}
                  speciesId={sp.id}
                  className="w-9 h-9 ring-2 ring-[#2B1A10] rounded-xl shadow-md"
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-display font-extrabold text-5xl sm:text-6xl md:text-7xl tracking-tight leading-[0.95] text-[#FFF4D6] [text-wrap:balance] drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
              Рой <span className="text-[#FFC83D]">и Мёд</span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg font-medium text-[#FFF4D6]/90 max-w-md leading-relaxed hud-text-shadow">
              Собирайте пыльцу с 17 цветочных полей, перерабатывайте мёд у улья, выводите редких пчёл и открывайте горные ярусы.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button
              data-start="true"
              variant="buy"
              size="lg"
              onClick={onStart}
              className="group px-7 py-3.5 text-lg shadow-[0_10px_28px_rgba(255,200,61,0.38)]"
            >
              <span>{hasSavedProgress ? 'Продолжить игру' : 'Начать сбор'}</span>
              <ArrowRight className="w-5 h-5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Button>
          </div>
        </div>

        {/* Clean Unboxed 3-Step Loop Guide (Chunky Game UI Card) */}
        <Panel
          radius="xl"
          className="hidden md:flex w-full max-w-[350px] pointer-events-auto shrink-0"
          header={
            <div className="text-xs font-display font-extrabold tracking-widest text-[#FFC83D] uppercase">
              Игровой цикл
            </div>
          }
        >
          <div className="p-5 divide-y divide-[#6E4B2E]/65">
            <div className="flex items-center gap-3.5 py-3 first:pt-0">
              <div className="w-11 h-11 rounded-xl bg-[#3B2616] border border-[#6E4B2E] flex items-center justify-center shrink-0">
                <ToolSvgIcon toolId="rake" className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-[#FFF4D6]">
                  1. Собирай пыльцу
                </div>
                <div className="text-xs text-[#CDB68A]">
                  Инструмент работает перед героем
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 py-3">
              <div className="w-11 h-11 rounded-xl bg-[#3B2616] border border-[#6E4B2E] flex items-center justify-center shrink-0">
                <BackpackSvgIcon backpackId="backpack" className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-[#FFF4D6]">
                  2. Заполняй рюкзак
                </div>
                <div className="text-xs text-[#CDB68A]">
                  От базовой сумки до топ-ёмкостей
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 py-3 last:pb-0">
              <div className="w-11 h-11 rounded-xl bg-[#3B2616] border border-[#6E4B2E] flex items-center justify-center shrink-0">
                <HoneyJarIcon className="w-7 h-7" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-[#FFF4D6]">
                  3. Вари мёд у Улья [E]
                </div>
                <div className="text-xs text-[#CDB68A]">
                  Выводи пчёл и открывай поля горы
                </div>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* Bottom Controls Strip */}
      <div className="flex items-center justify-between text-xs font-medium text-[#FFF4D6]/80 hud-text-shadow pointer-events-none max-w-6xl w-full mx-auto">
        <span className="hidden md:inline">
          WASD / стрелки — движение (клик-ходьба в настройках) · Авто-сбор на поле · [E] у улья — сделать мёд · [F] — объекты
        </span>
        <span className="md:hidden">
          Тап по экрану — ходьба · У улья кнопка «Сделать мёд»
        </span>
      </div>
    </motion.div>
  );
};
