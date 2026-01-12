// =============================================================================
// Karten-Typen
// =============================================================================

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  id: string;
  suit: Suit | 'joker';
  rank: Rank | 'joker';
  deckIndex: 0 | 1; // Welches der zwei Decks
}

export interface Joker extends Card {
  suit: 'joker';
  rank: 'joker';
}

// =============================================================================
// Spieler-Typen
// =============================================================================

export type PlayerType = 'human' | 'ai';

export interface Player {
  id: string;
  name: string;
  type: PlayerType;
  avatarUrl?: string;
  isConnected: boolean;
  hasInitialMeld: boolean; // Hat Erstauslage gemacht
}

// =============================================================================
// Meld-Typen (Ausgelegte Karten)
// =============================================================================

export type MeldType = 'set' | 'run';

export interface Meld {
  id: string;
  type: MeldType;
  cards: Card[];
  playerId: string; // Wer hat's ausgelegt
}

// Set = 3-4 gleiche Werte (z.B. 7♠7♥7♦)
// Run = Mind. 3 aufeinanderfolgende einer Farbe (z.B. 5♥6♥7♥)

// =============================================================================
// Spielzustand
// =============================================================================

export type GamePhase = 'waiting' | 'playing' | 'ended';

export type TurnPhase =
  | 'draw'      // Muss Karte ziehen
  | 'play'      // Kann auslegen/anlegen
  | 'discard';  // Muss Karte ablegen

export interface GameState {
  id: string;
  phase: GamePhase;
  players: Player[];
  currentPlayerIndex: number;
  turnPhase: TurnPhase;

  // Kartenstapel
  deck: Card[];
  discardPile: Card[];

  // Handkarten (nur Server kennt alle, Client nur eigene)
  hands: Record<string, Card[]>;

  // Ausgelegte Karten
  melds: Meld[];

  // Punkte (am Spielende berechnet)
  scores?: Record<string, number>;
  winnerId?: string;

  // Timestamps
  createdAt: number;
  lastActionAt: number;
}

// =============================================================================
// Spielzüge (Actions)
// =============================================================================

export type GameAction =
  | { type: 'DRAW_FROM_DECK' }
  | { type: 'DRAW_FROM_DISCARD' }
  | { type: 'MELD'; cards: Card[] }
  | { type: 'LAY_OFF'; cardId: string; meldId: string; position: 'start' | 'end' }
  | { type: 'DISCARD'; cardId: string }
  | { type: 'SWAP_JOKER'; jokerId: string; meldId: string; replacementCardId: string };

// =============================================================================
// WebSocket-Nachrichten
// =============================================================================

export type ClientMessage =
  | { type: 'JOIN'; playerName: string; playerId?: string }
  | { type: 'ACTION'; action: GameAction }
  | { type: 'CHAT'; message: string }
  | { type: 'VOICE_SIGNAL'; signal: RTCSignal }
  | { type: 'PING' };

export type ServerMessage =
  | { type: 'GAME_STATE'; state: GameState; yourPlayerId: string }
  | { type: 'PLAYER_JOINED'; player: Player }
  | { type: 'PLAYER_LEFT'; playerId: string }
  | { type: 'ACTION_RESULT'; success: boolean; error?: string; state: GameState }
  | { type: 'CHAT'; playerId: string; playerName: string; message: string }
  | { type: 'VOICE_SIGNAL'; fromPlayerId: string; signal: RTCSignal }
  | { type: 'GAME_STARTED'; state: GameState }
  | { type: 'GAME_ENDED'; winnerId: string; scores: Record<string, number> }
  | { type: 'ERROR'; message: string }
  | { type: 'PONG' };

// =============================================================================
// WebRTC Voice Chat
// =============================================================================

export interface RTCSignal {
  type: 'offer' | 'answer' | 'ice-candidate';
  sdp?: string;
  candidate?: RTCIceCandidateInit;
  targetPlayerId?: string;
}

// =============================================================================
// Matchmaking
// =============================================================================

export interface MatchRequest {
  playerId: string;
  playerName: string;
  desiredPlayers: 2 | 3 | 4;
  timestamp: number;
}

export interface MatchResult {
  gameId: string;
  players: Player[];
}

// =============================================================================
// User/Auth
// =============================================================================

export interface GuestUser {
  id: string;
  name: string;
  avatarUrl: string;
  createdAt: number;
}

export interface RegisteredUser extends GuestUser {
  email: string;
  passwordHash: string; // Niemals an Client senden!
}

export type User = GuestUser | RegisteredUser;

// =============================================================================
// Konstanten
// =============================================================================

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const CARD_VALUES: Record<Rank, number> = {
  'A': 11,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  'J': 10,
  'Q': 10,
  'K': 10,
};

export const JOKER_VALUE = 20;
export const INITIAL_MELD_POINTS = 40;
export const CARDS_PER_PLAYER = 13;
export const MIN_SET_SIZE = 3;
export const MAX_SET_SIZE = 4;
export const MIN_RUN_SIZE = 3;
export const JOKERS_PER_DECK = 3;
export const DECKS_COUNT = 2;
