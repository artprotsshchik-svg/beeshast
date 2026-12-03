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
  Heart,
  Swords,
  Flame,
  MessageCircle,
  Gift,
} from 'lucide-react';
import { HOTBAR_ITEMS } from '../game/catalog';
import { formatNum } from '../game/logic';
import type { BearId, BuffId, HudSnapshot, TabBadgeCounts } from '../game/types';
import {
  CircularBuffBadge,
  HoneyJarIcon,
  HotbarItemSvgIcon,
  PollenFlowerIcon,
  TicketIcon,
  ToolSvgIcon,
} from './Icons';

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
  onUseHotbarSlot: (slot: number) => void;
  onInteractNearby: () => void;
  onOpenBearDialog: (bearId: BearId) => void;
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
    case 'berry_red':
      return <Flame className="w-4 h-4 text-rose-400" />;
    case 'berry_blue':
      return <Droplets className="w-4 h-4 text-sky-400" />;
    case 'berry_white':
      return <Sparkles className="w-4 h-4 text-yellow-200" />;
    case 'seed_boost':
      return <Flower2 className="w-4 h-4 text-amber-300" />;
    case 'stinger_attack':
      return <Swords className="w-4 h-4 text-rose-400" />;
    case 'field_boost':
      return <Zap className="w-4 h-4 text-emerald-300" />;
  }
}

function formatCooldownShort(sec: number): string {
  if (sec < 60) return `${sec}с`;
  const m = Math.ceil(sec / 60);
  return `${m}м`;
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
  onUseHotbarSlot,
  onInteractNearby,
  onOpenBearDialog,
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

  const hpPct = Math.max(0, Math.min(100, Math.round((hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100)));
  const isDamaged = hud.playerHp < hud.playerMaxHp;
  const canConvertNow = hud.inHiveZone && hud.pollen >= 1;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-4">
      {/* Top Row: Honey + Tickets + HP + Field/Tool (Left) & Audio/Pause (Right) */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* Top-Left Cluster */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {/* Honey Counter */}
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

          {/* Tickets Badge */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTab('shop');
            }}
            title="Билеты (тратьте в Магазине)"
            className="flex items-center gap-1.5 bg-[#120A05]/95 bg-honeycomb hover:bg-[#1E120A] backdrop-blur-sm border-2 border-yellow-400/75 rounded-2xl px-2.5 py-1.5 md:px-3 md:py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] cursor-pointer transition-colors"
          >
            <TicketIcon className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <div className="text-[9px] font-extrabold tracking-wider text-yellow-300 leading-none">
                БИЛЕТЫ
              </div>
              <div
                data-testid="hud-tickets"
                className="font-display font-bold text-base md:text-lg text-white font-num leading-tight"
              >
                {formatNum(hud.tickets)}
              </div>
            </div>
          </button>

          {/* Compact Player HP Bar */}
          <div
            className={`flex items-center gap-2 bg-[#120A05]/95 backdrop-blur-sm border-2 rounded-2xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.6)] ${
              isDamaged ? 'border-rose-400 ring-1 ring-rose-400/50' : 'border-emerald-400/60'
            }`}
            title="Здоровье пчеловода (восстанавливается вне боя)"
          >
            <Heart
              className={`w-4 h-4 shrink-0 ${
                isDamaged ? 'text-rose-400 fill-rose-400 animate-pulse' : 'text-emerald-400 fill-emerald-400'
              }`}
            />
            <div className="w-16 md:w-20">
              <div className="flex items-center justify-between text-[10px] font-num font-extrabold leading-none mb-1">
                <span className={isDamaged ? 'text-rose-200' : 'text-emerald-200'}>HP</span>
                <span className="text-white">
                  {Math.ceil(hud.playerHp)}/{hud.playerMaxHp}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#2B1D13] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    isDamaged ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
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
            className="hidden xl:flex items-center gap-1.5 bg-[#120A05]/95 backdrop-blur-sm border-2 border-amber-400/60 hover:border-amber-300 rounded-2xl px-2.5 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.6)] cursor-pointer"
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

      {/* Top-Center Event Banner + Boss HP Bar */}
      <div className="flex flex-col items-center gap-2 pointer-events-none mt-1.5">
        {hud.banner && (
          <div
            key={hud.banner.id}
            data-testid="top-banner"
            className="bg-[#120A05]/96 bg-honeycomb backdrop-blur-md border-2 rounded-2xl px-5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.75)] text-center max-w-md"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-extrabold text-base md:text-lg leading-tight"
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

        {hud.bossBar && hud.bossBar.hp > 0 && (
          <div
            className="bg-[#120A05]/96 backdrop-blur-sm border-2 rounded-2xl px-4 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] w-72"
            style={{ borderColor: hud.bossBar.color }}
          >
            <div className="flex items-center justify-between text-xs font-bold text-amber-100 mb-1">
              <span>
                {hud.bossBar.name} (Ур. {hud.bossBar.level})
              </span>
              <span className="font-num text-white">
                {Math.round(hud.bossBar.hp)} / {hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#2B1D13] rounded-full overflow-hidden">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  backgroundColor: hud.bossBar.color,
                  width: `${Math.round((hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Middle Row: Left Buffs + Quest Tracker & Right Vertical Navigation Dock */}
      <div className="flex items-center justify-between gap-2 my-auto pointer-events-none">
        <div className="flex flex-col items-start gap-2 max-w-[235px]">
          {hud.buffs.length > 0 && (
            <div className="flex flex-col items-start gap-1.5 pointer-events-none">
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
          )}

          {hud.activeQuests.length > 0 && (
            <div className="hidden md:flex flex-col gap-1.5 w-full pointer-events-auto">
              {hud.activeQuests.slice(0, 4).map((q) => (
                <button
                  key={q.bearId}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenBearDialog(q.bearId);
                  }}
                  className={`w-full text-left rounded-2xl px-2.5 py-1.5 border backdrop-blur-sm shadow-md transition-colors cursor-pointer ${
                    q.canComplete
                      ? 'bg-[#0F2A1A]/95 border-emerald-400 hover:bg-[#153924]'
                      : 'bg-[#120A05]/90 border-amber-400/40 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-[11px] leading-tight">
                    <span className="font-display font-bold truncate" style={{ color: q.accentColor }}>
                      {q.questTitle}
                    </span>
                    {q.canComplete && (
                      <span className="text-[10px] font-extrabold text-emerald-300 shrink-0">
                        Сдать!
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-amber-50/90 truncate mt-0.5 font-num">
                    {q.progressLabel}
                  </div>
                  <div className="w-full h-1 bg-[#2B1D13] rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full ${q.canComplete ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${Math.round(q.ratio * 100)}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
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

      {/* Bottom Center: Proximity Pills, Backpack Capacity + Convert, and 1-7 Hotbar */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none">
        {/* Contextual Nearby Bear / Dispenser Pills */}
        {(hud.nearBear || hud.nearDispenser || hud.isBackpackFull) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {hud.isBackpackFull && (
              <div
                data-testid="backpack-full-warning"
                className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-rose-600/95 border-2 border-rose-200 text-white font-display font-extrabold text-xs shadow-lg animate-bounce"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Рюкзак полон! Неси пыльцу в Улей</span>
              </div>
            )}

            {hud.nearBear && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-xs font-display font-extrabold shadow-lg cursor-pointer transition-transform hover:scale-[1.02] ${
                  hud.nearBear.canComplete
                    ? 'bg-emerald-400 text-[#052E16] border-emerald-200'
                    : 'bg-[#1C1109]/95 text-amber-100 border-amber-300'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.nearBear.canComplete
                    ? `Сдать квест: ${hud.nearBear.name} [F]`
                    : `Поговорить: ${hud.nearBear.name} [F]`}
                </span>
              </button>
            )}

            {hud.nearDispenser && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-xs font-display font-extrabold shadow-lg cursor-pointer ${
                  hud.nearDispenser.ready
                    ? 'bg-sky-400 hover:bg-sky-300 text-[#082F49] border-sky-200'
                    : 'bg-[#170E07]/95 text-amber-200/80 border-amber-500/40'
                }`}
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.nearDispenser.name}:{' '}
                  {hud.nearDispenser.ready
                    ? 'Готово! [F / E]'
                    : `Ждать ${formatCooldownShort(hud.nearDispenser.remainingSec)}`}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Backpack Bar + Hive Convert Button */}
        <div className="flex flex-wrap items-center justify-center gap-2 w-full max-w-xl pointer-events-auto">
          <div
            className={`flex-1 min-w-[220px] max-w-sm bg-[#120A05]/95 bg-honeycomb backdrop-blur-md border-2 ${borderGlowClass} rounded-2xl px-3.5 py-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.75)]`}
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

            <div className="w-full h-2.5 bg-[#2B1D13] rounded-full overflow-hidden border border-amber-500/30">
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
            className={`min-h-[46px] px-4 py-1.5 rounded-2xl font-display font-extrabold text-sm whitespace-nowrap shrink-0 border-2 transition-colors shadow-[0_8px_22px_rgba(0,0,0,0.65)] ${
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

        {/* 1-7 Hotbar */}
        <div
          aria-label="Быстрая панель 1-7"
          className="flex items-center justify-center gap-1.5 bg-[#120A05]/92 backdrop-blur-md border border-amber-400/45 rounded-2xl px-2 py-1 shadow-[0_10px_24px_rgba(0,0,0,0.7)] pointer-events-auto"
        >
          {HOTBAR_ITEMS.map((item) => {
            const isSprinkler = item.id === 'sprinkler';
            const count = hud.hotbarCounts[item.id] ?? 0;
            const available = isSprinkler ? hud.maxSprinklers > 0 : count > 0;
            const countLabel = isSprinkler
              ? hud.maxSprinklers > 0
                ? `${hud.placedSprinklersCount}/${hud.maxSprinklers}`
                : '—'
              : `${count}`;

            return (
              <button
                key={item.id}
                type="button"
                title={`${item.name} [${item.slot}] — ${item.description}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseHotbarSlot(item.slot);
                }}
                className={`relative w-11 h-11 md:w-12 md:h-12 rounded-xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                  available
                    ? 'bg-[#22150B] hover:bg-[#332010] border-amber-400/55 hover:border-amber-300'
                    : 'bg-[#140D07]/80 border-amber-500/20 opacity-50 hover:opacity-75'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-num font-extrabold text-amber-300 leading-none">
                  {item.slot}
                </span>
                <HotbarItemSvgIcon
                  itemId={item.id}
                  sprinklerId={hud.sprinklerId}
                  className="w-6 h-6 md:w-7 md:h-7"
                />
                <span
                  className="absolute bottom-0.5 right-1 text-[9px] font-num font-extrabold leading-none px-1 rounded bg-[#0D0703]/85"
                  style={{ color: available ? item.color : '#A8A29E' }}
                >
                  {countLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
