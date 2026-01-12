import { memo } from 'react';
import { motion } from 'framer-motion';
import type { Card as CardType, Meld } from '@senior-rommee/shared';
import { Card } from './Card';

interface TableProps {
  deck: CardType[];
  discardPile: CardType[];
  melds: Meld[];
  canDraw: boolean;
  onDrawFromDeck: () => void;
  onDrawFromDiscard: () => void;
}

export const Table = memo(function Table({
  deck,
  discardPile,
  melds,
  canDraw,
  onDrawFromDeck,
  onDrawFromDiscard,
}: TableProps) {
  const topDiscard = discardPile[discardPile.length - 1];

  return (
    <div className="game-table w-full max-w-4xl p-3 sm:p-6 md:p-8">
      {/* Oberer Bereich: Stapel */}
      <div className="flex justify-center items-center gap-4 sm:gap-6 md:gap-8 mb-4 sm:mb-6 md:mb-8">
        {/* Nachziehstapel */}
        <div className="flex flex-col items-center">
          <motion.button
            onClick={onDrawFromDeck}
            disabled={!canDraw}
            className={`relative ${canDraw ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}
            whileHover={canDraw ? { scale: 1.05 } : {}}
            whileTap={canDraw ? { scale: 0.95 } : {}}
            aria-label="Karte vom Nachziehstapel ziehen"
          >
            {/* Gestapelte Karten-Effekt */}
            <div className="absolute -top-1 -left-1 card-back opacity-80" />
            <div className="absolute -top-0.5 -left-0.5 card-back opacity-90" />
            <div className="card-back">
              <div className="w-16 h-24 bg-white/10 rounded-lg border-2 border-white/20 flex items-center justify-center">
                <span className="text-white/50 text-sm">{deck.length}</span>
              </div>
            </div>
            {canDraw && (
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-senior-accent rounded-full flex items-center justify-center text-white text-sm font-bold animate-pulse">
                ↑
              </div>
            )}
          </motion.button>
          <span className="text-white mt-2 text-sm">
            Stapel ({deck.length})
          </span>
        </div>

        {/* Ablagestapel */}
        <div className="flex flex-col items-center">
          {topDiscard ? (
            <motion.button
              onClick={onDrawFromDiscard}
              disabled={!canDraw}
              className={canDraw ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}
              whileHover={canDraw ? { scale: 1.05 } : {}}
              whileTap={canDraw ? { scale: 0.95 } : {}}
              aria-label={`Karte vom Ablagestapel ziehen: ${topDiscard.rank} ${topDiscard.suit}`}
            >
              <Card card={topDiscard} animate={false} disabled={!canDraw} />
              {canDraw && (
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-senior-success rounded-full flex items-center justify-center text-white text-sm font-bold animate-pulse">
                  ↑
                </div>
              )}
            </motion.button>
          ) : (
            <div className="card-base border-2 border-dashed border-white/30 flex items-center justify-center">
              <span className="text-white/50">Leer</span>
            </div>
          )}
          <span className="text-white mt-2 text-sm">
            Ablage ({discardPile.length})
          </span>
        </div>
      </div>

      {/* Unterer Bereich: Ausgelegte Melds */}
      <div className="min-h-[120px] sm:min-h-[160px] md:min-h-[200px]">
        {melds.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 md:gap-6">
            {melds.map((meld) => (
              <MeldDisplay key={meld.id} meld={meld} />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-[120px] sm:h-[160px] md:h-[200px] text-white/50 text-sm sm:text-base">
            Noch keine Karten ausgelegt
          </div>
        )}
      </div>
    </div>
  );
});

interface MeldDisplayProps {
  meld: Meld;
}

const MeldDisplay = memo(function MeldDisplay({ meld }: MeldDisplayProps) {
  return (
    <motion.div
      className="bg-white/10 rounded-xl p-3"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex gap-1">
        {meld.cards.map((card, index) => (
          <motion.div
            key={card.id}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.05 }}
            style={{
              // Leichtes Überlappen
              marginLeft: index > 0 ? -30 : 0,
              zIndex: index,
            }}
          >
            <div className="transform scale-75 origin-top-left">
              <Card card={card} disabled animate={false} />
            </div>
          </motion.div>
        ))}
      </div>
      <div className="text-white/70 text-xs text-center mt-1">
        {meld.type === 'set' ? 'Satz' : 'Reihe'}
      </div>
    </motion.div>
  );
});
