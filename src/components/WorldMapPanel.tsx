import React, { useState } from 'react';
import {
  Bug,
  Candy,
  Clock,
  CloudRain,
  Compass,
  Gift,
  Home,
  Lock,
  Navigation,
  Rocket,
  Snowflake,
  Sparkles,
  Sprout,
  Swords,
  Wind,
} from 'lucide-react';
import {
  ANT_CHALLENGE_REQUIRED_BEES,
  ANT_PASS_HONEY_COST,
  ANT_PASS_TICKET_COST,
  BEARS,
  BOSSES,
  CANNONS,
  DISPENSERS,
  FIELD_BY_ID,
  FIELDS,
  GUMDROP_RAIN_REQUIRED_BEES,
  HIVE_PLAZA,
  HONEYSTORM_REQUIRED_BEES,
  MEMORY_MATCH_TIERS,
  METEOR_SHOWER_REQUIRED_BEES,
  POLLEN_COLOR_META,
  STICK_BUG_REQUIRED_BEES,
  WIND_SHRINE_POS,
  WORLD_HALF_SIZE,
} from '../game/catalog';
import {
  canPlayMemoryMatch,
  canStartAntChallenge,
  canStartGumdropRain,
  canStartMeteorShower,
  canUseCannon,
  formatNum,
  getActiveFieldWindsList,
  getAntPassFreeCooldownRemainingSec,
  getAntRankLabel,
  getBeesmasGiftCooldownRemainingSec,
  getGumdropRainCooldownRemainingSec,
  getItemCount,
  getMeteorShowerCooldownRemainingSec,
  getMountainZoneSummary,
  getScheduledEventsStatus,
  hasMythicOrGreaterEventAccess,
  isBeesmasActive,
  isFieldGateOpen,
  isWindShrineUnlocked,
} from '../game/logic';
import { ROAD_SEGMENTS } from '../game/render/world';
import type {
  CannonId,
  FieldId,
  GameSaveState,
  HudSnapshot,
  MemoryMatchTierId,
} from '../game/types';

interface WorldMapPanelProps {
  save: GameSaveState;
  currentFieldId: FieldId | null;
  playerWorldPos: { x: number; y: number };
  rogueHint?: HudSnapshot['rogueHint'];
  hud?: HudSnapshot;
  onTeleportToField?: (fieldId: FieldId) => boolean | void;
  onTeleportToHive?: () => boolean | void;
  onLaunchCannon?: (cannonId: CannonId) => boolean | void;
  onPlantMagicBean?: () => void;
  onStartHoneystorm?: () => void;
  onStartStickBug?: () => void;
  onStartMeteorShower?: () => void;
  onStartGumdropRain?: () => void;
  onToggleBeesmas?: () => void;
  onClaimBeesmasGift?: () => void;
  onOpenMemoryMatch?: (tierId: MemoryMatchTierId) => void;
  onClaimFreeAntPass?: () => void;
  onBuyAntPass?: (payment: 'honey' | 'tickets') => void;
  onStartAntChallenge?: () => void;
}

const MAP_VIEW = 420;
const MAP_PAD = 10;
const MAP_INNER = MAP_VIEW - MAP_PAD * 2;

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  save,
  currentFieldId,
  playerWorldPos,
  rogueHint,
  hud,
  onTeleportToField,
  onTeleportToHive,
  onLaunchCannon,
  onPlantMagicBean,
  onStartHoneystorm,
  onStartStickBug,
  onStartMeteorShower,
  onStartGumdropRain,
  onToggleBeesmas,
  onClaimBeesmasGift,
  onOpenMemoryMatch,
  onClaimFreeAntPass,
  onBuyAntPass,
  onStartAntChallenge,
}) => {
  const [showCannonsLayer, setShowCannonsLayer] = useState(true);
  const [showNpcsLayer, setShowNpcsLayer] = useState(true);
  const [showBossesLayer, setShowBossesLayer] = useState(true);

  const byColor = save.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  const span = WORLD_HALF_SIZE * 2;
  const toSvg = (v: number) => MAP_PAD + ((v + WORLD_HALF_SIZE) / span) * MAP_INNER;
  const scaleLen = (len: number) => (len * MAP_INNER) / span;

  const fixedBosses = BOSSES.filter((b) => (b.spawnMode ?? 'fixed') === 'fixed');
  const activeSprout = hud?.activeSprout ?? null;
  const stickBug = hud?.stickBugChallenge ?? null;
  const honeystormSec = hud?.honeystormRemainingSec ?? 0;
  const honeystormCd = hud?.honeystormCooldownSec ?? 0;
  const stickBugCd = hud?.stickBugCooldownSec ?? 0;
  const magicBeans = hud?.magicBeanCount ?? getItemCount(save, 'magic_bean');
  const bestStickDamage = save.events?.bestStickBugDamage ?? 0;

  const nowMs = Date.now();
  const meteorSec = hud?.meteorShowerRemainingSec ?? 0;
  const meteorCd = hud?.meteorShowerCooldownSec ?? getMeteorShowerCooldownRemainingSec(save, nowMs);
  const meteorCheck = canStartMeteorShower(save, nowMs);
  const mythicAccess = hasMythicOrGreaterEventAccess(save);

  const gumdropSec = hud?.gumdropRainRemainingSec ?? 0;
  const gumdropCd = hud?.gumdropRainCooldownSec ?? getGumdropRainCooldownRemainingSec(save, nowMs);
  const gumdropCheck = canStartGumdropRain(save, nowMs);

  const beesmasActive = hud?.beesmasActive ?? isBeesmasActive(save, nowMs);
  const beesmasGiftCd = getBeesmasGiftCooldownRemainingSec(save, nowMs);

  const antChallenge = hud?.antChallenge ?? null;
  const antPasses = hud?.antPassCount ?? getItemCount(save, 'ant_pass');
  const antFreeCd = getAntPassFreeCooldownRemainingSec(save, nowMs);
  const antCheck = canStartAntChallenge(save);
  const bestAntScore = save.events?.bestAntScore ?? 0;

  const activeWinds = hud?.activeFieldWinds ?? getActiveFieldWindsList(save, nowMs);
  const windFieldSet = new Set(activeWinds.map((w) => w.fieldId));
  const boostedFieldIds = new Set<FieldId>(
    [save.fieldBoosterFieldId, save.fieldBoosterExtraFieldId].filter(
      (id): id is FieldId => Boolean(id),
    ),
  );
  const mountainZones = getMountainZoneSummary(save);
  const shrineUnlocked = isWindShrineUnlocked(save);

  const scheduledEvents = getScheduledEventsStatus(
    save,
    {
      sproutActive: Boolean(activeSprout),
      sproutRemainingSec: activeSprout?.remainingSec ?? 0,
      honeystormRemainingSec: honeystormSec,
      meteorShowerRemainingSec: meteorSec,
      gumdropRainRemainingSec: gumdropSec,
      stickBugRemainingSec: stickBug?.active ? stickBug.remainingSec : 0,
      windyBeeActive: rogueHint?.kind === 'windy_bee',
      mondoChickActive: false,
    },
    nowMs,
  );

  return (
    <div className="space-y-4">
      {/* Interactive BSS Mountain Map */}
      <div className="rounded-3xl overflow-hidden border-[3px] border-[#92400E] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] shadow-[0_4px_0_rgba(146,64,14,0.28)] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#B45309]" />
            <span className="text-xs font-display font-extrabold text-[#3B2313]">
              Карта горы BSS · {FIELDS.length} полей
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-lg bg-[#ECFDF5] border border-[#16A34A]/60 text-[11px] font-num font-extrabold text-[#047857]">
              Пчёл: {save.bees.length}
            </span>
            {onTeleportToHive && (
              <button
                type="button"
                data-testid="map-teleport-hive"
                onClick={() => onTeleportToHive()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-2 border-[#92400E] text-[11px] font-display font-extrabold shadow-[0_2px_0_#92400E] active:translate-y-0.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>К Улью</span>
              </button>
            )}
          </div>
        </div>

        {/* Layer filter pills */}
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-[10px] font-display font-extrabold">
          <button
            type="button"
            onClick={() => setShowCannonsLayer((v) => !v)}
            className={`px-2 py-0.5 rounded-lg border cursor-pointer transition-colors ${
              showCannonsLayer
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]'
                : 'bg-white/70 text-[#78716C] border-[#CBD5E1]'
            }`}
          >
            Пушки ({CANNONS.length})
          </button>
          <button
            type="button"
            onClick={() => setShowNpcsLayer((v) => !v)}
            className={`px-2 py-0.5 rounded-lg border cursor-pointer transition-colors ${
              showNpcsLayer
                ? 'bg-[#FFFBEB] text-[#78350F] border-[#B45309]'
                : 'bg-white/70 text-[#78716C] border-[#CBD5E1]'
            }`}
          >
            Медведи и Алтарь
          </button>
          <button
            type="button"
            onClick={() => setShowBossesLayer((v) => !v)}
            className={`px-2 py-0.5 rounded-lg border cursor-pointer transition-colors ${
              showBossesLayer
                ? 'bg-[#FFF1F2] text-[#BE123C] border-[#FB7185]'
                : 'bg-white/70 text-[#78716C] border-[#CBD5E1]'
            }`}
          >
            Боссы ({fixedBosses.length})
          </button>
          <span className="ml-auto text-[10px] font-semibold text-[#78350F]">
            Нажмите на открытое поле для полёта
          </span>
        </div>

        <svg
          viewBox={`0 0 ${MAP_VIEW} ${MAP_VIEW}`}
          className="w-full h-auto rounded-2xl border-[2.5px] border-[#166534] shadow-inner"
          role="img"
          aria-label={`Карта горы BSS: ${FIELDS.length} полей и Улей`}
        >
          <defs>
            <linearGradient id="bss-mtn-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="22%" stopColor="#475569" />
              <stop offset="48%" stopColor="#3B7A57" />
              <stop offset="76%" stopColor="#469D49" />
              <stop offset="100%" stopColor="#358540" />
            </linearGradient>
            <linearGradient id="bss-peak-snow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.48" />
            </linearGradient>
          </defs>

          {/* Mountain elevation backdrop */}
          <rect x="0" y="0" width={MAP_VIEW} height={MAP_VIEW} fill="url(#bss-mtn-sky)" />

          {/* Tier 35: Snowy Mountain Peak ridge (top North) */}
          <path
            d={`M 16 110 Q 115 26 210 18 Q 315 24 404 114 L 404 128 L 16 128 Z`}
            fill="url(#bss-peak-snow)"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect
            x="22"
            y="14"
            width="376"
            height="104"
            rx="16"
            fill="#475569"
            fillOpacity="0.34"
            stroke="#E2E8F0"
            strokeOpacity="0.45"
            strokeDasharray="4 3"
          />
          <text
            x="30"
            y="28"
            fontSize="7.5"
            fontWeight="800"
            fill="#F8FAFC"
            opacity="0.9"
          >
            ▲ ПИК ГОРЫ (35+ пчёл)
          </text>

          {/* Tier 15-25: High Plateau contour band */}
          <rect
            x="16"
            y="118"
            width="388"
            height="92"
            rx="14"
            fill="#2E6F4E"
            fillOpacity="0.46"
            stroke="#86EFAC"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <text
            x="28"
            y="131"
            fontSize="7"
            fontWeight="800"
            fill="#DCFCE7"
            opacity="0.82"
          >
            ПЛАТО 10–25 ПЧЁЛ
          </text>

          {/* Tier 0-5: Hive Terrace & Starter Meadow */}
          <rect
            x="16"
            y="206"
            width="388"
            height="198"
            rx="16"
            fill="#4ADE80"
            fillOpacity="0.18"
            stroke="#BBF7D0"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <text
            x="28"
            y="394"
            fontSize="7"
            fontWeight="800"
            fill="#FEF9C3"
            opacity="0.82"
          >
            ПОДНОЖИЕ УЛЬЯ И БЕРЕГ (0–25 ПЧЁЛ)
          </text>

          {/* Road network matching world canvas */}
          {ROAD_SEGMENTS.map((seg, idx) => (
            <rect
              key={idx}
              x={toSvg(seg.x1)}
              y={toSvg(seg.y1)}
              width={Math.max(2.5, scaleLen(seg.x2 - seg.x1))}
              height={Math.max(2.5, scaleLen(seg.y2 - seg.y1))}
              rx="1.5"
              fill="#EADBC0"
              opacity="0.72"
            />
          ))}

          {/* Cannon trajectory preview arcs */}
          {showCannonsLayer &&
            CANNONS.map((cannon) => {
              const target = FIELD_BY_ID[cannon.targetFieldId];
              if (!target) return null;
              const check = canUseCannon(save, cannon.id);
              const sx = toSvg(cannon.x);
              const sy = toSvg(cannon.y);
              const ex = toSvg(target.cx);
              const ey = toSvg(target.cy);
              const mx = (sx + ex) * 0.5;
              const my = Math.min(sy, ey) - 24;
              return (
                <path
                  key={`arc-${cannon.id}`}
                  d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
                  fill="none"
                  stroke={check.ok ? cannon.accentColor : '#CBD5E1'}
                  strokeWidth={check.ok ? '1.6' : '1'}
                  strokeDasharray="3.5 3"
                  opacity={check.ok ? 0.8 : 0.32}
                />
              );
            })}

          {/* Clickable Hive Plaza in center */}
          <g
            role={onTeleportToHive ? 'button' : undefined}
            tabIndex={onTeleportToHive ? 0 : undefined}
            onClick={() => onTeleportToHive?.()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTeleportToHive?.();
              }
            }}
            style={{ cursor: onTeleportToHive ? 'pointer' : 'default' }}
          >
            <title>Улей (база) — нажмите для возвращения</title>
            <rect
              x={toSvg(HIVE_PLAZA.cx - HIVE_PLAZA.halfW)}
              y={toSvg(HIVE_PLAZA.cy - HIVE_PLAZA.halfH)}
              width={scaleLen(HIVE_PLAZA.halfW * 2)}
              height={scaleLen(HIVE_PLAZA.halfH * 2)}
              rx="6"
              fill="#FDE68A"
              stroke="#92400E"
              strokeWidth="2.2"
            />
            <text
              x={toSvg(HIVE_PLAZA.cx)}
              y={toSvg(HIVE_PLAZA.cy) + 3}
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="900"
              fill="#451A03"
            >
              УЛЕЙ
            </text>
          </g>

          {/* All 17 Interactive Fields */}
          {FIELDS.map((field) => {
            const x = toSvg(field.cx - field.halfW);
            const y = toSvg(field.cy - field.halfH);
            const w = scaleLen(field.halfW * 2);
            const h = scaleLen(field.halfH * 2);
            const open = isFieldGateOpen(save, field.requiredBees);
            const isHere = currentFieldId === field.id;
            const isRogueTarget = rogueHint?.fieldId === field.id;
            const isSproutField = activeSprout?.fieldId === field.id;
            const isStickBugField = stickBug?.active && stickBug.fieldId === field.id;
            const isBoosted = boostedFieldIds.has(field.id);
            const hasWind = windFieldSet.has(field.id);
            const fill =
              field.dominantColor === 'mixed'
                ? '#4ADE80'
                : POLLEN_COLOR_META[field.dominantColor].softHex;
            const clickable = open && Boolean(onTeleportToField);

            return (
              <g
                key={field.id}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={
                  open
                    ? `Лететь на ${field.name}`
                    : `${field.name} — нужно ${field.requiredBees} пчёл`
                }
                onClick={() => {
                  if (open) onTeleportToField?.(field.id);
                }}
                onKeyDown={(e) => {
                  if (open && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onTeleportToField?.(field.id);
                  }
                }}
                style={{ cursor: clickable ? 'pointer' : 'not-allowed' }}
              >
                <title>
                  {open
                    ? `${field.name} (×${field.pollenMult.toFixed(1)}) — нажмите для быстрого полёта`
                    : `${field.name} — заблокировано (нужно ${field.requiredBees} пчёл)`}
                </title>
                {/* Elevated cliff drop-shadow */}
                <rect
                  x={x + 1.5}
                  y={y + 2.5}
                  width={w}
                  height={h}
                  rx="5.5"
                  fill="rgba(15, 23, 42, 0.34)"
                />
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="5.5"
                  fill={fill}
                  fillOpacity={open ? 0.92 : 0.42}
                  stroke={
                    isHere
                      ? '#FACC15'
                      : isStickBugField
                        ? '#15803D'
                        : isSproutField
                          ? activeSprout?.color ?? '#4ADE80'
                          : isRogueTarget
                            ? rogueHint?.kind === 'windy_bee'
                              ? '#38BDF8'
                              : '#F43F5E'
                            : isBoosted
                              ? '#F97316'
                              : open
                                ? '#14532D'
                                : '#E11D48'
                  }
                  strokeWidth={
                    isHere || isRogueTarget || isSproutField || isStickBugField || isBoosted
                      ? 2.8
                      : 1.5
                  }
                />
                <text
                  x={toSvg(field.cx)}
                  y={toSvg(field.cy) - (open ? 1 : 4)}
                  textAnchor="middle"
                  fontSize="7.4"
                  fontWeight="800"
                  fill="#0F172A"
                  stroke="#FFFFFF"
                  strokeWidth="2.3"
                  paintOrder="stroke fill"
                >
                  {field.shortName}
                </text>
                {open ? (
                  <text
                    x={toSvg(field.cx)}
                    y={toSvg(field.cy) + 7.5}
                    textAnchor="middle"
                    fontSize="6.4"
                    fontWeight="800"
                    fill={isBoosted ? '#C2410C' : hasWind ? '#0369A1' : '#334155'}
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                    paintOrder="stroke fill"
                  >
                    {isBoosted ? '×2 БУСТ' : hasWind ? 'ВЕТЕР' : `×${field.pollenMult.toFixed(1)}`}
                  </text>
                ) : (
                  <text
                    x={toSvg(field.cx)}
                    y={toSvg(field.cy) + 7.5}
                    textAnchor="middle"
                    fontSize="6.8"
                    fontWeight="800"
                    fill="#FEF08A"
                    stroke="#2D1B0E"
                    strokeWidth="2"
                    paintOrder="stroke fill"
                  >
                    🔒 {field.requiredBees} пч.
                  </text>
                )}
              </g>
            );
          })}

          {/* Planted Planters */}
          {(save.planters ?? []).map((p) => {
            const fld = FIELD_BY_ID[p.fieldId];
            if (!fld) return null;
            const px = toSvg(p.x ?? fld.cx + fld.halfW * 0.45);
            const py = toSvg(p.y ?? fld.cy - fld.halfH * 0.45);
            return (
              <circle
                key={`pl-${p.slot}`}
                cx={px}
                cy={py}
                r="3.2"
                fill="#4ADE80"
                stroke="#064E3B"
                strokeWidth="1.2"
              />
            );
          })}

          {/* Bears & Wind Shrine */}
          {showNpcsLayer && (
            <g>
              {BEARS.map((bear) => (
                <g key={bear.id}>
                  <title>{bear.name} — {bear.role}</title>
                  <circle
                    cx={toSvg(bear.x)}
                    cy={toSvg(bear.y)}
                    r="3.8"
                    fill={bear.furColor}
                    stroke="#FFFBEB"
                    strokeWidth="1.4"
                  />
                </g>
              ))}
              {/* Wind Shrine at peak */}
              <g opacity={shrineUnlocked ? 0.98 : 0.5}>
                <title>
                  Алтарь Ветра (35+ пчёл)
                </title>
                <circle
                  cx={toSvg(WIND_SHRINE_POS.x)}
                  cy={toSvg(WIND_SHRINE_POS.y)}
                  r="6"
                  fill="#E0F2FE"
                  stroke="#0284C7"
                  strokeWidth="1.8"
                />
                <text
                  x={toSvg(WIND_SHRINE_POS.x)}
                  y={toSvg(WIND_SHRINE_POS.y) + 2.5}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="900"
                  fill="#0369A1"
                >
                  🌀
                </text>
              </g>
              {/* Hub & World Dispensers */}
              {DISPENSERS.filter((d) => Math.abs(d.x) > 360 || Math.abs(d.y) > 250).map((disp) => (
                <rect
                  key={disp.id}
                  x={toSvg(disp.x) - 2.4}
                  y={toSvg(disp.y) - 2.4}
                  width="4.8"
                  height="4.8"
                  rx="1.2"
                  fill={disp.color}
                  stroke="#FFFFFF"
                  strokeWidth="1"
                />
              ))}
            </g>
          )}

          {/* Physical Cannons on map */}
          {showCannonsLayer &&
            CANNONS.map((cannon) => {
              const check = canUseCannon(save, cannon.id);
              const cx = toSvg(cannon.x);
              const cy = toSvg(cannon.y);
              return (
                <g
                  key={cannon.id}
                  role={check.ok && onLaunchCannon ? 'button' : undefined}
                  onClick={() => {
                    if (check.ok) onLaunchCannon?.(cannon.id);
                  }}
                  style={{ cursor: check.ok && onLaunchCannon ? 'pointer' : 'not-allowed' }}
                >
                  <title>
                    {cannon.name} → {FIELD_BY_ID[cannon.targetFieldId]?.name ?? ''} ({cannon.requiredBees}+ пчёл)
                  </title>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="5.5"
                    fill={check.ok ? cannon.color : '#64748B'}
                    stroke="#FFFBEB"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r="2"
                    fill={check.ok ? cannon.accentColor : '#E2E8F0'}
                  />
                </g>
              );
            })}

          {/* Fixed Boss Markers */}
          {showBossesLayer &&
            fixedBosses.map((boss) => {
              const open = isFieldGateOpen(save, boss.requiredBees ?? 0);
              return (
                <g key={boss.kind} opacity={open ? 0.96 : 0.45}>
                  <title>{boss.name}</title>
                  <circle
                    cx={toSvg(boss.x)}
                    cy={toSvg(boss.y)}
                    r="4.5"
                    fill={boss.accentColor}
                    stroke="#2D1B0E"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}

          {/* Active Sprout Marker */}
          {activeSprout && (() => {
            const target = FIELDS.find((f) => f.id === activeSprout.fieldId);
            if (!target) return null;
            return (
              <circle
                cx={toSvg(target.cx)}
                cy={toSvg(target.cy)}
                r="9.5"
                fill={activeSprout.color}
                fillOpacity="0.28"
                stroke={activeSprout.color}
                strokeWidth="2.2"
              />
            );
          })()}

          {/* Stick Bug Marker */}
          {stickBug?.active && (() => {
            const target = FIELDS.find((f) => f.id === stickBug.fieldId);
            if (!target) return null;
            return (
              <circle
                cx={toSvg(target.cx)}
                cy={toSvg(target.cy)}
                r="11.5"
                fill="none"
                stroke="#15803D"
                strokeWidth="2.4"
                strokeDasharray="4 2"
              />
            );
          })()}

          {/* Rogue Boss / Stinger Marker */}
          {rogueHint && (() => {
            const target = FIELDS.find((f) => f.id === rogueHint.fieldId);
            if (!target) return null;
            const color = rogueHint.kind === 'windy_bee' ? '#38BDF8' : '#F43F5E';
            return (
              <circle
                cx={toSvg(target.cx)}
                cy={toSvg(target.cy)}
                r="10.5"
                fill="none"
                stroke={color}
                strokeWidth="2.2"
                strokeDasharray="3 2"
              />
            );
          })()}

          {/* Live Player Beacon */}
          <circle
            cx={toSvg(playerWorldPos.x)}
            cy={toSvg(playerWorldPos.y)}
            r="9"
            fill="#FACC15"
            fillOpacity="0.32"
          />
          <circle
            cx={toSvg(playerWorldPos.x)}
            cy={toSvg(playerWorldPos.y)}
            r="5.5"
            fill="#FACC15"
            stroke="#2D1B0E"
            strokeWidth="2"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-bold text-[#78350F]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15] border border-[#2D1B0E] inline-block" />
            <span>Вы</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] border border-[#2D1B0E] inline-block ml-1.5" />
            <span>Боссы</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] border border-[#E0F2FE] inline-block ml-1.5" />
            <span>Алтарь Ветра</span>
          </span>
          {rogueHint && (
            <span className="font-extrabold text-[#BE123C]">
              {rogueHint.label}
            </span>
          )}
        </div>
      </div>

      {/* BSS Launch Cannons Panel */}
      <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#FFFBEB] border-[2.5px] border-[#D97706] shadow-[0_3px_0_rgba(180,83,9,0.2)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-display font-extrabold text-[#3B2313] flex items-center gap-1.5">
            <Rocket className="w-4 h-4 text-[#D97706]" />
            <span>Пушки горы (быстрый залп)</span>
          </div>
          <span className="text-[10px] font-bold text-[#78350F]">
            Подходите у улья [F] или жмите здесь
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CANNONS.map((cannon) => {
            const check = canUseCannon(save, cannon.id);
            const targetField = FIELD_BY_ID[cannon.targetFieldId];
            return (
              <div
                key={cannon.id}
                className="p-2.5 rounded-xl bg-white border-2 flex items-center justify-between gap-2"
                style={{ borderColor: check.ok ? cannon.color : '#CBD5E1' }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-[#2D1B0E] shrink-0"
                      style={{ backgroundColor: cannon.color }}
                    />
                    <span className="font-display font-extrabold text-xs text-[#3B2313] truncate">
                      {cannon.name}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#5C3A21] truncate mt-0.5">
                    → {targetField?.name ?? cannon.targetFieldId}
                  </div>
                </div>
                {onLaunchCannon && (
                  <button
                    type="button"
                    data-testid={`cannon-launch-${cannon.id}`}
                    disabled={!check.ok}
                    onClick={() => onLaunchCannon(cannon.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                      check.ok
                        ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#92400E] cursor-pointer shadow-[0_2px_0_#92400E] active:translate-y-0.5'
                        : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
                    }`}
                  >
                    {check.ok ? 'Залп!' : `🔒 ${check.requiredBees} пч.`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Mountain Tiers & Click-to-Fly Field Directory */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-display font-extrabold text-[#3B2313]">
            Ярусы горы и быстрый перелёт
          </div>
          {activeWinds.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0284C7]">
              <Wind className="w-3.5 h-3.5" />
              Ветер на {activeWinds.length} пол.
            </span>
          )}
        </div>

        <div className="space-y-3">
          {[...mountainZones].reverse().map(({ tier, unlocked, fields }) => (
            <div
              key={tier.tierBees}
              className="p-3 rounded-2xl border-[2.5px] bg-gradient-to-b from-[#FFFFFF] to-[#FFFDF7] shadow-[0_3px_0_rgba(45,27,14,0.1)] space-y-2"
              style={{ borderColor: unlocked ? tier.color : '#CBD5E1' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="px-2 py-0.5 rounded-lg text-[10px] font-num font-extrabold border border-[#2D1B0E]/20 shrink-0"
                    style={{
                      backgroundColor: tier.accentColor,
                      color: '#1E293B',
                    }}
                  >
                    {tier.tierBees} пч.
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs text-[#3B2313] truncate">
                      {tier.label}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-num font-bold text-[#78350F] shrink-0">
                  Высота {tier.elevationPct}%
                </span>
              </div>

              <div className="space-y-1.5">
                {fields.map(({ field, unlocked: fieldOpen }) => {
                  const current = currentFieldId === field.id;
                  const dotColor =
                    field.dominantColor === 'mixed'
                      ? '#22C55E'
                      : POLLEN_COLOR_META[field.dominantColor].hex;
                  const isBoosted = boostedFieldIds.has(field.id);
                  const hasWind = windFieldSet.has(field.id);

                  return (
                    <div
                      key={field.id}
                      className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border-2 ${
                        current
                          ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                          : fieldOpen
                            ? 'border-[#16A34A]/55 bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                            : 'border-[#FB7185]/60 bg-gradient-to-b from-[#FFFDF7] to-[#FFE4E6]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border-2 border-[#2D1B0E] shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-extrabold text-xs text-[#3B2313] truncate">
                              {field.name}
                            </span>
                            {isBoosted && (
                              <span className="px-1.5 py-0.2 rounded bg-orange-500 text-white text-[9px] font-num font-extrabold">
                                ×2
                              </span>
                            )}
                            {hasWind && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-500 text-white text-[9px] font-extrabold">
                                Ветер
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-[#78350F] font-num">
                            {field.colorLabel} · ×{field.pollenMult.toFixed(1)}
                          </div>
                        </div>
                      </div>

                      {current ? (
                        <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-[#3B2313] border-2 border-[#92400E] text-[11px] font-display font-extrabold shrink-0">
                          Вы здесь
                        </span>
                      ) : fieldOpen && onTeleportToField ? (
                        <button
                          type="button"
                          data-testid={`teleport-field-${field.id}`}
                          onClick={() => onTeleportToField(field.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-2 border-[#14532D] text-[11px] font-display font-extrabold shrink-0 shadow-[0_2px_0_#14532D] active:translate-y-0.5 cursor-pointer"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>Летим</span>
                        </button>
                      ) : fieldOpen ? (
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-500 text-white border-2 border-[#14532D] text-[11px] font-display font-extrabold shrink-0">
                          Открыто
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-xl bg-rose-500 text-white border-2 border-[#881337] text-[11px] font-display font-extrabold inline-flex items-center gap-1 shrink-0 font-num">
                          <Lock className="w-3 h-3" />
                          {field.requiredBees} пч.
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* World Events Panel */}
      <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#FFFBEB] border-[2.5px] border-[#D97706] shadow-[0_3px_0_rgba(180,83,9,0.2)] space-y-2.5">
        <div className="text-sm font-display font-extrabold text-[#3B2313]">
          Мировые события
        </div>

        {/* 1. Sprouts / Magic Bean */}
        <div className="p-3 rounded-xl bg-white border-2 border-[#4ADE80]/70 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>Росток (Волшебный боб)</span>
            </div>
            <div className="text-[11px] font-semibold text-[#5C3A21] mt-0.5 font-num">
              {activeSprout
                ? `${activeSprout.tierName} на «${activeSprout.fieldName}» · ост. ${formatNum(activeSprout.pollenRemaining)} пыльцы (${activeSprout.remainingSec}с)`
                : `В сумке бобов: ${magicBeans} · Авто-ростки растут периодически`}
            </div>
          </div>
          {onPlantMagicBean && (
            <button
              type="button"
              disabled={Boolean(activeSprout) || magicBeans <= 0 || !currentFieldId}
              onClick={onPlantMagicBean}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 ${
                !activeSprout && magicBeans > 0 && currentFieldId
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D] cursor-pointer'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
              title={
                !currentFieldId
                  ? 'Встаньте на цветочное поле'
                  : activeSprout
                    ? 'Сначала соберите активный росток'
                    : magicBeans <= 0
                      ? 'Купите Волшебный боб в Магазине → Угощ. и Билеты'
                      : 'Посадить росток на текущем поле'
              }
            >
              {activeSprout ? 'Идёт росток' : `Посадить (${magicBeans})`}
            </button>
          )}
        </div>

        {/* 2. Honey Storm */}
        <div className="p-3 rounded-xl bg-white border-2 border-[#F59E0B]/70 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>Медовый шторм ({HONEYSTORM_REQUIRED_BEES}+ пчёл)</span>
            </div>
            <div className="text-[11px] font-semibold text-[#5C3A21] mt-0.5 font-num">
              {honeystormSec > 0
                ? `Шторм идёт! Золотые капли падают (${honeystormSec}с)`
                : honeystormCd > 0
                  ? `Перезарядка: ${honeystormCd}с`
                  : '22с золотого дождя мёда, билетов и жетонов'}
            </div>
          </div>
          {onStartHoneystorm && (
            <button
              type="button"
              disabled={
                honeystormSec > 0 ||
                honeystormCd > 0 ||
                save.bees.length < HONEYSTORM_REQUIRED_BEES
              }
              onClick={onStartHoneystorm}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                honeystormSec === 0 &&
                honeystormCd === 0 &&
                save.bees.length >= HONEYSTORM_REQUIRED_BEES
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3B2313] border-[#92400E] cursor-pointer'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              {honeystormSec > 0
                ? `${honeystormSec}с`
                : honeystormCd > 0
                  ? `Ждать ${honeystormCd}с`
                  : save.bees.length < HONEYSTORM_REQUIRED_BEES
                    ? `Нужно ${HONEYSTORM_REQUIRED_BEES} пч.`
                    : 'Запустить!'}
            </button>
          )}
        </div>

        {/* 3. Stick Bug Challenge */}
        <div className="p-3 rounded-xl bg-white border-2 border-[#16A34A]/70 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5">
              <Bug className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Испытание Палочника ({STICK_BUG_REQUIRED_BEES}+ пчёл)</span>
            </div>
            <div className="text-[11px] font-semibold text-[#5C3A21] mt-0.5 font-num">
              {stickBug?.active
                ? `На поле «${stickBug.fieldName}» · Урон ${formatNum(stickBug.totalDamage)} (${stickBug.remainingSec}с)`
                : `Рекорд урона: ${formatNum(bestStickDamage)} · 60с охоты с тотемами`}
            </div>
          </div>
          {onStartStickBug && (
            <button
              type="button"
              disabled={
                Boolean(stickBug?.active) ||
                stickBugCd > 0 ||
                save.bees.length < STICK_BUG_REQUIRED_BEES
              }
              onClick={onStartStickBug}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                !stickBug?.active &&
                stickBugCd === 0 &&
                save.bees.length >= STICK_BUG_REQUIRED_BEES
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#15803D] text-white text-stroke-sm border-[#14532D] cursor-pointer'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              {stickBug?.active
                ? `${stickBug.remainingSec}с`
                : stickBugCd > 0
                  ? `Ждать ${stickBugCd}с`
                  : save.bees.length < STICK_BUG_REQUIRED_BEES
                    ? `Нужно ${STICK_BUG_REQUIRED_BEES} пч.`
                    : 'Вызвать!'}
            </button>
          )}
        </div>

        {/* 4. Mythic Meteor Shower */}
        <div className="p-3 rounded-xl bg-white border-2 border-[#C084FC]/70 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#9333EA] shrink-0" />
              <span>Метеоритный дождь ({METEOR_SHOWER_REQUIRED_BEES}+ пчёл или Мифик)</span>
            </div>
            <div className="text-[11px] font-semibold text-[#5C3A21] mt-0.5 font-num">
              {meteorSec > 0
                ? `Метеориты падают! Ловите звёздные осколки (${meteorSec}с)`
                : meteorCd > 0
                  ? `Перезарядка: ${meteorCd}с`
                  : '35с метеоров: мёд, лунные амулеты, ягоды и редкие яйца'}
            </div>
          </div>
          {onStartMeteorShower && (
            <button
              type="button"
              disabled={meteorSec > 0 || !meteorCheck.ok}
              onClick={onStartMeteorShower}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                meteorSec === 0 && meteorCheck.ok
                  ? 'bg-gradient-to-b from-[#C084FC] to-[#7E22CE] text-white text-stroke-sm border-[#581C87] cursor-pointer'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              {meteorSec > 0
                ? `${meteorSec}с`
                : meteorCd > 0
                  ? `Ждать ${meteorCd}с`
                  : !mythicAccess
                    ? `Нужно ${METEOR_SHOWER_REQUIRED_BEES} пч.`
                    : 'Призвать!'}
            </button>
          )}
        </div>

        {/* 5. Gumdrop Rain */}
        <div className="p-3 rounded-xl bg-white border-2 border-[#F472B6]/70 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="font-display font-extrabold text-xs text-[#3B2313] flex items-center gap-1.5">
              <Candy className="w-4 h-4 text-[#DB2777] shrink-0" />
              <span>Ливень гамдропов ({GUMDROP_RAIN_REQUIRED_BEES}+ пчёл)</span>
            </div>
            <div className="text-[11px] font-semibold text-[#5C3A21] mt-0.5 font-num">
              {gumdropSec > 0
                ? `Сладкий ливень! Покрывает цветы клеем (${gumdropSec}с)`
                : gumdropCd > 0
                  ? `Перезарядка: ${gumdropCd}с`
                  : '28с гамдропов, клея и бонусной пыльцы на текущем поле'}
            </div>
          </div>
          {onStartGumdropRain && (
            <button
              type="button"
              disabled={gumdropSec > 0 || !gumdropCheck.ok}
              onClick={onStartGumdropRain}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                gumdropSec === 0 && gumdropCheck.ok
                  ? 'bg-gradient-to-b from-[#F472B6] to-[#DB2777] text-white text-stroke-sm border-[#831843] cursor-pointer'
                  : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
              }`}
            >
              {gumdropSec > 0
                ? `${gumdropSec}с`
                : gumdropCd > 0
                  ? `Ждать ${gumdropCd}с`
                  : save.bees.length < GUMDROP_RAIN_REQUIRED_BEES
                    ? `Нужно ${GUMDROP_RAIN_REQUIRED_BEES} пч.`
                    : 'Вызвать!'}
            </button>
          )}
        </div>

        {/* 6. Real-time Event Scheduler */}
        <div className="pt-2 border-t-2 border-[#D97706]/25 space-y-1.5">
          <div className="text-xs font-display font-extrabold text-[#78350F] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Планировщик мировых событий</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {scheduledEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-2.5 py-1.5 rounded-xl bg-[#FFFDF7] border border-[#D97706]/40 flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#2D1B0E] shrink-0"
                    style={{ backgroundColor: ev.color }}
                  />
                  <span className="font-bold text-[#3B2313] truncate">{ev.name}</span>
                </div>
                <span
                  className={`font-num font-extrabold shrink-0 ${
                    ev.active
                      ? 'text-[#0284C7]'
                      : !ev.unlocked
                        ? 'text-[#9F1239]'
                        : ev.ready
                          ? 'text-[#15803D]'
                          : 'text-[#92400E]'
                  }`}
                >
                  {ev.active
                    ? `${ev.activeRemainingSec}с`
                    : !ev.unlocked
                      ? ev.unlockHint
                      : ev.ready
                        ? 'Готово'
                        : `${ev.remainingCooldownSec}с`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seasonal Beesmas Event */}
      <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#F0F9FF] to-[#E0F2FE] border-[2.5px] border-[#0284C7] shadow-[0_3px_0_rgba(2,132,199,0.22)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-extrabold text-sm text-[#0C4A6E] flex items-center gap-1.5">
            <Snowflake className="w-4 h-4 text-[#0284C7]" />
            <span>Пчелождество (Beesmas)</span>
          </div>
          {onToggleBeesmas && (
            <button
              type="button"
              onClick={onToggleBeesmas}
              className={`px-3 py-1 rounded-xl text-xs font-display font-extrabold border-2 cursor-pointer ${
                beesmasActive
                  ? 'bg-[#0284C7] text-white border-[#075985]'
                  : 'bg-white text-[#475569] border-[#94A3B8]'
              }`}
            >
              {beesmasActive ? 'Сезон ВКЛ' : 'Сезон ВЫКЛ'}
            </button>
          )}
        </div>
        <div className="text-[11px] font-semibold text-[#0369A1]">
          {beesmasActive
            ? 'Идёт праздничный снегопад! Открывайте подарок Beesmas за бафф «Праздничное настроение», редкие яйца и Праздничную пчелу.'
            : 'Включите праздничный режим Beesmas вручную, чтобы открыть подарок и включить зимний снегопад.'}
        </div>
        {onClaimBeesmasGift && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border-2 border-[#38BDF8]">
            <div className="min-w-0 text-[11px] font-bold text-[#0C4A6E]">
              <div className="font-display font-extrabold text-xs flex items-center gap-1">
                <Gift className="w-3.5 h-3.5 text-[#E11D48]" />
                <span>Подарок Beesmas</span>
              </div>
              <div className="font-num text-[#475569]">
                {!beesmasActive
                  ? 'Включите сезон Beesmas'
                  : beesmasGiftCd > 0
                    ? `Следующий подарок через ${beesmasGiftCd}с`
                    : 'Мёд, билеты, яйцо, боб и Праздничная пчела (при свободном слоте)!'}
              </div>
            </div>
            <button
              type="button"
              disabled={!beesmasActive || beesmasGiftCd > 0}
              onClick={onClaimBeesmasGift}
              className={`px-3 py-2 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                beesmasActive && beesmasGiftCd <= 0
                  ? 'bg-gradient-to-b from-[#FB7185] to-[#E11D48] text-white text-stroke-sm border-[#881337] cursor-pointer'
                  : 'bg-[#E2E8F0] text-[#64748B] border-[#CBD5E1] cursor-not-allowed'
              }`}
            >
              {beesmasGiftCd > 0 ? `${beesmasGiftCd}с` : 'Открыть!'}
            </button>
          </div>
        )}
      </section>

      {/* Ant Challenge Arena */}
      <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FFF1F2] to-[#FFE4E6] border-[2.5px] border-[#DC2626] shadow-[0_3px_0_rgba(185,28,28,0.22)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-extrabold text-sm text-[#7F1D1D] flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-[#DC2626]" />
            <span>Испытание муравьёв ({ANT_CHALLENGE_REQUIRED_BEES}+ пчёл)</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-xl bg-white border border-[#FCA5A5] text-xs font-num font-extrabold text-[#991B1B]">
            Пропуски: {antPasses}
          </span>
        </div>

        <div className="text-[11px] font-semibold text-[#7F1D1D] font-num">
          {antChallenge?.active
            ? `Волна ${antChallenge.wave} · Счёт: ${antChallenge.score} · Врагов: ${antChallenge.mobsAlive} · Ост. ${antChallenge.remainingSec}с`
            : `Рекорд: ${bestAntScore} (${getAntRankLabel(bestAntScore)}) · 65с боёв волнами за Муравьиный амулет`}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onClaimFreeAntPass && (
            <button
              type="button"
              disabled={antFreeCd > 0}
              onClick={onClaimFreeAntPass}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold border-2 font-num ${
                antFreeCd <= 0
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white border-[#14532D] cursor-pointer'
                  : 'bg-[#E2E8F0] text-[#64748B] border-[#CBD5E1] cursor-not-allowed'
              }`}
            >
              {antFreeCd > 0 ? `Беспл. через ${antFreeCd}с` : 'Взять пропуск'}
            </button>
          )}
          {onBuyAntPass && (
            <>
              <button
                type="button"
                disabled={save.honey < ANT_PASS_HONEY_COST}
                onClick={() => onBuyAntPass('honey')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold border-2 font-num ${
                  save.honey >= ANT_PASS_HONEY_COST
                    ? 'bg-amber-300 hover:bg-amber-200 text-[#3B2313] border-[#92400E] cursor-pointer'
                    : 'bg-[#E2E8F0] text-[#64748B] border-[#CBD5E1] cursor-not-allowed'
                }`}
              >
                Купить ({formatNum(ANT_PASS_HONEY_COST)} мёда)
              </button>
              <button
                type="button"
                disabled={save.tickets < ANT_PASS_TICKET_COST}
                onClick={() => onBuyAntPass('tickets')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold border-2 font-num ${
                  save.tickets >= ANT_PASS_TICKET_COST
                    ? 'bg-sky-200 hover:bg-sky-100 text-[#0C4A6E] border-[#0369A1] cursor-pointer'
                    : 'bg-[#E2E8F0] text-[#64748B] border-[#CBD5E1] cursor-not-allowed'
                }`}
              >
                Купить ({ANT_PASS_TICKET_COST}🎫)
              </button>
            </>
          )}
          {onStartAntChallenge && (
            <button
              type="button"
              disabled={Boolean(antChallenge?.active) || !antCheck.ok}
              onClick={onStartAntChallenge}
              className={`ml-auto px-3.5 py-1.5 rounded-xl text-xs font-display font-extrabold border-2 ${
                !antChallenge?.active && antCheck.ok
                  ? 'bg-gradient-to-b from-[#EF4444] to-[#B91C1C] text-white text-stroke-sm border-[#7F1D1D] cursor-pointer'
                  : 'bg-[#E2E8F0] text-[#64748B] border-[#CBD5E1] cursor-not-allowed'
              }`}
            >
              {antChallenge?.active
                ? `${antChallenge.remainingSec}с`
                : antCheck.reason === 'need_bees'
                  ? `Нужно ${ANT_CHALLENGE_REQUIRED_BEES} пч.`
                  : antCheck.reason === 'no_pass'
                    ? 'Нет пропуска'
                    : 'На арену!'}
            </button>
          )}
        </div>
      </section>

      {/* Memory Match Minigames */}
      {onOpenMemoryMatch && (
        <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FAF5FF] to-[#F3E8FF] border-[2.5px] border-[#8B5CF6] shadow-[0_3px_0_rgba(124,58,237,0.22)] space-y-2.5">
          <div className="font-display font-extrabold text-sm text-[#4C1D95]">
            Мини-игра Memory Match (3 уровня)
          </div>
          <div className="space-y-2">
            {MEMORY_MATCH_TIERS.map((tier) => {
              const check = canPlayMemoryMatch(save, tier.id, nowMs);
              return (
                <div
                  key={tier.id}
                  className="p-2.5 rounded-xl bg-white border-2 flex items-center justify-between gap-2"
                  style={{ borderColor: tier.accentColor }}
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs text-[#3B2313]">
                      {tier.name} ({tier.requiredBees}+ пчёл)
                    </div>
                    <div className="text-[11px] font-semibold text-[#5C3A21] font-num">
                      {tier.subtitle} · {formatNum(tier.honeyCost)} мёда
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => onOpenMemoryMatch(tier.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-display font-extrabold whitespace-nowrap shrink-0 border-2 font-num ${
                      check.ok
                        ? 'bg-gradient-to-b from-[#A78BFA] to-[#7C3AED] text-white text-stroke-sm border-[#4C1D95] cursor-pointer'
                        : 'bg-[#E7DEC8] text-[#786552] border-[#C4B59B] cursor-not-allowed'
                    }`}
                  >
                    {check.reason === 'need_bees'
                      ? `Нужно ${tier.requiredBees} пч.`
                      : check.reason === 'cooldown'
                        ? `Ждать ${check.remainingSec}с`
                        : check.reason === 'no_honey'
                          ? `${formatNum(tier.honeyCost)} мёда`
                          : 'Играть!'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Per-color Pollen Statistics */}
      <section className="p-3.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#FFFBEB] border-[2.5px] border-[#D97706] shadow-[0_3px_0_rgba(180,83,9,0.2)] space-y-2.5">
        <div className="text-sm font-display font-extrabold text-[#3B2313]">
          Собрано пыльцы по цветам
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-xs font-num">
          <div className="p-2.5 rounded-xl bg-white border-2 border-[#CBD5E1] shadow-2xs">
            <div className="font-bold text-[#475569]">Белая</div>
            <div className="font-display font-extrabold text-[#1E293B] text-base mt-0.5">
              {formatNum(byColor.white)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#EFF6FF] border-2 border-[#60A5FA] shadow-2xs">
            <div className="font-bold text-[#1D4ED8]">Синяя</div>
            <div className="font-display font-extrabold text-[#1E3A8A] text-base mt-0.5">
              {formatNum(byColor.blue)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FFF1F2] border-2 border-[#FB7185] shadow-2xs">
            <div className="font-bold text-[#BE123C]">Красная</div>
            <div className="font-display font-extrabold text-[#881337] text-base mt-0.5">
              {formatNum(byColor.red)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
