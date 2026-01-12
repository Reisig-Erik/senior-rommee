import { motion } from 'framer-motion';
import type { Player } from '@senior-rommee/shared';

interface PlayerInfoProps {
  player: Player;
  cardCount: number;
  isCurrentTurn: boolean;
}

export function PlayerInfo({ player, cardCount, isCurrentTurn }: PlayerInfoProps) {
  return (
    <motion.div
      className={`bg-white/10 backdrop-blur rounded-xl p-4 min-w-[140px] ${
        isCurrentTurn ? 'ring-4 ring-yellow-400' : ''
      }`}
      animate={{
        scale: isCurrentTurn ? 1.05 : 1,
      }}
      transition={{ duration: 0.2 }}
    >
      {/* Avatar */}
      <div className="flex justify-center mb-2">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold ${
            player.type === 'ai'
              ? 'bg-purple-500 text-white'
              : 'bg-senior-accent text-white'
          } ${!player.isConnected && player.type === 'human' ? 'opacity-50' : ''}`}
        >
          {player.type === 'ai' ? '🤖' : player.name[0].toUpperCase()}
        </div>
      </div>

      {/* Name */}
      <div className="text-white text-center font-semibold truncate">
        {player.name}
        {player.type === 'ai' && (
          <span className="text-purple-300 text-xs block">KI</span>
        )}
      </div>

      {/* Kartenanzahl */}
      <div className="text-white/70 text-center text-sm mt-1">
        {cardCount} Karten
      </div>

      {/* Status */}
      {isCurrentTurn && (
        <div className="text-yellow-400 text-center text-xs mt-1 font-semibold animate-pulse">
          Am Zug
        </div>
      )}

      {/* Erstauslage Status */}
      {!player.hasInitialMeld && (
        <div className="text-orange-300 text-center text-xs mt-1">
          Noch keine Erstauslage
        </div>
      )}

      {/* Verbindungsstatus */}
      {!player.isConnected && player.type === 'human' && (
        <div className="text-red-400 text-center text-xs mt-1">
          Getrennt
        </div>
      )}
    </motion.div>
  );
}
