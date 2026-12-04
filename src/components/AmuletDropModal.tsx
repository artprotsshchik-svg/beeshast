import React from 'react';
import { Shield, Sparkles, ArrowRight, Coins } from 'lucide-react';
import { AMULET_META } from '../game/catalog';
import { formatNum } from '../game/logic';
import type { AmuletBonuses, BossAmuletDropOffer } from '../game/types';

interface AmuletDropModalProps {
  offer: BossAmuletDropOffer;
  onEquipNew: () => void;
  onKeepOld: () => void;
}

const STAT_ROWS: Array<{
  key: keyof AmuletBonuses;
  label: string;
  highlight?: boolean;
}> = [
  { key: 'defenseBonus', label: 'Броня (защита)', highlight: true },
  { key: 'attackBonus', label: 'Атака роя' },
  { key: 'capacityBonus', label: 'Вместимость рюкзака' },
  { key: 'convertBonus', label: 'Скорость конвертации' },
  { key: 'pollenBonus', label: 'Вся пыльца' },
  { key: 'whitePollenBonus', label: 'Белая пыльца' },
  { key: 'bluePollenBonus', label: 'Синяя пыльца' },
  { key: 'redPollenBonus', label: 'Красная пыльца' },
  { key: 'speedBonus', label: 'Скорость героя' },
  { key: 'critChanceBonus', label: 'Шанс крита' },
  { key: 'critPowerBonus', label: 'Сила крита' },
  { key: 'instantConvertRatio', label: 'Мгновенная конвертация' },
];

export const AmuletDropModal: React.FC<AmuletDropModalProps> = ({
  offer,
  onEquipNew,
  onKeepOld,
}) => {
  const meta = AMULET_META[offer.kind];
  const prevBonuses = offer.previous?.bonuses ?? {};
  const nextBonuses = offer.candidate.bonuses ?? {};

  const visibleRows = STAT_ROWS.filter(
    (row) => (prevBonuses[row.key] ?? 0) > 0 || (nextBonuses[row.key] ?? 0) > 0,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0B120C]/65 backdrop-blur-xs pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amulet-drop-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl sheet-shell p-5 sm:p-6 space-y-4 text-[#1A130C]"
        style={{
          boxShadow: `inset 0 4px 0 ${offer.color}, 0 24px 56px rgba(15, 20, 14, 0.45)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8A4200] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Трофей за победу над боссом</span>
              <span aria-hidden="true">·</span>
              <span className="font-num">
                {offer.bossName} (Ур. {offer.bossLevel})
              </span>
            </div>
            <h3
              id="amulet-drop-title"
              className="font-display font-extrabold text-xl sm:text-2xl text-[#1A130C] leading-tight"
            >
              {offer.candidate.tierName}
            </h3>
            <p className="text-[13px] text-[#4A3E31] leading-snug">
              {meta.name} — выберите, надеть ли новый амулет вместо текущего.
            </p>
          </div>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 shadow-sm"
            style={{
              backgroundColor: '#FFF9EC',
              borderColor: offer.color,
            }}
          >
            <Shield className="w-6 h-6" style={{ color: offer.color }} />
          </div>
        </div>

        {/* Comparison Table */}
        <div className="rounded-xl sheet-card p-3.5 space-y-2.5">
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 pb-2 border-b border-[#D6C4A4] text-xs font-bold uppercase tracking-wider text-[#5C4C3C]">
            <span>Параметр</span>
            <span className="text-right min-w-[74px]">
              {offer.previous ? `Текущий (T${offer.previous.tier})` : 'Текущий'}
            </span>
            <span className="text-right min-w-[92px] text-[#046C4E]">
              Новый (T{offer.candidate.tier})
            </span>
          </div>

          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {visibleRows.map((row) => {
              const oldVal = Math.round((prevBonuses[row.key] ?? 0) * 100);
              const newVal = Math.round((nextBonuses[row.key] ?? 0) * 100);
              const diff = newVal - oldVal;
              return (
                <div
                  key={row.key}
                  className={`grid grid-cols-[1fr_auto_auto] items-center gap-3 py-1 px-2 rounded-lg text-[13px] ${
                    row.highlight ? 'bg-[#E5F2DF] font-bold' : ''
                  }`}
                >
                  <span className="text-[#1A130C] truncate">{row.label}</span>
                  <span className="font-num font-semibold text-[#5C4C3C] text-right min-w-[74px] tabular-nums">
                    {oldVal > 0 ? `+${oldVal}%` : '—'}
                  </span>
                  <span className="font-num font-bold text-right min-w-[92px] tabular-nums inline-flex items-center justify-end gap-1">
                    <span className={newVal > 0 ? 'text-[#1A130C]' : 'text-[#786550]'}>
                      {newVal > 0 ? `+${newVal}%` : '—'}
                    </span>
                    {diff !== 0 && (
                      <span
                        className={`text-xs font-extrabold ${
                          diff > 0 ? 'text-[#046C4E]' : 'text-[#B91C1C]'
                        }`}
                      >
                        ({diff > 0 ? `+${diff}%` : `${diff}%`})
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onEquipNew}
            className="flex-1 py-2.5 px-4 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-110 active:translate-y-0.5 border border-[#064E3B] text-white shadow-[0_2px_8px_rgba(21,128,61,0.3)] font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-[transform,filter] duration-150"
          >
            <span>Экипировать новый</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onKeepOld}
            className="py-2.5 px-4 rounded-xl bg-[#EFE5D1] hover:bg-[#E5D7BC] active:translate-y-0.5 border border-[#BFA882] text-[#1A130C] font-display font-bold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-[transform,colors] duration-150"
          >
            <Coins className="w-4 h-4 text-[#8A4200] shrink-0" />
            <span>
              {offer.previous ? 'Оставить старый' : 'Отказаться'} (+{formatNum(offer.salvageHoney)} мёда)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
