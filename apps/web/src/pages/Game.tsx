import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import type { GameState, ServerMessage } from '@senior-rommee/shared';
import { Hand } from '@/components/Hand';
import { Table } from '@/components/Table';
import { PlayerInfo } from '@/components/PlayerInfo';
import { VoiceChat } from '@/components/VoiceChat';
import { getWsUrl } from '@/lib/config';

export function Game() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);

  const playerName = localStorage.getItem('playerName') || 'Gast';

  useEffect(() => {
    if (!gameId) {
      navigate('/');
      return;
    }

    const websocket = new WebSocket(getWsUrl(`/ws/game/${gameId}`));

    websocket.onopen = () => {
      websocket.send(JSON.stringify({ type: 'JOIN', playerName }));
    };

    websocket.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(event.data);

      switch (message.type) {
        case 'GAME_STATE':
          setGameState(message.state);
          setPlayerId(message.yourPlayerId);
          break;
        case 'ACTION_RESULT':
          if (message.success) {
            setGameState(message.state);
            setSelectedCards(new Set());
          } else {
            setError(message.error || 'Ungültige Aktion');
            setTimeout(() => setError(null), 3000);
          }
          break;
        case 'GAME_STARTED':
          setGameState(message.state);
          break;
        case 'GAME_ENDED':
          setGameState((s) =>
            s ? { ...s, phase: 'ended', winnerId: message.winnerId, scores: message.scores } : null
          );
          break;
        case 'ERROR':
          setError(message.message);
          setTimeout(() => setError(null), 3000);
          break;
      }
    };

    websocket.onerror = () => setError('Verbindung zum Server verloren');
    websocket.onclose = () => setError('Verbindung geschlossen');

    setWs(websocket);
    return () => websocket.close();
  }, [gameId, navigate, playerName]);

  const sendAction = useCallback((action: unknown) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'ACTION', action }));
    }
  }, [ws]);

  const handleCardSelect = useCallback((cardId: string) => {
    setSelectedCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  }, []);

  const handleDrawFromDeck = useCallback(() => sendAction({ type: 'DRAW_FROM_DECK' }), [sendAction]);
  const handleDrawFromDiscard = useCallback(() => sendAction({ type: 'DRAW_FROM_DISCARD' }), [sendAction]);

  const handleMeld = useCallback(() => {
    if (selectedCards.size < 3) {
      setError('Wähle mindestens 3 Karten aus');
      setTimeout(() => setError(null), 3000);
      return;
    }
    const hand = gameState?.hands[playerId!] || [];
    const cards = hand.filter((c) => selectedCards.has(c.id));
    sendAction({ type: 'MELD', cards });
  }, [selectedCards, gameState, playerId, sendAction]);

  const handleDiscard = useCallback(() => {
    if (selectedCards.size !== 1) {
      setError('Wähle genau eine Karte zum Ablegen');
      setTimeout(() => setError(null), 3000);
      return;
    }
    sendAction({ type: 'DISCARD', cardId: Array.from(selectedCards)[0] });
  }, [selectedCards, sendAction]);

  const handleLeave = useCallback(() => {
    ws?.close();
    navigate('/');
  }, [ws, navigate]);

  // Loading State
  if (!gameState || !playerId) {
    return (
      <div className="min-h-screen bg-felt flex items-center justify-center">
        <motion.div
          className="text-center"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="relative w-20 h-20 mx-auto mb-6">
            {/* Animated card stack */}
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'repeating-linear-gradient(45deg, #1e3a5f 0px, #1e3a5f 2px, #1a4a6f 2px, #1a4a6f 4px)',
                  border: '3px solid #f5efe3',
                }}
                animate={{ rotate: [i * 8 - 8, i * 8, i * 8 - 8], y: [0, -5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
              />
            ))}
          </div>
          <p className="text-xl text-white font-medium text-shadow">Lade Spiel...</p>
        </motion.div>
      </div>
    );
  }

  const myHand = useMemo(() => gameState.hands[playerId] || [], [gameState.hands, playerId]);
  const isMyTurn = useMemo(() => gameState.players[gameState.currentPlayerIndex]?.id === playerId, [gameState.players, gameState.currentPlayerIndex, playerId]);
  const currentPlayer = useMemo(() => gameState.players[gameState.currentPlayerIndex], [gameState.players, gameState.currentPlayerIndex]);
  const me = useMemo(() => gameState.players.find((p) => p.id === playerId), [gameState.players, playerId]);
  const otherPlayers = useMemo(() => gameState.players.filter((p) => p.id !== playerId), [gameState.players, playerId]);

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Green Felt Background */}
      <div className="absolute inset-0 bg-felt" />

      {/* Ambient top light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-gradient-radial from-[rgba(255,255,255,0.08)] to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Wood Frame Border */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-wood" />
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-wood" />
      <div className="absolute top-0 bottom-0 left-0 w-2 bg-wood" />
      <div className="absolute top-0 bottom-0 right-0 w-2 bg-wood" />

      {/* Header */}
      <header className="relative z-10 glass-dark p-2 sm:p-3 flex justify-between items-center mx-2 mt-2 rounded-xl">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-lg font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #2d7a46, #1a5c2e)', border: '2px solid #0d3d1a' }}
          >
            {playerName[0].toUpperCase()}
          </div>
          <div>
            <p className="text-white font-semibold text-sm sm:text-base">{playerName}</p>
            {me && !me.hasInitialMeld && (
              <p className="text-yellow-300 text-xs">Erstauslage: 40 Pkt</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <VoiceChat gameId={gameId!} playerId={playerId} />
          <button
            onClick={handleLeave}
            className="px-3 py-2 sm:px-4 text-sm font-medium rounded-lg transition-all"
            style={{
              background: 'linear-gradient(180deg, #fdfbf7, #f5efe3)',
              border: '2px solid #d4c9b8',
              color: '#3d2314',
            }}
          >
            Verlassen
          </button>
        </div>
      </header>

      {/* Error Display */}
      <AnimatePresence>
        {error && (
          <motion.div
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="info-error px-6 py-3 rounded-xl shadow-lg">
              {error}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Area */}
      <main className="relative z-10 flex-1 flex flex-col p-2 sm:p-4">
        {/* Other Players */}
        <div className="flex justify-center gap-2 sm:gap-4 mb-2 sm:mb-4 flex-wrap">
          {otherPlayers.map((player) => (
            <PlayerInfo
              key={player.id}
              player={player}
              cardCount={(gameState.hands[player.id] || []).length}
              isCurrentTurn={gameState.players[gameState.currentPlayerIndex]?.id === player.id}
            />
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 flex items-center justify-center">
          <Table
            deck={gameState.deck}
            discardPile={gameState.discardPile}
            melds={gameState.melds}
            canDraw={isMyTurn && gameState.turnPhase === 'draw'}
            onDrawFromDeck={handleDrawFromDeck}
            onDrawFromDiscard={handleDrawFromDiscard}
          />
        </div>

        {/* Turn Info */}
        <motion.div
          className="text-center mb-2 sm:mb-4"
          key={isMyTurn ? 'your-turn' : 'other-turn'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {isMyTurn ? (
            <div
              className="inline-block px-6 py-2 rounded-full text-white font-bold text-base sm:text-lg"
              style={{
                background: 'linear-gradient(90deg, #d4a54a, #b8860b)',
                boxShadow: '0 0 20px rgba(212, 165, 74, 0.4)',
              }}
            >
              {gameState.turnPhase === 'draw'
                ? '🃏 Ziehe eine Karte!'
                : '✨ Lege aus oder wirf ab'}
            </div>
          ) : (
            <div className="text-white/80 text-sm sm:text-base font-medium text-shadow">
              {currentPlayer?.name} ist am Zug...
            </div>
          )}
        </motion.div>

        {/* My Hand */}
        <div
          className="rounded-t-2xl sm:rounded-t-3xl p-3 sm:p-5"
          style={{
            background: 'linear-gradient(180deg, rgba(93, 58, 26, 0.9), rgba(61, 35, 20, 0.95))',
            border: '2px solid #8b5a2b',
            borderBottom: 'none',
          }}
        >
          <Hand
            cards={myHand}
            selectedCards={selectedCards}
            onCardSelect={handleCardSelect}
            disabled={!isMyTurn || gameState.turnPhase === 'draw'}
          />

          {/* Action Buttons */}
          {isMyTurn && gameState.turnPhase !== 'draw' && (
            <div className="flex justify-center gap-3 sm:gap-4 mt-4">
              <motion.button
                onClick={handleMeld}
                disabled={selectedCards.size < 3}
                className="px-5 py-3 text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: selectedCards.size >= 3
                    ? 'linear-gradient(180deg, #2d7a46, #1a5c2e)'
                    : 'linear-gradient(180deg, #666, #444)',
                  border: '2px solid ' + (selectedCards.size >= 3 ? '#0d3d1a' : '#333'),
                }}
                whileHover={selectedCards.size >= 3 ? { scale: 1.05 } : {}}
                whileTap={selectedCards.size >= 3 ? { scale: 0.95 } : {}}
              >
                Auslegen ({selectedCards.size})
              </motion.button>
              <motion.button
                onClick={handleDiscard}
                disabled={selectedCards.size !== 1}
                className="px-5 py-3 text-white font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: selectedCards.size === 1
                    ? 'linear-gradient(180deg, #c53030, #9b2226)'
                    : 'linear-gradient(180deg, #666, #444)',
                  border: '2px solid ' + (selectedCards.size === 1 ? '#7f1d1d' : '#333'),
                }}
                whileHover={selectedCards.size === 1 ? { scale: 1.05 } : {}}
                whileTap={selectedCards.size === 1 ? { scale: 0.95 } : {}}
              >
                Ablegen
              </motion.button>
            </div>
          )}
        </div>
      </main>

      {/* Game End Modal */}
      <AnimatePresence>
        {gameState.phase === 'ended' && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="rounded-2xl p-6 sm:p-8 max-w-md w-full text-center"
              style={{
                background: 'linear-gradient(145deg, #fdfbf7, #f5efe3)',
                border: '3px solid #d4a54a',
                boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
              }}
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
            >
              {gameState.winnerId === playerId ? (
                <>
                  <motion.div
                    className="text-6xl mb-4"
                    animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
                  >
                    🏆
                  </motion.div>
                  <h2 className="font-display text-3xl font-bold text-[#1a5c2e] mb-2">
                    Du hast gewonnen!
                  </h2>
                  <p className="text-[#5d3a1a] mb-6">Herzlichen Glückwunsch!</p>
                </>
              ) : (
                <>
                  <div className="text-5xl mb-4">🎴</div>
                  <h2 className="font-display text-2xl font-bold text-[#3d2314] mb-2">
                    {gameState.players.find((p) => p.id === gameState.winnerId)?.name} gewinnt!
                  </h2>
                  <p className="text-[#5d3a1a] mb-6">Nächstes Mal hast du mehr Glück!</p>
                </>
              )}

              {gameState.scores && (
                <div className="mb-6">
                  <h3 className="font-semibold text-[#3d2314] mb-3">Ergebnis:</h3>
                  <div className="space-y-2">
                    {Object.entries(gameState.scores).map(([pid, score]) => {
                      const player = gameState.players.find((p) => p.id === pid);
                      const isWinner = pid === gameState.winnerId;
                      return (
                        <div
                          key={pid}
                          className="flex justify-between items-center p-3 rounded-lg"
                          style={{
                            background: isWinner
                              ? 'linear-gradient(90deg, rgba(45, 122, 70, 0.2), rgba(26, 92, 46, 0.1))'
                              : '#f5efe3',
                            border: isWinner ? '2px solid #2d7a46' : '1px solid #d4c9b8',
                          }}
                        >
                          <span className={isWinner ? 'font-bold text-[#1a5c2e]' : 'text-[#5d3a1a]'}>
                            {isWinner && '👑 '}{player?.name}
                          </span>
                          <span className="font-bold">{score} Punkte</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3">
                <button onClick={() => navigate('/lobby')} className="btn-primary">
                  Neues Spiel
                </button>
                <button onClick={() => navigate('/')} className="btn-secondary">
                  Zur Startseite
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
