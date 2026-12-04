import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Egg,
  ShoppingBag,
  Map,
  Sparkles,
  AlertTriangle,
  Heart,
  Swords,
  Gift,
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
  BackpackSvgIcon,
  CircularBuffBadge,
  CogIcon,
  HoneyJarIcon,
  HotbarItemSvgIcon,
  StickerSvgIcon,
  TicketIcon,
} from './Icons';
import {
  BossSvgIcon,
  BuffSvgIcon,
  FieldSvgIcon,
  MobSvgIcon,
} from './GameIcons';
import { Badge, Button, Card, Chip, Panel, ProgressBar } from './ui';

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
  return <BuffSvgIcon buffId={id} className="w-5 h-5" />;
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
  const [showBackpackTooltip, setShowBackpackTooltip] = useState(false);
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
  const isNearlyFull = !hud.isBackpackFull && fillRatio >= 0.9;

  const whiteVal = Math.max(0, hud.pollenByColor?.white ?? 0);
  const blueVal = Math.max(0, hud.pollenByColor?.blue ?? 0);
  const redVal = Math.max(0, hud.pollenByColor?.red ?? 0);
  const colorSum = whiteVal + blueVal + redVal;

  const whiteFrac = colorSum > 0 ? whiteVal / colorSum : 1;
  const blueFrac = colorSum > 0 ? blueVal / colorSum : 0;
  const redFrac = colorSum > 0 ? redVal / colorSum : 0;

  const whitePct = fillPct * whiteFrac;
  const bluePct = fillPct * blueFrac;
  const redPct = fillPct * redFrac;

  const bagWhiteAmt = Math.round(hud.pollen * whiteFrac);
  const bagBlueAmt = Math.round(hud.pollen * blueFrac);
  const bagRedAmt = Math.max(0, Math.round(hud.pollen) - bagWhiteAmt - bagBlueAmt);
  const bagWhiteShare = Math.round(whiteFrac * 100);
  const bagBlueShare = Math.round(blueFrac * 100);
  const bagRedShare = Math.max(0, 100 - bagWhiteShare - bagBlueShare);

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
                  className="group relative flex flex-col items-center gap-0.5 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D]"
                >
                  <div
                    className={`relative w-10 h-10 md:w-11 md:h-11 rounded-xl border-2 border-b-4 flex items-center justify-center transition-[transform,filter,background-color,border-color] duration-100 group-active:translate-y-[2px] group-active:border-b-2 ${
                      active
                        ? 'bg-gradient-to-b from-[#FFD85E] to-[#FFC83D] border-[#8F5300] text-[#1E1108] shadow-[0_3px_12px_rgba(255,200,61,0.42),inset_0_1px_0_rgba(255,255,255,0.52)]'
                        : 'bg-gradient-to-b from-[#3A2415] to-[#2B1A10] hover:brightness-115 border-[#F5B731]/75 text-[#FFF4D6] shadow-[0_3px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,244,214,0.16)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {badge > 0 && (
                      <span
                        data-testid={`badge-${id}`}
                        className="absolute -top-2 -right-2 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#3DDC6B] border-2 border-[#186A31] text-[#0A2413] font-num font-black text-xs flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                      >
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </div>
                  <span className="hidden lg:block text-xs font-display font-extrabold text-[#FFF4D6] hud-text-shadow leading-none">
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
              className="relative flex items-center w-[154px] sm:w-[200px] h-[40px] pl-8 pr-3 rounded-xl bss-bar-shell overflow-visible"
              title="Ваш накопленный мёд"
            >
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] pointer-events-none">
                <HoneyJarIcon className="w-8 h-8" />
              </div>
              <div className="w-full">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#CDB68A] leading-none">
                    Мёд
                  </span>
                  <span
                    data-testid="hud-honey"
                    className="font-display font-extrabold text-sm sm:text-base text-[#FFC83D] font-num hud-text-shadow leading-none"
                  >
                    {formatNum(displayHoney)}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#1A0E07] rounded-full overflow-hidden mt-1 border border-[#6E4B2E]">
                  <div className="h-full w-full bg-gradient-to-r from-[#F5B731] via-[#FFC83D] to-[#FFD85E] bss-gloss" />
                </div>
              </div>
            </div>

            {/* 2. BSS Backpack / Pollen Bar (BackpackSvgIcon, 3 color segments, 25/50/75% ticks, 90%/100% states, convert speed & tooltip) */}
            <div
              className="relative"
              onMouseEnter={() => setShowBackpackTooltip(true)}
              onMouseLeave={() => setShowBackpackTooltip(false)}
            >
              <button
                type="button"
                aria-expanded={showBackpackTooltip}
                aria-label={`${hud.backpackName}: ${formatNum(hud.pollen)} из ${formatNum(hud.capacity)}, конвертация ${formatNum(hud.convertRate)} в секунду`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowBackpackTooltip((v) => !v);
                }}
                className={`relative flex items-center w-[192px] sm:w-[254px] h-[44px] pl-9 pr-3 rounded-xl bss-bar-shell overflow-visible text-left cursor-pointer transition-[border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D] ${
                  hud.isBackpackFull
                    ? '!border-[#FF5A5F] ring-2 ring-[#FF5A5F] animate-pulse'
                    : isNearlyFull
                      ? '!border-[#FFC83D] ring-1 ring-[#FFC83D]/80'
                      : ''
                }`}
                title={`${hud.backpackName}: ${formatNum(hud.pollen)} / ${formatNum(hud.capacity)} (${Math.round(fillPct)}%) · Конверт ${formatNum(hud.convertRate)}/с`}
              >
                <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] pointer-events-none">
                  <BackpackSvgIcon
                    backpackId={hud.backpackId ?? 'pouch'}
                    className="w-8 h-8"
                  />
                </div>
                <div className="w-full min-w-0">
                  <div className="flex items-baseline justify-between gap-1 leading-none">
                    <div className="flex items-baseline gap-1 min-w-0">
                      <span className="text-[11px] font-display font-bold text-[#CDB68A] truncate max-w-[74px] sm:max-w-[92px]">
                        {hud.backpackName}
                      </span>
                      <span
                        data-testid="hud-convert-rate"
                        className={`text-[10px] font-num font-extrabold shrink-0 ${
                          hud.converting ? 'text-[#3DDC6B]' : 'text-[#CDB68A]/90'
                        }`}
                      >
                        {formatNum(hud.convertRate)}/с
                      </span>
                    </div>
                    <span
                      data-testid="hud-pollen"
                      className={`font-display font-extrabold text-xs sm:text-sm font-num hud-text-shadow shrink-0 ${
                        hud.isBackpackFull
                          ? 'text-[#FF5A5F]'
                          : isNearlyFull
                            ? 'text-[#FFC83D]'
                            : 'text-[#FFF4D6]'
                      }`}
                    >
                      {formatNum(hud.pollen)}/{formatNum(hud.capacity)}
                    </span>
                  </div>
                  <div
                    className={`relative w-full h-2.5 bg-[#1A0E07] rounded-full overflow-hidden flex mt-1 border ${
                      hud.isBackpackFull
                        ? 'border-[#FF5A5F]/85'
                        : isNearlyFull
                          ? 'border-[#FFC83D]/85'
                          : 'border-[#6E4B2E]'
                    }`}
                  >
                    {whitePct > 0 && (
                      <div
                        className="h-full bg-gradient-to-r from-[#FFF4D6] to-[#D6C3A5] bss-gloss transition-[width] duration-100"
                        style={{ width: `${whitePct}%` }}
                      />
                    )}
                    {bluePct > 0 && (
                      <div
                        className="h-full bg-gradient-to-r from-[#6CC6FF] to-[#2B8FE6] bss-gloss transition-[width] duration-100"
                        style={{ width: `${bluePct}%` }}
                      />
                    )}
                    {redPct > 0 && (
                      <div
                        className="h-full bg-gradient-to-r from-[#FF7B7F] to-[#D9383E] bss-gloss transition-[width] duration-100"
                        style={{ width: `${redPct}%` }}
                      />
                    )}
                    {/* 25% / 50% / 75% tick marks */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-1/4 w-[1.5px] bg-[#120A05]/80 pointer-events-none z-10"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-1/2 w-[1.5px] bg-[#120A05]/80 pointer-events-none z-10"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-3/4 w-[1.5px] bg-[#120A05]/80 pointer-events-none z-10"
                    />
                  </div>
                </div>
              </button>

              {showBackpackTooltip && (
                <Panel
                  data-testid="backpack-tooltip"
                  radius="lg"
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-30 w-[264px] p-3 space-y-2 text-left pointer-events-auto animate-banner-pop"
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#6E4B2E]">
                    <div className="flex items-center gap-2 min-w-0">
                      <BackpackSvgIcon
                        backpackId={hud.backpackId ?? 'pouch'}
                        className="w-7 h-7 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-xs text-[#FFF4D6] truncate">
                          {hud.backpackName}
                        </div>
                        <div className="text-[11px] font-num font-bold text-[#CDB68A]">
                          {formatNum(hud.pollen)} / {formatNum(hud.capacity)}
                        </div>
                      </div>
                    </div>
                    <Badge
                      tone={hud.isBackpackFull ? 'danger' : isNearlyFull ? 'gold' : 'info'}
                      size="sm"
                      className="font-num shrink-0"
                    >
                      {Math.round(fillPct)}%
                    </Badge>
                  </div>

                  <div className="space-y-1 text-xs font-num">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#FFF4D6] font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FFF4D6] border border-black/30 shrink-0" />
                        Белая пыльца
                      </span>
                      <span className="font-bold text-[#FFF4D6]">
                        {formatNum(bagWhiteAmt)} ({bagWhiteShare}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#4DB8FF] font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#4DB8FF] border border-black/30 shrink-0" />
                        Синяя пыльца
                      </span>
                      <span className="font-bold text-[#4DB8FF]">
                        {formatNum(bagBlueAmt)} ({bagBlueShare}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#FF8A8E] font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5A5F] border border-black/30 shrink-0" />
                        Красная пыльца
                      </span>
                      <span className="font-bold text-[#FF8A8E]">
                        {formatNum(bagRedAmt)} ({bagRedShare}%)
                      </span>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-[#6E4B2E] flex items-center justify-between gap-2 text-[11px] font-num">
                    <span className="text-[#CDB68A] font-semibold">Конвертация у улья:</span>
                    <span className="font-extrabold text-[#3DDC6B]">
                      {formatNum(hud.convertRate)}/с
                    </span>
                  </div>

                  {(hud.isBackpackFull || isNearlyFull || hud.converting) && (
                    <div
                      className={`text-[11px] font-display font-bold leading-snug ${
                        hud.isBackpackFull
                          ? 'text-[#FF8A8E]'
                          : hud.converting
                            ? 'text-[#3DDC6B]'
                            : 'text-[#FFC83D]'
                      }`}
                    >
                      {hud.converting
                        ? 'Пчёлы перерабатывают пыльцу в мёд!'
                        : hud.isBackpackFull
                          ? 'Рюкзак полон! Вернитесь к улью [E].'
                          : 'Заполнено 90%+ — скоро понадобится улей.'}
                    </div>
                  )}
                </Panel>
              )}
            </div>

            {/* 3. Tickets & Cogs */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={`Билеты: ${formatNum(hud.tickets)} — открыть Магазин`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTab('shop');
                }}
                title="Билеты (открыть Магазин)"
                className="h-[40px] px-2.5 rounded-xl bss-bar-shell hover:brightness-110 flex items-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-[filter,transform] duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D]"
              >
                <TicketIcon className="w-5 h-5 shrink-0" />
                <span
                  data-testid="hud-tickets"
                  className="font-display font-extrabold text-xs sm:text-sm font-num text-[#FFF4D6] hud-text-shadow"
                >
                  {formatNum(hud.tickets)}
                </span>
              </button>

              {((hud.cogs ?? 0) > 0 || hud.beeCount >= 15 || hud.roboChallenge?.active) && (
                <button
                  type="button"
                  aria-label={`Шестерёнки: ${formatNum(hud.cogs ?? 0)} — открыть Робо-Челлендж`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (onOpenRoboPanel) onOpenRoboPanel();
                    else onToggleTab('shop');
                  }}
                  title="Шестерёнки Робо-Челленджа"
                  className="h-[40px] px-2.5 rounded-xl bss-bar-shell hover:brightness-110 flex items-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-[filter,transform] duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4DB8FF]"
                >
                  <CogIcon className="w-4 h-4 shrink-0" />
                  <span
                    data-testid="hud-cogs"
                    className="font-display font-extrabold text-xs sm:text-sm font-num text-[#4DB8FF] hud-text-shadow"
                  >
                    {formatNum(hud.cogs ?? 0)}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Signature BSS Top-Center "Make Honey" Prompt Button when at Hive */}
          {hud.inHiveZone && (
            <Button
              data-testid="convert-honey-btn"
              size="sm"
              variant={hud.converting ? 'primary' : canConvertNow ? 'buy' : 'ghost'}
              disabled={!canConvertNow}
              title={`Пчёлы переработают пыльцу у улья (${hud.convertRate}/с)`}
              onClick={(e) => {
                e.currentTarget.blur();
                onConvert();
              }}
              className="px-5 shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
            >
              {hud.converting
                ? `Пчёлы конвертят… (${hud.convertRate}/с)`
                : 'Сделать мёд [E]'}
            </Button>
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
              className={`relative h-[40px] px-3 rounded-xl border-2 border-b-4 flex items-center gap-1.5 cursor-pointer transition-[filter,transform,background-color] duration-100 active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D] ${
                mapActive
                  ? 'bg-gradient-to-b from-[#FFD85E] to-[#FFC83D] border-[#8F5300] text-[#1E1108] shadow-[0_3px_12px_rgba(255,200,61,0.42)]'
                  : 'bg-gradient-to-b from-[#3A2415] to-[#2B1A10] hover:brightness-115 border-[#F5B731]/75 text-[#FFF4D6] shadow-[0_3px_10px_rgba(0,0,0,0.45)]'
              }`}
            >
              <Map className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline font-display font-extrabold text-xs">
                Карта
              </span>
              {tabBadges.newLocations > 0 ? (
                <span
                  data-testid="badge-map"
                  className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-[#3DDC6B] border-2 border-[#186A31] text-[#0A2413] font-display font-black text-[11px] leading-none whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                >
                  New
                </span>
              ) : tabBadges.map > 0 ? (
                <span
                  data-testid="badge-map"
                  className="absolute -top-2 -right-2 min-w-[21px] h-[21px] px-1.5 rounded-full bg-[#3DDC6B] border-2 border-[#186A31] text-[#0A2413] font-num font-black text-xs flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                >
                  {tabBadges.map > 9 ? '9+' : tabBadges.map}
                </span>
              ) : null}
            </button>

            {/* Custom Camera Zoom Control (50% - 200%) */}
            <div
              className="hidden sm:flex items-center gap-1 h-[40px] px-1.5 rounded-xl bss-bar-shell text-[#FFF4D6]"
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
                className="w-6 h-7 flex items-center justify-center rounded-lg hover:bg-[#4A311D] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFC83D]"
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
                className="hidden lg:block w-16 h-1.5 accent-[#FFC83D] cursor-pointer"
              />
              <button
                type="button"
                aria-label={`Сбросить масштаб камеры до 100% (сейчас ${zoomPct}%)`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetZoomScale(1.0);
                }}
                title="Сбросить масштаб до 100%"
                className="px-1 font-num font-extrabold text-[11px] text-[#FFC83D] hover:text-[#FFF4D6] cursor-pointer whitespace-nowrap min-w-[36px] text-center focus-visible:outline-2 focus-visible:outline-[#FFC83D] rounded"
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
                className="w-6 h-7 flex items-center justify-center rounded-lg hover:bg-[#4A311D] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0 focus-visible:outline-2 focus-visible:outline-[#FFC83D]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Location Chip + (i) Field Breakdown Trigger */}
            <div
              className="hidden md:flex items-center gap-1.5 h-[40px] px-2.5 rounded-xl bss-bar-shell text-[#FFF4D6]"
              title={hud.locationName}
            >
              <MapPin className="w-3.5 h-3.5 text-[#FFC83D] shrink-0" />
              <div className="text-left leading-tight">
                <div className="font-display font-bold text-[11px] text-[#FFF4D6] truncate max-w-[120px] hud-text-shadow">
                  {hud.locationName}
                </div>
                <div className="text-[10px] font-num font-semibold text-[#CDB68A]">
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
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ml-0.5 focus-visible:outline-2 focus-visible:outline-[#FFC83D] ${
                    showFieldBreakdown
                      ? 'bg-[#FFC83D] text-[#1E1108] border-[#8F5300]'
                      : 'bg-[#3B2616] hover:bg-[#4A311D] text-[#FFC83D] border-[#F5B731]/65'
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
              className="w-[40px] h-[40px] flex items-center justify-center rounded-xl bss-bar-shell hover:brightness-115 text-[#FFF4D6] transition-[filter,transform] duration-100 active:translate-y-[1px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFC83D]"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#CDB68A]" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Пауза"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-[40px] h-[40px] flex items-center justify-center rounded-xl bss-bar-shell hover:brightness-115 text-[#FFF4D6] transition-[filter,transform] duration-100 active:translate-y-[1px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFC83D]"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Roblox-style Top-Right Health Bar when Damaged */}
          {isDamaged && (
            <div
              className="flex items-center gap-2 bss-bar-shell rounded-xl px-2.5 py-1.5 border-[#FF5A5F]/80"
              title="Здоровье пчеловода (восстанавливается вне боя)"
            >
              <Heart className="w-3.5 h-3.5 shrink-0 text-[#FF5A5F] fill-[#FF5A5F] animate-pulse" />
              <div className="w-24">
                <div className="flex items-center justify-between text-[11px] font-num font-extrabold leading-none mb-1 text-[#FFF4D6]">
                  <span>HP</span>
                  <span>
                    {Math.ceil(hud.playerHp)}/{hud.playerMaxHp}
                  </span>
                </div>
                <ProgressBar
                  value={hpPct}
                  max={100}
                  tone={hpPct <= 35 ? 'danger' : 'success'}
                  height="sm"
                />
              </div>
            </div>
          )}

          {/* Active Sprout card moved to Top-Right below controls */}
          {hud.activeSprout && (
            <div
              data-testid="hud-sprout"
              className="flex items-center gap-2 bss-bar-shell rounded-xl px-3 py-1.5 text-[#FFF4D6] pointer-events-none"
              style={{ borderColor: hud.activeSprout.color }}
            >
              <Sprout
                className="w-4 h-4 shrink-0"
                style={{ color: hud.activeSprout.color }}
              />
              <div className="min-w-[130px] max-w-[180px]">
                <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold leading-tight">
                  <span className="truncate">
                    {hud.activeSprout.tierName} · {hud.activeSprout.fieldName}
                  </span>
                  <span className="font-num text-[#FFC83D] shrink-0">
                    {formatCooldownShort(hud.activeSprout.remainingSec)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#1A0E07] rounded-full overflow-hidden mt-1 border border-[#6E4B2E]">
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
              <span className="text-[11px] font-num font-extrabold text-[#3DDC6B] shrink-0">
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
              <Panel
                data-testid="field-info-popover"
                radius="lg"
                className="w-[292px] p-3.5 space-y-2.5 animate-banner-pop"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#6E4B2E]">
                  <div className="flex items-center gap-2 min-w-0">
                    <FieldSvgIcon fieldId={field.id} className="w-7 h-7 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-sm leading-tight text-[#FFF4D6]">
                        {field.name}
                      </div>
                      <div className="text-xs font-num font-semibold text-[#CDB68A]">
                        Множ. ×{field.pollenMult.toFixed(1)} · Конв. ×{field.honeyMult.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowFieldBreakdown(false)}
                    aria-label="Закрыть расчёт поля"
                    className="!p-1.5 !rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex items-center justify-between text-[13px] font-num">
                  <span className="font-semibold text-[#CDB68A]">Расчёт за удар:</span>
                  <span className="font-extrabold text-[#FFC83D]">~{formatNum(estPerHit)} пыльцы</span>
                </div>

                <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#1C1009] flex border border-[#6E4B2E]">
                  {wPct > 0 && (
                    <div
                      className="h-full bg-[#FFF4D6]"
                      style={{ width: `${wPct}%` }}
                    />
                  )}
                  {bPct > 0 && (
                    <div
                      className="h-full bg-[#4DB8FF]"
                      style={{ width: `${bPct}%` }}
                    />
                  )}
                  {rPct > 0 && (
                    <div
                      className="h-full bg-[#FF5A5F]"
                      style={{ width: `${rPct}%` }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-xs font-num">
                  <Card tone="subtle" radius="md" className="p-2 text-center">
                    <div className="font-bold text-[#CDB68A]">Белая</div>
                    <div className="font-extrabold text-sm text-[#FFF4D6]">{wPct}%</div>
                    <div className="text-xs text-[#CDB68A]">~{formatNum(estW)}</div>
                  </Card>
                  <Card tone="info" radius="md" className="p-2 text-center">
                    <div className="font-bold text-[#4DB8FF]">Синяя</div>
                    <div className="font-extrabold text-sm text-[#FFF4D6]">{bPct}%</div>
                    <div className="text-xs text-[#CDB68A]">~{formatNum(estB)}</div>
                  </Card>
                  <Card tone="danger" radius="md" className="p-2 text-center">
                    <div className="font-bold text-[#FF8A8E]">Красная</div>
                    <div className="font-extrabold text-sm text-[#FFF4D6]">{rPct}%</div>
                    <div className="text-xs text-[#CDB68A]">~{formatNum(estR)}</div>
                  </Card>
                </div>
              </Panel>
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
            className="animate-banner-pop bg-[#2B1A10]/95 border-2 rounded-2xl px-5 py-2.5 text-center max-w-lg shadow-[0_12px_28px_rgba(0,0,0,0.6),0_4px_0_#1A0F08]"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-black text-base md:text-lg leading-tight hud-text-shadow tracking-tight"
              style={{ color: hud.banner.color }}
            >
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="text-xs md:text-[13px] font-bold text-[#FFF4D6] mt-1">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        )}

        {hud.bossBar && hud.bossBar.hp > 0 && (
          <div
            className="bss-bar-shell rounded-2xl px-4 py-2.5 w-76 sm:w-88 text-[#FFF4D6]"
            style={{ borderColor: hud.bossBar.color }}
          >
            <div className="flex items-center justify-between gap-2 text-[13px] font-bold mb-1.5">
              <span className="truncate flex items-center gap-1.5 hud-text-shadow">
                <BossSvgIcon kind={hud.bossBar.kind} className="w-5 h-5 shrink-0" />
                <span>
                  {hud.bossBar.name} (Ур.{hud.bossBar.level})
                </span>
                {hud.bossBar.isRogue && (
                  <Badge tone="info" size="sm">
                    Дикий
                  </Badge>
                )}
                {hud.bossBar.phase === 2 && (
                  <Badge tone="danger" size="sm">
                    Ф2
                  </Badge>
                )}
              </span>
              <span className="font-num text-[#FFC83D] shrink-0 hud-text-shadow font-extrabold">
                {Math.round(hud.bossBar.hp)}/{hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#1A0E07] rounded-full overflow-hidden border border-[#6E4B2E]">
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
          <Chip tone="danger" className="shadow-lg">
            <Swords className="w-3.5 h-3.5 shrink-0 text-[#FF5A5F]" />
            <span>{hud.rogueHint.label}</span>
          </Chip>
        )}

        {((hud.honeystormRemainingSec ?? 0) > 0 ||
          (hud.meteorShowerRemainingSec ?? 0) > 0 ||
          (hud.gumdropRainRemainingSec ?? 0) > 0 ||
          hud.antChallenge?.active ||
          hud.stickBugChallenge?.active ||
          hud.roboChallenge?.active) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-2xl">
            {(hud.honeystormRemainingSec ?? 0) > 0 && (
              <Chip data-testid="hud-honeystorm" tone="gold">
                <CloudRain className="w-3.5 h-3.5 shrink-0" />
                <span>Шторм {hud.honeystormRemainingSec}с</span>
              </Chip>
            )}

            {(hud.meteorShowerRemainingSec ?? 0) > 0 && (
              <Chip data-testid="hud-meteor-shower" tone="mythic">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#FFC83D]" />
                <span>Метеоры {hud.meteorShowerRemainingSec}с</span>
              </Chip>
            )}

            {(hud.gumdropRainRemainingSec ?? 0) > 0 && (
              <Chip data-testid="hud-gumdrop-rain" tone="mythic">
                <Candy className="w-3.5 h-3.5 shrink-0 text-[#FFC83D]" />
                <span>Гамдропы {hud.gumdropRainRemainingSec}с</span>
              </Chip>
            )}

            {hud.antChallenge?.active && (
              <Chip data-testid="hud-ant-challenge" tone="danger">
                <Swords className="w-3.5 h-3.5 text-[#FF5A5F] shrink-0" />
                <span>
                  Муравьи В{hud.antChallenge.wave} · {hud.antChallenge.remainingSec}с · Счёт {hud.antChallenge.score}
                </span>
              </Chip>
            )}

            {hud.stickBugChallenge?.active && (
              <Chip data-testid="hud-stickbug" tone="success">
                <Bug className="w-3.5 h-3.5 text-[#3DDC6B] shrink-0" />
                <span>
                  Палочник · {hud.stickBugChallenge.fieldName} · {hud.stickBugChallenge.remainingSec}с · HP {formatNum(hud.stickBugChallenge.hp)}
                </span>
              </Chip>
            )}

            {hud.roboChallenge?.active && (
              <Chip data-testid="hud-robo-challenge" tone="info" className="pointer-events-auto">
                <Cpu className="w-3.5 h-3.5 text-[#4DB8FF] shrink-0" />
                <span>
                  Робо Р{hud.roboChallenge.round}/{ROBO_MAX_ROUNDS} · {hud.roboChallenge.targetFieldName} ·{' '}
                  <b className="text-[#FFC83D]">
                    {hud.roboChallenge.phase === 'upgrade_choice'
                      ? 'Модуль!'
                      : `${hud.roboChallenge.remainingSec}с`}
                  </b>
                </span>
                {hud.roboChallenge.phase === 'upgrade_choice' && (
                  <Button
                    variant="info"
                    size="sm"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (onOpenRoboPanel) onOpenRoboPanel();
                      else onToggleTab('shop');
                    }}
                    className="!px-2 !py-0.5 !text-[11px] !rounded-lg animate-pulse"
                  >
                    Выбрать!
                  </Button>
                )}
              </Chip>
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
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bss-bar-shell text-[#FFF4D6]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: n.color }}
                  />
                  <div className="flex flex-col leading-none min-w-[48px]">
                    <div className="flex items-center justify-between gap-1.5 text-[10px] font-display font-bold">
                      <span>{n.shortName}</span>
                      <span className="font-num text-[#FFC83D]">{mins}м</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#1A0E07] rounded-full overflow-hidden mt-1 border border-[#6E4B2E]">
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
              <Chip
                data-testid="backpack-full-warning"
                tone="danger"
                className="bg-[#441E1C]/95 border-2 border-[#FF5A5F] text-[#FFF4D6] py-1.5 px-3 shadow-lg"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#FFC83D]" />
                <span>Рюкзак полон — вернитесь к улью!</span>
              </Chip>
            )}

            {hud.nearReadyPlanter && (
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className="shadow-lg"
              >
                <Sprout className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Собрать {hud.nearReadyPlanter.name} ({hud.nearReadyPlanter.nectarName}) [E]
                </span>
              </Button>
            )}

            {hud.nearBlender && (
              <Button
                data-testid="near-blender-btn"
                variant={hud.blenderQueue && isBlenderReady(hud.blenderQueue) ? 'primary' : 'info'}
                size="sm"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className="shadow-lg"
              >
                <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.blenderQueue && isBlenderReady(hud.blenderQueue)
                    ? 'Блендер: Забрать [E]'
                    : 'Блендер [E]'}
                </span>
              </Button>
            )}

            {hud.nearWindShrine && (
              <Button
                variant={hud.nearWindShrine.unlocked && hud.nearWindShrine.ready ? 'info' : 'ghost'}
                size="sm"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className="shadow-lg"
              >
                <Wind className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.nearWindShrine.unlocked
                    ? hud.nearWindShrine.ready
                      ? 'Алтарь Ветра [F]'
                      : `Алтарь Ветра (${formatCooldownShort(hud.nearWindShrine.remainingSec)})`
                    : 'Алтарь Ветра · 35+ пчёл'}
                </span>
              </Button>
            )}
          </div>
        )}

        {/* Classic BSS 1-0 Bottom Hotbar */}
        <div className="flex flex-col items-center gap-1 pointer-events-auto">
          {draggingAssignableItem && (
            <Chip tone="gold" className="shadow-md animate-bounce">
              Отпустите предмет на любой слот [1–0]
            </Chip>
          )}
          <div
            aria-label="Быстрая панель 1-0"
            className={`flex flex-wrap items-center justify-center gap-1.5 bss-bar-shell rounded-2xl p-1.5 transition-all duration-150 ${
              draggingAssignableItem ? 'ring-2 ring-[#FFC83D] shadow-[0_0_24px_rgba(255,200,61,0.45)]' : ''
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
                  aria-label={`Слот ${keyHint}: ${itemName} (${countLabel})`}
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
                  className={`relative w-12 h-12 md:w-[54px] md:h-[54px] rounded-xl border-2 border-b-4 flex flex-col items-center justify-center transition-[transform,background-color,border-color,opacity,box-shadow] duration-100 active:translate-y-[2px] active:border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC83D] ${
                    draggingAssignableItem
                      ? '-translate-y-2 scale-110 bg-[#4A311D] border-[#FFC83D] shadow-[0_8px_18px_rgba(255,200,61,0.45)] opacity-100'
                      : available
                        ? 'bg-gradient-to-b from-[#4A311D] to-[#3B2616] hover:brightness-110 border-[#F5B731]/85 shadow-[0_2px_8px_rgba(0,0,0,0.45)]'
                        : 'bg-[#25150C]/90 border-[#6E4B2E]/70 opacity-70 hover:opacity-95'
                  }`}
                >
                  <span className="absolute top-0.5 left-0.5 px-1 rounded bg-[#1C1009] border border-[#6E4B2E] text-[11px] font-num font-black text-[#FFF4D6] leading-tight">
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
                        ? 'bg-[#1C1009] border-[#F5B731]/75 text-[#FFC83D]'
                        : 'bg-[#1C1009] border-[#6E4B2E] text-[#CDB68A]'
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
          <Panel
            data-testid="entity-info-card"
            radius="lg"
            style={{ left, top }}
            className="fixed z-30 w-[320px] p-4 space-y-3 pointer-events-auto animate-banner-pop"
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#6E4B2E]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border-2 border-[#F5B731]/65 flex items-center justify-center shrink-0 overflow-hidden bg-[#1C1009]"
                >
                  {bossDef ? (
                    <BossSvgIcon kind={bossDef.kind} className="w-8 h-8" />
                  ) : (
                    <MobSvgIcon kind={mobDef!.kind} className="w-8 h-8" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-base leading-tight text-[#FFF4D6]">
                    {bossDef ? bossDef.name : mobDef!.name}
                  </div>
                  <div className="text-[13px] font-num font-bold text-[#CDB68A] flex items-center gap-1.5">
                    <span>Ур. {inspectEntity.level}</span>
                    <span>·</span>
                    <span className={bossDef ? 'text-[#FF5A5F]' : 'text-[#FFC83D]'}>
                      {bossDef ? 'Босс' : 'Моб'}
                    </span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Закрыть карточку существа"
                onClick={onCloseInspectEntity}
                className="!p-1.5 !rounded-lg"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {bossDef?.title && (
              <div className="text-[13px] font-medium text-[#CDB68A] leading-snug">
                {bossDef.title}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5 text-center text-xs font-num">
              <Card tone="subtle" radius="md" className="p-1.5">
                <div className="text-[#CDB68A] font-semibold">HP</div>
                <div className="font-extrabold text-[13px] text-[#FFF4D6]">{formatNum(hpVal)}</div>
              </Card>
              <Card tone="danger" radius="md" className="p-1.5">
                <div className="text-[#FF8A8E] font-semibold flex items-center justify-center gap-0.5">
                  <ShieldAlert className="w-3 h-3 text-[#FF5A5F]" />
                  Урон
                </div>
                <div className="font-extrabold text-[13px] text-[#FFF4D6]">{dmgVal}</div>
              </Card>
              <Card tone="info" radius="md" className="p-1.5">
                <div className="text-[#4DB8FF] font-semibold">Скор.</div>
                <div className="font-extrabold text-[13px] text-[#FFF4D6]">{speedVal}</div>
              </Card>
              <Card tone="subtle" radius="md" className="p-1.5">
                <div className="text-[#CDB68A] font-semibold flex items-center justify-center gap-0.5">
                  <Timer className="w-3 h-3" />
                  Респ
                </div>
                <div className="font-extrabold text-[13px] text-[#FFF4D6]">{respawnVal}с</div>
              </Card>
            </div>

            <Card tone="subtle" radius="md" className="p-3 space-y-2 text-[13px]">
              <div className="font-display font-bold text-[#FFF4D6] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#FFC83D]" />
                <span>Награды и дроп</span>
              </div>
              <div className="flex flex-wrap gap-1.5 font-num text-xs">
                <Badge tone="gold">
                  +{formatNum(bossDef ? bossDef.rewardHoney : mobDef!.rewardHoney)} мёда
                </Badge>
                <Badge tone="success">
                  +{bossDef ? bossDef.rewardTreats : mobDef!.rewardTreats} угод.
                </Badge>
                {bossDef ? (
                  <Badge tone="info">+{bossDef.rewardTickets}🎫</Badge>
                ) : (
                  <Badge tone="info">Билет {Math.round(mobDef!.ticketChance * 100)}%</Badge>
                )}
              </div>

              {bossDef && rewardItemDef && (
                <div className="text-[13px] font-semibold text-[#FFF4D6] pt-0.5">
                  Гарант: <b className="text-[#FFC83D]">{rewardItemDef.name} ×{bossDef.rewardItemCount ?? 1}</b> + шанс на амулет / стикер 45%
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
                        <span className="flex items-center gap-1.5 font-semibold text-[#FFF4D6]">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: iDef?.color ?? '#FFC83D' }}
                          />
                          <span>
                            {iDef?.name ?? entry.itemId} ×{entry.count}
                          </span>
                        </span>
                        <span className="font-bold text-[#3DDC6B] shrink-0">
                          {Math.round(entry.chance * 100)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {mobDef && mobStickers.length > 0 && (
                <div className="pt-1.5 border-t border-[#6E4B2E] space-y-1">
                  <div className="text-xs font-bold text-[#D58CFF] flex items-center justify-between">
                    <span>Редкий стикер-дроп:</span>
                    <span className="font-num">{((mobDef.stickerChance ?? 0) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {mobStickers.map((sid) => {
                      const st = STICKER_BY_ID[sid];
                      if (!st) return null;
                      return (
                        <Chip key={sid} tone="mythic" className="!px-2 !py-0.5 !text-xs">
                          <StickerSvgIcon stickerId={sid} className="w-4 h-4 shrink-0" />
                          <span>{st.name}</span>
                        </Chip>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          </Panel>
        );
      })()}

      {hud.debugStats && (
        <div
          data-testid="debug-fps"
          className="fixed bottom-2.5 left-2.5 z-20 pointer-events-none bss-bar-shell rounded-xl px-2.5 py-1.5 text-[11px] font-num font-bold text-[#FFF4D6] flex items-center gap-2 border-[#4DB8FF]/70"
        >
          <span
            className={
              hud.debugStats.fps >= 50
                ? 'text-[#3DDC6B]'
                : hud.debugStats.fps >= 30
                  ? 'text-[#FFC83D]'
                  : 'text-[#FF5A5F]'
            }
          >
            {hud.debugStats.fps} FPS
          </span>
          <span className="text-[#CDB68A]">{hud.debugStats.frameMs.toFixed(1)} мс</span>
          <span className="text-[#4DB8FF]">спрайты: {hud.debugStats.spriteCount}</span>
          <span className="text-[#CDB68A]">
            чанки: {hud.debugStats.chunkCount} · пчёлы: {hud.debugStats.beeCount} · мобы: {hud.debugStats.mobCount}
          </span>
        </div>
      )}
    </div>
  );
};
