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
} from 'lucide-react';
import { DEFAULT_HOTBAR_SLOTS, NECTAR_BY_ID, ROBO_MAX_ROUNDS, UNIFIED_ITEM_DEFS } from '../game/catalog';
import { formatNum } from '../game/logic';
import type { BearId, BuffId, HudSnapshot, TabBadgeCounts } from '../game/types';
import {
  CircularBuffBadge,
  CogIcon,
  HoneyJarIcon,
  HotbarItemSvgIcon,
  PollenFlowerIcon,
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
  { id: 'swarm', label: 'Рой и Яйца', shortLabel: 'Рой', Icon: Egg },
  { id: 'shop', label: 'Магазин', shortLabel: 'Магазин', Icon: ShoppingBag },
  { id: 'inventory', label: 'Инвентарь и Хотбар', shortLabel: 'Сумка', Icon: Package },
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
  onOpenMapTab: _onOpenMapTab,
  onOpenRoboPanel,
  onConvert,
  onPause,
  muted,
  onToggleMute,
  onUseHotbarSlot,
  onInteractNearby,
  onOpenBearDialog,
}) => {
  void _onOpenMapTab;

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

  // Pick primary active quest (completed first, otherwise first quest)
  const sortedQuests = [...hud.activeQuests].sort(
    (a, b) => Number(b.canComplete) - Number(a.canComplete),
  );
  const primaryQuest = sortedQuests[0] ?? null;
  const extraQuests = sortedQuests.slice(1);

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-4"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
      }}
    >
      {/* Top Row: Honey + Tickets (+ HP only when damaged) on Left & Audio/Pause on Right */}
      <div className="flex items-start justify-between gap-2 relative">
        {/* Top-Left Cluster: ONLY Honey + Tickets (+ conditional HP) */}
        <div className="flex flex-wrap items-center gap-2.5 pointer-events-auto">
          {/* Honey Counter */}
          <div className="flex items-center gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[3px] border-[#92400E] rounded-2xl px-3 py-1.5 md:px-4 md:py-2 shadow-[0_4px_0_rgba(146,64,14,0.4),0_8px_18px_rgba(45,27,14,0.25)]">
            <HoneyJarIcon className="w-7 h-7 md:w-8 md:h-8 shrink-0 drop-shadow-xs" />
            <div className="flex flex-col">
              <div
                data-testid="hud-honey"
                className="font-display font-extrabold text-xl md:text-3xl text-[#FACC15] text-stroke-dark font-num leading-none tracking-tight"
              >
                {formatNum(displayHoney)}
              </div>
              <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-[#92400E] mt-0.5 leading-none">
                Мёд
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
            className="flex items-center gap-1.5 bg-gradient-to-b from-[#FFFDF7] to-[#FEF9C3] hover:brightness-105 border-[3px] border-[#92400E] rounded-2xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-[0_4px_0_rgba(146,64,14,0.4),0_8px_18px_rgba(45,27,14,0.22)] cursor-pointer transition-transform active:translate-y-0.5"
          >
            <TicketIcon className="w-6 h-6 shrink-0" />
            <div
              data-testid="hud-tickets"
              className="font-display font-extrabold text-lg md:text-xl text-white text-stroke-dark font-num leading-none"
            >
              {formatNum(hud.tickets)}
            </div>
          </button>

          {/* Cogs Badge (unlocked at 15 bees or when holding Cogs / active Robo Challenge) */}
          {((hud.cogs ?? 0) > 0 || hud.beeCount >= 15 || hud.roboChallenge?.active) && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (onOpenRoboPanel) onOpenRoboPanel();
                else onToggleTab('shop');
              }}
              title="Шестерёнки Робо-Челленджа (нажмите для открытия Робо-арены)"
              className="flex items-center gap-1.5 bg-gradient-to-b from-[#F0F9FF] to-[#E0F2FE] hover:brightness-105 border-[3px] border-[#0369A1] rounded-2xl px-3 py-1.5 md:px-3.5 md:py-2 shadow-[0_4px_0_rgba(3,105,161,0.38)] cursor-pointer transition-transform active:translate-y-0.5"
            >
              <CogIcon className="w-5 h-5 shrink-0" />
              <div
                data-testid="hud-cogs"
                className="font-display font-extrabold text-lg md:text-xl text-[#0C4A6E] font-num leading-none"
              >
                {formatNum(hud.cogs ?? 0)}
              </div>
            </button>
          )}

          {/* Player HP Bar — visible ONLY when not full */}
          {isDamaged && (
            <div
              className="flex items-center gap-2 bg-gradient-to-b from-[#FFF1F2] to-[#FFE4E6] border-[3px] border-[#BE123C] rounded-2xl px-3 py-1.5 shadow-[0_4px_0_rgba(159,18,57,0.35)]"
              title="Здоровье пчеловода (восстанавливается вне боя)"
            >
              <Heart className="w-4 h-4 shrink-0 text-rose-600 fill-rose-500 animate-pulse" />
              <div className="w-20 md:w-24">
                <div className="flex items-center justify-between text-[10px] font-num font-extrabold leading-none mb-1 text-[#881337]">
                  <span>HP</span>
                  <span>
                    {Math.ceil(hud.playerHp)}/{hud.playerMaxHp}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#FECDD3] rounded-full overflow-hidden border border-[#BE123C]/40">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-rose-400 transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}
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
            className="w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] hover:brightness-105 border-[3px] border-[#92400E] text-[#3B2313] transition-transform active:translate-y-0.5 cursor-pointer shadow-[0_4px_0_rgba(146,64,14,0.38)]"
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
            className="w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] hover:brightness-105 border-[3px] border-[#92400E] text-[#3B2313] transition-transform active:translate-y-0.5 cursor-pointer shadow-[0_4px_0_rgba(146,64,14,0.38)]"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Top-Center: 2s Field Entry / Event Popup Banner + Boss HP Bar */}
      <div className="flex flex-col items-center gap-2 pointer-events-none mt-1">
        {hud.banner && (
          <div
            key={hud.banner.id}
            data-testid="top-banner"
            className="animate-banner-pop bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[3px] rounded-2xl px-5 py-2 shadow-[0_5px_0_rgba(45,27,14,0.35),0_12px_26px_rgba(45,27,14,0.28)] text-center max-w-md"
            style={{ borderColor: hud.banner.color }}
          >
            <div
              className="font-display font-extrabold text-base md:text-lg text-stroke-sm leading-tight"
              style={{ color: hud.banner.color }}
            >
              {hud.banner.text}
            </div>
            {hud.banner.subtext && (
              <div className="text-xs font-extrabold text-[#5C3A21] mt-0.5">
                {hud.banner.subtext}
              </div>
            )}
          </div>
        )}

        {hud.bossBar && hud.bossBar.hp > 0 && (
          <div
            className="bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[3px] rounded-2xl px-4 py-2 shadow-[0_5px_0_rgba(45,27,14,0.35)] w-72"
            style={{ borderColor: hud.bossBar.color }}
          >
            <div className="flex items-center justify-between gap-1.5 text-xs font-extrabold text-[#3B2313] mb-1">
              <span className="truncate flex items-center gap-1">
                <span>
                  {hud.bossBar.name} (Ур. {hud.bossBar.level})
                </span>
                {hud.bossBar.isRogue && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500 text-white text-[9px] leading-none uppercase">
                    Дикий
                  </span>
                )}
                {hud.bossBar.phase === 2 && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] leading-none uppercase">
                    Фаза 2
                  </span>
                )}
              </span>
              <span className="font-num text-[#92400E] shrink-0">
                {Math.round(hud.bossBar.hp)} / {hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-3 bg-[#E7DEC8] rounded-full overflow-hidden border border-[#92400E]/40">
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
            className="flex items-center gap-1.5 bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[2.5px] rounded-full px-3 py-1 shadow-[0_3px_0_rgba(45,27,14,0.28)] text-[11px] font-display font-extrabold text-[#3B2313]"
            style={{
              borderColor:
                hud.rogueHint.kind === 'windy_bee' ? '#0284C7' : '#E11D48',
            }}
          >
            <Swords
              className={`w-3.5 h-3.5 shrink-0 ${
                hud.rogueHint.kind === 'windy_bee' ? 'text-sky-600' : 'text-rose-600'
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
          <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
            {hud.activeSprout && (
              <div
                data-testid="hud-sprout"
                className="flex items-center gap-2 bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[2.5px] rounded-2xl px-3 py-1 shadow-[0_3px_0_rgba(45,27,14,0.28)]"
                style={{ borderColor: hud.activeSprout.color }}
              >
                <Sprout
                  className="w-4 h-4 shrink-0"
                  style={{ color: hud.activeSprout.color }}
                />
                <div className="min-w-[130px] max-w-[180px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-display font-extrabold text-[#3B2313] leading-tight">
                    <span className="truncate">
                      {hud.activeSprout.tierName} · {hud.activeSprout.fieldName}
                    </span>
                    <span className="font-num text-[#92400E] shrink-0">
                      {formatCooldownShort(hud.activeSprout.remainingSec)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#E7DEC8] rounded-full overflow-hidden mt-0.5 border border-[#92400E]/25">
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
                <span className="text-[10px] font-num font-extrabold text-[#047857] shrink-0">
                  {formatNum(hud.activeSprout.pollenRemaining)}
                </span>
              </div>
            )}

            {(hud.honeystormRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-honeystorm"
                className="flex items-center gap-1.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] border-[2.5px] border-[#92400E] rounded-full px-3 py-1 shadow-[0_3px_0_rgba(146,64,14,0.35)] text-[11px] font-display font-extrabold text-[#3B2313]"
              >
                <CloudRain className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
                <span>Медовый шторм:</span>
                <span className="font-num">{hud.honeystormRemainingSec}с</span>
              </div>
            )}

            {(hud.meteorShowerRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-meteor-shower"
                className="flex items-center gap-1.5 bg-gradient-to-b from-[#E9D5FF] to-[#A855F7] border-[2.5px] border-[#581C87] rounded-full px-3 py-1 shadow-[0_3px_0_rgba(88,28,135,0.35)] text-[11px] font-display font-extrabold text-white text-stroke-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
                <span>Метеоритный дождь:</span>
                <span className="font-num">{hud.meteorShowerRemainingSec}с</span>
              </div>
            )}

            {(hud.gumdropRainRemainingSec ?? 0) > 0 && (
              <div
                data-testid="hud-gumdrop-rain"
                className="flex items-center gap-1.5 bg-gradient-to-b from-[#FBCFE8] to-[#EC4899] border-[2.5px] border-[#831843] rounded-full px-3 py-1 shadow-[0_3px_0_rgba(131,24,67,0.35)] text-[11px] font-display font-extrabold text-white text-stroke-sm"
              >
                <Candy className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
                <span>Ливень гамдропов:</span>
                <span className="font-num">{hud.gumdropRainRemainingSec}с</span>
              </div>
            )}

            {hud.beesmasActive && (
              <div
                data-testid="hud-beesmas"
                className="flex items-center gap-1 bg-gradient-to-b from-[#E0F2FE] to-[#7DD3FC] border-[2px] border-[#0369A1] rounded-full px-2.5 py-0.5 shadow-[0_2px_0_rgba(3,105,161,0.3)] text-[10px] font-display font-extrabold text-[#0C4A6E]"
              >
                <Snowflake className="w-3 h-3 text-[#0284C7] shrink-0" />
                <span>Beesmas</span>
              </div>
            )}

            {hud.antChallenge?.active && (
              <div
                data-testid="hud-ant-challenge"
                className="flex items-center gap-2 bg-gradient-to-b from-[#FFF1F2] to-[#FECDD3] border-[2.5px] border-[#DC2626] rounded-2xl px-3 py-1 shadow-[0_3px_0_rgba(185,28,28,0.35)]"
              >
                <Swords className="w-4 h-4 text-[#B91C1C] shrink-0" />
                <div className="min-w-[140px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-display font-extrabold text-[#7F1D1D] leading-tight">
                    <span>Муравьи · Волна {hud.antChallenge.wave}</span>
                    <span className="font-num shrink-0">
                      {hud.antChallenge.remainingSec}с
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-num font-bold text-[#991B1B]">
                    <span>Счёт: {hud.antChallenge.score}</span>
                    <span>Врагов: {hud.antChallenge.mobsAlive}</span>
                  </div>
                </div>
              </div>
            )}

            {hud.stickBugChallenge?.active && (
              <div
                data-testid="hud-stickbug"
                className="flex items-center gap-2 bg-gradient-to-b from-[#ECFDF5] to-[#D1FAE5] border-[2.5px] border-[#15803D] rounded-2xl px-3 py-1 shadow-[0_3px_0_rgba(21,128,61,0.35)]"
              >
                <Bug className="w-4 h-4 text-[#15803D] shrink-0" />
                <div className="min-w-[140px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-display font-extrabold text-[#14532D] leading-tight">
                    <span>
                      Палочник · {hud.stickBugChallenge.fieldName}
                    </span>
                    <span className="font-num shrink-0">
                      {hud.stickBugChallenge.remainingSec}с
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-num font-bold text-[#166534]">
                    <span>
                      HP {formatNum(hud.stickBugChallenge.hp)}/
                      {formatNum(hud.stickBugChallenge.maxHp)}
                      {hud.stickBugChallenge.totemsAlive > 0
                        ? ` · Щит (${hud.stickBugChallenge.totemsAlive} тот.)`
                        : ''}
                    </span>
                    <span>Урон: {formatNum(hud.stickBugChallenge.totalDamage)}</span>
                  </div>
                </div>
              </div>
            )}

            {hud.roboChallenge?.active && (
              <div
                data-testid="hud-robo-challenge"
                className="flex items-center gap-2 bg-gradient-to-b from-[#0F172A] to-[#1E293B] border-[2.5px] border-[#22D3EE] rounded-2xl px-3 py-1.5 shadow-[0_3px_0_rgba(8,145,178,0.45)] text-white"
              >
                <Cpu className="w-4 h-4 text-[#22D3EE] shrink-0" />
                <div className="min-w-[165px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-display font-extrabold leading-tight">
                    <span className="text-[#67E8F9]">
                      Робо Р{hud.roboChallenge.round}/{ROBO_MAX_ROUNDS} ·{' '}
                      {hud.roboChallenge.targetFieldName}
                    </span>
                    <span className="font-num text-[#FACC15] shrink-0">
                      {hud.roboChallenge.phase === 'upgrade_choice'
                        ? 'Модуль!'
                        : `${hud.roboChallenge.remainingSec}с`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-num font-bold text-slate-200 mt-0.5">
                    <span>
                      Пыльца {formatNum(hud.roboChallenge.pollenCollected)}/
                      {formatNum(hud.roboChallenge.targetPollen)}
                    </span>
                    <span>
                      Роботы {hud.roboChallenge.mobsDefeated}/{hud.roboChallenge.targetMobs}
                    </span>
                  </div>
                </div>
                {hud.roboChallenge.phase === 'upgrade_choice' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (onOpenRoboPanel) onOpenRoboPanel();
                      else onToggleTab('shop');
                    }}
                    className="pointer-events-auto px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#22D3EE] to-[#0891B2] hover:brightness-110 text-[#082F49] font-display font-extrabold text-[11px] border border-[#CFFAFE] cursor-pointer shrink-0 animate-pulse"
                  >
                    Выбрать!
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Middle Row: Left Buffs + Single Collapsible Quest Tracker & Right Circular Menu */}
      <div className="flex items-center justify-between gap-2 my-auto pointer-events-none">
        {/* Left Column: Animated Buffs + 1 Active Quest Tracker (others fold on click) */}
        <div className="flex flex-col items-start gap-2 max-w-[205px]">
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
                    className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-gradient-to-b from-[#FFFDF7]/95 to-[#FEF3C7]/95 border-[2px] border-[#92400E] shadow-[0_2px_0_rgba(146,64,14,0.3)]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#2D1B0E]/40"
                      style={{ backgroundColor: n.color }}
                    />
                    <div className="flex flex-col leading-none min-w-[44px]">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-display font-extrabold text-[#3B2313]">
                        <span>{n.shortName}</span>
                        <span className="font-num text-[#92400E]">{mins}м</span>
                      </div>
                      <div className="w-full h-1 bg-[#E7DEC8] rounded-full overflow-hidden mt-0.5">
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

          {primaryQuest && (
            <div className="flex flex-col gap-1.5 w-full pointer-events-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenBearDialog(primaryQuest.bearId);
                }}
                className={`w-full text-left rounded-2xl px-3 py-2 border-[2.5px] shadow-[0_3px_0_rgba(45,27,14,0.28)] transition-transform active:translate-y-0.5 cursor-pointer ${
                  primaryQuest.canComplete
                    ? 'bg-gradient-to-b from-[#ECFDF5] to-[#D1FAE5] border-[#059669]'
                    : 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[#B45309]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-xs leading-tight">
                  <span className="font-display font-extrabold text-[#3B2313] truncate">
                    {primaryQuest.questTitle}
                  </span>
                  {primaryQuest.canComplete && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold shrink-0">
                      Сдать!
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-bold text-[#78350F] truncate mt-0.5 font-num">
                  {primaryQuest.progressLabel}
                </div>
                <div className="w-full h-1.5 bg-[#E7DEC8] rounded-full overflow-hidden mt-1 border border-[#B45309]/30">
                  <div
                    className={`h-full ${primaryQuest.canComplete ? 'bg-emerald-500' : 'bg-amber-500'}`}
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
                    className={`w-full text-left rounded-2xl px-3 py-1.5 border-[2px] shadow-xs cursor-pointer ${
                      q.canComplete
                        ? 'bg-[#ECFDF5] border-[#059669]'
                        : 'bg-[#FFFDF7]/95 border-[#B45309]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] leading-tight">
                      <span className="font-display font-bold text-[#3B2313] truncate">
                        {q.questTitle}
                      </span>
                      {q.canComplete && (
                        <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">
                          Сдать!
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-bold text-[#78350F] truncate font-num">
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
                  className="self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[2px] border-[#92400E] text-[#3B2313] text-[11px] font-display font-extrabold shadow-xs cursor-pointer"
                >
                  {questsExpanded ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Свернуть</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Ещё +{extraQuests.length}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Menu: Compact Circular Icons with Caption Underneath */}
        <nav
          aria-label="Меню игры"
          className="flex flex-col items-center gap-2 pointer-events-auto shrink-0"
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
                  className={`relative w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center border-[3px] transition-transform group-active:translate-y-0.5 ${
                    active
                      ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#78350F] shadow-[0_3px_0_#78350F]'
                      : 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-[#3B2313] border-[#92400E] hover:brightness-105 shadow-[0_3px_0_rgba(146,64,14,0.45)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {isNewLoc ? (
                    <span
                      data-testid={`badge-${id}`}
                      className="absolute -top-1.5 -left-2 px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#052E16] border-[2px] border-[#2D1B0E] font-extrabold text-[9px] leading-none whitespace-nowrap shadow"
                    >
                      Новая
                    </span>
                  ) : badge > 0 ? (
                    <span
                      data-testid={`badge-${id}`}
                      className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[#052E16] border-[2px] border-[#2D1B0E] font-num font-extrabold text-[10px] flex items-center justify-center leading-none shadow"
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

      {/* Bottom Center: Single Full Warning / Nearby Prompts, Segmented Backpack Bar + Hive Convert Button, 1-7 Hotbar */}
      <div className="flex flex-col items-center gap-1.5 pointer-events-none">
        {(hud.nearBear || hud.nearDispenser || hud.isBackpackFull) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {hud.isBackpackFull && (
              <div
                data-testid="backpack-full-warning"
                className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FB7185] to-[#E11D48] border-[2.5px] border-[#881337] text-white font-display font-extrabold text-xs shadow-[0_3px_0_#881337] text-stroke-sm"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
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
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[2.5px] text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearBear.canComplete
                    ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] shadow-[0_3px_0_#166534]'
                    : 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-[#3B2313] border-[#92400E] shadow-[0_3px_0_rgba(146,64,14,0.4)]'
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
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[2.5px] text-xs font-display font-extrabold cursor-pointer transition-transform active:translate-y-0.5 ${
                  hud.nearDispenser.ready
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white text-stroke-sm border-[#075985] shadow-[0_3px_0_#0369A1]'
                    : 'bg-gradient-to-b from-[#FFFDF7] to-[#F5E6C8] text-[#78350F] border-[#B45309] shadow-xs'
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

        {/* Segmented Backpack Bar + Hive-Only Convert Button */}
        <div className="flex flex-wrap items-center justify-center gap-2 w-full max-w-xl pointer-events-auto">
          <div
            className={`flex-1 min-w-[230px] max-w-sm bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[3px] rounded-2xl px-3.5 py-1.5 shadow-[0_4px_0_rgba(146,64,14,0.38),0_8px_18px_rgba(45,27,14,0.22)] ${
              hud.isBackpackFull
                ? 'border-[#E11D48] animate-pulse'
                : 'border-[#92400E]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <div className="flex items-center gap-1.5 font-display font-extrabold text-[#3B2313]">
                <PollenFlowerIcon className="w-4 h-4 shrink-0" />
                <span>{hud.backpackName}</span>
              </div>
              <div
                data-testid="hud-pollen"
                className={`font-display font-extrabold font-num text-sm ${
                  hud.isBackpackFull ? 'text-rose-600' : 'text-[#92400E]'
                }`}
              >
                {formatNum(hud.pollen)}/{formatNum(hud.capacity)}
              </div>
            </div>

            {/* Segmented White / Blue / Red Pollen Fill */}
            <div
              className={`w-full h-3.5 bg-[#3B2313] rounded-full overflow-hidden border-[2px] border-[#2D1B0E] flex ${
                hud.isBackpackFull ? 'animate-pulse' : ''
              }`}
            >
              {whitePct > 0 && (
                <div
                  className="h-full bg-gradient-to-b from-[#FFFFFF] to-[#E2E8F0] transition-[width] duration-100"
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

          {/* "Сделать мёд" button appears ONLY near the Hive */}
          {hud.inHiveZone && (
            <button
              type="button"
              data-testid="convert-honey-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onConvert();
              }}
              disabled={!canConvertNow}
              title={`Переработать пыльцу (${hud.convertRate}/с)`}
              className={`min-h-[48px] px-4 py-1.5 rounded-2xl font-display font-extrabold text-sm whitespace-nowrap shrink-0 border-[3px] transition-transform active:translate-y-0.5 ${
                hud.converting
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] shadow-[0_4px_0_#166534] cursor-pointer'
                  : canConvertNow
                    ? 'bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#3B2313] border-[#92400E] shadow-[0_4px_0_#B45309] cursor-pointer'
                    : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              {hud.converting
                ? `В мёд... (${hud.convertRate}/с)`
                : 'Сделать мёд [E]'}
            </button>
          )}
        </div>

        {/* 1-0 Customizable Hotbar (10 slots) */}
        <div
          aria-label="Быстрая панель 1-0"
          className="flex flex-wrap items-center justify-center gap-1 md:gap-1.5 bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] border-[3px] border-[#92400E] rounded-2xl px-2 py-1.5 shadow-[0_4px_0_rgba(146,64,14,0.38)] pointer-events-auto"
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
                className={`relative w-9 h-9 md:w-11 md:h-11 rounded-xl border-[2.5px] flex flex-col items-center justify-center transition-transform active:translate-y-0.5 cursor-pointer ${
                  available
                    ? 'bg-white hover:bg-[#FFFBEB] border-[#D97706] shadow-[0_2px_0_rgba(180,83,9,0.28)]'
                    : 'bg-[#EFE6D2] border-[#C4B59B] opacity-60 hover:opacity-85'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-num font-extrabold text-[#92400E] leading-none">
                  {keyHint}
                </span>
                <HotbarItemSvgIcon
                  itemId={itemId}
                  sprinklerId={hud.sprinklerId}
                  className="w-5 h-5 md:w-6 md:h-6"
                />
                <span className="absolute bottom-0.5 right-0.5 text-[9px] font-num font-extrabold leading-none px-1 rounded bg-[#3B2313] text-[#FEF3C7]">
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
