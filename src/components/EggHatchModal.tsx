import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { EGG_BY_ID } from '../game/catalog';
import type { EggHatchResult } from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';
import { Badge, Button, Card, Panel } from './ui';

interface EggHatchModalProps {
  result: EggHatchResult;
  onClose: () => void;
}

export const EggHatchModal: React.FC<EggHatchModalProps> = ({ result, onClose }) => {
  const [stage, setStage] = useState<'cracking' | 'revealed'>('cracking');
  const egg = EGG_BY_ID[result.eggId];
  const sp = result.species;
  const gifted = Boolean(result.bee.gifted);

  useEffect(() => {
    setStage('cracking');
    const timer = window.setTimeout(() => {
      setStage('revealed');
    }, 620);
    return () => window.clearTimeout(timer);
  }, [result]);

  const accent = stage === 'cracking' ? egg.accentColor : gifted ? '#FFC83D' : sp.accentColor;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Вылупление яйца: ${egg.name}`}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#120A05]/72 backdrop-blur-xs pointer-events-auto"
      onClick={() => {
        if (stage === 'revealed') onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <Panel
          radius="xl"
          className="w-full p-6 text-center space-y-4"
          style={{ borderColor: accent }}
        >
        {stage === 'cracking' ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center animate-bounce">
              <EggSvgIcon eggId={result.eggId} className="w-24 h-24 drop-shadow-[0_6px_14px_rgba(255,200,61,0.45)]" />
            </div>
            <div className="font-display font-extrabold text-xl text-[#FFF4D6] animate-pulse">
              Вылупление: {egg.name}...
            </div>
            <div className="text-sm font-medium text-[#CDB68A]">
              Скорлупа трещит от медовой магии!
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              {gifted && (
                <Badge tone="gold" size="md">
                  <Sparkles className="w-3.5 h-3.5" />
                  ОДАРЁННАЯ (GIFTED)!
                </Badge>
              )}
              <BeeAvatarIcon
                speciesId={sp.id}
                gifted={gifted}
                className="w-24 h-24"
              />
              <div className="text-[13px] font-bold uppercase tracking-wider text-[#CDB68A]">
                {sp.rarityLabel} · {sp.colorLabel}
              </div>
              <h3 className="font-display font-extrabold text-2xl text-[#FFF4D6]">
                {sp.name}
              </h3>
            </div>

            <p className="text-sm font-medium text-[#CDB68A] leading-relaxed">
              {sp.description}
            </p>

            <Card tone={gifted ? 'gold' : 'subtle'} radius="lg" className="p-3.5 text-sm text-left space-y-1.5">
              <div className="font-display font-bold text-base text-[#FFC83D]">
                Жетоны: {sp.abilityName}
              </div>
              <div className="text-[#FFF4D6] font-medium leading-snug">{sp.abilityDesc}</div>
              {gifted && (
                <div className="text-[#FFC83D] font-bold pt-1 text-[13px]">
                  ★ Бонус Gifted: {sp.giftedBonusDesc}
                </div>
              )}
            </Card>

            <Button variant="primary" size="md" onClick={onClose} className="w-full">
              Отлично!
            </Button>
          </>
        )}
        </Panel>
      </motion.div>
    </motion.div>
  );
};
