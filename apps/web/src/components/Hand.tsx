import { motion } from 'framer-motion';
import type { Card as CardType } from '@senior-rommee/shared';
import { Card } from './Card';

interface HandProps {
  cards: CardType[];
  selectedCards: Set<string>;
  onCardSelect: (cardId: string) => void;
  disabled?: boolean;
}

export function Hand({ cards, selectedCards, onCardSelect, disabled }: HandProps) {
  // Sortiere Karten nach Farbe und dann nach Rang
  const sortedCards = [...cards].sort((a, b) => {
    // Joker am Ende
    if (a.suit === 'joker') return 1;
    if (b.suit === 'joker') return -1;

    // Nach Farbe sortieren
    const suitOrder = ['hearts', 'diamonds', 'clubs', 'spades'];
    const suitDiff = suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
    if (suitDiff !== 0) return suitDiff;

    // Nach Rang sortieren
    const rankOrder = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    return rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank);
  });

  return (
    <div className="w-full overflow-x-auto pb-4">
      <motion.div
        className="flex justify-center gap-2 min-w-max px-4"
        initial="hidden"
        animate="visible"
        variants={{
          visible: {
            transition: {
              staggerChildren: 0.05,
            },
          },
        }}
      >
        {sortedCards.map((card, index) => (
          <motion.div
            key={card.id}
            variants={{
              hidden: { opacity: 0, y: 50 },
              visible: { opacity: 1, y: 0 },
            }}
            style={{
              // Leichtes Überlappen bei vielen Karten
              marginLeft: index > 0 && cards.length > 8 ? -40 : 0,
              zIndex: selectedCards.has(card.id) ? 100 : index,
            }}
          >
            <Card
              card={card}
              isSelected={selectedCards.has(card.id)}
              onClick={() => onCardSelect(card.id)}
              disabled={disabled}
              animate={false}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Hilfstext */}
      {cards.length > 0 && !disabled && (
        <p className="text-center text-white/70 text-sm mt-2">
          Klicke auf Karten um sie auszuwählen
        </p>
      )}

      {/* Kartenanzahl */}
      <div className="text-center text-white font-semibold mt-2">
        {cards.length} Karten auf der Hand
      </div>
    </div>
  );
}
