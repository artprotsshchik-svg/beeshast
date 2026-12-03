import React, { useEffect, useRef, useState } from 'react';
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
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  Sprout,
  Bug,
  FlaskConical,
  Package,
  Cpu,
  Snowflake,
  Candy,
  MapPin,
  Rocket,
  Wind,
} from 'lucide-react';
import { DEFAULT_HOTBAR_SLOTS, NECTAR_BY_ID, ROBO_MAX_ROUNDS, UNIFIED_ITEM_DEFS } from '../game/catalog';
import { formatNum } from '../game/logic';
import type { BearId, BuffId, HudSnapshot, TabBadgeCounts } from '../game/types';
import {
  CogIcon,
  HoneyJarIcon,
  HotbarItemSvgIcon,
  PollenFlowerIcon,
  SquareBuffTile,
  TicketIcon,
} from './Icons';

export type WorkshopTab = 'swarm' | 'shop' | 'inventory' | 'map' | 'quests';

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
  onOpenBearDialog: (bearId: BearId) => void;
}

export const TAB_META: Array<{
  id: WorkshopTab;
  label: string;
  shortLabel: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'swarm', label: 'Улей (5×10) и Яйца', shortLabel: 'Улей', Icon: Egg },
  { id: 'shop', label: 'Магазин', shortLabel: 'Магазин', Icon: ShoppingBag },
  { id: 'inventory', label: 'Сумка и Хотбар', shortLabel: 'Сумка', Icon: Package },
  { id: 'map', label: 'Карта полей', shortLabel: 'Карта', Icon: Map },
  { id: 'quests', label: 'Квесты и Ранги', shortLabel: 'Квесты', Icon: ScrollText },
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
    case 'beesmas_cheer':
      return <Snowflake className="w-4 h-4 text-sky-200" />;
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
  onOpenBearDialog,
}) => {
  const [questsOpen, setQuestsOpen] = useState(true);
  const [questsExpanded, setQuestsExpanded] = useState(false);

  // Smooth rolling Honey counter during conversion and purchases
  const [displayHoney, setDisplayHoney] = useState(hud.honey);
  const displayHoneyRef = useRef(hud.honey);
  const targetHoneyRef = useRef(hud.honey);
  targetHoneyRef.current = hud.honey;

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

  const sortedQuests = [...hud.activeQuests].sort(
    (a, b) => Number(b.canComplete) - Number(a.canComplete),
  );
  const readyQuestsCount = sortedQuests.filter((q) => q.canComplete).length;
  const primaryQuest = sortedQuests[0] ?? null;
  const extraQuests = sortedQuests.slice(1);

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 md:p-3.5"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
      }}
    >
      {/* TOP BAR: Location (Left) | Unified BSS Resource Dock (Center) | System Controls (Right) */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* Top-Left: Location + Swarm quick info (+ HP when damaged) */}
        <div className="hidden sm:flex flex-col items-start gap-1.5 pointer-events-auto min-w-[140px]">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMapTab();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#24150B]/88 hover:bg-[#331E10] border-2 border-[#D97706] text-[#FEF3C7] shadow-[0_3px_0_rgba(20,10,4,0.5)] cursor-pointer transition-colors"
            title="Открыть карту полей"
          >
            <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
            <div className="text-left leading-tight">
              <div className="font-display font-extrabold text-xs text-white truncate max-w-[145px]">
                {hud.locationName}
              </div>
              <div className="text-[10px] font-num font-bold text-[#FDE68A]/90">
                {hud.fieldId ? `${hud.fieldColorLabel} · ${hud.fieldMultLabel}` : `Пчёлы ${hud.beeCount}/${hud.hiveSlots}`}
              </div>
            </div>
          </button>

          {isDamaged && (
            <div
              className="flex items-center gap-2 bg-[#4C0519]/92 border-2 border-[#FB7185] rounded-xl px-2.5 py-1 shadow-[0_3px_0_rgba(76,5,25,0.5)]"
              title="Здоровье пчеловода (восстанавливается вне боя)"
            >
              <Heart className="w-3.5 h-3.5 shrink-0 text-rose-400 fill-rose-500 animate-pulse" />
              <div className="w-24">
                <div className="flex items-center justify-between text-[10px] font-num font-extrabold leading-none mb-1 text-rose-100">
                  <span>HP</span>
                  <span>
                    {Math.ceil(hud.playerHp)}/{hud.playerMaxHp}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#881337] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-400 transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Unified BSS-Style Pollen + Honey + Tickets + Cogs Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 mx-auto pointer-events-auto">
          <div className="flex items-center gap-2 md:gap-3 bg-gradient-to-b from-[#331E10]/95 to-[#221309]/95 border-[2.5px] border-[#D97706] rounded-2xl px-3 py-1.5 shadow-[0_4px_0_rgba(20,10,4,0.55),0_10px_24px_rgba(0,0,0,0.3)] text-white">
            {/* Segmented Pollen Meter */}
            <div
              className={`min-w-[140px] sm:min-w-[185px] ${
                hud.isBackpackFull ? 'animate-pulse' : ''
              }`}
              title={`${hud.backpackName}: ${formatNum(hud.pollen)} / ${formatNum(hud.capacity)}`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] leading-none mb-1">
                <span className="inline-flex items-center gap-1 font-display font-extrabold text-[#FDE68A] truncate max-w-[95px]">
                  <PollenFlowerIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{hud.backpackName}</span>
                </span>
                <span
                  data-testid="hud-pollen"
                  className={`font-num font-extrabold ${
                    hud.isBackpackFull ? 'text-[#FB7185]' : 'text-white'
                  }`}
                >
                  {formatNum(hud.pollen)}/{formatNum(hud.capacity)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#120904] rounded-full overflow-hidden border border-[#92400E] flex">
                {whitePct > 0 && (
                  <div
                    className="h-full bg-gradient-to-b from-[#FFFFFF] to-[#CBD5E1] transition-[width] duration-100"
                    style={{ width: `${whitePct}%` }}
                  />
                )}
                {bluePct > 0 && (
                  <div
                    className="h-full bg-gradient-to-b from-[#60A5FA] to-[#2563EB] transition-[width] duration-100"
                    style={{ width: `${bluePct}%` }}
                  />
                )}
                {redPct > 0 && (
                  <div
                    className="h-full bg-gradient-to-b from-[#FB7185] to-[#E11D48] transition-[width] duration-100"
                    style={{ width: `${redPct}%` }}
                  />
                )}
              </div>
            </div>

            <div className="w-px h-7 bg-[#92400E]/60" />

            {/* Honey Counter */}
            <div className="flex items-center gap-1.5 pr-0.5">
              <HoneyJarIcon className="w-6 h-6 shrink-0 drop-shadow-xs" />
              <div className="leading-none">
                <div
                  data-testid="hud-honey"
                  className="font-display font-extrabold text-base md:text-xl text-[#FACC15] font-num tracking-tight"
                >
                  {formatNum(displayHoney)}
                </div>
                <div className="text-[9px] font-display font-bold uppercase tracking-wider text-[#FDE68A]/75">
                  Мёд
                </div>
              </div>
            </div>

            <div className="w-px h-7 bg-[#92400E]/60" />

            {/* Tickets */}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTab('shop');
              }}
              title="Билеты (открыть Магазин)"
              className="flex items-center gap-1 hover:brightness-110 cursor-pointer active:translate-y-0.5 transition-transform"
            >
              <TicketIcon className="w-5 h-5 shrink-0" />
              <span
                data-testid="hud-tickets"
                className="font-display font-extrabold text-sm md:text-base font-num text-white"
              >
                {formatNum(hud.tickets)}
              </span>
            </button>

            {/* Cogs when unlocked */}
            {((hud.cogs ?? 0) > 0 || hud.beeCount >= 15 || hud.roboChallenge?.active) && (
              <>
                <div className="w-px h-7 bg-[#92400E]/60" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (onOpenRoboPanel) onOpenRoboPanel();
                    else onToggleTab('shop');
                  }}
                  title="Шестерёнки Робо-Челленджа"
                  className="flex items-center gap-1 hover:brightness-110 cursor-pointer active:translate-y-0.5 transition-transform"
                >
                  <CogIcon className="w-4 h-4 shrink-0" />
                  <span
                    data-testid="hud-cogs"
                    className="font-display font-extrabold text-sm font-num text-[#67E8F9]"
                  >
                    {formatNum(hud.cogs ?? 0)}
                  </span>
                </button>
              </>
            )}
          </div>

          {/* Convert Honey Button right beside Resource Dock when at Hive */}
          {hud.inHiveZone && (
            <button
              type="button"
              data-testid="convert-honey-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onConvert();
              }}
              disabled={!canConvertNow}
              title={`Переработать пыльцу у улья (${hud.convertRate}/с)`}
              className={`min-h-[42px] px-3.5 py-1.5 rounded-xl font-display font-extrabold text-xs md:text-sm whitespace-nowrap shrink-0 border-[2.5px] transition-transform active:translate-y-0.5 ${
                hud.converting
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] shadow-[0_3px_0_#166534] cursor-pointer'
                  : canConvertNow
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 text-[#3B2313] border-[#78350F] shadow-[0_3px_0_#92400E] cursor-pointer'
                    : 'bg-[#2E1B0E]/80 text-[#FDE68A]/55 border-[#78350F] cursor-not-allowed'
              }`}
            >
              {hud.converting
                ? `В мёд… (${hud.convertRate}/с)`
                : 'Сделать мёд [E]'}
            </button>
          )}
        </div>

        {/* Top-Right: Audio & Pause */}
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#24150B]/90 hover:bg-[#331E10] border-2 border-[#D97706] text-[#FEF3C7] transition-transform active:translate-y-0.5 cursor-pointer shadow-[0_3px_0_rgba(20,10,4,0.5)]"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Пауза"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#24150B]/90 hover:bg-[#331E10] border-2 border-[#D97706] text-[#FEF3C7] transition-transform active:translate-y-0.5 cursor-pointer shadow-[0_3px_0_rgba(20,10,4,0.5)]"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER-TOP ALERTS: Banner + Boss Bar + Compact World Events */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none mt-1">
        {hud.banner && (
          <div
            key={hud.banner.id}
            data-testid="top-banner"
            className="animate-banner-pop bg-[#24150B]/94 border-[2.5px] rounded-xl px-4 py-1.5 shadow-[0_4px_0_rgba(20,10,4,0.55)] text-center max-w-md"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-extrabold text-sm md:text-base leading-tight"
              style={{ color: hud.banner.color }}
            >
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="text-[11px] font-bold text-[#FEF3C7] mt-0.5">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        )}

        {hud.bossBar && hud.bossBar.hp > 0 && (
          <div
            className="bg-[#24150B]/94 border-[2.5px] rounded-xl px-3.5 py-1.5 shadow-[0_4px_0_rgba(20,10,4,0.55)] w-72 text-white"
            style={{ borderColor: hud.bossBar.color }}
          >
            <div className="flex items-center justify-between gap-1.5 text-xs font-extrabold mb-1">
              <span className="truncate flex items-center gap-1">
                <span>
                  {hud.bossBar.name} (Ур.{hud.bossBar.level})
                </span>
                {hud.bossBar.isRogue && (
                  <span className="px-1 py-0.5 rounded bg-sky-500 text-white text-[9px] leading-none uppercase">
                    Дикий
                  </span>
                )}
                {hud.bossBar.phase === 2 && (
                  <span className="px-1 py-0.5 rounded bg-rose-500 text-white text-[9px] leading-none uppercase">
                    Ф2
                  </span>
                )}
              </span>
              <span className="font-num text-[#FDE047] shrink-0">
                {Math.round(hud.bossBar.hp)}/{hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#120904] rounded-full overflow-hidden border border-[#78350F]">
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

        {hud.rogueHint && (
          <div
            className="flex items-center gap-1.5 bg-[#24150B]/92 border-2 rounded-lg px-2.5 py-1 shadow text-[11px] font-display font-extrabold text-white"
            style={{
              borderColor:
                hud.rogueHint.kind === 'windy_bee' ? '#38BDF8' : '#FB7185',
            }}
          >
            <Swords
              className={`w-3.5 h-3.5 shrink-0 ${
                hud.rogueHint.kind === 'windy_bee' ? 'text-sky-400' : 'text-rose-400'
              }`}
            />
            <span>{hud.rogueHint.label}</span>
          </div>
        )}

        {(hud.activeSprout ||
          (hud.honeystormRemainingSec ?? 0) > 0 ||
          (hud.meteorShowerRemainingSec ?? 0) > 0 ||
          (hud.gumdropRainRemainingSec ?? 0) > 0 ||
          hud.beesmasActive ||
          hud.antChallenge?.active ||
          hud.stickBugChallenge?.active ||
          hud.roboChallenge?.active) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-2xl">
            {hud.activeSprout && (
              <div
                data-testid="hud-sprout"
                className="flex items-center gap-2 bg-[#24150B]/92 border-2 rounded-xl px-2.5 py-1 text-white shadow"
                style={{ borderColor: hud.activeSprout.color }}
              >
                <Sprout
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: hud.activeSprout.color }}
                />
                <div className="min-w-[125px] max-w-[175px]">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-display font-extrabold leading-tight">
                    <span className="truncate">
                      {hud.activeSprout.tierName} · {hud.activeSprout.fieldName}
                    </span>
                    <span className="font-num text-[#FDE68A] shrink-0">
                      {formatCooldownShort(hud.activeSprout.remainingSec)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#120904] rounded-full overflow-hidden mt-0.5">
                    <div
                      className="h-full transition-[width] duration-150"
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
                <span className="text-[10px] font-num font-extrabold text-[#6EE7B7] shrink-0">
                  {formatNum(hud.activeSprout.pollenRemaining)}
                </span>
              </div>
            )}

            {(hud.honeystormRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-honeystorm"
                className="flex items-center gap-1 bg-[#451A03]/92 border-2 border-[#F59E0B] rounded-lg px-2 py-0.5 text-[10px] font-display font-extrabold text-[#FDE047]"
              >
                <CloudRain className="w-3 h-3 shrink-0" />
                <span>Шторм {hud.honeystormRemainingSec}с</span>
              </div>
            )}

            {(hud.meteorShowerRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-meteor-shower"
                className="flex items-center gap-1 bg-[#3B0764]/92 border-2 border-[#C084FC] rounded-lg px-2 py-0.5 text-[10px] font-display font-extrabold text-[#F3E8FF]"
              >
                <Sparkles className="w-3 h-3 shrink-0 text-[#FDE047]" />
                <span>Метеоры {hud.meteorShowerRemainingSec}с</span>
              </div>
            )}

            {(hud.gumdropRainRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-gumdrop-rain"
                className="flex items-center gap-1 bg-[#831843]/92 border-2 border-[#F472B6] rounded-lg px-2 py-0.5 text-[10px] font-display font-extrabold text-[#FCE7F3]"
              >
                <Candy className="w-3 h-3 shrink-0 text-[#FDE047]" />
                <span>Гамдропы {hud.gumdropRainRemainingSec}с</span>
              </div>
            )}

            {hud.beesmasActive && (
              <div
                data-testid="hud-beesmas"
                className="flex items-center gap-1 bg-[#0C4A6E]/90 border-2 border-[#38BDF8] rounded-lg px-2 py-0.5 text-[10px] font-display font-extrabold text-[#E0F2FE]"
              >
                <Snowflake className="w-3 h-3 shrink-0" />
                <span>Beesmas</span>
              </div>
            )}

            {hud.antChallenge?.active && (
              <div
                data-testid="hud-ant-challenge"
                className="flex items-center gap-1.5 bg-[#450A0A]/94 border-2 border-[#EF4444] rounded-xl px-2.5 py-1 text-white"
              >
                <Swords className="w-3.5 h-3.5 text-[#FCA5A5] shrink-0" />
                <div className="text-[10px] font-num leading-tight">
                  <span className="font-display font-extrabold">
                    Муравьи В{hud.antChallenge.wave}
                  </span>{' '}
                  · {hud.antChallenge.remainingSec}с · Счёт {hud.antChallenge.score}
                </div>
              </div>
            )}

            {hud.stickBugChallenge?.active && (
              <div
                data-testid="hud-stickbug"
                className="flex items-center gap-1.5 bg-[#052E16]/94 border-2 border-[#22C55E] rounded-xl px-2.5 py-1 text-white"
              >
                <Bug className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                <div className="text-[10px] font-num leading-tight">
                  <span className="font-display font-extrabold">
                    Палочник · {hud.stickBugChallenge.fieldName}
                  </span>{' '}
                  · {hud.stickBugChallenge.remainingSec}с · HP {formatNum(hud.stickBugChallenge.hp)}
                </div>
              </div>
            )}

            {hud.roboChallenge?.active && (
              <div
                data-testid="hud-robo-challenge"
                className="flex items-center gap-2 bg-[#0F172A]/95 border-2 border-[#22D3EE] rounded-xl px-2.5 py-1 text-white"
              >
                <Cpu className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                <div className="text-[10px] font-num leading-tight">
                  <span className="font-display font-extrabold text-[#67E8F9]">
                    Робо Р{hud.roboChallenge.round}/{ROBO_MAX_ROUNDS}
                  </span>{' '}
                  · {hud.roboChallenge.targetFieldName} ·{' '}
                  <b className="text-[#FACC15]">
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
                    className="pointer-events-auto px-2 py-0.5 rounded-lg bg-[#22D3EE] text-[#082F49] font-display font-extrabold text-[10px] cursor-pointer shrink-0 animate-pulse"
                  >
                    Выбрать!
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MIDDLE ROW: Collapsible Quest Sidebar + Nectars (Left) & BSS Icon Rail (Right) */}
      <div className="flex items-center justify-between gap-2 my-auto pointer-events-none">
        {/* Left Sidebar: BSS-style Collapsible Quests + Compact Nectars */}
        <div className="flex flex-col items-start gap-2 max-w-[220px]">
          {primaryQuest && (
            <div className="w-full pointer-events-auto rounded-xl bg-[#24150B]/88 border-2 border-[#D97706] shadow-[0_3px_0_rgba(20,10,4,0.5)] overflow-hidden text-white">
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#3B2110]/90 border-b border-[#92400E]/60">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setQuestsOpen((v) => !v);
                  }}
                  className="flex items-center gap-1.5 text-[11px] font-display font-extrabold text-[#FDE68A] cursor-pointer"
                >
                  <ScrollText className="w-3.5 h-3.5 text-[#FACC15]" />
                  <span>Квесты ({hud.activeQuests.length})</span>
                  {readyQuestsCount > 0 && (
                    <span className="px-1 rounded bg-emerald-500 text-[#052E16] text-[9px] font-num">
                      {readyQuestsCount}
                    </span>
                  )}
                  {questsOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {questsOpen && (
                <div className="p-2 space-y-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenBearDialog(primaryQuest.bearId);
                    }}
                    className={`w-full text-left rounded-lg px-2 py-1.5 border cursor-pointer transition-colors ${
                      primaryQuest.canComplete
                        ? 'bg-[#064E3B]/80 border-[#10B981]'
                        : 'bg-[#1A0E06]/70 hover:bg-[#2F1A0C] border-[#92400E]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] leading-tight">
                      <span className="font-display font-extrabold text-white truncate">
                        {primaryQuest.questTitle}
                      </span>
                      {primaryQuest.canComplete && (
                        <span className="text-[9px] font-extrabold text-[#6EE7B7] shrink-0">
                          Сдать!
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-bold text-[#FDE68A]/85 truncate mt-0.5 font-num">
                      {primaryQuest.progressLabel}
                    </div>
                    <div className="w-full h-1 bg-[#120904] rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full ${primaryQuest.canComplete ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        style={{ width: `${Math.round(primaryQuest.ratio * 100)}%` }}
                      />
                    </div>
                  </button>

                  {questsExpanded &&
                    extraQuests.map((q) => (
                      <button
                        key={q.bearId}
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onOpenBearDialog(q.bearId);
                        }}
                        className={`w-full text-left rounded-lg px-2 py-1 border cursor-pointer ${
                          q.canComplete
                            ? 'bg-[#064E3B]/80 border-[#10B981]'
                            : 'bg-[#1A0E06]/65 hover:bg-[#2F1A0C] border-[#92400E]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
                          <span className="font-display font-bold text-white truncate">
                            {q.questTitle}
                          </span>
                          {q.canComplete && (
                            <span className="text-[9px] font-extrabold text-[#6EE7B7] shrink-0">
                              Сдать!
                            </span>
                          )}
                        </div>
                        <div className="text-[9px] font-bold text-[#FDE68A]/80 truncate font-num">
                          {q.progressLabel}
                        </div>
                      </button>
                    ))}

                  {extraQuests.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setQuestsExpanded((v) => !v);
                      }}
                      className="w-full text-center text-[10px] font-display font-bold text-[#FDE68A] hover:text-white cursor-pointer pt-0.5"
                    >
                      {questsExpanded ? 'Свернуть' : `Показать ещё +${extraQuests.length}`}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {(hud.nectars?.length ?? 0) > 0 && (
            <div
              data-testid="hud-nectars"
              className="flex flex-wrap items-center gap-1 pointer-events-auto"
            >
              {hud.nectars!.map((n) => {
                const def = NECTAR_BY_ID[n.id];
                const mins = Math.max(1, Math.ceil(n.seconds / 60));
                const pct = Math.max(4, Math.min(100, Math.round(n.ratio * 100)));
                return (
                  <div
                    key={n.id}
                    title={`${def?.name ?? n.name} (${mins} мин) — ${def?.description ?? ''}`}
                    className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#24150B]/90 border border-[#D97706]/80 text-white"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: n.color }}
                    />
                    <div className="flex flex-col leading-none min-w-[38px]">
                      <div className="flex items-center justify-between gap-1 text-[9px] font-display font-extrabold">
                        <span>{n.shortName}</span>
                        <span className="font-num text-[#FDE68A]">{mins}м</span>
                      </div>
                      <div className="w-full h-1 bg-[#120904] rounded-full overflow-hidden mt-0.5">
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

        {/* Right Menu: Crisp BSS-Style Square-Rounded Rail */}
        <nav
          aria-label="Меню игры"
          className="flex flex-col items-center gap-1.5 pointer-events-auto shrink-0"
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
                className="group relative flex flex-col items-center gap-0.5 cursor-pointer"
              >
                <div
                  className={`relative w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center border-2 transition-transform group-active:translate-y-0.5 ${
                    active
                      ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#2D1B0E] border-[#FFFBEB] shadow-[0_3px_0_#78350F]'
                      : 'bg-[#24150B]/92 text-[#FEF3C7] border-[#D97706] hover:bg-[#362011] shadow-[0_3px_0_rgba(20,10,4,0.55)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {isNewLoc ? (
                    <span
                      data-testid={`badge-${id}`}
                      className="absolute -top-1.5 -left-2 px-1 py-0.5 rounded bg-emerald-400 text-[#052E16] border border-[#14532D] font-extrabold text-[9px] leading-none whitespace-nowrap"
                    >
                      Новая
                    </span>
                  ) : badge > 0 ? (
                    <span
                      data-testid={`badge-${id}`}
                      className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-400 text-[#052E16] border border-[#14532D] font-num font-extrabold text-[10px] flex items-center justify-center leading-none"
                    >
                      {badge > 9 ? '9+' : badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] font-display font-extrabold text-white text-stroke-sm leading-none">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* BOTTOM ZONE: Buff Tiles Strip + Nearby Prompts + 1-0 BSS Hotbar */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none relative">
        {/* Left-anchored Square Buff Grid above Hotbar (just like BSS bottom-left buff strip) */}
        {hud.buffs.length > 0 && (
          <div className="self-start flex flex-wrap items-center gap-1 max-w-[320px] pointer-events-none">
            {hud.buffs.map((buff) => (
              <SquareBuffTile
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

        {(hud.nearBear || hud.nearDispenser || hud.nearCannon || hud.nearWindShrine || hud.isBackpackFull) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {hud.isBackpackFull && (
              <div
                data-testid="backpack-full-warning"
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#9F1239]/95 border-2 border-[#FB7185] text-white font-display font-extrabold text-xs shadow"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#FDE047]" />
                <span>Рюкзак полон!</span>
              </div>
            )}

            {hud.nearBear && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearBear.canComplete
                    ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white border-[#DCFCE7] shadow-[0_3px_0_#14532D]'
                    : 'bg-[#24150B]/94 text-[#FEF3C7] border-[#D97706] shadow-[0_3px_0_rgba(20,10,4,0.5)]'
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
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearDispenser.ready
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white border-[#E0F2FE] shadow-[0_3px_0_#075985]'
                    : 'bg-[#24150B]/90 text-[#FDE68A]/85 border-[#92400E]'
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

            {hud.nearCannon && (
              <button
                type="button"
                data-testid="hud-near-cannon"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteractNearby();
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearCannon.unlocked
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#FFFBEB] shadow-[0_3px_0_#92400E]'
                    : 'bg-[#450A0A]/90 text-[#FECDD3] border-[#FB7185]'
                }`}
              >
                <Rocket className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {hud.nearCannon.unlocked
                    ? `${hud.nearCannon.name} → ${hud.nearCannon.targetFieldName} [F]`
                    : `${hud.nearCannon.name} · Нужно ${hud.nearCannon.requiredBees} пч.`}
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
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearWindShrine.unlocked && hud.nearWindShrine.ready
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white border-[#E0F2FE] shadow-[0_3px_0_#075985]'
                    : 'bg-[#0C4A6E]/90 text-[#BAE6FD] border-[#38BDF8]'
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

        {/* 1-0 Customizable Hotbar */}
        <div
          aria-label="Быстрая панель 1-0"
          className="flex flex-wrap items-center justify-center gap-1 md:gap-1.5 bg-[#24150B]/94 border-[2.5px] border-[#D97706] rounded-2xl px-2 py-1.5 shadow-[0_4px_0_rgba(20,10,4,0.6)] pointer-events-auto"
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
                title={`${itemName} [${keyHint}] — ${itemDesc}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUseHotbarSlot(slotNumber);
                }}
                className={`relative w-9 h-9 md:w-11 md:h-11 rounded-xl border-2 flex flex-col items-center justify-center transition-transform active:translate-y-0.5 cursor-pointer ${
                  available
                    ? 'bg-[#382112] hover:bg-[#4B2C17] border-[#F59E0B] shadow-[0_2px_0_rgba(0,0,0,0.4)]'
                    : 'bg-[#1B1009] border-[#78350F]/60 opacity-55 hover:opacity-80'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-num font-extrabold text-[#FDE68A] leading-none">
                  {keyHint}
                </span>
                <HotbarItemSvgIcon
                  itemId={itemId}
                  sprinklerId={hud.sprinklerId}
                  className="w-5 h-5 md:w-6 md:h-6"
                />
                <span className="absolute bottom-0.5 right-0.5 text-[9px] font-num font-extrabold leading-none px-1 rounded bg-[#120904] text-[#FDE047]">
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
