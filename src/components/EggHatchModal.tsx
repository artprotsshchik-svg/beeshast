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

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#1E3A1E]/50 backdrop-blur-xs pointer-events-auto"
      onClick={() => {
        if (stage === 'revealed') onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb border-[3px] p-6 text-center shadow-[0_8px_0_rgba(146,64,14,0.45),0_24px_60px_rgba(45,27,14,0.45)] space-y-4 text-[#3B2313]"
        style={{ borderColor: stage === 'cracking' ? egg.accentColor : gifted ? '#CA8A04' : sp.accentColor }}
        onClick={(e) => e.stopPropagation()}
      >
        {stage === 'cracking' ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center animate-bounce">
              <EggSvgIcon eggId={result.eggId} className="w-24 h-24 drop-shadow-[0_6px_14px_rgba(245,158,11,0.45)]" />
            </div>
            <div className="font-display font-extrabold text-xl text-[#92400E] animate-pulse">
              Вылупление: {egg.name}...
            </div>
            <div className="text-xs font-bold text-[#78350F]">
              Скорлупа трещит от медовой магии!
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              {gifted && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#FACC15] border-2 border-[#92400E] text-[#3B2313] text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" />
                  ОДАРЁННАЯ (GIFTED)!
                </span>
              )}
              <BeeAvatarIcon
                speciesId={sp.id}
                gifted={gifted}
                className="w-24 h-24"
              />
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
                {sp.rarityLabel} · {sp.colorLabel}
              </div>
              <h3 className="font-display font-extrabold text-2xl text-white text-stroke-dark">
                {sp.name}
              </h3>
            </div>

            <p className="text-xs font-semibold text-[#5C3A21] leading-relaxed">
              {sp.description}
            </p>

            <div className="p-3.5 rounded-2xl bg-white border-2 border-[#D97706] text-xs text-left space-y-1">
              <div className="font-display font-extrabold text-[#92400E]">
                Жетоны: {sp.abilityName}
              </div>
              <div className="text-[#3B2313] font-semibold">{sp.abilityDesc}</div>
              {gifted && (
                <div className="text-[#B45309] font-extrabold pt-1">
                  ★ Бонус Gifted: {sp.giftedBonusDesc}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[3px] border-[#14532D] shadow-[0_4px_0_#166534] font-display font-extrabold text-sm cursor-pointer"
            >
              Отлично!
            </button>
          </>
        )}
      </div>
    </div>
  );
};
