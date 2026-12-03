import React from 'react';
import { Lock } from 'lucide-react';
import { FIELDS, HIVE_PLAZA, POLLEN_COLOR_META, WORLD_HALF_SIZE } from '../game/catalog';
import { formatNum, isFieldGateOpen } from '../game/logic';
import type { FieldId, GameSaveState } from '../game/types';

interface WorldMapPanelProps {
  save: GameSaveState;
  currentFieldId: FieldId | null;
  playerWorldPos: { x: number; y: number };
}

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  save,
  currentFieldId,
  playerWorldPos,
}) => {
  const byColor = save.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  const span = WORLD_HALF_SIZE * 2;
  const toSvg = (v: number) => ((v + WORLD_HALF_SIZE) / span) * 400;

  return (
    <div className="space-y-4">
      {/* Procedural SVG Map of the 5120x5120 Park */}
      <div className="rounded-3xl overflow-hidden border-[3px] border-[#92400E] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] shadow-[0_4px_0_rgba(146,64,14,0.28)] p-2.5">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2313] px-1 mb-2">
          <span>Карта полей (14 зон)</span>
          <span className="font-num text-[#047857]">
            Пчёл в улье: {save.bees.length}
          </span>
        </div>

        <svg
          viewBox="0 0 400 400"
          className="w-full h-auto rounded-2xl bg-[#3D933D] border-[2.5px] border-[#166534]"
          role="img"
          aria-label="Карта 14 полей и Улья"
        >
          {/* Crosshair avenues */}
          <line x1="200" y1="20" x2="200" y2="380" stroke="#EADBC0" strokeWidth="5" opacity="0.7" />
          <line x1="20" y1="186" x2="380" y2="186" stroke="#EADBC0" strokeWidth="5" opacity="0.7" />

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

          {/* 14 Fields */}
          {FIELDS.map((field) => {
            const x = toSvg(field.cx - field.halfW);
            const y = toSvg(field.cy - field.halfH);
            const w = (field.halfW * 2 * 400) / span;
            const h = (field.halfH * 2 * 400) / span;
            const open = isFieldGateOpen(save, field.requiredBees);
            const isHere = currentFieldId === field.id;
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
                  stroke={isHere ? '#FACC15' : open ? '#14532D' : '#E11D48'}
                  strokeWidth={isHere ? 3 : 1.5}
                />
                <text
                  x={toSvg(field.cx)}
                  y={toSvg(field.cy) - (open ? 0 : 3)}
                  textAnchor="middle"
                  fontSize="7.8"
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
                    fontSize="7.2"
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
      </div>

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

      {/* All 14 Fields List with Bee Gate Status */}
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
