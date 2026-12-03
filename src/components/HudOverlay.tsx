import React from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Sparkles,
  Egg,
  GitBranch,
  Wrench,
  Crown,
  Flame,
} from 'lucide-react';
import { formatNum } from '../game/logic';
import type { HudSnapshot, TabBadgeCounts } from '../game/types';
import { HoneyJarIcon, PollenFlowerIcon } from './Icons';

export type WorkshopTab = 'swarm' | 'upgrades' | 'gear' | 'queen';

interface HudOverlayProps {
  hud: HudSnapshot;
  tabBadges: TabBadgeCounts;
  activeTab: WorkshopTab | null;
  onToggleTab: (tab: WorkshopTab) => void;
  onConvert: () => void;
  onSwing: () => void;
  onPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TAB_META: Array<{
  id: WorkshopTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'swarm', label: 'Яйца, Рой и Слияние', Icon: Egg },
  { id: 'upgrades', label: 'Дерево умений', Icon: GitBranch },
  { id: 'gear', label: 'Сачки и Снаряжение', Icon: Wrench },
  { id: 'queen', label: 'Новая королева (Престиж)', Icon: Crown },
];

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  tabBadges,
  activeTab,
  onToggleTab,
  onConvert,
  onSwing,
  onPause,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Cluster: Honey, Pollen, Combo, Zone */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3 pointer-events-auto">
          {/* Honey Jar Readout */}
          <div className="flex items-center gap-2 bg-[#261B0E]/92 border border-amber-500/40 rounded-xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-lg">
            <HoneyJarIcon className="w-6 h-6 md:w-7 md:h-7 shrink-0" />
            <div>
              <div className="text-[10px] md:text-[11px] font-bold text-amber-300/90 leading-none">
                МЁД
              </div>
              <div
                data-testid="hud-honey"
                className="font-display font-bold text-lg md:text-2xl text-amber-200 font-mono-num leading-tight"
              >
                {formatNum(hud.honey)}
              </div>
            </div>
            {hud.royalJelly > 0 && (
              <div
                className="pl-2 ml-1 border-l border-amber-500/25 flex items-center gap-1 text-fuchsia-300"
                title="Королевское желе"
              >
                <Crown className="w-3.5 h-3.5" />
                <span className="font-mono-num font-bold text-xs md:text-sm">
                  {hud.royalJelly}
                </span>
              </div>
            )}
          </div>

          {/* Pollen Counter + Desktop Convert Button */}
          <div className="flex items-center gap-2.5 bg-[#261B0E]/92 border border-amber-500/40 rounded-xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-lg">
            <PollenFlowerIcon className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
            <div>
              <div className="text-[10px] md:text-[11px] font-bold text-amber-100 leading-none">
                ПЫЛЬЦА
              </div>
              <div
                data-testid="hud-pollen"
                className="font-display font-bold text-base md:text-xl text-amber-200 font-mono-num leading-tight"
              >
                {formatNum(hud.pollen)}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onConvert();
              }}
              disabled={hud.pollen < 1}
              className={`hidden md:inline-flex px-3 py-2 rounded-lg font-display font-bold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                hud.pollen >= 1
                  ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 border border-stone-950'
                  : 'bg-stone-800 text-stone-500 border border-stone-700 cursor-not-allowed'
              }`}
            >
              {hud.converting ? 'Переработка...' : 'В мёд [E]'}
            </button>
          </div>

          {/* Live Combo Indicator */}
          {hud.comboHits > 0 && (
            <div
              data-testid="hud-combo"
              className="flex flex-col justify-center bg-[#261B0E]/92 border border-amber-400/60 rounded-xl px-2.5 py-1.5 shadow-lg min-w-[82px]"
            >
              <div className="flex items-center gap-1 text-xs md:text-sm font-display font-bold text-amber-300 font-mono-num leading-none">
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <span>x{hud.comboMult.toFixed(1)}</span>
              </div>
              <div className="w-full h-1 bg-stone-800 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Zone & Swarm Readout (clean unboxed text with separators) */}
          <div className="hidden lg:flex items-center gap-2 text-sm font-bold text-amber-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] px-2">
            <span data-testid="hud-zone">{hud.locationName}</span>
            <span aria-hidden="true">·</span>
            <span data-testid="hud-coeff" className="font-mono-num text-amber-300">
              Коэф. x{hud.gatherCoeff.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">Пчёл: {hud.beeCount}</span>
          </div>
        </div>

        {/* Top-Right Cluster: Audio / Pause */}
        <div className="flex items-start gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-xl bg-[#261B0E]/92 border border-amber-500/40 text-amber-100 hover:bg-[#3A2916] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Пауза"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-xl bg-[#261B0E]/92 border border-amber-500/40 text-amber-100 hover:bg-[#3A2916] transition-colors cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Active Buffs Strip (only when buffs are running) */}
      {(hud.activeBuffs.hasteSec > 0 ||
        hud.activeBuffs.honeyMarkSec > 0 ||
        hud.activeBuffs.vortexSec > 0) && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] self-start mt-1">
          {hud.activeBuffs.hasteSec > 0 && (
            <span className="inline-flex items-center gap-1 text-yellow-300">
              <Sparkles className="w-3.5 h-3.5" />
              Ускорение {hud.activeBuffs.hasteSec.toFixed(1)}с
            </span>
          )}
          {hud.activeBuffs.honeyMarkSec > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              Медовая метка {hud.activeBuffs.honeyMarkSec.toFixed(1)}с
            </span>
          )}
          {hud.activeBuffs.vortexSec > 0 && (
            <span className="inline-flex items-center gap-1 text-purple-300">
              <Sparkles className="w-3.5 h-3.5" />
              Вихрь x2 {hud.activeBuffs.vortexSec.toFixed(1)}с
            </span>
          )}
        </div>
      )}

      {/* Bottom Perimeter Dock */}
      <div className="flex items-end justify-between gap-2 mt-auto">
        {/* Left Action Button: Big "В мёд" touch button on mobile (tap meadow to swing), Desktop key-hint swing */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onConvert();
            }}
            disabled={hud.pollen < 1}
            className={`md:hidden min-h-[48px] px-5 py-2.5 rounded-2xl font-display font-bold text-base shadow-xl whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              hud.pollen >= 1
                ? 'bg-amber-400 active:bg-amber-300 text-stone-950 border-stone-950'
                : 'bg-[#261B0E]/90 text-stone-400 border-stone-700 cursor-not-allowed'
            }`}
          >
            {hud.converting ? 'В мёд...' : 'В мёд'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSwing();
            }}
            className="hidden md:inline-flex px-4 py-2.5 rounded-xl bg-[#261B0E]/92 hover:bg-[#3B2A15] border border-amber-500/45 text-amber-100 font-display font-bold text-sm shadow-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Взмах сачком [Пробел]
          </button>
        </div>

        {/* Right Icon Navigation Tabs with Purchase Badges (zero truncation!) */}
        <nav
          aria-label="Меню улучшений"
          className="flex items-center gap-1 bg-[#21170C]/95 border border-amber-500/40 rounded-2xl p-1.5 shadow-xl pointer-events-auto shrink-0"
        >
          {TAB_META.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const badge = tabBadges[id];
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTab(id);
                }}
                className={`relative w-10 h-10 md:w-12 md:h-11 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-amber-100 hover:bg-amber-900/45'
                }`}
              >
                <Icon className="w-5 h-5" />
                {badge > 0 && (
                  <span
                    data-testid={`badge-${id}`}
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-stone-950 border border-[#21170C] font-mono-num font-extrabold text-[10px] flex items-center justify-center leading-none"
                  >
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
