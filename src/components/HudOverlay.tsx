import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Egg,
  ShoppingBag,
  Map,
  Zap,
  Droplets,
  Sparkles,
  AlertTriangle,
  Crosshair,
  Music,
  Flower2,
  ArrowUpCircle,
  Heart,
  Swords,
  Flame,
  Gift,
  Cloud,
  CloudRain,
  Sprout,
  Bug,
  FlaskConical,
  Package,
  Cpu,
  Candy,
  MapPin,
  Wind,
  Trophy,
  ZoomIn,
  ZoomOut,
  Info,
  X,
  Skull,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import {
  BOSS_BY_ID,
  DEFAULT_HOTBAR_SLOTS,
  FIELD_BY_ID,
  MOBS,
  NECTAR_BY_ID,
  ROBO_MAX_ROUNDS,
  STICKER_BY_ID,
  UNIFIED_ITEM_DEFS,
} from '../game/catalog';
import { formatNum, isBlenderReady } from '../game/logic';
import type {
  BuffId,
  EntityInfoInspect,
  HotbarAssignableId,
  HudSnapshot,
  TabBadgeCounts,
} from '../game/types';
import {
  CircularBuffBadge,
  CogIcon,
  HoneyJarIcon,
  HotbarItemSvgIcon,
  PollenFlowerIcon,
  StickerSvgIcon,
  TicketIcon,
} from './Icons';

export type WorkshopTab = 'swarm' | 'shop' | 'inventory' | 'map' | 'ranks';

interface HudOverlayProps {
  hud: HudSnapshot;
  tabBadges: TabBadgeCounts;
  activeTab: WorkshopTab | null;
  onToggleTab: (tab: WorkshopTab) => void;
  onOpenMapTab: () => void;
  onOpenRoboPanel?: () => void;
  onConvert: () => void;
  onPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onUseHotbarSlot: (slot: number) => void;
  onInteractNearby: () => void;
  onSetZoomScale: (zoom: number) => void;
  inspectEntity?: EntityInfoInspect | null;
  onCloseInspectEntity?: () => void;
  draggingAssignableItem?: HotbarAssignableId | null;
  onAssignHotbarSlot?: (slotIndex: number, itemId: HotbarAssignableId) => void;
}

export const TAB_META: Array<{
  id: Exclude<WorkshopTab, 'map'>;
  label: string;
  shortLabel: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'swarm', label: 'Улей и Яйца', shortLabel: 'Улей', Icon: Egg },
  { id: 'shop', label: 'Магазин', shortLabel: 'Магазин', Icon: ShoppingBag },
  { id: 'inventory', label: 'Сумка и Хотбар', shortLabel: 'Сумка', Icon: Package },
  { id: 'ranks', label: 'Значки и Мастерство', shortLabel: 'Ранги', Icon: Trophy },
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
    case 'oil_boost':
      return <Zap className="w-4 h-4 text-yellow-300" />;
    case 'enzymes_boost':
      return <FlaskConical className="w-4 h-4 text-amber-300" />;
    case 'red_extract_boost':
      return <Flame className="w-4 h-4 text-rose-400" />;
    case 'blue_extract_boost':
      return <Droplets className="w-4 h-4 text-sky-400" />;
    case 'glue_boost':
      return <Sparkles className="w-4 h-4 text-pink-300" />;
    case 'tropical_boost':
      return <Crosshair className="w-4 h-4 text-orange-300" />;
    case 'gumdrops_boost':
      return <Flower2 className="w-4 h-4 text-pink-400" />;
    case 'cloud_boost':
      return <Cloud className="w-4 h-4 text-sky-200" />;
    case 'festive_blessing':
      return <Gift className="w-4 h-4 text-rose-300" />;
    case 'super_smoothie_boost':
      return <FlaskConical className="w-4 h-4 text-cyan-300" />;
    case 'red_drive_boost':
      return <Cpu className="w-4 h-4 text-rose-400" />;
    case 'blue_drive_boost':
      return <Cpu className="w-4 h-4 text-sky-400" />;
    case 'white_drive_boost':
      return <Cpu className="w-4 h-4 text-slate-100" />;
    case 'glitched_drive_boost':
      return <Cpu className="w-4 h-4 text-fuchsia-300" />;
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
  onOpenRoboPanel,
  onConvert,
  onPause,
  muted,
  onToggleMute,
  onUseHotbarSlot,
  onInteractNearby,
  onSetZoomScale,
  inspectEntity = null,
  onCloseInspectEntity,
  draggingAssignableItem = null,
  onAssignHotbarSlot,
}) => {
  // Smooth rolling Honey counter during conversion and purchases
  const [displayHoney, setDisplayHoney] = useState(hud.honey);
  const [showFieldBreakdown, setShowFieldBreakdown] = useState(false);
  const displayHoneyRef = useRef(hud.honey);
  const targetHoneyRef = useRef(hud.honey);
  targetHoneyRef.current = hud.honey;

  useEffect(() => {
    if (!hud.fieldId) {
      setShowFieldBreakdown(false);
    }
  }, [hud.fieldId]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const cur = displayHoneyRef.current;
      const target = targetHoneyRef.current;
      const diff = target - cur;

      if (Math.abs(diff) <= 0.6) {
        if (cur !== target) {
          displayHoneyRef.current = target;
          setDisplayHoney(target);
        }
        return;
      }

      const next = cur + diff * Math.min(1, dt * 11);
      displayHoneyRef.current = next;
      setDisplayHoney(Math.round(next));
      rafId = window.requestAnimationFrame(tick);
    };

    if (displayHoneyRef.current !== hud.honey) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hud.honey]);

  const fillRatio = Math.max(0, Math.min(1, hud.pollen / Math.max(1, hud.capacity)));
  const fillPct = fillRatio * 100;

  const whiteVal = Math.max(0, hud.pollenByColor?.white ?? 0);
  const blueVal = Math.max(0, hud.pollenByColor?.blue ?? 0);
  const redVal = Math.max(0, hud.pollenByColor?.red ?? 0);
  const colorSum = whiteVal + blueVal + redVal;

  const whitePct = colorSum > 0 ? fillPct * (whiteVal / colorSum) : fillPct;
  const bluePct = colorSum > 0 ? fillPct * (blueVal / colorSum) : 0;
  const redPct = colorSum > 0 ? fillPct * (redVal / colorSum) : 0;

  const isDamaged = hud.playerHp < hud.playerMaxHp;
  const hpPct = Math.max(
    0,
    Math.min(100, Math.round((hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100)),
  );
  const canConvertNow = hud.inHiveZone && hud.pollen >= 1;
  const zoomPct = Math.round((hud.zoomScale ?? 1) * 100);
  const mapActive = activeTab === 'map';

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-3.5"
      style={{
        paddingTop: 'max(0.55rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.55rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.55rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.55rem, env(safe-area-inset-right))',
      }}
    >
      {/* TOP BAR: Active Buffs + Menu (Left) | Honey + Pollen Bars (Center) | Map + Zoom + Location + Controls + Sprout (Right) */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* TOP-LEFT: Active Circular Buffs (up to 3 rows, hover for shortDesc) + 4 BSS Menu Buttons right below */}
        <div className="flex flex-col items-start gap-2 shrink-0 max-w-[330px]">
          {hud.buffs.length > 0 && (
            <div
              data-testid="hud-buffs"
              className={`grid grid-flow-col auto-cols-max gap-1.5 pointer-events-none ${
                hud.buffs.length > 6
                  ? 'grid-rows-3'
                  : hud.buffs.length > 3
                    ? 'grid-rows-2'
                    : 'grid-rows-1'
              }`}
            >
              {hud.buffs.slice(0, 18).map((buff) => (
                <CircularBuffBadge
                  key={buff.id}
                  label={buff.label}
                  shortDesc={buff.shortDesc}
                  stacks={buff.stacks}
                  sec={buff.sec}
                  maxSec={buff.maxSec}
                  color={buff.color}
                  icon={getBuffIcon(buff.id)}
                />
              ))}
            </div>
          )}

          <nav
            aria-label="Меню игры"
            className="flex items-center gap-1.5 pointer-events-auto"
          >
            {TAB_META.map(({ id, label, shortLabel, Icon }) => {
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
                  className="group relative flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <div
                    className={`relative w-10 h-10 md:w-11 md:h-11 rounded-lg border-[1.5px] flex items-center justify-center bss-gloss transition-[transform,background-color,box-shadow,border-color] duration-150 group-active:translate-y-0.5 ${
                      active
                        ? 'bg-gradient-to-b from-[#FDE047] to-[#D97706] border-[#78350F] text-[#1F150A] shadow-[0_3px_10px_rgba(245,158,11,0.45)]'
                        : 'bg-[#25201C]/90 hover:bg-[#332C26] border-black/80 text-white shadow-[0_2px_6px_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {badge > 0 && (
                      <span
                        data-testid={`badge-${id}`}
                        className="absolute -top-2 -right-2 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#15803D] border-2 border-[#FFFBEB] text-white font-num font-black text-xs flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                      >
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </div>
                  <span className="hidden lg:block text-xs font-display font-extrabold text-white hud-text-shadow leading-none">
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* TOP-CENTER: Signature BSS Dual Resource Bars (Honey Bar + Pollen Bar) + Tickets/Cogs + Make Honey */}
        <div className="flex flex-col items-center gap-1.5 mx-auto pointer-events-auto">
          <div className="flex flex-wrap items-center justify-center gap-2 md:gap-2.5">
            {/* 1. Honey Bar */}
            <div
              className="relative flex items-center w-[150px] sm:w-[196px] h-[38px] pl-8 pr-3 rounded-lg bss-bar-shell overflow-visible"
              title="Ваш накопленный мёд"
            >
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] pointer-events-none">
                <HoneyJarIcon className="w-8 h-8" />
              </div>
              <div className="w-full">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-200/80 leading-none">
                    Мёд
                  </span>
                  <span
                    data-testid="hud-honey"
                    className="font-display font-extrabold text-sm sm:text-base text-[#FDE047] font-num hud-text-shadow leading-none"
                  >
                    {formatNum(displayHoney)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/55 rounded-sm overflow-hidden mt-1">
                  <div className="h-full w-full bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FACC15] bss-gloss" />
                </div>
              </div>
            </div>

            {/* 2. Pollen / Backpack Bar */}
            <div
              className={`relative flex items-center w-[164px] sm:w-[220px] h-[38px] pl-8 pr-3 rounded-lg bss-bar-shell overflow-visible ${
                hud.isBackpackFull ? 'ring-2 ring-rose-500 animate-pulse' : ''
              }`}
              title={`${hud.backpackName}: ${formatNum(hud.pollen)} / ${formatNum(hud.capacity)}`}
            >
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] pointer-events-none">
                <PollenFlowerIcon className="w-7 h-7" />
              </div>
              <div className="w-full min-w-0">
                <div className="flex items-baseline justify-between gap-1.5 leading-none">
                  <span className="text-[10px] font-display font-bold text-slate-200/85 truncate max-w-[72px]">
                    {hud.backpackName}
                  </span>
                  <span
                    data-testid="hud-pollen"
                    className={`font-display font-extrabold text-xs sm:text-sm font-num hud-text-shadow shrink-0 ${
                      hud.isBackpackFull ? 'text-rose-300' : 'text-white'
                    }`}
                  >
                    {formatNum(hud.pollen)}/{formatNum(hud.capacity)}
                  </span>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-sm overflow-hidden flex mt-1 border border-black/50">
                  {hud.isBackpackFull ? (
                    <div className="h-full w-full bg-gradient-to-r from-rose-500 to-red-600 bss-gloss" />
                  ) : (
                    <>
                      {whitePct > 0 && (
                        <div
                          className="h-full bg-gradient-to-r from-slate-100 to-slate-300 bss-gloss transition-[width] duration-100"
                          style={{ width: `${whitePct}%` }}
                        />
                      )}
                      {bluePct > 0 && (
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 to-blue-600 bss-gloss transition-[width] duration-100"
                          style={{ width: `${bluePct}%` }}
                        />
                      )}
                      {redPct > 0 && (
                        <div
                          className="h-full bg-gradient-to-r from-rose-400 to-red-600 bss-gloss transition-[width] duration-100"
                          style={{ width: `${redPct}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Tickets & Cogs */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTab('shop');
                }}
                title="Билеты (открыть Магазин)"
                className="h-[38px] px-2.5 rounded-lg bss-bar-shell hover:brightness-110 flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-[filter,transform] duration-150"
              >
                <TicketIcon className="w-5 h-5 shrink-0" />
                <span
                  data-testid="hud-tickets"
                  className="font-display font-extrabold text-xs sm:text-sm font-num text-white hud-text-shadow"
                >
                  {formatNum(hud.tickets)}
                </span>
              </button>

              {((hud.cogs ?? 0) > 0 || hud.beeCount >= 15 || hud.roboChallenge?.active) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (onOpenRoboPanel) onOpenRoboPanel();
                    else onToggleTab('shop');
                  }}
                  title="Шестерёнки Робо-Челленджа"
                  className="h-[38px] px-2.5 rounded-lg bss-bar-shell hover:brightness-110 flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-[filter,transform] duration-150"
                >
                  <CogIcon className="w-4 h-4 shrink-0" />
                  <span
                    data-testid="hud-cogs"
                    className="font-display font-extrabold text-xs sm:text-sm font-num text-cyan-300 hud-text-shadow"
                  >
                    {formatNum(hud.cogs ?? 0)}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Signature BSS Top-Center "Make Honey" Prompt Button when at Hive */}
          {hud.inHiveZone && (
            <button
              type="button"
              data-testid="convert-honey-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onConvert();
              }}
              disabled={!canConvertNow}
              title={`Пчёлы переработают пыльцу у улья (${hud.convertRate}/с)`}
              className={`px-5 py-1.5 rounded-lg border-[1.5px] bss-gloss font-display font-extrabold text-xs md:text-sm whitespace-nowrap shrink-0 transition-[transform,filter,background-color] duration-150 active:translate-y-0.5 ${
                hud.converting
                  ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-900 text-white shadow-[0_4px_14px_rgba(16,185,129,0.45)] cursor-pointer hud-text-shadow'
                  : canConvertNow
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#EA8C00] border-[#78350F] text-[#1F150A] shadow-[0_4px_14px_rgba(245,158,11,0.4)] hover:brightness-105 cursor-pointer'
                    : 'bss-bar-shell text-slate-400 cursor-not-allowed'
              }`}
            >
              {hud.converting
                ? `Пчёлы конвертят… (${hud.convertRate}/с)`
                : 'Сделать мёд [E]'}
            </button>
          )}
        </div>

        {/* TOP-RIGHT: Map Button + Zoom 50-200% + Location Chip + Sound & Pause + Sprout Card */}
        <div className="flex flex-col items-end gap-1.5 pointer-events-auto shrink-0">
          <div className="flex items-center gap-1.5">
            {/* Map toggle button moved to Top-Right */}
            <button
              type="button"
              aria-label="Карта горы"
              title="Открыть карту полей и событий"
              onClick={(e) => {
                e.currentTarget.blur();
                if (mapActive) onToggleTab('map');
                else onOpenMapTab();
              }}
              className={`relative h-[38px] px-2.5 rounded-lg border-[1.5px] bss-gloss flex items-center gap-1.5 cursor-pointer transition-[filter,transform,background-color] duration-150 active:translate-y-0.5 ${
                mapActive
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#D97706] border-[#78350F] text-[#1F150A] shadow-[0_3px_10px_rgba(245,158,11,0.45)]'
                  : 'bss-bar-shell hover:brightness-115 text-white'
              }`}
            >
              <Map className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline font-display font-bold text-xs">
                Карта
              </span>
              {tabBadges.newLocations > 0 ? (
                <span
                  data-testid="badge-map"
                  className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-[#15803D] border-2 border-[#FFFBEB] text-white font-display font-black text-[11px] leading-none whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                >
                  New
                </span>
              ) : tabBadges.map > 0 ? (
                <span
                  data-testid="badge-map"
                  className="absolute -top-2 -right-2 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#15803D] border-2 border-[#FFFBEB] text-white font-num font-black text-xs flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                >
                  {tabBadges.map > 9 ? '9+' : tabBadges.map}
                </span>
              ) : null}
            </button>

            {/* Custom Camera Zoom Control (50% - 200%) */}
            <div
              className="hidden sm:flex items-center gap-1 h-[38px] px-1.5 rounded-lg bss-bar-shell text-white"
              title="Масштаб камеры (50%–200% или колесо мыши)"
            >
              <button
                type="button"
                aria-label="Отдалить камеру"
                disabled={zoomPct <= 50}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetZoomScale((hud.zoomScale ?? 1) - 0.15);
                }}
                className="w-6 h-7 flex items-center justify-center rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                aria-label="Ползунок масштаба камеры"
                min={50}
                max={200}
                step={5}
                value={zoomPct}
                onChange={(e) => {
                  onSetZoomScale(Number(e.target.value) / 100);
                }}
                className="hidden lg:block w-16 h-1.5 accent-amber-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetZoomScale(1.0);
                }}
                title="Сбросить масштаб до 100%"
                className="px-1 font-num font-bold text-[11px] text-amber-200 hover:text-white cursor-pointer whitespace-nowrap min-w-[36px] text-center"
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                aria-label="Приблизить камеру"
                disabled={zoomPct >= 200}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetZoomScale((hud.zoomScale ?? 1) + 0.15);
                }}
                className="w-6 h-7 flex items-center justify-center rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Location Chip + (i) Field Breakdown Trigger */}
            <div
              className="hidden md:flex items-center gap-1.5 h-[38px] px-2.5 rounded-lg bss-bar-shell text-white"
              title={hud.locationName}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="text-left leading-tight">
                <div className="font-display font-bold text-[11px] text-white truncate max-w-[120px] hud-text-shadow">
                  {hud.locationName}
                </div>
                <div className="text-[10px] font-num font-semibold text-amber-200/85">
                  {hud.fieldId ? `${hud.fieldColorLabel} · ${hud.fieldMultLabel}` : `Рой ${hud.beeCount}/${hud.hiveSlots}`}
                </div>
              </div>
              {hud.fieldId && (
                <button
                  type="button"
                  aria-label="Состав пыльцы поля"
                  data-testid="field-info-btn"
                  title="Расчёт пыльцы поля (белая / синяя / красная)"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowFieldBreakdown((v) => !v);
                  }}
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ml-0.5 ${
                    showFieldBreakdown
                      ? 'bg-[#F5ECD8] text-[#1E160F] border-amber-300'
                      : 'bg-[#3A3129] hover:bg-[#4B3F35] text-amber-200 border-amber-200/35'
                  }`}
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-[38px] h-[38px] flex items-center justify-center rounded-lg bss-bar-shell hover:brightness-115 text-white transition-[filter,transform] duration-150 active:translate-y-0.5 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-300" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Пауза"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-[38px] h-[38px] flex items-center justify-center rounded-lg bss-bar-shell hover:brightness-115 text-white transition-[filter,transform] duration-150 active:translate-y-0.5 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Roblox-style Top-Right Health Bar when Damaged */}
          {isDamaged && (
            <div
              className="flex items-center gap-2 bss-bar-shell rounded-lg px-2.5 py-1 border-rose-500/60"
              title="Здоровье пчеловода (восстанавливается вне боя)"
            >
              <Heart className="w-3.5 h-3.5 shrink-0 text-rose-400 fill-rose-500 animate-pulse" />
              <div className="w-24">
                <div className="flex items-center justify-between text-[10px] font-num font-bold leading-none mb-1 text-rose-100">
                  <span>HP</span>
                  <span>
                    {Math.ceil(hud.playerHp)}/{hud.playerMaxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/60 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Active Sprout card moved to Top-Right below controls */}
          {hud.activeSprout && (
            <div
              data-testid="hud-sprout"
              className="flex items-center gap-2 bss-bar-shell rounded-lg px-3 py-1.5 text-white pointer-events-none"
              style={{ borderColor: hud.activeSprout.color }}
            >
              <Sprout
                className="w-4 h-4 shrink-0"
                style={{ color: hud.activeSprout.color }}
              />
              <div className="min-w-[130px] max-w-[180px]">
                <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold leading-tight">
                  <span className="truncate">
                    {hud.activeSprout.tierName} · {hud.activeSprout.fieldName}
                  </span>
                  <span className="font-num text-amber-200 shrink-0">
                    {formatCooldownShort(hud.activeSprout.remainingSec)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/55 rounded-sm overflow-hidden mt-1">
                  <div
                    className="h-full bss-gloss transition-[width] duration-150"
                    style={{
                      backgroundColor: hud.activeSprout.color,
                      width: `${Math.max(
                        4,
                        Math.min(
                          100,
                          Math.round(
                            (hud.activeSprout.pollenRemaining /
                              Math.max(1, hud.activeSprout.pollenMax)) *
                              100,
                          ),
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
              <span className="text-[10px] font-num font-bold text-emerald-300 shrink-0">
                {formatNum(hud.activeSprout.pollenRemaining)}
              </span>
            </div>
          )}

          {/* Field Pollen Breakdown Popover (White / Blue / Red %) */}
          {showFieldBreakdown && hud.fieldId && (() => {
            const field = FIELD_BY_ID[hud.fieldId];
            if (!field) return null;
            const w = Math.max(0, field.colorWeights.white);
            const b = Math.max(0, field.colorWeights.blue);
            const r = Math.max(0, field.colorWeights.red);
            const totalW = Math.max(1e-6, w + b + r);
            const wPct = Math.round((w / totalW) * 100);
            const bPct = Math.round((b / totalW) * 100);
            const rPct = Math.max(0, 100 - wPct - bPct);
            const estPerHit = Math.max(1, Math.round(14 * hud.pollenMultiplier * field.pollenMult));
            const estW = Math.round((estPerHit * w) / totalW);
            const estB = Math.round((estPerHit * b) / totalW);
            const estR = Math.max(0, estPerHit - estW - estB);

            return (
              <div
                data-testid="field-info-popover"
                className="w-[280px] rounded-2xl bg-[#F7EFE0] border-2 border-[#BFA882] shadow-[0_14px_30px_rgba(15,10,6,0.45)] p-3.5 text-[#1A130C] space-y-2.5 animate-banner-pop"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#D5C3A2]">
                  <div className="flex items-center gap-2 min-w-0">
                    <Flower2 className="w-5 h-5 text-[#8A4200] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-sm leading-tight">
                        {field.name}
                      </div>
                      <div className="text-xs font-num font-semibold text-[#4A3E31]">
                        Множ. ×{field.pollenMult.toFixed(1)} · Конв. ×{field.honeyMult.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFieldBreakdown(false)}
                    aria-label="Закрыть расчёт поля"
                    className="w-7 h-7 rounded-lg bg-[#E4D3B3] hover:bg-[#D6C198] text-[#1A130C] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-[13px] font-num">
                  <span className="font-semibold text-[#4A3E31]">Расчёт за удар:</span>
                  <span className="font-extrabold text-[#8A4200]">~{formatNum(estPerHit)} пыльцы</span>
                </div>

                <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#DFCFAF] flex border border-[#BFA882]">
                  {wPct > 0 && (
                    <div
                      className="h-full bg-[#B8ADA0]"
                      style={{ width: `${wPct}%` }}
                    />
                  )}
                  {bPct > 0 && (
                    <div
                      className="h-full bg-[#0284C7]"
                      style={{ width: `${bPct}%` }}
                    />
                  )}
                  {rPct > 0 && (
                    <div
                      className="h-full bg-[#E11D48]"
                      style={{ width: `${rPct}%` }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-xs font-num">
                  <div className="p-2 rounded-xl bg-[#EADCC4] border border-[#BFA882] text-center">
                    <div className="font-bold text-[#4A3E31]">Белая</div>
                    <div className="font-extrabold text-sm text-[#1A130C]">{wPct}%</div>
                    <div className="text-xs text-[#4A3E31]">~{formatNum(estW)}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-[#DCEEF8] border border-sky-400 text-center">
                    <div className="font-bold text-[#0369A1]">Синяя</div>
                    <div className="font-extrabold text-sm text-[#075985]">{bPct}%</div>
                    <div className="text-xs text-[#0369A1]">~{formatNum(estB)}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-[#FBE2E6] border border-rose-400 text-center">
                    <div className="font-bold text-[#B91C1C]">Красная</div>
                    <div className="font-extrabold text-sm text-[#991B1B]">{rPct}%</div>
                    <div className="text-xs text-[#B91C1C]">~{formatNum(estR)}</div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* CENTER-TOP ALERTS: Banner + Boss Bar + Compact World Events */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none mt-1">
        {hud.banner && (
          <div
            key={hud.banner.id}
            data-testid="top-banner"
            className="animate-banner-pop bg-[#1A140F]/95 border-2 rounded-xl px-5 py-2.5 text-center max-w-lg shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-black text-base md:text-lg leading-tight hud-text-shadow tracking-tight"
              style={{ color: hud.banner.color }}
            >
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="text-xs md:text-[13px] font-bold text-[#F7EFE0] mt-1">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        )}

        {hud.bossBar && hud.bossBar.hp > 0 && (
          <div
            className="bss-bar-shell rounded-xl px-4 py-2.5 w-76 sm:w-88 text-white"
            style={{ borderColor: hud.bossBar.color }}
          >
            <div className="flex items-center justify-between gap-2 text-[13px] font-bold mb-1.5">
              <span className="truncate flex items-center gap-1.5 hud-text-shadow">
                <span>
                  {hud.bossBar.name} (Ур.{hud.bossBar.level})
                </span>
                {hud.bossBar.isRogue && (
                  <span className="px-2 py-0.5 rounded-md bg-sky-700 border border-sky-300/60 text-white text-[11px] font-extrabold leading-none uppercase">
                    Дикий
                  </span>
                )}
                {hud.bossBar.phase === 2 && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-700 border border-rose-300/60 text-white text-[11px] font-extrabold leading-none uppercase">
                    Ф2
                  </span>
                )}
              </span>
              <span className="font-num text-[#FDE047] shrink-0 hud-text-shadow font-extrabold">
                {Math.round(hud.bossBar.hp)}/{hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-black/65 rounded-sm overflow-hidden border border-black/60">
              <div
                className="h-full bss-gloss transition-[width] duration-100"
                style={{
                  backgroundColor: hud.bossBar.color,
                  width: `${Math.round((hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {hud.rogueHint && (
          <div
            className="flex items-center gap-2 bss-bar-shell rounded-lg px-3 py-1 text-[11px] font-display font-bold text-white"
            style={{ borderColor: '#FB7185' }}
          >
            <Swords className="w-3.5 h-3.5 shrink-0 text-rose-400" />
            <span className="hud-text-shadow">{hud.rogueHint.label}</span>
          </div>
        )}

        {((hud.honeystormRemainingSec ?? 0) > 0 ||
          (hud.meteorShowerRemainingSec ?? 0) > 0 ||
          (hud.gumdropRainRemainingSec ?? 0) > 0 ||
          hud.antChallenge?.active ||
          hud.stickBugChallenge?.active ||
          hud.roboChallenge?.active) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-2xl">
            {(hud.honeystormRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-honeystorm"
                className="flex items-center gap-1.5 bss-bar-shell border-amber-400/70 rounded-lg px-2.5 py-1 text-[11px] font-display font-bold text-amber-300"
              >
                <CloudRain className="w-3.5 h-3.5 shrink-0" />
                <span className="font-num">Шторм {hud.honeystormRemainingSec}с</span>
              </div>
            )}

            {(hud.meteorShowerRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-meteor-shower"
                className="flex items-center gap-1.5 bss-bar-shell border-purple-400/70 rounded-lg px-2.5 py-1 text-[11px] font-display font-bold text-purple-200"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="font-num">Метеоры {hud.meteorShowerRemainingSec}с</span>
              </div>
            )}

            {(hud.gumdropRainRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-gumdrop-rain"
                className="flex items-center gap-1.5 bss-bar-shell border-pink-400/70 rounded-lg px-2.5 py-1 text-[11px] font-display font-bold text-pink-200"
              >
                <Candy className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="font-num">Гамдропы {hud.gumdropRainRemainingSec}с</span>
              </div>
            )}

            {hud.antChallenge?.active && (
              <div
                data-testid="hud-ant-challenge"
                className="flex items-center gap-1.5 bss-bar-shell border-rose-400/70 rounded-lg px-3 py-1 text-white"
              >
                <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <div className="text-[11px] font-num leading-tight">
                  <span className="font-display font-bold">
                    Муравьи В{hud.antChallenge.wave}
                  </span>{' '}
                  · {hud.antChallenge.remainingSec}с · Счёт {hud.antChallenge.score}
                </div>
              </div>
            )}

            {hud.stickBugChallenge?.active && (
              <div
                data-testid="hud-stickbug"
                className="flex items-center gap-1.5 bss-bar-shell border-emerald-400/70 rounded-lg px-3 py-1 text-white"
              >
                <Bug className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <div className="text-[11px] font-num leading-tight">
                  <span className="font-display font-bold">
                    Палочник · {hud.stickBugChallenge.fieldName}
                  </span>{' '}
                  · {hud.stickBugChallenge.remainingSec}с · HP {formatNum(hud.stickBugChallenge.hp)}
                </div>
              </div>
            )}

            {hud.roboChallenge?.active && (
              <div
                data-testid="hud-robo-challenge"
                className="flex items-center gap-2 bss-bar-shell border-cyan-400/70 rounded-lg px-3 py-1 text-white"
              >
                <Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <div className="text-[11px] font-num leading-tight">
                  <span className="font-display font-bold text-cyan-200">
                    Робо Р{hud.roboChallenge.round}/{ROBO_MAX_ROUNDS}
                  </span>{' '}
                  · {hud.roboChallenge.targetFieldName} ·{' '}
                  <b className="text-amber-300">
                    {hud.roboChallenge.phase === 'upgrade_choice'
                      ? 'Модуль!'
                      : `${hud.roboChallenge.remainingSec}с`}
                  </b>
                </div>
                {hud.roboChallenge.phase === 'upgrade_choice' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (onOpenRoboPanel) onOpenRoboPanel();
                      else onToggleTab('shop');
                    }}
                    className="pointer-events-auto px-2 py-0.5 rounded bg-cyan-400 text-[#082F49] font-display font-bold text-[10px] cursor-pointer shrink-0 animate-pulse"
                  >
                    Выбрать!
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* LEFT SIDEBAR: Nectar gauges when Left Drawer is closed */}
      <div className="flex items-center justify-between gap-2 my-auto pointer-events-none">
        {!activeTab && (hud.nectars?.length ?? 0) > 0 && (
          <div
            data-testid="hud-nectars"
            className="flex flex-col items-start gap-1.5 max-w-[180px] pointer-events-auto"
          >
            {hud.nectars!.map((n) => {
              const def = NECTAR_BY_ID[n.id];
              const mins = Math.max(1, Math.ceil(n.seconds / 60));
              const pct = Math.max(4, Math.min(100, Math.round(n.ratio * 100)));
              return (
                <div
                  key={n.id}
                  title={`${def?.name ?? n.name} (${mins} мин) — ${def?.description ?? ''}`}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bss-bar-shell text-white"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: n.color }}
                  />
                  <div className="flex flex-col leading-none min-w-[44px]">
                    <div className="flex items-center justify-between gap-1.5 text-[9px] font-display font-bold">
                      <span>{n.shortName}</span>
                      <span className="font-num text-amber-200">{mins}м</span>
                    </div>
                    <div className="w-full h-1 bg-black/55 rounded-sm overflow-hidden mt-1">
                      <div
                        className="h-full transition-[width] duration-300"
                        style={{ width: `${pct}%`, backgroundColor: n.color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM ZONE: Contextual Prompts + 1-0 Hotbar (Bottom-Center) */}
      <div className="flex flex-col items-center gap-2 pointer-events-none relative">
        {(hud.nearWindShrine || hud.nearReadyPlanter || hud.nearBlender || hud.isBackpackFull) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {hud.isBackpackFull && (
              <div
                data-testid="backpack-full-warning"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 border border-rose-950 bss-gloss text-white font-display font-bold text-xs shadow-lg hud-text-shadow"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-200" />
                <span>Рюкзак полон — вернитесь к улью!</span>
              </div>
            )}

            {hud.nearReadyPlanter && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-[1.5px] border-emerald-900 bg-emerald-600 hover:brightness-105 bss-gloss text-xs font-display font-bold text-white cursor-pointer transition-[transform,filter] duration-150 active:translate-y-0.5 shadow-lg hud-text-shadow"
              >
                <Sprout className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Собрать {hud.nearReadyPlanter.name} ({hud.nearReadyPlanter.nectarName}) [E]
                </span>
              </button>
            )}

            {hud.nearBlender && (
              <button
                type="button"
                data-testid="near-blender-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-[1.5px] bss-gloss text-xs font-display font-bold cursor-pointer transition-[transform,filter] duration-150 active:translate-y-0.5 shadow-lg hud-text-shadow ${
                  hud.blenderQueue && isBlenderReady(hud.blenderQueue)
                    ? 'bg-emerald-600 border-emerald-900 hover:brightness-105 text-white'
                    : 'bg-sky-600 border-sky-900 hover:brightness-105 text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.blenderQueue && isBlenderReady(hud.blenderQueue)
                    ? 'Блендер: Забрать [E]'
                    : 'Блендер [E]'}
                </span>
              </button>
            )}

            {hud.nearWindShrine && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-[1.5px] bss-gloss text-xs font-display font-bold cursor-pointer transition-[transform,filter] duration-150 active:translate-y-0.5 shadow-lg ${
                  hud.nearWindShrine.unlocked && hud.nearWindShrine.ready
                    ? 'bg-sky-500 border-sky-900 hover:brightness-105 text-white hud-text-shadow'
                    : 'bss-bar-shell text-sky-200 border-sky-400/50'
                }`}
              >
                <Wind className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.nearWindShrine.unlocked
                    ? hud.nearWindShrine.ready
                      ? 'Алтарь Ветра [F]'
                      : `Алтарь Ветра (${formatCooldownShort(hud.nearWindShrine.remainingSec)})`
                    : 'Алтарь Ветра · 35+ пчёл'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Classic BSS 1-0 Bottom Hotbar */}
        <div className="flex flex-col items-center gap-1 pointer-events-auto">
          {draggingAssignableItem && (
            <div className="px-3 py-1 rounded-lg bg-[#F5ECD8] border border-amber-500 text-[#1E160F] text-[11px] font-display font-bold shadow-md animate-bounce">
              Отпустите предмет на любой слот [1–0]
            </div>
          )}
          <div
            aria-label="Быстрая панель 1-0"
            className={`flex flex-wrap items-center justify-center gap-1 bss-bar-shell rounded-xl p-1.5 transition-all duration-150 ${
              draggingAssignableItem ? 'ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(245,158,11,0.45)]' : ''
            }`}
          >
            {(hud.hotbarSlots?.length ? hud.hotbarSlots : DEFAULT_HOTBAR_SLOTS).map((itemId, idx) => {
              const slotNumber = idx + 1;
              const keyHint = slotNumber === 10 ? '0' : String(slotNumber);
              const isSprinkler = itemId === 'sprinkler';
              const count = hud.hotbarCounts[itemId] ?? 0;
              const available = isSprinkler ? hud.maxSprinklers > 0 : count > 0;
              const countLabel = isSprinkler
                ? hud.maxSprinklers > 0
                  ? `${hud.placedSprinklersCount}/${hud.maxSprinklers}`
                  : '—'
                : `${count}`;
              const def = itemId === 'sprinkler' ? undefined : UNIFIED_ITEM_DEFS[itemId];
              const itemName = isSprinkler ? 'Спринклер' : (def?.name ?? itemId);
              const itemDesc = isSprinkler ? 'Поставить спринклер на поле' : (def?.description ?? '');

              return (
                <button
                  key={`slot-${slotNumber}-${itemId}`}
                  type="button"
                  data-testid={`hotbar-slot-${slotNumber}`}
                  title={`${itemName} [${keyHint}] — ${itemDesc}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const dropped = (e.dataTransfer.getData('text/plain') || draggingAssignableItem) as HotbarAssignableId;
                    if (dropped) {
                      onAssignHotbarSlot?.(idx, dropped);
                    }
                  }}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseHotbarSlot(slotNumber);
                  }}
                  className={`relative w-12 h-12 md:w-[54px] md:h-[54px] rounded-xl border-2 bss-gloss flex flex-col items-center justify-center transition-[transform,background-color,border-color,opacity,box-shadow] duration-150 active:translate-y-0.5 cursor-pointer ${
                    draggingAssignableItem
                      ? '-translate-y-2 scale-110 bg-[#3B3025] border-[#FDE047] shadow-[0_8px_18px_rgba(245,158,11,0.45)] opacity-100'
                      : available
                        ? 'bg-[#2C251F]/95 hover:bg-[#3A3129] border-amber-300/80 shadow-[0_2px_8px_rgba(0,0,0,0.45)]'
                        : 'bg-[#171310]/85 border-white/25 opacity-65 hover:opacity-90'
                  }`}
                >
                  <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#14100C]/90 border border-white/20 text-[11px] font-num font-black text-white leading-tight">
                    {keyHint}
                  </span>
                  <HotbarItemSvgIcon
                    itemId={itemId}
                    sprinklerId={hud.sprinklerId}
                    className="w-6 h-6 md:w-7 md:h-7"
                  />
                  <span
                    className={`absolute bottom-0.5 right-0.5 text-[11px] font-num font-black leading-tight px-1.5 py-0.5 rounded-md border ${
                      available
                        ? 'bg-[#14100C]/95 border-amber-400/50 text-[#FDE047]'
                        : 'bg-[#14100C]/90 border-white/15 text-slate-300'
                    }`}
                  >
                    {countLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mob / Boss (i) Inspect Card */}
      {inspectEntity && (() => {
        const mobDef = !inspectEntity.isBoss
          ? MOBS[inspectEntity.kind as keyof typeof MOBS]
          : null;
        const bossDef = inspectEntity.isBoss
          ? BOSS_BY_ID[inspectEntity.kind as keyof typeof BOSS_BY_ID]
          : null;
        if (!mobDef && !bossDef) return null;

        const maxW = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const maxH = typeof window !== 'undefined' ? window.innerHeight : 720;
        const left = Math.max(12, Math.min(maxW - 316, inspectEntity.screenX + 14));
        const top = Math.max(76, Math.min(maxH - 360, inspectEntity.screenY - 24));
        const lvlMult = Math.pow(1.45, Math.max(0, inspectEntity.level - 1));
        const hpVal = bossDef
          ? Math.round(bossDef.baseHp * lvlMult)
          : Math.round(mobDef!.maxHp * (1 + (inspectEntity.level - 1) * 0.35));
        const dmgVal = bossDef ? bossDef.damage : mobDef!.damage;
        const speedVal = bossDef ? bossDef.speed : mobDef!.speed;
        const respawnVal = bossDef ? bossDef.respawnSec : mobDef!.respawnSec;
        const rewardItemDef = bossDef?.rewardItem ? UNIFIED_ITEM_DEFS[bossDef.rewardItem] : null;
        const mobStickers = mobDef?.stickerPool ?? [];

        return (
          <div
            data-testid="entity-info-card"
            style={{ left, top }}
            className="fixed z-30 w-[315px] rounded-2xl bg-[#F7EFE0] border-2 border-[#BFA882] shadow-[0_16px_38px_rgba(12,8,5,0.52)] p-4 text-[#1A130C] space-y-3 pointer-events-auto animate-banner-pop"
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#D5C3A2]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border border-black/25 flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: bossDef ? bossDef.bodyColor : mobDef!.bodyColor,
                  }}
                >
                  {bossDef ? (
                    <Skull className="w-5 h-5 text-white" />
                  ) : (
                    <Bug className="w-5 h-5 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-base leading-tight">
                    {bossDef ? bossDef.name : mobDef!.name}
                  </div>
                  <div className="text-[13px] font-num font-bold text-[#4A3E31] flex items-center gap-1.5">
                    <span>Ур. {inspectEntity.level}</span>
                    <span>·</span>
                    <span className={bossDef ? 'text-[#B91C1C]' : 'text-[#8A4200]'}>
                      {bossDef ? 'Босс' : 'Моб'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Закрыть карточку существа"
                onClick={onCloseInspectEntity}
                className="w-7 h-7 rounded-lg bg-[#E4D3B3] hover:bg-[#D6C198] text-[#1A130C] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bossDef?.title && (
              <div className="text-[13px] font-medium text-[#4A3E31] leading-snug">
                {bossDef.title}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 text-center text-xs font-num">
              <div className="p-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
                <div className="text-[#4A3E31] font-semibold">HP</div>
                <div className="font-extrabold text-[13px] text-[#1A130C]">{formatNum(hpVal)}</div>
              </div>
              <div className="p-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
                <div className="text-[#4A3E31] font-semibold flex items-center justify-center gap-0.5">
                  <ShieldAlert className="w-3 h-3 text-[#B91C1C]" />
                  Урон
                </div>
                <div className="font-extrabold text-[13px] text-[#B91C1C]">{dmgVal}</div>
              </div>
              <div className="p-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
                <div className="text-[#4A3E31] font-semibold">Скор.</div>
                <div className="font-extrabold text-[13px] text-[#0369A1]">{speedVal}</div>
              </div>
              <div className="p-1.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
                <div className="text-[#4A3E31] font-semibold flex items-center justify-center gap-0.5">
                  <Timer className="w-3 h-3" />
                  Респ
                </div>
                <div className="font-extrabold text-[13px] text-[#1A130C]">{respawnVal}с</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#EADCC4] border border-[#BFA882] space-y-2 text-[13px]">
              <div className="font-display font-bold text-[#1A130C] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#8A4200]" />
                <span>Награды и дроп</span>
              </div>
              <div className="flex flex-wrap gap-1.5 font-num text-xs">
                <span className="px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-[#BFA882] font-bold text-[#8A4200]">
                  +{formatNum(bossDef ? bossDef.rewardHoney : mobDef!.rewardHoney)} мёда
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-[#BFA882] font-bold text-[#046C4E]">
                  +{bossDef ? bossDef.rewardTreats : mobDef!.rewardTreats} угод.
                </span>
                {bossDef ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-[#BFA882] font-bold text-[#0369A1]">
                    +{bossDef.rewardTickets}🎫
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-[#BFA882] font-bold text-[#0369A1]">
                    Билет {Math.round(mobDef!.ticketChance * 100)}%
                  </span>
                )}
              </div>

              {bossDef && rewardItemDef && (
                <div className="text-[13px] font-semibold text-[#1A130C] pt-0.5">
                  Гарант: <b className="text-[#8A4200]">{rewardItemDef.name} ×{bossDef.rewardItemCount ?? 1}</b> + шанс на амулет / стикер 45%
                </div>
              )}

              {mobDef?.lootTable && mobDef.lootTable.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  {mobDef.lootTable.map((entry, idx) => {
                    const iDef = UNIFIED_ITEM_DEFS[entry.itemId];
                    return (
                      <div
                        key={`${entry.itemId}-${idx}`}
                        className="flex items-center justify-between gap-2 text-xs font-num"
                      >
                        <span className="flex items-center gap-1.5 font-semibold text-[#1A130C]">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: iDef?.color ?? '#D97706' }}
                          />
                          <span>
                            {iDef?.name ?? entry.itemId} ×{entry.count}
                          </span>
                        </span>
                        <span className="font-bold text-[#046C4E] shrink-0">
                          {Math.round(entry.chance * 100)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {mobDef && mobStickers.length > 0 && (
                <div className="pt-1.5 border-t border-[#C5B08B] space-y-1">
                  <div className="text-xs font-bold text-[#6B21A8] flex items-center justify-between">
                    <span>Редкий стикер-дроп:</span>
                    <span className="font-num">{((mobDef.stickerChance ?? 0) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {mobStickers.map((sid) => {
                      const st = STICKER_BY_ID[sid];
                      if (!st) return null;
                      return (
                        <span
                          key={sid}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7EFE0] border border-[#BFA882] text-xs font-semibold"
                        >
                          <StickerSvgIcon stickerId={sid} className="w-4 h-4 shrink-0" />
                          <span>{st.name}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
