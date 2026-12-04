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

const MAP_W = 680;
const MAP_H = 620;
const MAP_PAD = 20;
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
  const [showZonesLayer, setShowZonesLayer] = useState(true);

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
  const mountainZones = getMountainZoneSummary(save);
  const shrineUnlocked = isWindShrineUnlocked(save);
  const peakUnlocked = isFieldGateOpen(save, 35);
  const plateauUnlocked = isFieldGateOpen(save, 15);
  const ridgeUnlocked = isFieldGateOpen(save, 25);

  const scheduledEvents = getScheduledEventsStatus(
    save,
    {
      sproutActive: Boolean(activeSprout),
      sproutRemainingSec: activeSprout?.remainingSec ?? 0,
      honeystormRemainingSec: honeystormSec,
      meteorShowerRemainingSec: meteorSec,
      gumdropRainRemainingSec: gumdropSec,
      stickBugRemainingSec: stickBug?.active ? stickBug.remainingSec : 0,
      mondoChickActive: false,
    },
    nowMs,
  );

  return (
    <div className="space-y-4">
      {/* Large, Clear & Laconic Interactive BSS Mountain Map */}
      <div className="sheet-card rounded-2xl overflow-hidden p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#8A4200]" />
            <span className="text-base font-display font-extrabold text-[#1A130C]">
              Карта горы · {FIELDS.length} полей
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-[#EADCC4] border border-[#BFA882] text-xs font-num font-bold text-[#4A3E31]">
              {save.discoveredFields.length}/{FIELDS.length} откр.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowZonesLayer((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-display font-bold cursor-pointer transition-colors ${
                showZonesLayer
                  ? 'bg-emerald-50 text-[#064E3B] border-emerald-400'
                  : 'bg-[#EDE3CF] text-[#4A3E31] border-[#BFA882]'
              }`}
            >
              Ярусы
            </button>
            <button
              type="button"
              onClick={() => setShowBossesLayer((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-display font-bold cursor-pointer transition-colors ${
                showBossesLayer
                  ? 'bg-rose-50 text-[#991B1B] border-rose-400'
                  : 'bg-[#EDE3CF] text-[#4A3E31] border-[#BFA882]'
              }`}
            >
              Боссы ({fixedBosses.length})
            </button>
            {onTeleportToHive && (
              <button
                type="button"
                data-testid="map-teleport-hive"
                onClick={() => onTeleportToHive()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 text-[#1F150A] border border-[#78350F]/45 text-xs font-display font-extrabold shadow-xs active:translate-y-0.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>К Улью</span>
              </button>
            )}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="w-full min-h-[430px] sm:min-h-[530px] h-auto rounded-2xl border-2 border-[#BFA882] shadow-inner bg-[#243242]"
          role="img"
          aria-label={`Карта горы: ${FIELDS.length} полей и Улей`}
        >
          <defs>
            <linearGradient id="bss-mtn-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="22%" stopColor="#2F4A5C" />
              <stop offset="48%" stopColor="#2E6B4B" />
              <stop offset="76%" stopColor="#3B8941" />
              <stop offset="100%" stopColor="#2C7035" />
            </linearGradient>
            <linearGradient id="bss-peak-snow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.45" />
            </linearGradient>
            <radialGradient id="bss-fog-veil" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#1E293B" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0.78" />
            </radialGradient>
            <pattern id="bss-zone-mist" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="10" r="10" fill="#CBD5E1" fillOpacity="0.14" />
              <circle cx="22" cy="20" r="9" fill="#94A3B8" fillOpacity="0.12" />
            </pattern>
            <pattern id="bss-chain-pattern" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect x="0" y="5" width="14" height="4" rx="2" fill="#475569" fillOpacity="0.45" />
              <circle cx="3" cy="7" r="2" fill="#CBD5E1" fillOpacity="0.55" />
              <circle cx="11" cy="7" r="2" fill="#CBD5E1" fillOpacity="0.55" />
            </pattern>
          </defs>

          {/* Mountain elevation backdrop */}
          <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#bss-mtn-sky)" />

          {/* Elevation Layers & Contour Bands */}
          {showZonesLayer && (
            <g>
              {/* Tier 35: Snowy Mountain Peak ridge (top North) */}
              <path
                d={`M 18 148 L 112 68 L 210 105 L 340 22 L 478 96 L 570 60 L 662 148 L 662 162 L 18 162 Z`}
                fill="url(#bss-peak-snow)"
                stroke="#E2E8F0"
                strokeWidth="1.8"
                strokeOpacity="0.7"
              />
              <rect
                x="24"
                y="22"
                width="632"
                height="136"
                rx="18"
                fill={peakUnlocked ? '#334155' : 'url(#bss-zone-mist)'}
                fillOpacity={peakUnlocked ? 0.25 : 0.72}
                stroke={peakUnlocked ? '#E2E8F0' : '#FDA4AF'}
                strokeOpacity="0.65"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <rect x="34" y="29" width="166" height="22" rx="8" fill="#0F172A" fillOpacity="0.72" />
              <text x="44" y="44" fontSize="11" fontWeight="800" fill={peakUnlocked ? '#F8FAFC' : '#FECDD3'}>
                {peakUnlocked ? '▲ ПИК ГОРЫ (35+ пчёл)' : '🔒 ПИК ГОРЫ · 35 ПЧЁЛ'}
              </text>

              {/* Tier 15-25: High Plateau & Royal Ridge */}
              <rect
                x="20"
                y="164"
                width="640"
                height="154"
                rx="16"
                fill={plateauUnlocked ? '#275E43' : 'url(#bss-zone-mist)'}
                fillOpacity={plateauUnlocked ? 0.42 : 0.55}
                stroke={ridgeUnlocked ? '#86EFAC' : '#FCD34D'}
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeDasharray={plateauUnlocked ? undefined : '5 4'}
              />
              <rect x="30" y="172" width="194" height="21" rx="8" fill="#0F172A" fillOpacity="0.68" />
              <text x="40" y="186" fontSize="10.5" fontWeight="800" fill="#DCFCE7">
                {plateauUnlocked
                  ? '⛰ ПЛАТО И ХРЕБЕТ (15–25 пчёл)'
                  : '🔒 ПЛАТО И ХРЕБЕТ · 15–25 ПЧЁЛ'}
              </text>

              {/* Tier 0-10: Valley & Hive Terrace */}
              <rect
                x="20"
                y="324"
                width="640"
                height="276"
                rx="18"
                fill="#4ADE80"
                fillOpacity="0.14"
                stroke="#BBF7D0"
                strokeOpacity="0.32"
                strokeWidth="1.4"
              />
              <rect x="30" y="570" width="248" height="22" rx="8" fill="#0F172A" fillOpacity="0.68" />
              <text x="40" y="585" fontSize="10.5" fontWeight="800" fill="#FEF9C3">
                🌿 ПОДНОЖИЕ УЛЬЯ И ДОЛИНА (0–10 пчёл)
              </text>
            </g>
          )}

          {/* Road network matching world canvas */}
          {ROAD_SEGMENTS.map((seg, idx) => (
            <rect
              key={idx}
              x={toSvgX(seg.x1)}
              y={toSvgY(seg.y1)}
              width={Math.max(4, scaleW(seg.x2 - seg.x1))}
              height={Math.max(4, scaleH(seg.y2 - seg.y1))}
              rx="3"
              fill="#EADBC0"
              stroke="#8C7352"
              strokeWidth="0.6"
              opacity="0.78"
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
              rx="8"
              fill="#FDE68A"
              stroke="#78350F"
              strokeWidth="2.8"
            />
            <text
              x={toSvgX(HIVE_PLAZA.cx)}
              y={toSvgY(HIVE_PLAZA.cy) + 4}
              textAnchor="middle"
              fontSize="12"
              fontWeight="900"
              fill="#451A03"
            >
              🏠 УЛЕЙ
            </text>
          </g>

          {/* All Interactive Fields with Crisp Labels, Color Badges, Fog & Chains on Locked */}
          {FIELDS.map((field) => {
            const x = toSvgX(field.cx - field.halfW);
            const y = toSvgY(field.cy - field.halfH);
            const w = scaleW(field.halfW * 2);
            const h = scaleH(field.halfH * 2);
            const cx = toSvgX(field.cx);
            const cy = toSvgY(field.cy);
            const open = isFieldGateOpen(save, field.requiredBees);
            const isHere = currentFieldId === field.id;
            const isRogueTarget = rogueHint?.fieldId === field.id;
            const isSproutField = activeSprout?.fieldId === field.id;
            const isStickBugField = stickBug?.active && stickBug.fieldId === field.id;
            const hasWind = windFieldSet.has(field.id);
            const fill =
              field.dominantColor === 'mixed'
                ? '#4ADE80'
                : POLLEN_COLOR_META[field.dominantColor].softHex;
            const dotColor =
              field.dominantColor === 'mixed'
                ? '#22C55E'
                : field.dominantColor === 'blue'
                  ? '#0284C7'
                  : field.dominantColor === 'red'
                    ? '#E11D48'
                    : '#F8FAFC';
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
                  x={x + 2}
                  y={y + 3}
                  width={w}
                  height={h}
                  rx="8"
                  fill="rgba(15, 23, 42, 0.42)"
                />
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="8"
                  fill={fill}
                  fillOpacity={open ? 0.96 : 0.38}
                  stroke={
                    isHere
                      ? '#FACC15'
                      : isStickBugField
                        ? '#15803D'
                        : isSproutField
                          ? activeSprout?.color ?? '#4ADE80'
                          : isRogueTarget
                            ? '#F43F5E'
                            : open
                              ? '#14532D'
                              : '#E11D48'
                  }
                  strokeWidth={
                    isHere || isRogueTarget || isSproutField || isStickBugField
                      ? 3.6
                      : 2
                  }
                />

                {/* Fog & Diagonal Chains Overlay for Locked Fields */}
                {!open && (
                  <g pointerEvents="none">
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx="8"
                      fill="url(#bss-fog-veil)"
                    />
                    <rect
                      x={x + 1}
                      y={y + 1}
                      width={Math.max(1, w - 2)}
                      height={Math.max(1, h - 2)}
                      rx="7"
                      fill="url(#bss-chain-pattern)"
                    />
                    <line
                      x1={x + 4}
                      y1={y + 4}
                      x2={x + w - 4}
                      y2={y + h - 4}
                      stroke="#E2E8F0"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                    <line
                      x1={x + w - 4}
                      y1={y + 4}
                      x2={x + 4}
                      y2={y + h - 4}
                      stroke="#E2E8F0"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  </g>
                )}

                {/* Color Dot Indicator inside open field */}
                {open && (
                  <circle
                    cx={x + 9}
                    cy={y + 9}
                    r="3.8"
                    fill={dotColor}
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                )}

                <text
                  x={cx}
                  y={cy - (open ? 2 : 5)}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="900"
                  fill={open ? '#0F172A' : '#F8FAFC'}
                  stroke={open ? '#F7EFE0' : '#0F172A'}
                  strokeWidth="3.2"
                  paintOrder="stroke fill"
                >
                  {field.shortName}
                </text>

                {open ? (
                  <text
                    x={cx}
                    y={cy + 12.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill={hasWind ? '#0369A1' : '#1E293B'}
                    stroke="#F7EFE0"
                    strokeWidth="2.6"
                    paintOrder="stroke fill"
                  >
                    {hasWind ? '🌀 ВЕТЕР' : `×${field.pollenMult.toFixed(1)}`}
                  </text>
                ) : (
                  <g pointerEvents="none">
                    <rect
                      x={cx - 25}
                      y={cy + 2}
                      width="50"
                      height="16"
                      rx="7"
                      fill="#7F1D1D"
                      stroke="#FECACA"
                      strokeWidth="1.2"
                    />
                    <text
                      x={cx}
                      y={cy + 13}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="900"
                      fill="#FEF08A"
                    >
                      🔒 {field.requiredBees}
                    </text>
                  </g>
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
                r="4.8"
                fill="#4ADE80"
                stroke="#064E3B"
                strokeWidth="1.6"
              />
            );
          })}

          {/* Wind Shrine at peak */}
          <g opacity={shrineUnlocked ? 1 : 0.6}>
            <title>Алтарь Ветра (35+ пчёл)</title>
            <circle
              cx={toSvgX(WIND_SHRINE_POS.x)}
              cy={toSvgY(WIND_SHRINE_POS.y)}
              r="10"
              fill="#E0F2FE"
              stroke="#0284C7"
              strokeWidth="2.2"
            />
            <text
              x={toSvgX(WIND_SHRINE_POS.x)}
              y={toSvgY(WIND_SHRINE_POS.y) + 3.5}
              textAnchor="middle"
              fontSize="11"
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
              const bx = toSvgX(boss.x);
              const by = toSvgY(boss.y);
              return (
                <g key={boss.kind} opacity={open ? 0.98 : 0.45}>
                  <title>{boss.name}</title>
                  <circle
                    cx={bx}
                    cy={by}
                    r="6.8"
                    fill={boss.accentColor}
                    stroke="#0F172A"
                    strokeWidth="2"
                  />
                  <text
                    x={bx}
                    y={by + 2.5}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="900"
                    fill="#FFFFFF"
                  >
                    ☠
                  </text>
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
                r="14"
                fill={activeSprout.color}
                fillOpacity="0.26"
                stroke={activeSprout.color}
                strokeWidth="3"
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
                r="16"
                fill="none"
                stroke="#15803D"
                strokeWidth="2.8"
                strokeDasharray="5 3"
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
                r="14.5"
                fill="none"
                stroke="#F43F5E"
                strokeWidth="2.8"
                strokeDasharray="4 2"
              />
            );
          })()}

          {/* Live Player Beacon */}
          <circle
            cx={toSvgX(playerWorldPos.x)}
            cy={toSvgY(playerWorldPos.y)}
            r="13"
            fill="#FACC15"
            fillOpacity="0.34"
          />
          <circle
            cx={toSvgX(playerWorldPos.x)}
            cy={toSvgY(playerWorldPos.y)}
            r="7.5"
            fill="#FACC15"
            stroke="#1A130C"
            strokeWidth="2.5"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[13px] font-medium text-[#4A3E31]">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#FACC15] border-2 border-[#1A130C] inline-block" />
              <span className="font-bold text-[#1A130C]">Вы</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#E11D48] border border-[#0F172A] inline-block" />
              <span>Боссы</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#0284C7] border border-sky-900/60 inline-block" />
              <span>Алтарь</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#7F1D1D] border border-rose-300 inline-block" />
              <span>Закрыто (цепи)</span>
            </span>
          </span>
          <span className="text-[13px] font-bold text-[#1A130C]">
            Кликните по открытому полю для перелёта
          </span>
        </div>
      </div>

      {/* Mountain Tiers & Click-to-Fly Field Directory */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-base font-display font-bold text-[#1A130C]">
            Поля по высоте ({save.bees.length} пчёл)
          </div>
          {activeWinds.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0369A1]">
              <Wind className="w-4 h-4" />
              Ветер на {activeWinds.length} пол.
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {[...mountainZones].reverse().map(({ tier, unlocked, fields }) => (
            <div
              key={tier.tierBees}
              className="sheet-card p-3 rounded-2xl space-y-2"
              style={{ borderColor: unlocked ? `${tier.color}88` : '#BFA882' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="px-2 py-0.5 rounded-lg text-xs font-num font-bold shrink-0 border border-black/15"
                    style={{
                      backgroundColor: tier.accentColor,
                      color: '#1A130C',
                    }}
                  >
                    {tier.tierBees} пч.
                  </span>
                  <div className="font-display font-bold text-sm text-[#1A130C]">
                    {tier.label}
                  </div>
                </div>
                <span className="text-[13px] font-num font-semibold text-[#4A3E31] shrink-0">
                  {tier.elevationPct}%
                </span>
              </div>

              <div className="divide-y divide-[#D5C3A2] border border-[#BFA882] rounded-xl overflow-hidden bg-[#F7EFE0]">
                {fields.map(({ field, unlocked: fieldOpen }) => {
                  const current = currentFieldId === field.id;
                  const dotColor =
                    field.dominantColor === 'mixed'
                      ? '#15803D'
                      : POLLEN_COLOR_META[field.dominantColor].hex;
                  const hasWind = windFieldSet.has(field.id);

                  return (
                    <div
                      key={field.id}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 ${
                        current
                          ? 'bg-amber-100/80'
                          : fieldOpen
                            ? 'bg-[#F7EFE0]'
                            : 'bg-rose-50/75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/25 shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display font-bold text-sm text-[#1A130C]">
                              {field.name}
                            </span>
                            {hasWind && (
                              <span className="px-2 py-0.5 rounded bg-[#0369A1] text-white text-xs font-bold">
                                Ветер
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] font-medium text-[#4A3E31] font-num">
                            {field.colorLabel} · ×{field.pollenMult.toFixed(1)}
                          </div>
                        </div>
                      </div>

                      {current ? (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-[#78350F] border border-amber-400 text-xs font-display font-bold shrink-0">
                          Вы здесь
                        </span>
                      ) : fieldOpen && onTeleportToField ? (
                        <button
                          type="button"
                          data-testid={`teleport-field-${field.id}`}
                          onClick={() => onTeleportToField(field.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white border border-[#064E3B] text-[13px] font-display font-bold shrink-0 shadow-xs active:translate-y-0.5 cursor-pointer transition-colors"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Летим</span>
                        </button>
                      ) : fieldOpen ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#046C4E] border border-emerald-400 text-xs font-display font-bold shrink-0">
                          Открыто
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#B91C1C] border border-rose-300 text-xs font-display font-bold inline-flex items-center gap-1 shrink-0 font-num">
                          <Lock className="w-3.5 h-3.5" />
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
        <div className="text-base font-display font-bold text-[#1A130C]">
          Мировые события
        </div>

        <div className="divide-y divide-[#D5C3A2] border border-[#BFA882] rounded-xl overflow-hidden bg-[#F7EFE0]">
          {/* 1. Sprouts / Magic Bean */}
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5">
                <Sprout className="w-4.5 h-4.5 text-[#046C4E] shrink-0" />
                <span>Росток (Волшебный боб)</span>
              </div>
              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5 font-num">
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
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 transition-colors border ${
                  !activeSprout && magicBeans > 0 && currentFieldId
                    ? 'bg-[#15803D] hover:bg-[#166534] border-[#064E3B] text-white cursor-pointer'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
                }`}
              >
                {activeSprout ? 'Идёт росток' : `Посадить (${magicBeans})`}
              </button>
            )}
          </div>

          {/* 2. Honey Storm */}
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5">
                <CloudRain className="w-4.5 h-4.5 text-[#8A4200] shrink-0" />
                <span>Медовый шторм ({HONEYSTORM_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5 font-num">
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
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 font-num border ${
                  honeystormSec === 0 &&
                  honeystormCd === 0 &&
                  save.bees.length >= HONEYSTORM_REQUIRED_BEES
                    ? 'bg-gradient-to-b from-[#FDE047] to-[#EA8C00] border-[#78350F] hover:brightness-105 text-[#1A130C] cursor-pointer'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
              <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5">
                <Bug className="w-4.5 h-4.5 text-[#046C4E] shrink-0" />
                <span>Испытание Палочника ({STICK_BUG_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5 font-num">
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
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 font-num border ${
                  !stickBug?.active &&
                  stickBugCd === 0 &&
                  save.bees.length >= STICK_BUG_REQUIRED_BEES
                    ? 'bg-[#15803D] hover:bg-[#166534] border-[#064E3B] text-white cursor-pointer'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
              <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-[#6D28D9] shrink-0" />
                <span>Метеоритный дождь ({METEOR_SHOWER_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5 font-num">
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
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 font-num border ${
                  meteorSec === 0 && meteorCheck.ok
                    ? 'bg-purple-700 hover:bg-purple-800 border-purple-950 text-white cursor-pointer'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
              <div className="font-display font-bold text-sm text-[#1A130C] flex items-center gap-1.5">
                <Candy className="w-4.5 h-4.5 text-[#BE185D] shrink-0" />
                <span>Ливень гамдропов ({GUMDROP_RAIN_REQUIRED_BEES}+ пчёл)</span>
              </div>
              <div className="text-[13px] font-medium text-[#4A3E31] mt-0.5 font-num">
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
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 font-num border ${
                  gumdropSec === 0 && gumdropCheck.ok
                    ? 'bg-pink-700 hover:bg-pink-800 border-pink-950 text-white cursor-pointer'
                    : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
          <div className="text-[13px] font-display font-bold text-[#4A3E31] flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Таймеры событий</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {scheduledEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-3 py-2 rounded-xl bg-[#FAF4E8] border border-[#BFA882] flex items-center justify-between gap-2 text-[13px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ev.color }}
                  />
                  <span className="font-semibold text-[#1A130C]">{ev.name}</span>
                </div>
                <span
                  className={`font-num font-bold shrink-0 ${
                    ev.active
                      ? 'text-[#0369A1]'
                      : !ev.unlocked
                        ? 'text-[#B91C1C]'
                        : ev.ready
                          ? 'text-[#046C4E]'
                          : 'text-[#8A4200]'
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
      <section className="p-3.5 rounded-2xl bg-rose-50/85 border-[1.5px] border-rose-300 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-bold text-base text-[#1A130C] flex items-center gap-1.5">
            <Swords className="w-4.5 h-4.5 text-[#B91C1C]" />
            <span>Испытание муравьёв ({ANT_CHALLENGE_REQUIRED_BEES}+ пчёл)</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-lg bg-[#F7EFE0] border border-rose-300 text-xs font-num font-bold text-[#991B1B]">
            Пропуски: {antPasses}
          </span>
        </div>

        <div className="text-[13px] font-medium text-[#7F1D1D] font-num">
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
              className={`px-3 py-1.5 rounded-xl text-[13px] font-display font-bold font-num border ${
                antFreeCd <= 0
                  ? 'bg-[#15803D] hover:bg-[#166534] border-[#064E3B] text-white cursor-pointer'
                  : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
                className={`px-3 py-1.5 rounded-xl text-[13px] font-display font-bold border font-num ${
                  save.honey >= ANT_PASS_HONEY_COST
                    ? 'bg-amber-200 hover:bg-amber-300 text-[#1A130C] border-amber-500 cursor-pointer'
                    : 'bg-[#DDD0B8] text-[#524434] border-[#B8A382] cursor-not-allowed'
                }`}
              >
                {formatNum(ANT_PASS_HONEY_COST)} мёда
              </button>
              <button
                type="button"
                disabled={save.tickets < ANT_PASS_TICKET_COST}
                onClick={() => onBuyAntPass('tickets')}
                className={`px-3 py-1.5 rounded-xl text-[13px] font-display font-bold border font-num ${
                  save.tickets >= ANT_PASS_TICKET_COST
                    ? 'bg-sky-100 hover:bg-sky-200 text-[#075985] border-sky-400 cursor-pointer'
                    : 'bg-[#DDD0B8] text-[#524434] border-[#B8A382] cursor-not-allowed'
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
              className={`ml-auto px-4 py-1.5 rounded-xl text-[13px] font-display font-bold border ${
                !antChallenge?.active && antCheck.ok
                  ? 'bg-[#B91C1C] hover:bg-[#991B1B] border-[#7F1D1D] text-white cursor-pointer'
                  : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
        <section className="p-3.5 rounded-2xl bg-purple-50/85 border-[1.5px] border-purple-300 space-y-2.5">
          <div className="font-display font-bold text-base text-[#3B0764]">
            Memory Match (3 уровня)
          </div>
          <div className="space-y-2">
            {MEMORY_MATCH_TIERS.map((tier) => {
              const check = canPlayMemoryMatch(save, tier.id, nowMs);
              return (
                <div
                  key={tier.id}
                  className="p-3 rounded-xl bg-[#F7EFE0] border flex items-center justify-between gap-2"
                  style={{ borderColor: `${tier.accentColor}99` }}
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[#1A130C]">
                      {tier.name} ({tier.requiredBees}+ пчёл)
                    </div>
                    <div className="text-[13px] font-medium text-[#4A3E31] font-num">
                      {tier.subtitle} · {formatNum(tier.honeyCost)} мёда
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!check.ok}
                    onClick={() => onOpenMemoryMatch(tier.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-[13px] font-display font-bold whitespace-nowrap shrink-0 font-num border ${
                      check.ok
                        ? 'bg-purple-700 hover:bg-purple-800 border-purple-950 text-white cursor-pointer'
                        : 'bg-[#DDD0B8] border-[#B8A382] text-[#524434] cursor-not-allowed'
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
        <div className="text-base font-display font-bold text-[#1A130C]">
          Собрано пыльцы по цветам
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-[13px] font-num">
          <div className="p-2.5 rounded-xl bg-[#EADCC4] border border-[#BFA882]">
            <div className="font-semibold text-[#4A3E31]">Белая</div>
            <div className="font-display font-bold text-[#1A130C] text-base mt-0.5">
              {formatNum(byColor.white)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-300">
            <div className="font-semibold text-[#0369A1]">Синяя</div>
            <div className="font-display font-bold text-[#075985] text-base mt-0.5">
              {formatNum(byColor.blue)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300">
            <div className="font-semibold text-[#B91C1C]">Красная</div>
            <div className="font-display font-bold text-[#991B1B] text-base mt-0.5">
              {formatNum(byColor.red)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
