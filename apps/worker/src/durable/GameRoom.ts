import { DurableObject } from 'cloudflare:workers';
import type {
  GameState,
  Player,
  Card,
  ClientMessage,
  ServerMessage,
  GameAction,
} from '@senior-rommee/shared';
import {
  createDeck,
  shuffleDeck,
  validateAction,
  applyAction,
  CARDS_PER_PLAYER,
  calculateHandValue,
} from '@senior-rommee/shared';
import { RommeeAI } from '../ai/rommeeAI';
import type { Env } from '../index';

interface Session {
  webSocket: WebSocket;
  playerId: string;
  playerName: string;
}

export class GameRoom extends DurableObject<Env> {
  private sessions: Map<WebSocket, Session> = new Map();
  private state: GameState | null = null;
  private aiTimeout: number | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get('Upgrade');

    if (upgradeHeader !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // WebSocket akzeptieren
    this.ctx.acceptWebSocket(server);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    try {
      const data: ClientMessage = JSON.parse(message as string);

      switch (data.type) {
        case 'JOIN':
          await this.handleJoin(ws, data.playerName, data.playerId);
          break;

        case 'ACTION':
          await this.handleAction(ws, data.action);
          break;

        case 'CHAT':
          this.handleChat(ws, data.message);
          break;

        case 'PING':
          ws.send(JSON.stringify({ type: 'PONG' }));
          break;
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
      this.sendToSocket(ws, { type: 'ERROR', message: 'Ungültige Nachricht' });
    }
  }

  async webSocketClose(ws: WebSocket) {
    const session = this.sessions.get(ws);
    if (session) {
      // Markiere Spieler als getrennt
      if (this.state) {
        this.state.players = this.state.players.map((p) =>
          p.id === session.playerId ? { ...p, isConnected: false } : p
        );

        this.broadcast({
          type: 'PLAYER_LEFT',
          playerId: session.playerId,
        });
      }

      this.sessions.delete(ws);
    }
  }

  async webSocketError(ws: WebSocket) {
    this.webSocketClose(ws);
  }

  private async handleJoin(ws: WebSocket, playerName: string, existingPlayerId?: string) {
    // Prüfe ob Spiel bereits läuft und Spieler wieder verbindet
    if (existingPlayerId && this.state) {
      const existingPlayer = this.state.players.find((p) => p.id === existingPlayerId);
      if (existingPlayer) {
        // Reconnect
        existingPlayer.isConnected = true;

        this.sessions.set(ws, {
          webSocket: ws,
          playerId: existingPlayerId,
          playerName: existingPlayer.name,
        });

        this.sendToSocket(ws, {
          type: 'GAME_STATE',
          state: this.getStateForPlayer(existingPlayerId),
          yourPlayerId: existingPlayerId,
        });

        return;
      }
    }

    // Neuer Spieler
    const playerId = crypto.randomUUID();

    const player: Player = {
      id: playerId,
      name: playerName,
      type: 'human',
      isConnected: true,
      hasInitialMeld: false,
    };

    this.sessions.set(ws, {
      webSocket: ws,
      playerId,
      playerName,
    });

    // Initialisiere Spielstatus wenn nötig
    if (!this.state) {
      this.state = {
        id: crypto.randomUUID(),
        phase: 'waiting',
        players: [],
        currentPlayerIndex: 0,
        turnPhase: 'draw',
        deck: [],
        discardPile: [],
        hands: {},
        melds: [],
        createdAt: Date.now(),
        lastActionAt: Date.now(),
      };
    }

    // Füge Spieler hinzu
    this.state.players.push(player);

    // Benachrichtige alle
    this.broadcast({
      type: 'PLAYER_JOINED',
      player,
    });

    // Sende aktuellen Status an neuen Spieler
    this.sendToSocket(ws, {
      type: 'GAME_STATE',
      state: this.getStateForPlayer(playerId),
      yourPlayerId: playerId,
    });

    // Speichere Status
    await this.ctx.storage.put('state', this.state);
  }

  async startGame(desiredPlayers: number) {
    if (!this.state || this.state.phase !== 'waiting') return;

    // Fülle mit KI-Spielern auf
    while (this.state.players.length < desiredPlayers) {
      const aiPlayer: Player = {
        id: `ai-${crypto.randomUUID()}`,
        name: this.getAIName(this.state.players.length),
        type: 'ai',
        isConnected: true,
        hasInitialMeld: false,
      };
      this.state.players.push(aiPlayer);
    }

    // Erstelle und mische Deck
    this.state.deck = shuffleDeck(createDeck());

    // Teile Karten aus
    for (const player of this.state.players) {
      this.state.hands[player.id] = [];
      for (let i = 0; i < CARDS_PER_PLAYER; i++) {
        const card = this.state.deck.pop()!;
        this.state.hands[player.id].push(card);
      }
    }

    // Erste Karte auf Ablagestapel
    this.state.discardPile.push(this.state.deck.pop()!);

    // Spiel starten
    this.state.phase = 'playing';
    this.state.currentPlayerIndex = 0;
    this.state.turnPhase = 'draw';

    // Benachrichtige alle Spieler
    for (const [, session] of this.sessions) {
      this.sendToSocket(session.webSocket, {
        type: 'GAME_STARTED',
        state: this.getStateForPlayer(session.playerId),
      });
    }

    // Speichere Status
    await this.ctx.storage.put('state', this.state);

    // Starte KI wenn am Zug
    this.checkAITurn();
  }

  private async handleAction(ws: WebSocket, action: GameAction) {
    const session = this.sessions.get(ws);
    if (!session || !this.state || this.state.phase !== 'playing') {
      this.sendToSocket(ws, {
        type: 'ACTION_RESULT',
        success: false,
        error: 'Spiel nicht aktiv',
        state: this.state ? this.getStateForPlayer(session?.playerId || '') : {} as GameState,
      });
      return;
    }

    // Validiere Aktion
    const validation = validateAction(this.state, session.playerId, action);

    if (!validation.valid) {
      this.sendToSocket(ws, {
        type: 'ACTION_RESULT',
        success: false,
        error: validation.error,
        state: this.getStateForPlayer(session.playerId),
      });
      return;
    }

    // Wende Aktion an
    this.state = applyAction(this.state, session.playerId, action);

    // Speichere Status
    await this.ctx.storage.put('state', this.state);

    // Prüfe Spielende
    if (this.state.phase === 'ended') {
      this.handleGameEnd();
      return;
    }

    // Sende Ergebnis an alle
    for (const [, s] of this.sessions) {
      this.sendToSocket(s.webSocket, {
        type: 'ACTION_RESULT',
        success: true,
        state: this.getStateForPlayer(s.playerId),
      });
    }

    // Prüfe KI-Zug
    this.checkAITurn();
  }

  private handleChat(ws: WebSocket, message: string) {
    const session = this.sessions.get(ws);
    if (!session) return;

    this.broadcast({
      type: 'CHAT',
      playerId: session.playerId,
      playerName: session.playerName,
      message: message.slice(0, 500), // Längenbegrenzung
    });
  }

  private handleGameEnd() {
    if (!this.state || !this.state.winnerId) return;

    // Berechne Punktestände (verbleibende Handkarten)
    const scores: Record<string, number> = {};

    for (const player of this.state.players) {
      const hand = this.state.hands[player.id] || [];
      scores[player.id] = calculateHandValue(hand);
    }

    // Gewinner hat 0 Punkte
    scores[this.state.winnerId] = 0;

    this.state.scores = scores;

    // Benachrichtige alle
    this.broadcast({
      type: 'GAME_ENDED',
      winnerId: this.state.winnerId,
      scores,
    });
  }

  private checkAITurn() {
    if (!this.state || this.state.phase !== 'playing') return;

    const currentPlayer = this.state.players[this.state.currentPlayerIndex];

    if (currentPlayer.type === 'ai') {
      // Verzögere KI-Zug für natürlicheren Spielfluss
      if (this.aiTimeout) {
        clearTimeout(this.aiTimeout);
      }

      this.aiTimeout = setTimeout(() => {
        this.executeAITurn();
      }, 1500 + Math.random() * 1000) as unknown as number;
    }
  }

  private async executeAITurn() {
    if (!this.state || this.state.phase !== 'playing') return;

    const currentPlayer = this.state.players[this.state.currentPlayerIndex];
    if (currentPlayer.type !== 'ai') return;

    const ai = new RommeeAI();
    const hand = this.state.hands[currentPlayer.id] || [];

    // KI macht Zug
    const action = ai.getAction(this.state, currentPlayer.id, hand);

    if (action) {
      // Validiere und wende an
      const validation = validateAction(this.state, currentPlayer.id, action);

      if (validation.valid) {
        this.state = applyAction(this.state, currentPlayer.id, action);

        // Speichere Status
        await this.ctx.storage.put('state', this.state);

        // Prüfe Spielende
        if (this.state.phase === 'ended') {
          this.handleGameEnd();
          return;
        }

        // Sende Update an alle
        for (const [, s] of this.sessions) {
          this.sendToSocket(s.webSocket, {
            type: 'ACTION_RESULT',
            success: true,
            state: this.getStateForPlayer(s.playerId),
          });
        }

        // Prüfe nächsten KI-Zug
        this.checkAITurn();
      }
    }
  }

  private getStateForPlayer(playerId: string): GameState {
    if (!this.state) {
      throw new Error('Game state not initialized');
    }

    // Verstecke Handkarten anderer Spieler
    const sanitizedHands: Record<string, Card[]> = {};

    for (const [pid, hand] of Object.entries(this.state.hands)) {
      if (pid === playerId) {
        sanitizedHands[pid] = hand;
      } else {
        // Nur Anzahl sichtbar, nicht die Karten selbst
        sanitizedHands[pid] = hand.map((c) => ({
          ...c,
          // Verstecke Werte
          suit: 'joker',
          rank: 'joker',
        } as Card));
      }
    }

    return {
      ...this.state,
      hands: sanitizedHands,
      // Verstecke Deck
      deck: this.state.deck.map(() => ({
        id: 'hidden',
        suit: 'joker',
        rank: 'joker',
        deckIndex: 0,
      } as Card)),
    };
  }

  private broadcast(message: ServerMessage) {
    for (const [ws] of this.sessions) {
      this.sendToSocket(ws, message);
    }
  }

  private sendToSocket(ws: WebSocket, message: ServerMessage) {
    try {
      ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('Send error:', error);
    }
  }

  private getAIName(index: number): string {
    const names = [
      'Gerhard',
      'Hildegard',
      'Werner',
      'Irmgard',
      'Herbert',
      'Elfriede',
    ];
    return names[index % names.length];
  }
}
