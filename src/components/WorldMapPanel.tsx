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
      <div className="rounded-2xl overflow-hidden border-2 border-amber-400/70 bg-[#1B311B] shadow-lg p-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-amber-200 px-1 mb-1.5">
          <span>Карта парка (5120×5120 px)</span>
          <span className="font-num text-emerald-300">
            Пчёл в улье: {save.bees.length}
          </span>
        </div>

        <svg
          viewBox="0 0 400 400"
          className="w-full h-auto rounded-xl bg-[#274627] border border-amber-400/25"
          role="img"
          aria-label="Карта 14 полей и Улья"
        >
          {/* Crosshair avenues */}
          <line x1="200" y1="20" x2="200" y2="380" stroke="#9B8D6F" strokeWidth="4" opacity="0.45" />
          <line x1="20" y1="186" x2="380" y2="186" stroke="#9B8D6F" strokeWidth="4" opacity="0.45" />

          {/* Hive Plaza in center */}
          <rect
            x={toSvg(HIVE_PLAZA.cx - HIVE_PLAZA.halfW)}
            y={toSvg(HIVE_PLAZA.cy - HIVE_PLAZA.halfH)}
            width={(HIVE_PLAZA.halfW * 2 * 400) / span}
            height={(HIVE_PLAZA.halfH * 2 * 400) / span}
            rx="4"
            fill="#DFD2B6"
            stroke="#2D1B0E"
            strokeWidth="1.5"
          />
          <text
            x={toSvg(HIVE_PLAZA.cx)}
            y={toSvg(HIVE_PLAZA.cy) + 2}
            textAnchor="middle"
            fontSize="8"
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
                ? '#34D399'
                : POLLEN_COLOR_META[field.dominantColor].softHex;
            return (
              <g key={field.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="4"
                  fill={fill}
                  fillOpacity={open ? 0.72 : 0.28}
                  stroke={isHere ? '#FEF08A' : open ? '#2D1B0E' : '#F87171'}
                  strokeWidth={isHere ? 2.5 : 1.5}
                />
                <text
                  x={toSvg(field.cx)}
                  y={toSvg(field.cy) - (open ? 0 : 3)}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#0F172A"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  paintOrder="stroke fill"
                >
                  {field.shortName}
                </text>
                {!open && (
                  <text
                    x={toSvg(field.cx)}
                    y={toSvg(field.cy) + 8}
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="800"
                    fill="#FDE047"
                    stroke="#120A05"
                    strokeWidth="1.8"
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
            r="5.5"
            fill="#FACC15"
            stroke="#120A05"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Per-color Pollen Statistics */}
      <section className="p-3 rounded-2xl bg-[#1C1109] border-2 border-amber-400/45 space-y-2">
        <div className="text-xs font-extrabold text-amber-300">
          Собрано пыльцы по цветам
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs font-num">
          <div className="p-2 rounded-xl bg-[#24180F] border border-white/25">
            <div className="text-[10px] font-bold text-stone-200">Белая</div>
            <div className="font-extrabold text-white text-sm">
              {formatNum(byColor.white)}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#0F1E2E] border border-sky-400/45">
            <div className="text-[10px] font-bold text-sky-300">Синяя</div>
            <div className="font-extrabold text-sky-200 text-sm">
              {formatNum(byColor.blue)}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#2A1118] border border-rose-400/45">
            <div className="text-[10px] font-bold text-rose-300">Красная</div>
            <div className="font-extrabold text-rose-200 text-sm">
              {formatNum(byColor.red)}
            </div>
          </div>
        </div>
      </section>

      {/* All 14 Fields List with Bee Gate Status */}
      <section className="space-y-2">
        <div className="text-xs font-extrabold text-amber-300">
          Все поля (14) и ворота пчёл
        </div>
        <div className="space-y-2">
          {FIELDS.map((field) => {
            const open = isFieldGateOpen(save, field.requiredBees);
            const current = currentFieldId === field.id;
            const dotColor =
              field.dominantColor === 'mixed'
                ? '#4ADE80'
                : POLLEN_COLOR_META[field.dominantColor].hex;
            return (
              <div
                key={field.id}
                className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border-2 text-xs ${
                  current
                    ? 'border-amber-300 bg-[#2A1B08]'
                    : open
                      ? 'border-emerald-400/50 bg-[#122219]'
                      : 'border-rose-400/35 bg-[#1B120E]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-[#2D1B0E] shrink-0"
                    style={{ backgroundColor: dotColor }}
                  />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">
                      {field.name}
                    </div>
                    <div className="text-[11px] font-bold text-amber-100/90 font-num">
                      {field.colorLabel} · ×{field.pollenMult.toFixed(1)}
                    </div>
                  </div>
                </div>

                {current ? (
                  <span className="px-2.5 py-1 rounded-xl bg-amber-400/25 text-amber-200 border border-amber-300 text-[11px] font-extrabold shrink-0">
                    Вы здесь
                  </span>
                ) : open ? (
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-950 text-emerald-200 border border-emerald-400/55 text-[11px] font-bold shrink-0">
                    Открыто
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-xl bg-rose-950/80 text-amber-200 border border-amber-400/45 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 font-num">
                    <Lock className="w-3 h-3 text-amber-300" />
                    Нужно {field.requiredBees}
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
