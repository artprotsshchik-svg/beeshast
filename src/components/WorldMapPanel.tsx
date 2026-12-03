import React, { useState } from 'react';
import {
  Bug,
  Candy,
  Clock,
  CloudRain,
  Compass,
  Home,
  Lock,
  Navigation,
  Sparkles,
  Sprout,
  Swords,
  Wind,
} from 'lucide-react';
import {
  ANT_CHALLENGE_REQUIRED_BEES,
  ANT_PASS_HONEY_COST,
  ANT_PASS_TICKET_COST,
  BOSSES,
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
  formatNum,
  getActiveFieldWindsList,
  getAntPassFreeCooldownRemainingSec,
  getAntRankLabel,
  getGumdropRainCooldownRemainingSec,
  getItemCount,
  getMeteorShowerCooldownRemainingSec,
  getMountainZoneSummary,
  getScheduledEventsStatus,
  hasMythicOrGreaterEventAccess,
  isFieldGateOpen,
  isWindShrineUnlocked,
} from '../game/logic';
import { ROAD_SEGMENTS } from '../game/render/world';
import type {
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
  onPlantMagicBean?: () => void;
  onStartHoneystorm?: () => void;
  onStartStickBug?: () => void;
  onStartMeteorShower?: () => void;
  onStartGumdropRain?: () => void;
  onOpenMemoryMatch?: (tierId: MemoryMatchTierId) => void;
  onClaimFreeAntPass?: () => void;
  onBuyAntPass?: (payment: 'honey' | 'tickets') => void;
  onStartAntChallenge?: () => void;
}

const MAP_W = 480;
const MAP_H = 440;
const MAP_PAD = 12;
const INNER_W = MAP_W - MAP_PAD * 2;
const INNER_H = MAP_H - MAP_PAD * 2;

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  save,
  currentFieldId,
  playerWorldPos,
  rogueHint,
  hud,
  onTeleportToField,
  onTeleportToHive,
  onPlantMagicBean,
  onStartHoneystorm,
  onStartStickBug,
  onStartMeteorShower,
  onStartGumdropRain,
  onOpenMemoryMatch,
  onClaimFreeAntPass,
  onBuyAntPass,
  onStartAntChallenge,
}) => {
  const [showBossesLayer, setShowBossesLayer] = useState(true);

  const byColor = save.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  const span = WORLD_HALF_SIZE * 2;
  const toSvgX = (v: number) => MAP_PAD + ((v + WORLD_HALF_SIZE) / span) * INNER_W;
  const toSvgY = (v: number) => MAP_PAD + ((v + WORLD_HALF_SIZE) / span) * INNER_H;
  const scaleW = (len: number) => (len * INNER_W) / span;
  const scaleH = (len: number) => (len * INNER_H) / span;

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
      windyBeeActive: false,
      mondoChickActive: false,
    },
    nowMs,
  );

  return (
    <div className="space-y-4">
      {/* Large, Clear & Laconic Interactive BSS Mountain Map */}
      <div className="sheet-card rounded-2xl overflow-hidden p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-display font-bold text-[#1E1813]">
              Карта горы · {FIELDS.length} полей
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBossesLayer((v) => !v)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-display font-bold cursor-pointer transition-colors ${
                showBossesLayer
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : 'bg-[#FAF8F4] text-[#6B5E50] border-[#E6DFD0]'
              }`}
            >
              Боссы ({fixedBosses.length})
            </button>
            {onTeleportToHive && (
              <button
                type="button"
                data-testid="map-teleport-hive"
                onClick={() => onTeleportToHive()}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 text-[#1F150A] text-[11px] font-display font-bold shadow-xs active:translate-y-0.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>К Улью</span>
              </button>
            )}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="w-full min-h-[340px] sm:min-h-[410px] h-auto rounded-xl border border-[#D8CBB3] shadow-inner"
          role="img"
          aria-label={`Карта горы: ${FIELDS.length} полей и Улей`}
        >
          <defs>
            <linearGradient id="bss-mtn-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2A3A4E" />
              <stop offset="22%" stopColor="#385363" />
              <stop offset="48%" stopColor="#367652" />
              <stop offset="76%" stopColor="#439646" />
              <stop offset="100%" stopColor="#327D3C" />
            </linearGradient>
            <linearGradient id="bss-peak-snow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.48" />
            </linearGradient>
          </defs>

          {/* Mountain elevation backdrop */}
          <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#bss-mtn-sky)" />

          {/* Tier 35: Snowy Mountain Peak ridge (top North) */}
          <path
            d={`M 16 108 Q 130 22 240 14 Q 360 22 464 110 L 464 120 L 16 120 Z`}
            fill="url(#bss-peak-snow)"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect
            x="24"
            y="22"
            width="432"
            height="84"
            rx="16"
            fill="#475569"
            fillOpacity="0.30"
            stroke="#E2E8F0"
            strokeOpacity="0.45"
            strokeDasharray="4 3"
          />
          <text
            x="34"
            y="36"
            fontSize="8.5"
            fontWeight="800"
            fill="#F8FAFC"
            opacity="0.92"
          >
            ▲ ПИК ГОРЫ (35+ пчёл)
          </text>

          {/* Tier 10-25: High Plateau contour band */}
          <rect
            x="16"
            y="112"
            width="448"
            height="104"
            rx="14"
            fill="#2E6F4E"
            fillOpacity="0.45"
            stroke="#86EFAC"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <text
            x="30"
            y="126"
            fontSize="8"
            fontWeight="800"
            fill="#DCFCE7"
            opacity="0.86"
          >
            ПЛАТО (10–25 пчёл)
          </text>

          {/* Tier 0-5: Hive Terrace & Starter Meadow */}
          <rect
            x="16"
            y="220"
            width="448"
            height="202"
            rx="16"
            fill="#4ADE80"
            fillOpacity="0.16"
            stroke="#BBF7D0"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
          <text
            x="30"
            y="412"
            fontSize="8"
            fontWeight="800"
            fill="#FEF9C3"
            opacity="0.86"
          >
            ПОДНОЖИЕ УЛЬЯ И ДОЛИНА (0–5 пчёл)
          </text>

          {/* Road network matching world canvas */}
          {ROAD_SEGMENTS.map((seg, idx) => (
            <rect
              key={idx}
              x={toSvgX(seg.x1)}
              y={toSvgY(seg.y1)}
              width={Math.max(3, scaleW(seg.x2 - seg.x1))}
              height={Math.max(3, scaleH(seg.y2 - seg.y1))}
              rx="2"
              fill="#EADBC0"
              opacity="0.72"
            />
          ))}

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
              x={toSvgX(HIVE_PLAZA.cx - HIVE_PLAZA.halfW)}
              y={toSvgY(HIVE_PLAZA.cy - HIVE_PLAZA.halfH)}
              width={scaleW(HIVE_PLAZA.halfW * 2)}
              height={scaleH(HIVE_PLAZA.halfH * 2)}
              rx="6"
              fill="#FDE68A"
              stroke="#92400E"
              strokeWidth="2.4"
            />
            <text
              x={toSvgX(HIVE_PLAZA.cx)}
              y={toSvgY(HIVE_PLAZA.cy) + 3.5}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="900"
              fill="#451A03"
            >
              УЛЕЙ
            </text>
          </g>

          {/* All 17 Interactive Fields */}
          {FIELDS.map((field) => {
            const x = toSvgX(field.cx - field.halfW);
            const y = toSvgY(field.cy - field.halfH);
            const w = scaleW(field.halfW * 2);
            const h = scaleH(field.halfH * 2);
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
                <rect
                  x={x + 1.5}
                  y={y + 2.5}
                  width={w}
                  height={h}
                  rx="6"
                  fill="rgba(15, 23, 42, 0.36)"
                />
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="6"
                  fill={fill}
                  fillOpacity={open ? 0.94 : 0.44}
                  stroke={
                    isHere
                      ? '#FACC15'
                      : isStickBugField
                        ? '#15803D'
                        : isSproutField
                          ? activeSprout?.color ?? '#4ADE80'
                          : isRogueTarget
                            ? '#F43F5E'
                            : isBoosted
                              ? '#F97316'
                              : open
                                ? '#14532D'
                                : '#E11D48'
                  }
                  strokeWidth={
                    isHere || isRogueTarget || isSproutField || isStickBugField || isBoosted
                      ? 3
                      : 1.6
                  }
                />
                <text
                  x={toSvgX(field.cx)}
                  y={toSvgY(field.cy) - (open ? 1 : 4)}
                  textAnchor="middle"
                  fontSize="8.4"
                  fontWeight="800"
                  fill="#0F172A"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  paintOrder="stroke fill"
                >
                  {field.shortName}
                </text>
                {open ? (
                  <text
                    x={toSvgX(field.cx)}
                    y={toSvgY(field.cy) + 8.5}
                    textAnchor="middle"
                    fontSize="7.2"
                    fontWeight="800"
                    fill={isBoosted ? '#C2410C' : hasWind ? '#0369A1' : '#334155'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    paintOrder="stroke fill"
                  >
                    {isBoosted ? '×2' : hasWind ? 'ВЕТЕР' : `×${field.pollenMult.toFixed(1)}`}
                  </text>
                ) : (
                  <text
                    x={toSvgX(field.cx)}
                    y={toSvgY(field.cy) + 8.5}
                    textAnchor="middle"
                    fontSize="7.4"
                    fontWeight="800"
                    fill="#FEF08A"
                    stroke="#2D1B0E"
                    strokeWidth="2.2"
                    paintOrder="stroke fill"
                  >
                    🔒 {field.requiredBees}
                  </text>
                )}
              </g>
            );
          })}

          {/* Planted Planters */}
          {(save.planters ?? []).map((p) => {
            const fld = FIELD_BY_ID[p.fieldId];
            if (!fld) return null;
            const px = toSvgX(p.x ?? fld.cx + fld.halfW * 0.45);
            const py = toSvgY(p.y ?? fld.cy - fld.halfH * 0.45);
            return (
              <circle
                key={`pl-${p.slot}`}
                cx={px}
                cy={py}
                r="3.5"
                fill="#4ADE80"
                stroke="#064E3B"
                strokeWidth="1.2"
              />
            );
          })}

          {/* Wind Shrine at peak */}
          <g opacity={shrineUnlocked ? 0.98 : 0.5}>
            <title>Алтарь Ветра (35+ пчёл)</title>
            <circle
              cx={toSvgX(WIND_SHRINE_POS.x)}
              cy={toSvgY(WIND_SHRINE_POS.y)}
              r="7"
              fill="#E0F2FE"
              stroke="#0284C7"
              strokeWidth="1.8"
            />
            <text
              x={toSvgX(WIND_SHRINE_POS.x)}
              y={toSvgY(WIND_SHRINE_POS.y) + 2.8}
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#0369A1"
            >
              🌀
            </text>
          </g>

          {/* Fixed Boss Markers */}
          {showBossesLayer &&
            fixedBosses.map((boss) => {
              const open = isFieldGateOpen(save, boss.requiredBees ?? 0);
              return (
                <g key={boss.kind} opacity={open ? 0.96 : 0.45}>
                  <title>{boss.name}</title>
                  <circle
                    cx={toSvgX(boss.x)}
                    cy={toSvgY(boss.y)}
                    r="5"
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
                cx={toSvgX(target.cx)}
                cy={toSvgY(target.cy)}
                r="11"
                fill={activeSprout.color}
                fillOpacity="0.28"
                stroke={activeSprout.color}
                strokeWidth="2.4"
              />
            );
          })()}

          {/* Stick Bug Marker */}
          {stickBug?.active && (() => {
            const target = FIELDS.find((f) => f.id === stickBug.fieldId);
            if (!target) return null;
            return (
              <circle
                cx={toSvgX(target.cx)}
                cy={toSvgY(target.cy)}
                r="13"
                fill="none"
                stroke="#15803D"
                strokeWidth="2.4"
                strokeDasharray="4 2"
              />
            );
          })()}

          {/* Stinger / Vicious Bee Marker */}
          {rogueHint && (() => {
            const target = FIELDS.find((f) => f.id === rogueHint.fieldId);
            if (!target) return null;
            return (
              <circle
                cx={toSvgX(target.cx)}
                cy={toSvgY(target.cy)}
                r="11.5"
                fill="none"
                stroke="#F43F5E"
                strokeWidth="2.4"
                strokeDasharray="3 2"
              />
            );
          })()}

          {/* Live Player Beacon */}
          <circle
            cx={toSvgX(playerWorldPos.x)}
            cy={toSvgY(playerWorldPos.y)}
            r="10"
            fill="#FACC15"
            fillOpacity="0.34"
          />
          <circle
            cx={toSvgX(playerWorldPos.x)}
            cy={toSvgY(playerWorldPos.y)}
            r="6"
            fill="#FACC15"
            stroke="#2D1B0E"
            strokeWidth="2.2"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-medium text-[#6B5E50]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15] border border-[#1E1813]/40 inline-block" />
            <span>Вы</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] border border-[#1E1813]/40 inline-block ml-1.5" />
            <span>Боссы</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] border border-sky-200 inline-block ml-1.5" />
            <span>Алтарь</span>
          </span>
          <span className="text-[11px] font-semibold text-[#1E1813]">
            Нажмите на открытое поле для полёта
          </span>
        </div>
      </div>

      {/* Mountain Tiers & Click-to-Fly Field Directory */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-display font-bold text-[#1E1813]">
            Поля по высоте ({save.bees.length} пчёл)
          </div>
          {activeWinds.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700">
              <Wind className="w-3.5 h-3.5" />
              Ветер на {activeWinds.length} пол.
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {[...mountainZones].reverse().map(({ tier, unlocked, fields }) => (
            <div
              key={tier.tierBees}
              className="sheet-card p-3 rounded-2xl space-y-2"
              style={{ borderColor: unlocked ? `${tier.color}66` : '#E6DFD0' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="px-2 py-0.5 rounded-lg text-[10px] font-num font-bold shrink-0"
                    style={{
                      backgroundColor: tier.accentColor,
                      color: '#1E293B',
                    }}
                  >
                    {tier.tierBees} пч.
                  </span>
                  <div className="font-display font-bold text-xs text-[#1E1813] truncate">
                    {tier.label}
                  </div>
                </div>
                <span className="text-[11px] font-num font-medium text-[#6B5E50] shrink-0">
                  {tier.elevationPct}%
                </span>
              </div>

              <div className="divide-y divide-[#EFEAE0] border border-[#E6DFD0] rounded-xl overflow-hidden bg-white">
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
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 ${
                        current
                          ? 'bg-amber-50/80'
                          : fieldOpen
                            ? 'bg-white'
                            : 'bg-rose-50/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-xs text-[#1E1813] truncate">
                              {field.name}
                            </span>
                            {isBoosted && (
                              <span className="px-1.5 py-0.2 rounded bg-orange-500 text-white text-[9px] font-num font-bold">
                                ×2
                              </span>
                            )}
                            {hasWind && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-500 text-white text-[9px] font-bold">
                                Ветер
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-[#6B5E50] font-num">
                            {field.colorLabel} · ×{field.pollenMult.toFixed(1)}
                          </div>
                        </div>
                      </div>

                      {current ? (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-display font-bold shrink-0">
                          Вы здесь
                        </span>
                      ) : fieldOpen && onTeleportToField ? (
                        <button
                          type="button"
                          data-testid={`teleport-field-${field.id}`}
                          onClick={() => onTeleportToField(field.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-display font-bold shrink-0 shadow-xs active:translate-y-0.5 cursor-pointer transition-colors"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>Летим</span>
                        </button>
                      ) : fieldOpen ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-display font-bold shrink-0">
                          Открыто
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-display font-bold inline-flex items-center gap-1 shrink-0 font-num">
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
      <section className="sheet-card p-3.5 rounded-2xl space-y-2.5">
        <div className="text-sm font-display font-bold text-[#1E1813]">
          Мировые события
        </div>

        <div className="divide-y divide-[#EFEAE0] border border-[#E6DFD0] rounded-xl overflow-hidden bg-white">
          {/* 1. Sprouts / Magic Bean */}
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-xs text-[#1E1813] flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Росток (Волшебный боб)</span>
              </div>
              <div className="text-[11px] font-medium text-[#6B5E50] mt-0.5 font-num">
                {activeSprout
                  ? `${activeSprout.tierName} на «${activeSprout.fieldName}» · ост. ${formatNum(activeSprout.pollenRemaining)} (${activeSprout.remainingSec}с)`
                  : `В сумке бобов: ${magicBeans}`}
              </div>
            </div>
            {onPlantMagicBean && (
              <button
                type="button"
                disabled={Boolean(activeSprout) || magicBeans <= 0 || !currentFieldId}
                onClick={onPlantMagicBean}
                className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 transition-colors ${
                  !activeSprout && magicBeans > 0 && currentFieldId
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer'
                    : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
                }`}
              >
                {activeSprout ? 'Идёт росток' : `Посадить (${magicBeans})`}
              </button>
            )}
          </div>

          {/* 2. Honey Storm */}
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-xs text-[#1E1813] flex items-center gap-1.5">
                <CloudRain className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Медовый шторм ({HONEYSTORM_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[11px] font-medium text-[#6B5E50] mt-0.5 font-num">
                {honeystormSec > 0
                  ? `Шторм идёт (${honeystormSec}с)`
                  : honeystormCd > 0
                    ? `Перезарядка: ${honeystormCd}с`
                    : 'Золотой дождь мёда, билетов и жетонов'}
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
                className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 font-num ${
                  honeystormSec === 0 &&
                  honeystormCd === 0 &&
                  save.bees.length >= HONEYSTORM_REQUIRED_BEES
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 text-[#1F150A] cursor-pointer'
                    : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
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
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-xs text-[#1E1813] flex items-center gap-1.5">
                <Bug className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Испытание Палочника ({STICK_BUG_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[11px] font-medium text-[#6B5E50] mt-0.5 font-num">
                {stickBug?.active
                  ? `На поле «${stickBug.fieldName}» · Урон ${formatNum(stickBug.totalDamage)} (${stickBug.remainingSec}с)`
                  : `Рекорд урона: ${formatNum(bestStickDamage)}`}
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
                className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 font-num ${
                  !stickBug?.active &&
                  stickBugCd === 0 &&
                  save.bees.length >= STICK_BUG_REQUIRED_BEES
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                    : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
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
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-xs text-[#1E1813] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                <span>Метеоритный дождь ({METEOR_SHOWER_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[11px] font-medium text-[#6B5E50] mt-0.5 font-num">
                {meteorSec > 0
                  ? `Метеориты падают (${meteorSec}с)`
                  : meteorCd > 0
                    ? `Перезарядка: ${meteorCd}с`
                    : 'Звёздные осколки, ягоды и редкие яйца'}
              </div>
            </div>
            {onStartMeteorShower && (
              <button
                type="button"
                disabled={meteorSec > 0 || !meteorCheck.ok}
                onClick={onStartMeteorShower}
                className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 font-num ${
                  meteorSec === 0 && meteorCheck.ok
                    ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                    : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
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
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-xs text-[#1E1813] flex items-center gap-1.5">
                <Candy className="w-4 h-4 text-pink-600 shrink-0" />
                <span>Ливень гамдропов ({GUMDROP_RAIN_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[11px] font-medium text-[#6B5E50] mt-0.5 font-num">
                {gumdropSec > 0
                  ? `Сладкий ливень (${gumdropSec}с)`
                  : gumdropCd > 0
                    ? `Перезарядка: ${gumdropCd}с`
                    : 'Покрывает цветы клеем на текущем поле'}
              </div>
            </div>
            {onStartGumdropRain && (
              <button
                type="button"
                disabled={gumdropSec > 0 || !gumdropCheck.ok}
                onClick={onStartGumdropRain}
                className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 font-num ${
                  gumdropSec === 0 && gumdropCheck.ok
                    ? 'bg-pink-600 hover:bg-pink-700 text-white cursor-pointer'
                    : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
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
        </div>

        {/* Real-time Event Scheduler */}
        <div className="pt-1.5 space-y-1.5">
          <div className="text-xs font-display font-bold text-[#6B5E50] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Таймеры событий</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {scheduledEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-2.5 py-1.5 rounded-xl bg-[#FAF8F4] border border-[#E6DFD0] flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ev.color }}
                  />
                  <span className="font-semibold text-[#1E1813] truncate">{ev.name}</span>
                </div>
                <span
                  className={`font-num font-bold shrink-0 ${
                    ev.active
                      ? 'text-sky-600'
                      : !ev.unlocked
                        ? 'text-rose-700'
                        : ev.ready
                          ? 'text-emerald-700'
                          : 'text-amber-700'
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

      {/* Ant Challenge Arena */}
      <section className="p-3.5 rounded-2xl bg-rose-50/65 border border-rose-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-bold text-sm text-rose-950 flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-rose-600" />
            <span>Испытание муравьёв ({ANT_CHALLENGE_REQUIRED_BEES}+ пчёл)</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-lg bg-white border border-rose-200 text-xs font-num font-bold text-rose-800">
            Пропуски: {antPasses}
          </span>
        </div>

        <div className="text-[11px] font-medium text-rose-900/85 font-num">
          {antChallenge?.active
            ? `Волна ${antChallenge.wave} · Счёт: ${antChallenge.score} · Врагов: ${antChallenge.mobsAlive} · Ост. ${antChallenge.remainingSec}с`
            : `Рекорд: ${bestAntScore} (${getAntRankLabel(bestAntScore)}) · 65с волн за Муравьиный амулет`}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onClaimFreeAntPass && (
            <button
              type="button"
              disabled={antFreeCd > 0}
              onClick={onClaimFreeAntPass}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-bold font-num ${
                antFreeCd <= 0
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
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
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-bold border font-num ${
                  save.honey >= ANT_PASS_HONEY_COST
                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 cursor-pointer'
                    : 'bg-slate-200 text-slate-500 border-transparent cursor-not-allowed'
                }`}
              >
                {formatNum(ANT_PASS_HONEY_COST)} мёда
              </button>
              <button
                type="button"
                disabled={save.tickets < ANT_PASS_TICKET_COST}
                onClick={() => onBuyAntPass('tickets')}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-bold border font-num ${
                  save.tickets >= ANT_PASS_TICKET_COST
                    ? 'bg-sky-100 hover:bg-sky-200 text-sky-900 border-sky-300 cursor-pointer'
                    : 'bg-slate-200 text-slate-500 border-transparent cursor-not-allowed'
                }`}
              >
                {ANT_PASS_TICKET_COST}🎫
              </button>
            </>
          )}
          {onStartAntChallenge && (
            <button
              type="button"
              disabled={Boolean(antChallenge?.active) || !antCheck.ok}
              onClick={onStartAntChallenge}
              className={`ml-auto px-3.5 py-1.5 rounded-xl text-xs font-display font-bold ${
                !antChallenge?.active && antCheck.ok
                  ? 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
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
        <section className="p-3.5 rounded-2xl bg-purple-50/65 border border-purple-200 space-y-2.5">
          <div className="font-display font-bold text-sm text-purple-950">
            Memory Match (3 уровня)
          </div>
          <div className="space-y-2">
            {MEMORY_MATCH_TIERS.map((tier) => {
              const check = canPlayMemoryMatch(save, tier.id, nowMs);
              return (
                <div
                  key={tier.id}
                  className="p-2.5 rounded-xl bg-white border flex items-center justify-between gap-2"
                  style={{ borderColor: `${tier.accentColor}66` }}
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs text-[#1E1813]">
                      {tier.name} ({tier.requiredBees}+ пчёл)
                    </div>
                    <div className="text-[11px] font-medium text-[#6B5E50] font-num">
                      {tier.subtitle} · {formatNum(tier.honeyCost)} мёда
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => onOpenMemoryMatch(tier.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold whitespace-nowrap shrink-0 font-num ${
                      check.ok
                        ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer'
                        : 'bg-[#EFEAE0] text-[#9A8D7D] cursor-not-allowed'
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
      <section className="sheet-card p-3.5 rounded-2xl space-y-2.5">
        <div className="text-sm font-display font-bold text-[#1E1813]">
          Собрано пыльцы по цветам
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-xs font-num">
          <div className="p-2.5 rounded-xl bg-[#FAF8F4] border border-[#E6DFD0]">
            <div className="font-semibold text-slate-600">Белая</div>
            <div className="font-display font-bold text-slate-900 text-base mt-0.5">
              {formatNum(byColor.white)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200">
            <div className="font-semibold text-sky-700">Синяя</div>
            <div className="font-display font-bold text-sky-950 text-base mt-0.5">
              {formatNum(byColor.blue)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200">
            <div className="font-semibold text-rose-700">Красная</div>
            <div className="font-display font-bold text-rose-950 text-base mt-0.5">
              {formatNum(byColor.red)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
