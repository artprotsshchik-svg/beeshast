import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { MEMORY_MATCH_BY_ID } from '../game/catalog';
import type {
  MemoryMatchCard,
  MemoryMatchRewardDef,
  MemoryMatchTierId,
} from '../game/types';

interface MemoryMatchModalProps {
  tierId: MemoryMatchTierId;
  cards: MemoryMatchCard[];
  onComplete: (matched: MemoryMatchRewardDef[]) => void;
  onClose: () => void;
}

export const MemoryMatchModal: React.FC<MemoryMatchModalProps> = ({
  tierId,
  cards,
  onComplete,
  onClose,
}) => {
  const tier = MEMORY_MATCH_BY_ID[tierId];
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [matchedRewards, setMatchedRewards] = useState<MemoryMatchRewardDef[]>([]);
  const [triesLeft, setTriesLeft] = useState<number>(tier.maxTries);
  const [locked, setLocked] = useState(false);
  const [settled, setSettled] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const allMatched = matchedIndices.length >= cards.length && cards.length > 0;
  const gameOver = allMatched || triesLeft <= 0;

  const colsClass = useMemo(() => {
    if (tierId === 'extreme') return 'grid-cols-5';
    return 'grid-cols-4';
  }, [tierId]);

  const handleCardClick = (index: number) => {
    if (locked || gameOver || settled) return;
    if (flippedIndices.includes(index) || matchedIndices.includes(index)) return;

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length < 2) {
      soundEngine.playMemoryFlip(false);
      return;
    }

    const [aIdx, bIdx] = nextFlipped;
    const cardA = cards[aIdx];
    const cardB = cards[bIdx];
    if (!cardA || !cardB) return;

    if (cardA.pairId === cardB.pairId) {
      soundEngine.playMemoryFlip(true);
      setMatchedIndices((prev) => [...prev, aIdx, bIdx]);
      setMatchedRewards((prev) => [...prev, cardA.reward]);
      setFlippedIndices([]);
      return;
    }

    soundEngine.playMemoryFlip(false);
    setLocked(true);
    setTriesLeft((prev) => Math.max(0, prev - 1));
    timeoutRef.current = window.setTimeout(() => {
      setFlippedIndices([]);
      setLocked(false);
      timeoutRef.current = null;
    }, 650);
  };

  const finalizeAndClose = () => {
    if (!settled) {
      setSettled(true);
      onComplete(matchedRewards);
    } else {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tier.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-black/65 backdrop-blur-xs"
    >
      <div
        className="w-full max-w-xl rounded-3xl border-[4px] bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] shadow-[0_12px_36px_rgba(20,10,4,0.55)] overflow-hidden"
        style={{ borderColor: tier.accentColor }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 flex items-center justify-between gap-2 text-white"
          style={{
            background: `linear-gradient(135deg, ${tier.accentColor}, #312E81)`,
          }}
        >
          <div>
            <h2 className="font-display font-extrabold text-lg leading-tight text-stroke-sm">
              {tier.name}
            </h2>
            <p className="text-xs font-bold text-white/90">{tier.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={finalizeAndClose}
            aria-label="Закрыть Memory Match"
            className="w-9 h-9 rounded-2xl bg-white/20 hover:bg-white/30 flex items-center justify-center border-2 border-white/50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status bar */}
        <div className="px-4 py-2.5 bg-[#FFF8E1] border-b-2 border-[#D97706]/30 flex flex-wrap items-center justify-between gap-2 text-xs font-display font-extrabold text-[#3B2313]">
          <span className="font-num">
            Попыток осталось:{' '}
            <span
              className={
                triesLeft <= 2 ? 'text-rose-600' : 'text-[#047857]'
              }
            >
              {triesLeft}/{tier.maxTries}
            </span>
          </span>
          <span className="font-num">
            Найдено пар: {matchedRewards.length}/{tier.pairsCount}
          </span>
        </div>

        {/* Card Grid */}
        <div className="p-4">
          <div className={`grid ${colsClass} gap-2.5`}>
            {cards.map((card) => {
              const isMatched = matchedIndices.includes(card.index);
              const isFlipped = flippedIndices.includes(card.index) || isMatched || gameOver;
              return (
                <button
                  key={card.index}
                  type="button"
                  disabled={locked || isMatched || flippedIndices.includes(card.index) || gameOver}
                  onClick={() => handleCardClick(card.index)}
                  className={`h-16 sm:h-20 rounded-2xl border-[2.5px] p-1.5 flex flex-col items-center justify-center text-center transition-all cursor-pointer select-none ${
                    isMatched
                      ? 'bg-gradient-to-b from-[#ECFDF5] to-[#D1FAE5] border-[#16A34A] shadow-[0_3px_0_rgba(22,163,74,0.3)]'
                      : isFlipped
                        ? 'bg-white border-[#D97706] shadow-[0_3px_0_rgba(180,83,9,0.25)]'
                        : 'bg-gradient-to-b from-[#FDE047] to-[#D97706] border-[#78350F] hover:brightness-105 shadow-[0_4px_0_rgba(120,53,15,0.45)] active:translate-y-0.5'
                  }`}
                >
                  {isFlipped ? (
                    <>
                      <span
                        className="w-4 h-4 rounded-full border border-[#2D1B0E] mb-1 shrink-0"
                        style={{ backgroundColor: card.reward.color }}
                      />
                      <span className="text-[10px] sm:text-[11px] font-display font-extrabold text-[#3B2313] leading-tight line-clamp-2">
                        {card.reward.label}
                      </span>
                    </>
                  ) : (
                    <Sparkles className="w-5 h-5 text-[#FEF9C3]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Collected Rewards */}
          <div className="mt-4 p-3 rounded-2xl bg-white border-2 border-[#D97706]/40">
            <div className="text-xs font-display font-extrabold text-[#3B2313] flex items-center gap-1.5 mb-1.5">
              <Gift className="w-4 h-4 text-[#D97706]" />
              <span>Добытые призы ({matchedRewards.length})</span>
            </div>
            {matchedRewards.length === 0 ? (
              <div className="text-[11px] font-semibold text-[#786552]">
                Открывайте по 2 одинаковые карточки, чтобы забрать предметы и билеты.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {matchedRewards.map((r, idx) => (
                  <span
                    key={`${r.itemId}-${idx}`}
                    className="px-2 py-1 rounded-xl border text-[11px] font-display font-extrabold text-[#3B2313] bg-[#FFFBEB]"
                    style={{ borderColor: r.color }}
                  >
                    +{r.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={finalizeAndClose}
              className={`px-4 py-2 rounded-2xl font-display font-extrabold text-sm border-2 inline-flex items-center gap-1.5 cursor-pointer ${
                gameOver
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white text-stroke-sm border-[#14532D]'
                  : 'bg-[#FFF8E1] hover:bg-amber-100 text-[#3B2313] border-[#92400E]'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>
                {gameOver
                  ? `Забрать призы (${matchedRewards.length})`
                  : 'Завершить и забрать'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
