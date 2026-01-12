import {
  Card,
  GameState,
  GameAction,
  Meld,
} from './types';
import {
  isValidMeld,
  isValidInitialMeld,
  canLayOff,
  canSwapJoker,
  isJoker,
  getMeldType,
  calculateMeldValue,
} from './rules';

// =============================================================================
// Spielzug-Validierung
// =============================================================================

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateAction(
  state: GameState,
  playerId: string,
  action: GameAction
): ValidationResult {
  // Ist Spieler dran?
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (currentPlayer.id !== playerId) {
    return { valid: false, error: 'Du bist nicht am Zug' };
  }

  const hand = state.hands[playerId] || [];

  switch (action.type) {
    case 'DRAW_FROM_DECK':
      return validateDrawFromDeck(state);

    case 'DRAW_FROM_DISCARD':
      return validateDrawFromDiscard(state);

    case 'MELD':
      return validateMeld(state, playerId, action.cards, hand);

    case 'LAY_OFF':
      return validateLayOff(state, playerId, action.cardId, action.meldId, action.position, hand);

    case 'DISCARD':
      return validateDiscard(state, action.cardId, hand);

    case 'SWAP_JOKER':
      return validateSwapJoker(
        state,
        playerId,
        action.jokerId,
        action.meldId,
        action.replacementCardId,
        hand
      );

    default:
      return { valid: false, error: 'Unbekannte Aktion' };
  }
}

function validateDrawFromDeck(state: GameState): ValidationResult {
  if (state.turnPhase !== 'draw') {
    return { valid: false, error: 'Du hast bereits gezogen' };
  }

  if (state.deck.length === 0) {
    return { valid: false, error: 'Der Nachziehstapel ist leer' };
  }

  return { valid: true };
}

function validateDrawFromDiscard(state: GameState): ValidationResult {
  if (state.turnPhase !== 'draw') {
    return { valid: false, error: 'Du hast bereits gezogen' };
  }

  if (state.discardPile.length === 0) {
    return { valid: false, error: 'Der Ablagestapel ist leer' };
  }

  return { valid: true };
}

function validateMeld(
  state: GameState,
  playerId: string,
  cards: Card[],
  hand: Card[]
): ValidationResult {
  if (state.turnPhase === 'draw') {
    return { valid: false, error: 'Du musst zuerst eine Karte ziehen' };
  }

  // Prüfe ob alle Karten in der Hand sind
  const cardIds = new Set(cards.map((c) => c.id));
  const handIds = new Set(hand.map((c) => c.id));

  for (const cardId of cardIds) {
    if (!handIds.has(cardId)) {
      return { valid: false, error: 'Du hast diese Karte nicht auf der Hand' };
    }
  }

  // Prüfe ob Meld gültig ist
  if (!isValidMeld(cards)) {
    return { valid: false, error: 'Ungültige Kombination' };
  }

  // Prüfe Erstauslage
  const player = state.players.find((p) => p.id === playerId);
  if (player && !player.hasInitialMeld) {
    // Erstauslage muss mind. 40 Punkte haben
    if (!isValidInitialMeld([cards])) {
      return {
        valid: false,
        error: `Erstauslage muss mindestens 40 Punkte haben (du hast ${calculateMeldValue({ id: '', type: 'set', cards, playerId })} Punkte)`,
      };
    }
  }

  return { valid: true };
}

function validateLayOff(
  state: GameState,
  playerId: string,
  cardId: string,
  meldId: string,
  position: 'start' | 'end',
  hand: Card[]
): ValidationResult {
  if (state.turnPhase === 'draw') {
    return { valid: false, error: 'Du musst zuerst eine Karte ziehen' };
  }

  // Prüfe Erstauslage
  const player = state.players.find((p) => p.id === playerId);
  if (player && !player.hasInitialMeld) {
    return {
      valid: false,
      error: 'Du musst zuerst deine Erstauslage machen (mind. 40 Punkte)',
    };
  }

  // Finde Karte in Hand
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    return { valid: false, error: 'Du hast diese Karte nicht auf der Hand' };
  }

  // Finde Meld
  const meld = state.melds.find((m) => m.id === meldId);
  if (!meld) {
    return { valid: false, error: 'Meld nicht gefunden' };
  }

  // Prüfe ob Anlegen gültig ist
  if (!canLayOff(card, meld, position)) {
    return { valid: false, error: 'Diese Karte passt nicht an dieses Meld' };
  }

  return { valid: true };
}

function validateDiscard(
  state: GameState,
  cardId: string,
  hand: Card[]
): ValidationResult {
  if (state.turnPhase === 'draw') {
    return { valid: false, error: 'Du musst zuerst eine Karte ziehen' };
  }

  // Finde Karte in Hand
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    return { valid: false, error: 'Du hast diese Karte nicht auf der Hand' };
  }

  return { valid: true };
}

function validateSwapJoker(
  state: GameState,
  playerId: string,
  jokerId: string,
  meldId: string,
  replacementCardId: string,
  hand: Card[]
): ValidationResult {
  if (state.turnPhase === 'draw') {
    return { valid: false, error: 'Du musst zuerst eine Karte ziehen' };
  }

  // Prüfe Erstauslage
  const player = state.players.find((p) => p.id === playerId);
  if (player && !player.hasInitialMeld) {
    return {
      valid: false,
      error: 'Du musst zuerst deine Erstauslage machen (mind. 40 Punkte)',
    };
  }

  // Finde Ersatzkarte in Hand
  const replacementCard = hand.find((c) => c.id === replacementCardId);
  if (!replacementCard) {
    return { valid: false, error: 'Du hast diese Karte nicht auf der Hand' };
  }

  // Finde Meld
  const meld = state.melds.find((m) => m.id === meldId);
  if (!meld) {
    return { valid: false, error: 'Meld nicht gefunden' };
  }

  // Finde Joker im Meld
  const jokerInMeld = meld.cards.find((c) => c.id === jokerId);
  if (!jokerInMeld) {
    return { valid: false, error: 'Joker nicht in diesem Meld' };
  }

  if (!isJoker(jokerInMeld)) {
    return { valid: false, error: 'Das ist kein Joker' };
  }

  // Prüfe ob Tausch gültig ist
  if (!canSwapJoker(jokerInMeld, meld, replacementCard)) {
    return { valid: false, error: 'Diese Karte kann den Joker nicht ersetzen' };
  }

  return { valid: true };
}

// =============================================================================
// Spielzug-Anwendung
// =============================================================================

export function applyAction(
  state: GameState,
  playerId: string,
  action: GameAction
): GameState {
  const newState = { ...state };
  newState.hands = { ...state.hands };
  newState.melds = [...state.melds];
  newState.lastActionAt = Date.now();

  const hand = [...(state.hands[playerId] || [])];

  switch (action.type) {
    case 'DRAW_FROM_DECK': {
      const card = newState.deck.pop()!;
      hand.push(card);
      newState.hands[playerId] = hand;
      newState.deck = [...newState.deck];
      newState.turnPhase = 'play';
      break;
    }

    case 'DRAW_FROM_DISCARD': {
      const card = newState.discardPile.pop()!;
      hand.push(card);
      newState.hands[playerId] = hand;
      newState.discardPile = [...newState.discardPile];
      newState.turnPhase = 'play';
      break;
    }

    case 'MELD': {
      const cardIds = new Set(action.cards.map((c) => c.id));
      const remainingHand = hand.filter((c) => !cardIds.has(c.id));
      newState.hands[playerId] = remainingHand;

      const meldType = getMeldType(action.cards)!;
      const newMeld: Meld = {
        id: `meld-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type: meldType,
        cards: action.cards,
        playerId,
      };
      newState.melds = [...newState.melds, newMeld];

      // Markiere Erstauslage als gemacht
      newState.players = state.players.map((p) =>
        p.id === playerId ? { ...p, hasInitialMeld: true } : p
      );

      // Prüfe Gewinn
      if (remainingHand.length === 0) {
        newState.phase = 'ended';
        newState.winnerId = playerId;
      }
      break;
    }

    case 'LAY_OFF': {
      const card = hand.find((c) => c.id === action.cardId)!;
      const remainingHand = hand.filter((c) => c.id !== action.cardId);
      newState.hands[playerId] = remainingHand;

      // Füge Karte zum Meld hinzu
      newState.melds = state.melds.map((m) => {
        if (m.id === action.meldId) {
          const newCards =
            action.position === 'start'
              ? [card, ...m.cards]
              : [...m.cards, card];
          return { ...m, cards: newCards };
        }
        return m;
      });

      // Prüfe Gewinn
      if (remainingHand.length === 0) {
        newState.phase = 'ended';
        newState.winnerId = playerId;
      }
      break;
    }

    case 'DISCARD': {
      const card = hand.find((c) => c.id === action.cardId)!;
      const remainingHand = hand.filter((c) => c.id !== action.cardId);
      newState.hands[playerId] = remainingHand;
      newState.discardPile = [...state.discardPile, card];

      // Prüfe Gewinn
      if (remainingHand.length === 0) {
        newState.phase = 'ended';
        newState.winnerId = playerId;
      } else {
        // Nächster Spieler
        newState.currentPlayerIndex =
          (state.currentPlayerIndex + 1) % state.players.length;
        newState.turnPhase = 'draw';
      }
      break;
    }

    case 'SWAP_JOKER': {
      const replacementCard = hand.find((c) => c.id === action.replacementCardId)!;
      const remainingHand = hand.filter((c) => c.id !== action.replacementCardId);

      // Finde den Joker und füge ihn zur Hand hinzu
      const meld = state.melds.find((m) => m.id === action.meldId)!;
      const joker = meld.cards.find((c) => c.id === action.jokerId)!;

      remainingHand.push(joker);
      newState.hands[playerId] = remainingHand;

      // Ersetze Joker im Meld
      newState.melds = state.melds.map((m) => {
        if (m.id === action.meldId) {
          const newCards = m.cards.map((c) =>
            c.id === action.jokerId ? replacementCard : c
          );
          return { ...m, cards: newCards };
        }
        return m;
      });
      break;
    }
  }

  return newState;
}
