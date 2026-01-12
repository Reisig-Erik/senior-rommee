import { memo } from 'react';
import { motion } from 'framer-motion';
import type { Player } from '@senior-rommee/shared';

interface PlayerInfoProps {
  player: Player;
  cardCount: number;
  isCurrentTurn: boolean;
}

// AI Avatar images - generated with fal.ai Nano Banana Pro
// Friendly German seniors for our card game community
const aiAvatars = [
  '/assets/generated/avatar-hans.png',    // Freundlicher Opa
  '/assets/generated/avatar-helga.png',   // Herzliche Oma
  '/assets/generated/avatar-werner.png',  // Lustiger Rentner
  '/assets/generated/avatar-ingrid.png',  // Elegante Dame
  '/assets/generated/avatar-dieter.png',  // Handwerker
  '/assets/generated/avatar-erna.png',    // Süße Großmutter
];

function getAiAvatar(playerId: string): string {
  // Simple hash to get consistent avatar for each AI player
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = ((hash << 5) - hash) + playerId.charCodeAt(i);
    hash = hash & hash;
  }
  return aiAvatars[Math.abs(hash) % aiAvatars.length];
}

export const PlayerInfo = memo(function PlayerInfo({ player, cardCount, isCurrentTurn }: PlayerInfoProps) {
  return (
    <motion.div
      className={`bg-white/10 backdrop-blur rounded-lg sm:rounded-xl p-2 sm:p-3 md:p-4 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] ${
        isCurrentTurn ? 'ring-2 sm:ring-4 ring-yellow-400' : ''
      }`}
      animate={{
        scale: isCurrentTurn ? 1.05 : 1,
      }}
      transition={{ duration: 0.2 }}
    >
      {/* Avatar */}
      <div className="flex justify-center mb-1 sm:mb-2">
        {player.type === 'ai' ? (
          <img
            src={getAiAvatar(player.id)}
            alt={player.name}
            className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full object-cover border-2 border-white/30 ${
              !player.isConnected ? 'opacity-50' : ''
            }`}
          />
        ) : (
          <div
            className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-base sm:text-lg md:text-xl font-bold bg-senior-accent text-white ${
              !player.isConnected ? 'opacity-50' : ''
            }`}
          >
            {player.name[0].toUpperCase()}
          </div>
        )}
      </div>

      {/* Name */}
      <div className="text-white text-center font-semibold truncate text-xs sm:text-sm md:text-base">
        {player.name}
        {player.type === 'ai' && (
          <span className="text-purple-300 text-[10px] sm:text-xs block">KI</span>
        )}
      </div>

      {/* Kartenanzahl */}
      <div className="text-white/70 text-center text-[10px] sm:text-xs md:text-sm mt-1">
        {cardCount} Karten
      </div>

      {/* Status */}
      {isCurrentTurn && (
        <div className="text-yellow-400 text-center text-[10px] sm:text-xs mt-1 font-semibold animate-pulse">
          Am Zug
        </div>
      )}

      {/* Erstauslage Status */}
      {!player.hasInitialMeld && (
        <div className="text-white text-center text-[10px] sm:text-xs mt-1 font-medium drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] hidden sm:block">
          Noch keine Erstauslage
        </div>
      )}

      {/* Verbindungsstatus */}
      {!player.isConnected && player.type === 'human' && (
        <div className="text-red-400 text-center text-[10px] sm:text-xs mt-1">
          Getrennt
        </div>
      )}
    </motion.div>
  );
});
