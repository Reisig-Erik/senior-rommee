import { memo } from 'react';
import { motion } from 'framer-motion';
import type { Card as CardType, Suit } from '@senior-rommee/shared';
import { getSuitColor, getCardDisplay } from '@senior-rommee/shared';

interface CardProps {
  card: CardType;
  isSelected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  faceDown?: boolean;
  animate?: boolean;
}

const suitSymbols: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const Card = memo(function Card({
  card,
  isSelected = false,
  onClick,
  disabled = false,
  faceDown = false,
  animate = true,
}: CardProps) {
  const isJoker = card.suit === 'joker';
  const color = getSuitColor(card.suit);

  if (faceDown) {
    return (
      <motion.div
        className="card-back overflow-hidden"
        initial={animate ? { scale: 0.8, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        <img
          src="/assets/cards/card-back-classic.png"
          alt="Kartenrückseite"
          className="w-full h-full object-cover"
        />
      </motion.div>
    );
  }

  return (
    <motion.button
      className={`card-front ${isSelected ? 'card-selected' : ''} ${
        !disabled ? 'card-hover' : 'opacity-70'
      }`}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      initial={animate ? { scale: 0.8, opacity: 0, y: -20 } : false}
      animate={{
        scale: 1,
        opacity: 1,
        y: isSelected ? -16 : 0,
      }}
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      transition={{ duration: 0.2 }}
      aria-label={`${getCardDisplay(card)}${isSelected ? ', ausgewählt' : ''}`}
      aria-pressed={isSelected}
    >
      {/* Obere linke Ecke */}
      <div
        className={`self-start ${
          color === 'red'
            ? 'text-card-red'
            : color === 'purple'
            ? 'text-purple-600'
            : 'text-card-black'
        }`}
      >
        {isJoker ? (
          <span className="text-senior-card">🃏</span>
        ) : (
          <>
            <div className="text-senior-card font-bold leading-none">
              {card.rank}
            </div>
            <div className="text-2xl leading-none">
              {suitSymbols[card.suit as Suit]}
            </div>
          </>
        )}
      </div>

      {/* Mitte */}
      <div
        className={`text-5xl ${
          color === 'red'
            ? 'text-card-red'
            : color === 'purple'
            ? 'text-purple-600'
            : 'text-card-black'
        }`}
      >
        {isJoker ? '🃏' : suitSymbols[card.suit as Suit]}
      </div>

      {/* Untere rechte Ecke (gedreht) */}
      <div
        className={`self-end rotate-180 ${
          color === 'red'
            ? 'text-card-red'
            : color === 'purple'
            ? 'text-purple-600'
            : 'text-card-black'
        }`}
      >
        {isJoker ? (
          <span className="text-senior-card">🃏</span>
        ) : (
          <>
            <div className="text-senior-card font-bold leading-none">
              {card.rank}
            </div>
            <div className="text-2xl leading-none">
              {suitSymbols[card.suit as Suit]}
            </div>
          </>
        )}
      </div>
    </motion.button>
  );
});
