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
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pointer-events-auto"
      onClick={() => {
        if (stage === 'revealed') onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-[#160D06] bg-honeycomb border-2 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)] space-y-4"
        style={{ borderColor: stage === 'cracking' ? egg.accentColor : gifted ? '#FDE047' : sp.accentColor }}
        onClick={(e) => e.stopPropagation()}
      >
        {stage === 'cracking' ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center justify-center animate-bounce">
              <EggSvgIcon eggId={result.eggId} className="w-24 h-24 drop-shadow-[0_0_24px_rgba(251,191,36,0.5)]" />
            </div>
            <div className="font-display font-extrabold text-xl text-amber-300 animate-pulse">
              Вылупление: {egg.name}...
            </div>
            <div className="text-xs text-amber-100/80">
              Скорлупа трещит от медовой магии!
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              {gifted && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-400/20 border border-yellow-300 text-yellow-200 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" />
                  ОДАРЁННАЯ (GIFTED)!
                </span>
              )}
              <BeeAvatarIcon
                speciesId={sp.id}
                gifted={gifted}
                className="w-24 h-24"
              />
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {sp.rarityLabel} · {sp.colorLabel}
              </div>
              <h3 className="font-display font-extrabold text-2xl text-white">
                {sp.name}
              </h3>
            </div>

            <p className="text-xs text-amber-100/90 leading-relaxed">
              {sp.description}
            </p>

            <div className="p-3 rounded-2xl bg-[#24160C] border border-amber-400/35 text-xs text-left space-y-1">
              <div className="font-bold text-amber-300">
                Жетоны: {sp.abilityName}
              </div>
              <div className="text-amber-50/90">{sp.abilityDesc}</div>
              {gifted && (
                <div className="text-yellow-300 font-bold pt-1">
                  ★ Бонус Gifted: {sp.giftedBonusDesc}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#120A05] font-display font-extrabold text-sm cursor-pointer transition-colors"
            >
              Отлично!
            </button>
          </>
        )}
      </div>
    </div>
  );
};
