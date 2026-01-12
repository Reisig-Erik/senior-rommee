import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../index';

interface QueueEntry {
  webSocket: WebSocket;
  playerId: string;
  playerName: string;
  desiredPlayers: 2 | 3 | 4;
  timestamp: number;
}

interface QueueMessage {
  type: 'JOIN_QUEUE';
  playerName: string;
  desiredPlayers: 2 | 3 | 4;
}

export class MatchQueue extends DurableObject<Env> {
  private queue: Map<WebSocket, QueueEntry> = new Map();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Starte Matching-Check alle 2 Sekunden
    setInterval(() => {
      this.checkForMatches();
    }, 2000);
  }

  async fetch(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get('Upgrade');

    if (upgradeHeader !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    try {
      const data: QueueMessage = JSON.parse(message as string);

      if (data.type === 'JOIN_QUEUE') {
        const playerId = crypto.randomUUID();

        this.queue.set(ws, {
          webSocket: ws,
          playerId,
          playerName: data.playerName,
          desiredPlayers: data.desiredPlayers,
          timestamp: Date.now(),
        });

        // Sende Bestätigung
        ws.send(
          JSON.stringify({
            type: 'QUEUE_JOINED',
            playerId,
            position: this.queue.size,
          })
        );

        // Sofort nach Matches suchen
        this.checkForMatches();
      }
    } catch (error) {
      console.error('MatchQueue message error:', error);
    }
  }

  async webSocketClose(ws: WebSocket) {
    this.queue.delete(ws);
  }

  async webSocketError(ws: WebSocket) {
    this.queue.delete(ws);
  }

  private async checkForMatches() {
    // Gruppiere nach gewünschter Spielerzahl
    const groups: Map<number, QueueEntry[]> = new Map();

    for (const [, entry] of this.queue) {
      const key = entry.desiredPlayers;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(entry);
    }

    // Prüfe jede Gruppe
    for (const [desiredPlayers, entries] of groups) {
      // Sortiere nach Wartezeit (älteste zuerst)
      entries.sort((a, b) => a.timestamp - b.timestamp);

      // Wenn genug Spieler vorhanden
      while (entries.length >= desiredPlayers) {
        const matchedPlayers = entries.splice(0, desiredPlayers);
        await this.createMatch(matchedPlayers);
      }

      // Auto-Fill mit KI nach 30 Sekunden Wartezeit
      for (const entry of entries) {
        const waitTime = Date.now() - entry.timestamp;
        if (waitTime > 30000 && entries.length >= 1) {
          // Erstelle Spiel mit verfügbaren Spielern + KI
          const availablePlayers = entries.splice(0, Math.min(entries.length, desiredPlayers));
          await this.createMatch(availablePlayers, desiredPlayers);
        }
      }
    }

    // Aktualisiere Queue-Status für alle
    this.broadcastQueueUpdate();
  }

  private async createMatch(players: QueueEntry[], totalPlayers?: number) {
    const gameId = crypto.randomUUID();
    const playersNeeded = totalPlayers || players.length;

    // Benachrichtige alle gematchten Spieler
    for (const player of players) {
      player.webSocket.send(
        JSON.stringify({
          type: 'MATCH_FOUND',
          gameId,
          players: players.map((p) => ({
            id: p.playerId,
            name: p.playerName,
            type: 'human',
          })),
        })
      );

      // Entferne aus Queue
      this.queue.delete(player.webSocket);
    }

    // Starte das Spiel im GameRoom
    const gameRoomId = this.env.GAME_ROOM.idFromName(gameId);
    const gameRoom = this.env.GAME_ROOM.get(gameRoomId);

    // Triggere Spielstart (mit KI-Auffüllung)
    await gameRoom.fetch(
      new Request(`https://internal/start?players=${playersNeeded}`, {
        method: 'POST',
      })
    );
  }

  private broadcastQueueUpdate() {
    // Gruppiere nach Spielerzahl für Update
    const counts: Record<number, number> = {};

    for (const [, entry] of this.queue) {
      counts[entry.desiredPlayers] = (counts[entry.desiredPlayers] || 0) + 1;
    }

    for (const [ws, entry] of this.queue) {
      ws.send(
        JSON.stringify({
          type: 'QUEUE_UPDATE',
          playersFound: counts[entry.desiredPlayers] || 0,
          desiredPlayers: entry.desiredPlayers,
        })
      );
    }
  }
}
