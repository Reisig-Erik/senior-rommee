import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { GameState, ServerMessage } from '@senior-rommee/shared';
import { Hand } from '@/components/Hand';
import { Table } from '@/components/Table';
import { PlayerInfo } from '@/components/PlayerInfo';
import { VoiceChat } from '@/components/VoiceChat';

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

    // WebSocket-Verbindung zum Spiel
    const websocket = new WebSocket(
      `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/game/${gameId}`
    );

    websocket.onopen = () => {
      // Spiel beitreten
      websocket.send(
        JSON.stringify({
          type: 'JOIN',
          playerName,
        })
      );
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
            s
              ? {
                  ...s,
                  phase: 'ended',
                  winnerId: message.winnerId,
                  scores: message.scores,
                }
              : null
          );
          break;

        case 'ERROR':
          setError(message.message);
          setTimeout(() => setError(null), 3000);
          break;
      }
    };

    websocket.onerror = () => {
      setError('Verbindung zum Server verloren');
    };

    websocket.onclose = () => {
      setError('Verbindung geschlossen');
    };

    setWs(websocket);

    return () => {
      websocket.close();
    };
  }, [gameId, navigate, playerName]);

  const sendAction = (action: unknown) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'ACTION', action }));
    }
  };

  const handleCardSelect = (cardId: string) => {
    setSelectedCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  };

  const handleDrawFromDeck = () => {
    sendAction({ type: 'DRAW_FROM_DECK' });
  };

  const handleDrawFromDiscard = () => {
    sendAction({ type: 'DRAW_FROM_DISCARD' });
  };

  const handleMeld = () => {
    if (selectedCards.size < 3) {
      setError('Wähle mindestens 3 Karten aus');
      setTimeout(() => setError(null), 3000);
      return;
    }

    const hand = gameState?.hands[playerId!] || [];
    const cards = hand.filter((c) => selectedCards.has(c.id));

    sendAction({ type: 'MELD', cards });
  };

  const handleDiscard = () => {
    if (selectedCards.size !== 1) {
      setError('Wähle genau eine Karte zum Ablegen');
      setTimeout(() => setError(null), 3000);
      return;
    }

    const cardId = Array.from(selectedCards)[0];
    sendAction({ type: 'DISCARD', cardId });
  };

  const handleLeave = () => {
    ws?.close();
    navigate('/');
  };

  if (!gameState || !playerId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-senior-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-senior-lg">Lade Spiel...</p>
        </div>
      </div>
    );
  }

  const myHand = gameState.hands[playerId] || [];
  const isMyTurn = gameState.players[gameState.currentPlayerIndex]?.id === playerId;
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const me = gameState.players.find((p) => p.id === playerId);

  return (
    <div className="min-h-screen bg-table-felt flex flex-col">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur p-4 flex justify-between items-center">
        <div className="text-white">
          <span className="font-bold">{playerName}</span>
          {me && !me.hasInitialMeld && (
            <span className="ml-2 text-yellow-300 text-sm">
              (Erstauslage nötig: 40 Punkte)
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <VoiceChat gameId={gameId!} playerId={playerId} />
          <button onClick={handleLeave} className="btn-secondary py-2 px-4 text-sm">
            Verlassen
          </button>
        </div>
      </header>

      {/* Fehler-Anzeige */}
      {error && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50">
          <div className="info-error">
            {error}
          </div>
        </div>
      )}

      {/* Spielbereich */}
      <main className="flex-1 flex flex-col p-4">
        {/* Andere Spieler */}
        <div className="flex justify-center gap-4 mb-4">
          {gameState.players
            .filter((p) => p.id !== playerId)
            .map((player) => (
              <PlayerInfo
                key={player.id}
                player={player}
                cardCount={(gameState.hands[player.id] || []).length}
                isCurrentTurn={gameState.players[gameState.currentPlayerIndex]?.id === player.id}
              />
            ))}
        </div>

        {/* Spieltisch */}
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

        {/* Zug-Info */}
        <div className="text-center mb-4">
          {isMyTurn ? (
            <div className="text-white text-senior-lg font-bold">
              {gameState.turnPhase === 'draw'
                ? 'Ziehe eine Karte vom Stapel oder Ablagestapel'
                : 'Lege ab, lege an oder wirf eine Karte ab'}
            </div>
          ) : (
            <div className="text-white/70 text-senior-base">
              {currentPlayer?.name} ist am Zug
            </div>
          )}
        </div>

        {/* Meine Hand */}
        <div className="bg-white/10 backdrop-blur rounded-t-3xl p-6">
          <Hand
            cards={myHand}
            selectedCards={selectedCards}
            onCardSelect={handleCardSelect}
            disabled={!isMyTurn || gameState.turnPhase === 'draw'}
          />

          {/* Aktions-Buttons */}
          {isMyTurn && gameState.turnPhase !== 'draw' && (
            <div className="flex justify-center gap-4 mt-4">
              <button
                onClick={handleMeld}
                disabled={selectedCards.size < 3}
                className="btn-success disabled:opacity-50"
              >
                Auslegen ({selectedCards.size} Karten)
              </button>
              <button
                onClick={handleDiscard}
                disabled={selectedCards.size !== 1}
                className="btn-danger disabled:opacity-50"
              >
                Ablegen
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Spielende Modal */}
      {gameState.phase === 'ended' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center">
            <h2 className="text-senior-2xl font-bold mb-4">
              {gameState.winnerId === playerId ? (
                <span className="text-senior-success animate-celebrate inline-block">
                  Du hast gewonnen! 🎉
                </span>
              ) : (
                <span className="text-senior-text">
                  {gameState.players.find((p) => p.id === gameState.winnerId)?.name} hat gewonnen
                </span>
              )}
            </h2>

            {gameState.scores && (
              <div className="mb-6">
                <h3 className="text-senior-lg font-semibold mb-2">Punkte:</h3>
                <div className="space-y-2">
                  {Object.entries(gameState.scores).map(([pid, score]) => {
                    const player = gameState.players.find((p) => p.id === pid);
                    return (
                      <div
                        key={pid}
                        className={`flex justify-between p-2 rounded ${
                          pid === gameState.winnerId ? 'bg-green-100' : 'bg-gray-100'
                        }`}
                      >
                        <span>{player?.name}</span>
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
          </div>
        </div>
      )}
    </div>
  );
}
