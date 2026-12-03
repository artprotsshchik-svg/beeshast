import React from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Egg,
  ShoppingBag,
  Map,
  ScrollText,
  Zap,
  Droplets,
  Sparkles,
  Compass,
  AlertTriangle,
  Crosshair,
  Music,
  Flower2,
  ArrowUpCircle,
} from 'lucide-react';
import { formatNum } from '../game/logic';
import type { BuffId, HudSnapshot, TabBadgeCounts } from '../game/types';
import { CircularBuffBadge, HoneyJarIcon, PollenFlowerIcon, ToolSvgIcon } from './Icons';

export type WorkshopTab = 'swarm' | 'shop' | 'map' | 'quests';

interface HudOverlayProps {
  hud: HudSnapshot;
  tabBadges: TabBadgeCounts;
  activeTab: WorkshopTab | null;
  onToggleTab: (tab: WorkshopTab) => void;
  onOpenMapTab: () => void;
  onConvert: () => void;
  onPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TAB_META: Array<{
  id: WorkshopTab;
  label: string;
  shortLabel: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'swarm', label: 'Рой и Яйца', shortLabel: 'Рой', Icon: Egg },
  { id: 'shop', label: 'Магазин', shortLabel: 'Магазин', Icon: ShoppingBag },
  { id: 'map', label: 'Карта полей', shortLabel: 'Карта', Icon: Map },
  { id: 'quests', label: 'Квесты', shortLabel: 'Квесты', Icon: ScrollText },
];

function getBuffIcon(id: BuffId): React.ReactNode {
  switch (id) {
    case 'haste':
      return <Zap className="w-4 h-4 text-yellow-300" />;
    case 'focus':
      return <Crosshair className="w-4 h-4 text-lime-300" />;
    case 'melody':
      return <Music className="w-4 h-4 text-pink-300" />;
    case 'honey_mark':
      return <Droplets className="w-4 h-4 text-amber-400" />;
    case 'pollen_mark':
      return <Flower2 className="w-4 h-4 text-yellow-200" />;
    case 'inspire':
      return <Sparkles className="w-4 h-4 text-yellow-300" />;
    case 'blue_boost':
      return <ArrowUpCircle className="w-4 h-4 text-sky-400" />;
    case 'red_boost':
      return <ArrowUpCircle className="w-4 h-4 text-rose-400" />;
    case 'white_boost':
      return <ArrowUpCircle className="w-4 h-4 text-slate-100" />;
  }
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  tabBadges,
  activeTab,
  onToggleTab,
  onOpenMapTab,
  onConvert,
  onPause,
  muted,
  onToggleMute,
}) => {
  const fillRatio = Math.max(0, Math.min(1, hud.pollen / Math.max(1, hud.capacity)));
  const fillPct = Math.round(fillRatio * 100);

  let barFillClass = 'bg-emerald-400';
  let borderGlowClass = 'border-amber-400/85';
  if (fillRatio >= 0.98 || hud.isBackpackFull) {
    barFillClass = 'bg-rose-500 animate-pulse';
    borderGlowClass = 'border-rose-400';
  } else if (fillRatio >= 0.78) {
    barFillClass = 'bg-orange-400';
    borderGlowClass = 'border-orange-400';
  } else if (fillRatio >= 0.5) {
    barFillClass = 'bg-amber-400';
  }

  const canConvertNow = hud.inHiveZone && hud.pollen >= 1;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-5">
      {/* Top Row: Honey + Field/Tool (Left) & Audio/Pause (Right) */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* Top-Left Cluster */}
        <div className="flex flex-wrap items-center gap-2 md:gap-2.5 pointer-events-auto">
          {/* Honey Counter */}
          <div className="flex items-center gap-2 bg-[#120A05]/95 bg-honeycomb backdrop-blur-sm border-2 border-amber-400/80 rounded-2xl px-3 py-1.5 md:px-4 md:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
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

          {/* Field Location & Multiplier */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMapTab();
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
                  · Пчёл {hud.beeCount}/{hud.hiveSlots} · ({hud.worldMeters.x}, {hud.worldMeters.y})
                </span>
              </div>
              <div className="text-[11px] font-bold text-emerald-300 leading-tight mt-0.5 flex items-center gap-1.5">
                <span>{hud.fieldColorLabel}</span>
                <span className="text-amber-100/90 font-num">· Множ. {hud.fieldMultLabel}</span>
              </div>
            </div>
          </button>

          {/* Compact Tool Badge */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTab('shop');
            }}
            className="hidden lg:flex items-center gap-1.5 bg-[#120A05]/95 backdrop-blur-sm border-2 border-amber-400/60 hover:border-amber-300 rounded-2xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.6)] cursor-pointer"
            title="Открыть магазин инструментов"
          >
            <ToolSvgIcon toolId={hud.toolId} className="w-7 h-7" />
            <div className="text-left pr-1">
              <div className="text-[10px] font-bold text-amber-300 leading-none">
                ИНСТРУМЕНТ
              </div>
              <div className="text-xs font-extrabold text-white leading-tight">
                {hud.toolName}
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
      <div className="flex flex-col items-center gap-2 pointer-events-none mt-2">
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

      {/* Middle Row: Left Vertical Buff Column & Right Vertical Navigation Dock */}
      <div className="flex items-center justify-between gap-2 my-auto pointer-events-none">
        <div className="flex flex-col items-start gap-2 pointer-events-none">
          {hud.buffs.map((buff) => (
            <CircularBuffBadge
              key={buff.id}
              label={buff.label}
              stacks={buff.stacks}
              sec={buff.sec}
              maxSec={buff.maxSec}
              color={buff.color}
              icon={getBuffIcon(buff.id)}
            />
          ))}
        </div>

        <nav
          aria-label="Меню игры"
          className="flex flex-col items-stretch gap-1.5 bg-[#120A05]/95 bg-honeycomb backdrop-blur-md border-2 border-amber-400/80 rounded-2xl p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)] pointer-events-auto shrink-0"
        >
          {TAB_META.map(({ id, label, shortLabel, Icon }) => {
            const active = activeTab === id;
            const badge = tabBadges[id];
            const isNewLoc = id === 'map' && tabBadges.newLocations > 0;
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
                className={`relative flex items-center gap-2 px-2.5 py-2 md:px-3 md:py-2.5 rounded-xl transition-all cursor-pointer border-2 ${
                  active
                    ? 'bg-amber-400 text-[#120A05] border-[#FEF08A] shadow-inner'
                    : 'bg-[#22150B] text-amber-50 border-amber-400/40 hover:bg-[#332010] hover:border-amber-300'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="hidden md:inline font-display font-bold text-xs whitespace-nowrap">
                  {shortLabel}
                </span>
                {isNewLoc ? (
                  <span
                    data-testid={`badge-${id}`}
                    className="absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#052E16] border-2 border-[#120A05] font-extrabold text-[9px] leading-none whitespace-nowrap shadow"
                  >
                    Новая
                  </span>
                ) : badge > 0 ? (
                  <span
                    data-testid={`badge-${id}`}
                    className="absolute -top-1.5 -left-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-400 text-[#052E16] border-2 border-[#120A05] font-num font-extrabold text-[10px] flex items-center justify-center leading-none shadow"
                  >
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Center: Backpack Capacity Bar + Hive Convert Action */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none">
        {hud.isBackpackFull && (
          <div
            data-testid="backpack-full-warning"
            className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-600/95 border-2 border-rose-200 text-white font-display font-extrabold text-xs shadow-lg animate-bounce"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Рюкзак полон! Неси пыльцу в Улей</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 w-full max-w-xl pointer-events-auto">
          <div
            className={`flex-1 min-w-[230px] max-w-sm bg-[#120A05]/95 bg-honeycomb backdrop-blur-md border-2 ${borderGlowClass} rounded-2xl px-3.5 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.75)]`}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-200">
                <PollenFlowerIcon className="w-4 h-4 shrink-0" />
                <span>{hud.backpackName}</span>
              </div>
              <div
                data-testid="hud-pollen"
                className={`font-display font-extrabold font-num ${
                  hud.isBackpackFull ? 'text-rose-300' : 'text-yellow-300'
                }`}
              >
                {formatNum(hud.pollen)} / {formatNum(hud.capacity)}
              </div>
            </div>

            <div className="w-full h-3 bg-[#2B1D13] rounded-full overflow-hidden border border-amber-500/30">
              <div
                className={`h-full transition-[width,background-color] duration-100 ${barFillClass}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="convert-honey-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onConvert();
            }}
            disabled={!canConvertNow}
            title={
              hud.inHiveZone
                ? `Переработать пыльцу (${hud.convertRate}/с)`
                : 'Подойдите к сотовому Улью в центре (0, 0)'
            }
            className={`min-h-[50px] px-4 py-2 rounded-2xl font-display font-extrabold text-sm whitespace-nowrap shrink-0 border-2 transition-colors shadow-[0_8px_22px_rgba(0,0,0,0.65)] ${
              hud.converting
                ? 'bg-emerald-400 text-[#052E16] border-emerald-200 cursor-pointer'
                : canConvertNow
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#120A05] border-[#FEF08A] cursor-pointer'
                  : 'bg-[#170E07]/95 text-amber-200/70 border-amber-500/30 cursor-not-allowed'
            }`}
          >
            {hud.converting
              ? `В мёд... (${hud.convertRate}/с)`
              : hud.inHiveZone
                ? 'Сделать мёд [E]'
                : 'Улей (0, 0)'}
          </button>
        </div>
      </div>
    </div>
  );
};
