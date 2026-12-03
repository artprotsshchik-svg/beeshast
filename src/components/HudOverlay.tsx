import React from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Egg,
  GitBranch,
  Flame,
  Zap,
  Droplets,
  Sparkles,
  Compass,
} from 'lucide-react';
import { formatNum } from '../game/logic';
import type { HudSnapshot, TabBadgeCounts } from '../game/types';
import { CircularBuffBadge, HoneyJarIcon, PollenFlowerIcon } from './Icons';

export type WorkshopTab = 'swarm' | 'upgrades' | 'world';

interface HudOverlayProps {
  hud: HudSnapshot;
  tabBadges: TabBadgeCounts;
  activeTab: WorkshopTab | null;
  onToggleTab: (tab: WorkshopTab) => void;
  onOpenWorldTab: () => void;
  onConvert: () => void;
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
  { id: 'world', label: 'Биомы мира', Icon: Compass },
];

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  tabBadges,
  activeTab,
  onToggleTab,
  onOpenWorldTab,
  onConvert,
  onPause,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* Top-Left Cluster: Honey, Pollen, Combo, Biome & Mini-Biome Compass */}
        <div className="flex flex-wrap items-center gap-2 md:gap-2.5 pointer-events-auto">
          {/* Honey Jar Readout */}
          <div className="flex items-center gap-2 bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-400/80 rounded-2xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
            <HoneyJarIcon className="w-6 h-6 md:w-7 md:h-7 shrink-0" />
            <div>
              <div className="text-[10px] font-extrabold tracking-wider text-amber-300 leading-none">
                МЁД
              </div>
              <div
                data-testid="hud-honey"
                className="font-display font-bold text-lg md:text-2xl text-white font-num leading-tight"
              >
                {formatNum(hud.honey)}
              </div>
            </div>
          </div>

          {/* Pollen Counter + Desktop Convert Button */}
          <div className="flex items-center gap-2.5 bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-400/80 rounded-2xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
            <PollenFlowerIcon className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
            <div>
              <div className="text-[10px] font-extrabold tracking-wider text-yellow-200 leading-none">
                ПЫЛЬЦА
              </div>
              <div
                data-testid="hud-pollen"
                className="font-display font-bold text-base md:text-xl text-yellow-300 font-num leading-tight"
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
              className={`hidden md:inline-flex px-3.5 py-2 rounded-xl font-display font-extrabold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                hud.pollen >= 1
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05] border-2 border-[#FEF08A]/70 shadow-md'
                  : 'bg-[#2B1D13] text-amber-200/65 border border-amber-500/25 cursor-not-allowed'
              }`}
            >
              {hud.converting ? 'Переработка...' : 'В мёд [E]'}
            </button>
          </div>

          {/* Live Combo Indicator */}
          {hud.comboHits > 0 && (
            <div
              data-testid="hud-combo"
              className="flex flex-col justify-center bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-300 rounded-2xl px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] min-w-[84px]"
            >
              <div className="flex items-center gap-1 text-xs md:text-sm font-display font-extrabold text-amber-300 font-num leading-none">
                <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                <span>x{hud.comboMult.toFixed(1)}</span>
              </div>
              <div className="w-full h-1.5 bg-[#2B1D13] rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-amber-300 transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Biome & Mini-Biome Field 2D Compass */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenWorldTab();
            }}
            className="hidden sm:flex items-center gap-2.5 bg-[#120A05]/95 bg-honeycomb hover:bg-[#1E120A] backdrop-blur-sm border-2 border-amber-400/75 rounded-2xl px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer transition-colors text-left"
          >
            <Compass className="w-4 h-4 text-amber-300 shrink-0" />
            <div>
              <div
                data-testid="hud-zone"
                className="text-xs font-display font-bold text-white leading-tight flex items-center gap-1.5"
              >
                <span>{hud.locationName}</span>
                <span className="text-amber-300 font-num">
                  · ({hud.worldMeters.x}, {hud.worldMeters.y}) · Пчёл {hud.beeCount}
                </span>
              </div>
              <div className="text-[11px] font-bold text-emerald-300 leading-tight mt-0.5">
                {hud.miniBiomeName} · <span className="text-amber-100">{hud.biomeBonusLabel}</span>
              </div>
            </div>
          </button>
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
            className="w-11 h-11 flex items-center justify-center rounded-2xl bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-400/80 text-white hover:bg-[#24160C] transition-colors cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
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
            className="w-11 h-11 flex items-center justify-center rounded-2xl bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-400/80 text-white hover:bg-[#24160C] transition-colors cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Top-Center Event Banner + Bear Boss Bar */}
      <div className="flex flex-col items-center gap-2 pointer-events-none my-auto mt-3">
        {hud.banner && (
          <div
            key={hud.banner.id}
            data-testid="top-banner"
            className="bg-[#120A05]/96 bg-honeycomb backdrop-blur-md border-2 rounded-2xl px-5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)] text-center max-w-md"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-extrabold text-base md:text-xl leading-tight"
              style={{ color: hud.banner.color }}
            >
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="text-xs font-bold text-white mt-0.5">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        )}

        {hud.bearBoss && hud.bearBoss.active && hud.bearBoss.hp > 0 && (
          <div className="bg-[#120A05]/96 backdrop-blur-sm border-2 border-amber-400/80 rounded-2xl px-4 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] w-64">
            <div className="flex items-center justify-between text-xs font-bold text-amber-200 mb-1">
              <span>Босс-Медведь (Ур. {hud.bearBoss.level})</span>
              <span className="font-num text-white">
                {Math.round(hud.bearBoss.hp)} / {hud.bearBoss.maxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-[#2B1D13] rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-[width] duration-100"
                style={{
                  width: `${Math.round((hud.bearBoss.hp / hud.bearBoss.maxHp) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Circular Countdown Buff Plaques (Left Side) */}
      {(hud.activeBuffs.hasteSec > 0 ||
        hud.activeBuffs.honeyMarkSec > 0 ||
        hud.activeBuffs.vortexSec > 0) && (
        <div className="flex flex-wrap items-center gap-2 self-start mb-2">
          {hud.activeBuffs.hasteSec > 0 && (
            <CircularBuffBadge
              label="Ускорение"
              sec={hud.activeBuffs.hasteSec}
              maxSec={hud.activeBuffs.hasteMax}
              color="#FBBF24"
              icon={<Zap className="w-4 h-4 text-yellow-300" />}
            />
          )}
          {hud.activeBuffs.honeyMarkSec > 0 && (
            <CircularBuffBadge
              label="Мёд +50%"
              sec={hud.activeBuffs.honeyMarkSec}
              maxSec={hud.activeBuffs.honeyMarkMax}
              color="#F59E0B"
              icon={<Droplets className="w-4 h-4 text-amber-400" />}
            />
          )}
          {hud.activeBuffs.vortexSec > 0 && (
            <CircularBuffBadge
              label="Вихрь x2"
              sec={hud.activeBuffs.vortexSec}
              maxSec={hud.activeBuffs.vortexMax}
              color="#C084FC"
              icon={<Sparkles className="w-4 h-4 text-purple-300" />}
            />
          )}
        </div>
      )}

      {/* Bottom Perimeter Dock: Convert Button + 4 Large Rounded Icon Buttons */}
      <div className="flex items-end justify-between gap-2 mt-auto">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onConvert();
            }}
            disabled={hud.pollen < 1}
            className={`md:hidden min-h-[52px] px-5 py-2.5 rounded-2xl font-display font-extrabold text-base shadow-xl whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              hud.pollen >= 1
                ? 'bg-amber-400 active:bg-amber-300 text-[#120A05] border-[#FEF08A]/70'
                : 'bg-[#120A05]/95 text-amber-200/65 border-amber-500/30 cursor-not-allowed'
            }`}
          >
            {hud.converting ? 'В мёд...' : 'В мёд'}
          </button>

          <div className="hidden md:flex items-center gap-2 bg-[#120A05]/94 backdrop-blur-sm border-2 border-amber-400/60 rounded-2xl px-3.5 py-2 text-xs font-bold text-amber-50 shadow-[0_8px_20px_rgba(0,0,0,0.6)]">
            <span>WASD / стрелки / клик — во все стороны · E — в мёд</span>
          </div>
        </div>

        {/* 4 Large Icon Navigation Buttons */}
        <nav
          aria-label="Меню улучшений"
          className="flex items-center gap-2 bg-[#120A05]/96 bg-honeycomb backdrop-blur-md border-2 border-amber-400/80 rounded-2xl p-2 shadow-[0_12px_32px_rgba(0,0,0,0.75)] pointer-events-auto shrink-0"
        >
          {TAB_META.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const badge = tabBadges[id];
            const isNewLoc = id === 'world' && tabBadges.newLocations > 0;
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
                className={`relative w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-2xl transition-all cursor-pointer border-2 ${
                  active
                    ? 'bg-amber-400 text-[#120A05] border-[#FEF08A] shadow-inner'
                    : 'bg-[#22150B] text-amber-50 border-amber-400/45 hover:bg-[#332010] hover:border-amber-300'
                }`}
              >
                <Icon className="w-6 h-6 md:w-7 md:h-7" />
                {isNewLoc ? (
                  <span
                    data-testid={`badge-${id}`}
                    className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#052E16] border-2 border-[#120A05] font-extrabold text-[9px] leading-none whitespace-nowrap shadow"
                  >
                    Новая
                  </span>
                ) : badge > 0 ? (
                  <span
                    data-testid={`badge-${id}`}
                    className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-emerald-400 text-[#052E16] border-2 border-[#120A05] font-num font-extrabold text-[11px] flex items-center justify-center leading-none shadow"
                  >
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
