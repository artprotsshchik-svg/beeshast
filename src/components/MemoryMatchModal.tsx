import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { MEMORY_MATCH_BY_ID } from '../game/catalog';
import type {
  MemoryMatchCard,
  MemoryMatchRewardDef,
  MemoryMatchTierId,
} from '../game/types';
import { Button, Card, Chip, Panel } from './ui';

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      role="dialog"
      aria-modal="true"
      aria-label={tier.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5 bg-[#120A05]/72 backdrop-blur-xs"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-xl"
      >
        <Panel
          radius="xl"
          className="w-full"
          style={{ borderColor: tier.accentColor }}
          header={
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-extrabold text-lg leading-tight text-[#FFF4D6]">
                {tier.name}
              </h2>
              <p className="text-xs font-medium text-[#CDB68A]">{tier.subtitle}</p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={finalizeAndClose}
              aria-label="Закрыть Memory Match"
              className="!p-1.5 !rounded-lg"
            >
              <X className="w-4.5 h-4.5" />
            </Button>
          </div>
        }
      >
        {/* Status bar */}
        <div className="px-5 py-2.5 bg-[#332012] border-b border-[#6E4B2E] flex flex-wrap items-center justify-between gap-2 text-[13px] font-display font-bold text-[#CDB68A]">
          <span className="font-num">
            Попыток осталось:{' '}
            <span
              className={
                triesLeft <= 2 ? 'text-[#FF5A5F] font-extrabold' : 'text-[#3DDC6B] font-extrabold'
              }
            >
              {triesLeft}/{tier.maxTries}
            </span>
          </span>
          <span className="font-num text-[#FFF4D6]">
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
                  aria-label={
                    isFlipped
                      ? `Карточка ${card.index + 1}: ${card.reward.label}${isMatched ? ' (совпала)' : ''}`
                      : `Закрытая карточка ${card.index + 1}`
                  }
                  disabled={locked || isMatched || flippedIndices.includes(card.index) || gameOver}
                  onClick={() => handleCardClick(card.index)}
                  className={`h-16 sm:h-20 rounded-2xl border-2 border-b-4 p-1.5 flex flex-col items-center justify-center text-center transition-[transform,background-color,border-color] duration-100 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#FFC83D] ${
                    isMatched
                      ? 'bg-[#1D3B26] border-[#3DDC6B] text-[#FFF4D6]'
                      : isFlipped
                        ? 'bg-[#3B2616] border-[#6E4B2E] text-[#FFF4D6]'
                        : 'bg-gradient-to-b from-[#FFD85E] to-[#FFC83D] border-[#8F5300] text-[#1E1108] hover:brightness-105 active:translate-y-[2px] active:border-b-2'
                  }`}
                >
                  {isFlipped ? (
                    <>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/30 mb-1 shrink-0"
                        style={{ backgroundColor: card.reward.color }}
                      />
                      <span className="text-xs sm:text-[13px] font-display font-bold text-[#FFF4D6] leading-tight line-clamp-2">
                        {card.reward.label}
                      </span>
                    </>
                  ) : (
                    <Sparkles className="w-5 h-5 text-[#1E1108]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Collected Rewards */}
          <Card tone="subtle" radius="lg" className="mt-4 p-3.5">
            <div className="text-[13px] font-display font-bold text-[#FFF4D6] flex items-center gap-1.5 mb-2">
              <Gift className="w-4 h-4 text-[#FFC83D]" />
              <span>Добытые призы ({matchedRewards.length})</span>
            </div>
            {matchedRewards.length === 0 ? (
              <div className="text-[13px] font-medium text-[#CDB68A]">
                Открывайте по 2 одинаковые карточки, чтобы забрать предметы и билеты.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {matchedRewards.map((r, idx) => (
                  <Chip
                    key={`${r.itemId}-${idx}`}
                    tone="neutral"
                    className="!py-0.5 !text-xs text-[#FFF4D6]"
                    style={{ borderColor: r.color }}
                  >
                    +{r.label}
                  </Chip>
                ))}
              </div>
            )}
          </Card>

          <div className="mt-3.5 flex justify-end gap-2">
            <Button
              variant={gameOver ? 'primary' : 'ghost'}
              size="md"
              onClick={finalizeAndClose}
            >
              <Check className="w-4 h-4" />
              <span>
                {gameOver
                  ? `Забрать призы (${matchedRewards.length})`
                  : 'Завершить и забрать'}
              </span>
            </Button>
          </div>
        </div>
        </Panel>
      </motion.div>
    </motion.div>
  );
};
