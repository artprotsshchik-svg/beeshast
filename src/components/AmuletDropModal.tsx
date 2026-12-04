import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Coins } from 'lucide-react';
import { AMULET_META } from '../game/catalog';
import { formatNum } from '../game/logic';
import type { AmuletBonuses, BossAmuletDropOffer } from '../game/types';
import { AmuletSvgIcon } from './Icons';
import { Button, Card, Panel } from './ui';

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#120A05]/72 backdrop-blur-xs pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amulet-drop-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <Panel
          radius="xl"
          className="w-full"
          style={{ borderColor: offer.color }}
          header={
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-[#FFC83D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Трофей за победу над боссом</span>
                <span aria-hidden="true">·</span>
                <span className="font-num">
                  {offer.bossName} (Ур. {offer.bossLevel})
                </span>
              </div>
              <h3
                id="amulet-drop-title"
                className="font-display font-extrabold text-xl sm:text-2xl text-[#FFF4D6] leading-tight"
              >
                {offer.candidate.tierName}
              </h3>
              <p className="text-[13px] text-[#CDB68A] leading-snug">
                {meta.name} — выберите, надеть ли новый амулет вместо текущего.
              </p>
            </div>
            <div
              className="w-13 h-13 rounded-xl flex items-center justify-center shrink-0 border-2 bg-[#23150C] shadow-sm"
              style={{ borderColor: offer.color }}
            >
              <AmuletSvgIcon
                kind={offer.kind}
                tier={offer.candidate.tier}
                color={offer.color}
                className="w-10 h-10"
              />
            </div>
          </div>
        }
      >
        <div className="p-5 sm:p-6 space-y-4">
          {/* Comparison Table */}
          <Card tone="subtle" radius="lg" className="p-3.5 space-y-2.5">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 pb-2 border-b border-[#6E4B2E] text-xs font-bold uppercase tracking-wider text-[#CDB68A]">
              <span>Параметр</span>
              <span className="text-right min-w-[74px]">
                {offer.previous ? `Текущий (T${offer.previous.tier})` : 'Текущий'}
              </span>
              <span className="text-right min-w-[92px] text-[#3DDC6B]">
                Новый (T{offer.candidate.tier})
              </span>
            </div>

            <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1 ui-scroll">
              {visibleRows.map((row) => {
                const oldVal = Math.round((prevBonuses[row.key] ?? 0) * 100);
                const newVal = Math.round((nextBonuses[row.key] ?? 0) * 100);
                const diff = newVal - oldVal;
                return (
                  <div
                    key={row.key}
                    className={`grid grid-cols-[1fr_auto_auto] items-center gap-3 py-1.5 px-2.5 rounded-lg text-[13px] ${
                      row.highlight ? 'bg-[#1D3B26] border border-[#3DDC6B]/45 font-bold' : ''
                    }`}
                  >
                    <span className="text-[#FFF4D6] truncate">{row.label}</span>
                    <span className="font-num font-semibold text-[#CDB68A] text-right min-w-[74px] tabular-nums">
                      {oldVal > 0 ? `+${oldVal}%` : '—'}
                    </span>
                    <span className="font-num font-bold text-right min-w-[92px] tabular-nums inline-flex items-center justify-end gap-1">
                      <span className={newVal > 0 ? 'text-[#FFF4D6]' : 'text-[#CDB68A]/70'}>
                        {newVal > 0 ? `+${newVal}%` : '—'}
                      </span>
                      {diff !== 0 && (
                        <span
                          className={`text-xs font-extrabold ${
                            diff > 0 ? 'text-[#3DDC6B]' : 'text-[#FF5A5F]'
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
          </Card>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <Button variant="primary" size="md" onClick={onEquipNew} className="flex-1">
              <span>Экипировать новый</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Button>

            <Button variant="ghost" size="md" onClick={onKeepOld}>
              <Coins className="w-4 h-4 text-[#FFC83D] shrink-0" />
              <span>
                {offer.previous ? 'Оставить старый' : 'Отказаться'} (+{formatNum(offer.salvageHoney)} мёда)
              </span>
            </Button>
          </div>
        </div>
        </Panel>
      </motion.div>
    </motion.div>
  );
};
