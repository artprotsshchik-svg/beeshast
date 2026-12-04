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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-[#0B120C]/65 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl rounded-2xl sheet-shell overflow-hidden text-[#1E1813]">
        {/* Header */}
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-2 bg-[#26201B] border-b border-black/50 text-white bss-gloss"
          style={{ boxShadow: `inset 0 3px 0 ${tier.accentColor}` }}
        >
          <div>
            <h2 className="font-display font-extrabold text-lg leading-tight text-white hud-text-shadow">
              {tier.name}
            </h2>
            <p className="text-xs font-medium text-amber-100/80">{tier.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={finalizeAndClose}
            aria-label="Закрыть Memory Match"
            className="w-8 h-8 rounded-lg bg-gradient-to-b from-rose-500 to-red-600 hover:brightness-110 active:translate-y-0.5 flex items-center justify-center border border-red-900 text-white cursor-pointer transition-[filter,transform] duration-150 bss-gloss"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Status bar */}
        <div className="px-5 py-2.5 bg-[#F7EFE0] border-b border-[#BFA882] flex flex-wrap items-center justify-between gap-2 text-[13px] font-display font-bold text-[#4A3E31]">
          <span className="font-num">
            Попыток осталось:{' '}
            <span
              className={
                triesLeft <= 2 ? 'text-[#B91C1C] font-extrabold' : 'text-[#046C4E] font-extrabold'
              }
            >
              {triesLeft}/{tier.maxTries}
            </span>
          </span>
          <span className="font-num text-[#1A130C]">
            Найдено пар: {matchedRewards.length}/{tier.pairsCount}
          </span>
        </div>

        {/* Card Grid */}
        <div className="p-4 sm:p-5">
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
                  className={`h-16 sm:h-20 rounded-2xl border p-1.5 flex flex-col items-center justify-center text-center transition-[transform,background-color,border-color] duration-150 cursor-pointer select-none ${
                    isMatched
                      ? 'bg-[#ECFDF5] border-emerald-400 shadow-[0_2px_6px_rgba(16,185,129,0.16)]'
                      : isFlipped
                        ? 'bg-[#F5ECD8] border-[#CBB796] shadow-[0_2px_6px_rgba(30,24,19,0.06)]'
                        : 'bg-gradient-to-b from-[#FDE047] to-[#F59E0B] border-amber-500 hover:brightness-105 shadow-[0_2px_6px_rgba(245,158,11,0.28)] active:translate-y-0.5'
                  }`}
                >
                  {isFlipped ? (
                    <>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 mb-1 shrink-0"
                        style={{ backgroundColor: card.reward.color }}
                      />
                      <span className="text-xs sm:text-[13px] font-display font-bold text-[#1A130C] leading-tight line-clamp-2">
                        {card.reward.label}
                      </span>
                    </>
                  ) : (
                    <Sparkles className="w-5 h-5 text-white/95" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Collected Rewards */}
          <div className="mt-4 p-3.5 rounded-2xl sheet-card">
            <div className="text-[13px] font-display font-bold text-[#1A130C] flex items-center gap-1.5 mb-2">
              <Gift className="w-4 h-4 text-[#8A4200]" />
              <span>Добытые призы ({matchedRewards.length})</span>
            </div>
            {matchedRewards.length === 0 ? (
              <div className="text-[13px] font-medium text-[#4A3E31]">
                Открывайте по 2 одинаковые карточки, чтобы забрать предметы и билеты.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {matchedRewards.map((r, idx) => (
                  <span
                    key={`${r.itemId}-${idx}`}
                    className="px-2.5 py-0.5 rounded-lg border text-xs font-display font-bold text-[#1A130C] bg-[#FAF6ED]"
                    style={{ borderColor: r.color }}
                  >
                    +{r.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3.5 flex justify-end gap-2">
            <button
              type="button"
              onClick={finalizeAndClose}
              className={`px-4 py-2 rounded-xl font-display font-bold text-[13px] inline-flex items-center gap-1.5 cursor-pointer transition-[transform,filter,background-color] duration-150 ${
                gameOver
                  ? 'bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-105 border border-[#064E3B] text-white shadow-[0_2px_8px_rgba(4,108,78,0.28)] active:translate-y-0.5'
                  : 'bg-[#F7EFE0] hover:bg-[#EADCC4] text-[#1A130C] border border-[#BFA882]'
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
