import { DurableObject } from 'cloudflare:workers';
import type { Env } from '../index';

interface Peer {
  webSocket: WebSocket;
  playerId: string;
}

// ICE Candidate Typ für WebRTC Signaling
interface IceCandidate {
  candidate?: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

interface VoiceMessage {
  type: 'JOIN' | 'OFFER' | 'ANSWER' | 'ICE_CANDIDATE';
  playerId?: string;
  targetId?: string;
  sdp?: string;
  candidate?: IceCandidate;
}

export class VoiceRoom extends DurableObject<Env> {
  private peers: Map<WebSocket, Peer> = new Map();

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

    this.ctx.acceptWebSocket(server);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    try {
      const data: VoiceMessage = JSON.parse(message as string);

      switch (data.type) {
        case 'JOIN':
          this.handleJoin(ws, data.playerId!);
          break;

        case 'OFFER':
          this.handleOffer(ws, data.targetId!, data.sdp!);
          break;

        case 'ANSWER':
          this.handleAnswer(ws, data.targetId!, data.sdp!);
          break;

        case 'ICE_CANDIDATE':
          this.handleIceCandidate(ws, data.targetId!, data.candidate!);
          break;
      }
    } catch (error) {
      console.error('VoiceRoom message error:', error);
    }
  }

  async webSocketClose(ws: WebSocket) {
    const peer = this.peers.get(ws);
    if (peer) {
      // Benachrichtige alle anderen Peers
      this.broadcastExcept(ws, {
        type: 'PEER_LEFT',
        peerId: peer.playerId,
      });

      this.peers.delete(ws);
    }
  }

  async webSocketError(ws: WebSocket) {
    this.webSocketClose(ws);
  }

  private handleJoin(ws: WebSocket, playerId: string) {
    // Registriere neuen Peer
    this.peers.set(ws, { webSocket: ws, playerId });

    // Benachrichtige bestehende Peers über neuen Peer
    this.broadcastExcept(ws, {
      type: 'PEER_JOINED',
      peerId: playerId,
    });

    // Sende Liste der bestehenden Peers an neuen Peer
    for (const [otherWs, otherPeer] of this.peers) {
      if (otherWs !== ws) {
        this.send(ws, {
          type: 'PEER_JOINED',
          peerId: otherPeer.playerId,
        });
      }
    }
  }

  private handleOffer(ws: WebSocket, targetId: string, sdp: string) {
    const sender = this.peers.get(ws);
    if (!sender) return;

    // Finde Ziel-Peer
    for (const [targetWs, targetPeer] of this.peers) {
      if (targetPeer.playerId === targetId) {
        this.send(targetWs, {
          type: 'OFFER',
          fromId: sender.playerId,
          sdp,
        });
        break;
      }
    }
  }

  private handleAnswer(ws: WebSocket, targetId: string, sdp: string) {
    const sender = this.peers.get(ws);
    if (!sender) return;

    // Finde Ziel-Peer
    for (const [targetWs, targetPeer] of this.peers) {
      if (targetPeer.playerId === targetId) {
        this.send(targetWs, {
          type: 'ANSWER',
          fromId: sender.playerId,
          sdp,
        });
        break;
      }
    }
  }

  private handleIceCandidate(
    ws: WebSocket,
    targetId: string,
    candidate: IceCandidate
  ) {
    const sender = this.peers.get(ws);
    if (!sender) return;

    // Finde Ziel-Peer
    for (const [targetWs, targetPeer] of this.peers) {
      if (targetPeer.playerId === targetId) {
        this.send(targetWs, {
          type: 'ICE_CANDIDATE',
          fromId: sender.playerId,
          candidate,
        });
        break;
      }
    }
  }

  private send(ws: WebSocket, message: unknown) {
    try {
      ws.send(JSON.stringify(message));
    } catch (error) {
      console.error('VoiceRoom send error:', error);
    }
  }

  private broadcastExcept(excludeWs: WebSocket, message: unknown) {
    for (const [ws] of this.peers) {
      if (ws !== excludeWs) {
        this.send(ws, message);
      }
    }
  }
}
