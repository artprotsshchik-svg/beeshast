import React from 'react';
import { Bug, CloudRain, Lock, Sprout } from 'lucide-react';
import {
  BOSSES,
  FIELDS,
  HIVE_PLAZA,
  HONEYSTORM_REQUIRED_BEES,
  POLLEN_COLOR_META,
  STICK_BUG_REQUIRED_BEES,
  WORLD_HALF_SIZE,
} from '../game/catalog';
import { formatNum, getItemCount, isFieldGateOpen } from '../game/logic';
import { ROAD_SEGMENTS } from '../game/render/world';
import type { FieldId, GameSaveState, HudSnapshot } from '../game/types';

interface WorldMapPanelProps {
  save: GameSaveState;
  currentFieldId: FieldId | null;
  playerWorldPos: { x: number; y: number };
  rogueHint?: HudSnapshot['rogueHint'];
  hud?: HudSnapshot;
  onPlantMagicBean?: () => void;
  onStartHoneystorm?: () => void;
  onStartStickBug?: () => void;
}

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  save,
  currentFieldId,
  playerWorldPos,
  rogueHint,
  hud,
  onPlantMagicBean,
  onStartHoneystorm,
  onStartStickBug,
}) => {
  const byColor = save.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  const span = WORLD_HALF_SIZE * 2;
  const toSvg = (v: number) => ((v + WORLD_HALF_SIZE) / span) * 400;
  const fixedBosses = BOSSES.filter((b) => (b.spawnMode ?? 'fixed') === 'fixed');
  const activeSprout = hud?.activeSprout ?? null;
  const stickBug = hud?.stickBugChallenge ?? null;
  const honeystormSec = hud?.honeystormRemainingSec ?? 0;
  const honeystormCd = hud?.honeystormCooldownSec ?? 0;
  const stickBugCd = hud?.stickBugCooldownSec ?? 0;
  const magicBeans = hud?.magicBeanCount ?? getItemCount(save, 'magic_bean');
  const bestStickDamage = save.events?.bestStickBugDamage ?? 0;

  return (
    <div className="space-y-4">
      {/* Procedural SVG Map of the 5120x5120 Park */}
      <div className="rounded-3xl overflow-hidden border-[3px] border-[#92400E] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] shadow-[0_4px_0_rgba(146,64,14,0.28)] p-2.5">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2313] px-1 mb-2">
          <span>Карта полей ({FIELDS.length} зон)</span>
          <span className="font-num text-[#047857]">
            Пчёл в улье: {save.bees.length}
          </span>
        </div>

        <svg
          viewBox="0 0 400 400"
          className="w-full h-auto rounded-2xl bg-[#3D933D] border-[2.5px] border-[#166534]"
          role="img"
          aria-label={`Карта ${FIELDS.length} полей и Улья`}
        >
          {/* Road network matching world canvas */}
          {ROAD_SEGMENTS.map((seg, idx) => (
            <rect
              key={idx}
              x={toSvg(seg.x1)}
              y={toSvg(seg.y1)}
              width={Math.max(2, ((seg.x2 - seg.x1) * 400) / span)}
              height={Math.max(2, ((seg.y2 - seg.y1) * 400) / span)}
              rx="1.5"
              fill="#EADBC0"
              opacity="0.72"
            />
          ))}

          {/* Hive Plaza in center */}
          <rect
            x={toSvg(HIVE_PLAZA.cx - HIVE_PLAZA.halfW)}
            y={toSvg(HIVE_PLAZA.cy - HIVE_PLAZA.halfH)}
            width={(HIVE_PLAZA.halfW * 2 * 400) / span}
            height={(HIVE_PLAZA.halfH * 2 * 400) / span}
            rx="5"
            fill="#FDE68A"
            stroke="#92400E"
            strokeWidth="2"
          />
          <text
            x={toSvg(HIVE_PLAZA.cx)}
            y={toSvg(HIVE_PLAZA.cy) + 3}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="800"
            fill="#451A03"
          >
            УЛЕЙ
          </text>

          {/* All Fields */}
          {FIELDS.map((field) => {
            const x = toSvg(field.cx - field.halfW);
            const y = toSvg(field.cy - field.halfH);
            const w = (field.halfW * 2 * 400) / span;
            const h = (field.halfH * 2 * 400) / span;
            const open = isFieldGateOpen(save, field.requiredBees);
            const isHere = currentFieldId === field.id;
            const isRogueTarget = rogueHint?.fieldId === field.id;
            const isSproutField = activeSprout?.fieldId === field.id;
            const isStickBugField = stickBug?.active && stickBug.fieldId === field.id;
            const fill =
              field.dominantColor === 'mixed'
                ? '#4ADE80'
                : POLLEN_COLOR_META[field.dominantColor].softHex;
            return (
              <g key={field.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="5"
                  fill={fill}
                  fillOpacity={open ? 0.88 : 0.4}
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
                            : open
                              ? '#14532D'
                              : '#E11D48'
                  }
                  strokeWidth={
                    isHere || isRogueTarget || isSproutField || isStickBugField
                      ? 2.8
                      : 1.5
                  }
                />
                <text
                  x={toSvg(field.cx)}
                  y={toSvg(field.cy) - (open ? 0 : 3)}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#1E293B"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  paintOrder="stroke fill"
                >
                  {field.shortName}
                </text>
                {!open && (
                  <text
                    x={toSvg(field.cx)}
                    y={toSvg(field.cy) + 8.5}
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="800"
                    fill="#FEF08A"
                    stroke="#2D1B0E"
                    strokeWidth="2"
                    paintOrder="stroke fill"
                  >
                    {field.requiredBees} пч.
                  </text>
                )}
              </g>
            );
          })}

          {/* Fixed Boss Markers */}
          {fixedBosses.map((boss) => {
            const open = isFieldGateOpen(save, boss.requiredBees ?? 0);
            return (
              <g key={boss.kind} opacity={open ? 0.95 : 0.42}>
                <circle
                  cx={toSvg(boss.x)}
                  cy={toSvg(boss.y)}
                  r="4.2"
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
              <g>
                <circle
                  cx={toSvg(target.cx)}
                  cy={toSvg(target.cy)}
                  r="8"
                  fill={activeSprout.color}
                  fillOpacity="0.32"
                  stroke={activeSprout.color}
                  strokeWidth="2"
                />
              </g>
            );
          })()}

          {/* Stick Bug Marker */}
          {stickBug?.active && (() => {
            const target = FIELDS.find((f) => f.id === stickBug.fieldId);
            if (!target) return null;
            return (
              <g>
                <circle
                  cx={toSvg(target.cx)}
                  cy={toSvg(target.cy)}
                  r="10"
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="2.4"
                  strokeDasharray="4 2"
                />
              </g>
            );
          })()}

          {/* Rogue Boss / Stinger Marker */}
          {rogueHint && (() => {
            const target = FIELDS.find((f) => f.id === rogueHint.fieldId);
            if (!target) return null;
            const color = rogueHint.kind === 'windy_bee' ? '#38BDF8' : '#F43F5E';
            return (
              <g>
                <circle
                  cx={toSvg(target.cx)}
                  cy={toSvg(target.cy)}
                  r="9"
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
              </g>
            );
          })()}

          {/* Live Player Marker */}
          <circle
            cx={toSvg(playerWorldPos.x)}
            cy={toSvg(playerWorldPos.y)}
            r="6"
            fill="#FACC15"
            stroke="#2D1B0E"
            strokeWidth="2"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 mt-2 text-[11px] font-bold text-[#78350F]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] border border-[#2D1B0E] inline-block" />
            <span>Боссы на точках ({fixedBosses.length})</span>
          </span>
          {rogueHint && (
            <span className="font-extrabold text-[#BE123C]">
              {rogueHint.label}
            </span>
          )}
        </div>
      </div>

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
      </section>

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

      {/* All Fields List with Bee Gate Status */}
      <section className="space-y-2.5">
        <div className="text-sm font-display font-extrabold text-[#3B2313]">
          Все поля и ворота пчёл
        </div>
        <div className="space-y-2.5">
          {FIELDS.map((field) => {
            const open = isFieldGateOpen(save, field.requiredBees);
            const current = currentFieldId === field.id;
            const dotColor =
              field.dominantColor === 'mixed'
                ? '#22C55E'
                : POLLEN_COLOR_META[field.dominantColor].hex;
            return (
              <div
                key={field.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border-[2.5px] shadow-[0_3px_0_rgba(45,27,14,0.12)] ${
                  current
                    ? 'border-[#D97706] bg-gradient-to-b from-[#FEF9C3] to-[#FDE68A]'
                    : open
                      ? 'border-[#16A34A]/70 bg-gradient-to-b from-[#FFFFFF] to-[#ECFDF5]'
                      : 'border-[#FB7185]/70 bg-gradient-to-b from-[#FFFDF7] to-[#FFE4E6]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full border-2 border-[#2D1B0E] shrink-0"
                    style={{ backgroundColor: dotColor }}
                  />
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-sm text-[#3B2313] truncate">
                      {field.name}
                    </div>
                    <div className="text-xs font-bold text-[#78350F] font-num">
                      {field.colorLabel} · ×{field.pollenMult.toFixed(1)}
                    </div>
                  </div>
                </div>

                {current ? (
                  <span className="px-3 py-1 rounded-xl bg-amber-400 text-[#3B2313] border-2 border-[#92400E] text-xs font-display font-extrabold shrink-0">
                    Вы здесь
                  </span>
                ) : open ? (
                  <span className="px-3 py-1 rounded-xl bg-emerald-500 text-white border-2 border-[#14532D] text-xs font-display font-extrabold shrink-0">
                    Открыто
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-xl bg-rose-500 text-white border-2 border-[#881337] text-xs font-display font-extrabold inline-flex items-center gap-1 shrink-0 font-num">
                    <Lock className="w-3.5 h-3.5" />
                    {field.requiredBees} пч.
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
