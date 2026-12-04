import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { EGG_BY_ID } from '../game/catalog';
import type { EggHatchResult } from '../game/types';
import { BeeAvatarIcon, EggSvgIcon } from './Icons';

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

  const accent = stage === 'cracking' ? egg.accentColor : gifted ? '#D97706' : sp.accentColor;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0B120C]/60 backdrop-blur-xs pointer-events-auto"
      onClick={() => {
        if (stage === 'revealed') onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-2xl sheet-shell p-6 text-center space-y-4 text-[#1A130C]"
        style={{ boxShadow: `inset 0 3px 0 ${accent}, 0 24px 56px rgba(15, 20, 14, 0.42)` }}
        onClick={(e) => e.stopPropagation()}
      >
        {stage === 'cracking' ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center animate-bounce">
              <EggSvgIcon eggId={result.eggId} className="w-24 h-24 drop-shadow-[0_6px_14px_rgba(245,158,11,0.38)]" />
            </div>
            <div className="font-display font-extrabold text-xl text-[#1A130C] animate-pulse">
              Вылупление: {egg.name}...
            </div>
            <div className="text-sm font-medium text-[#4A3E31]">
              Скорлупа трещит от медовой магии!
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              {gifted && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-400 text-[#78350F] text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5 text-[#8A4200]" />
                  ОДАРЁННАЯ (GIFTED)!
                </span>
              )}
              <BeeAvatarIcon
                speciesId={sp.id}
                gifted={gifted}
                className="w-24 h-24"
              />
              <div className="text-[13px] font-bold uppercase tracking-wider text-[#4A3E31]">
                {sp.rarityLabel} · {sp.colorLabel}
              </div>
              <h3 className="font-display font-extrabold text-2xl text-[#1A130C]">
                {sp.name}
              </h3>
            </div>

            <p className="text-sm font-medium text-[#4A3E31] leading-relaxed">
              {sp.description}
            </p>

            <div className="p-3.5 rounded-2xl sheet-card text-sm text-left space-y-1.5">
              <div className="font-display font-bold text-base text-[#8A4200]">
                Жетоны: {sp.abilityName}
              </div>
              <div className="text-[#1A130C] font-medium leading-snug">{sp.abilityDesc}</div>
              {gifted && (
                <div className="text-[#8A4200] font-bold pt-1 text-[13px]">
                  ★ Бонус Gifted: {sp.giftedBonusDesc}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-110 active:translate-y-0.5 border border-[#064E3B] text-white shadow-[0_2px_8px_rgba(21,128,61,0.3)] font-display font-bold text-sm cursor-pointer transition-[transform,filter] duration-150"
            >
              Отлично!
            </button>
          </>
        )}
      </div>
    </div>
  );
};
