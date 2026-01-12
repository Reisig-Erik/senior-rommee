import {
  Card,
  Meld,
  MeldType,
  Suit,
  Rank,
  SUITS,
  RANKS,
  CARD_VALUES,
  JOKER_VALUE,
  INITIAL_MELD_POINTS,
  MIN_SET_SIZE,
  MAX_SET_SIZE,
  MIN_RUN_SIZE,
  JOKERS_PER_DECK,
  DECKS_COUNT,
} from './types';

// =============================================================================
// Deck-Erstellung
// =============================================================================

export function createDeck(): Card[] {
  const cards: Card[] = [];

  for (let deckIndex = 0; deckIndex < DECKS_COUNT; deckIndex++) {
    // Normale Karten
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({
          id: `${suit}-${rank}-${deckIndex}`,
          suit,
          rank,
          deckIndex: deckIndex as 0 | 1,
        });
      }
    }

    // Joker
    for (let i = 0; i < JOKERS_PER_DECK; i++) {
      cards.push({
        id: `joker-${deckIndex}-${i}`,
        suit: 'joker',
        rank: 'joker',
        deckIndex: deckIndex as 0 | 1,
      });
    }
  }

  return cards;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// =============================================================================
// Kartenwert-Berechnung
// =============================================================================

export function getCardValue(card: Card): number {
  if (card.rank === 'joker') {
    return JOKER_VALUE;
  }
  return CARD_VALUES[card.rank];
}

export function calculateMeldValue(meld: Meld): number {
  return meld.cards.reduce((sum, card) => sum + getCardValue(card), 0);
}

export function calculateHandValue(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + getCardValue(card), 0);
}

// =============================================================================
// Meld-Validierung
// =============================================================================

export function isJoker(card: Card): boolean {
  return card.suit === 'joker';
}

export function getRankIndex(rank: Rank): number {
  return RANKS.indexOf(rank);
}

/**
 * Prüft ob Karten einen gültigen Satz bilden (3-4 gleiche Werte)
 */
export function isValidSet(cards: Card[]): boolean {
  if (cards.length < MIN_SET_SIZE || cards.length > MAX_SET_SIZE) {
    return false;
  }

  const nonJokers = cards.filter((c) => !isJoker(c));
  const jokerCount = cards.length - nonJokers.length;

  if (nonJokers.length === 0) {
    return false; // Nur Joker ist ungültig
  }

  // Alle Nicht-Joker müssen gleichen Rang haben
  const rank = nonJokers[0].rank;
  if (!nonJokers.every((c) => c.rank === rank)) {
    return false;
  }

  // Alle Farben müssen unterschiedlich sein (bei Nicht-Jokern)
  const suits = new Set(nonJokers.map((c) => c.suit));
  if (suits.size !== nonJokers.length) {
    return false;
  }

  // Mit Jokern darf max 4 (eine pro Farbe)
  return nonJokers.length + jokerCount <= 4;
}

/**
 * Prüft ob Karten eine gültige Reihe bilden (mind. 3 aufeinanderfolgende einer Farbe)
 */
export function isValidRun(cards: Card[]): boolean {
  if (cards.length < MIN_RUN_SIZE) {
    return false;
  }

  const nonJokers = cards.filter((c) => !isJoker(c));
  const jokerCount = cards.length - nonJokers.length;

  if (nonJokers.length === 0) {
    return false; // Nur Joker ist ungültig
  }

  // Alle Nicht-Joker müssen gleiche Farbe haben
  const suit = nonJokers[0].suit;
  if (!nonJokers.every((c) => c.suit === suit)) {
    return false;
  }

  // Sortiere nach Rang
  const sorted = [...nonJokers].sort(
    (a, b) => getRankIndex(a.rank as Rank) - getRankIndex(b.rank as Rank)
  );

  // Prüfe ob Lücken durch Joker gefüllt werden können
  let jokersUsed = 0;
  for (let i = 1; i < sorted.length; i++) {
    const prevIndex = getRankIndex(sorted[i - 1].rank as Rank);
    const currIndex = getRankIndex(sorted[i].rank as Rank);
    const gap = currIndex - prevIndex - 1;

    if (gap < 0) {
      return false; // Duplikat
    }

    jokersUsed += gap;
  }

  // Prüfe ob genug Joker für die Lücken
  if (jokersUsed > jokerCount) {
    return false;
  }

  // Prüfe ob Reihe nicht über Ass-König-Grenze geht (außer A-2-3)
  const minIndex = getRankIndex(sorted[0].rank as Rank);
  const maxIndex = getRankIndex(sorted[sorted.length - 1].rank as Rank);
  const totalLength = maxIndex - minIndex + 1 + (jokerCount - jokersUsed);

  // Ass kann am Anfang (A-2-3) oder Ende (Q-K-A) sein
  // Aber nicht um die Ecke (K-A-2)
  if (totalLength > 13) {
    return false;
  }

  return true;
}

/**
 * Bestimmt den Typ eines Melds
 */
export function getMeldType(cards: Card[]): MeldType | null {
  if (isValidSet(cards)) return 'set';
  if (isValidRun(cards)) return 'run';
  return null;
}

/**
 * Prüft ob ein Meld gültig ist
 */
export function isValidMeld(cards: Card[]): boolean {
  return getMeldType(cards) !== null;
}

// =============================================================================
// Erstauslage-Validierung
// =============================================================================

/**
 * Prüft ob Melds die Erstauslage-Anforderung erfüllen (mind. 40 Punkte)
 */
export function isValidInitialMeld(melds: Card[][]): boolean {
  // Alle Melds müssen gültig sein
  if (!melds.every(isValidMeld)) {
    return false;
  }

  // Gesamtwert muss mind. 40 sein
  const totalValue = melds.reduce((sum, meld) => {
    return sum + meld.reduce((meldSum, card) => meldSum + getCardValue(card), 0);
  }, 0);

  return totalValue >= INITIAL_MELD_POINTS;
}

// =============================================================================
// Anlegen-Validierung
// =============================================================================

/**
 * Prüft ob eine Karte an ein bestehendes Meld angelegt werden kann
 */
export function canLayOff(
  card: Card,
  meld: Meld,
  position: 'start' | 'end'
): boolean {
  const newCards =
    position === 'start' ? [card, ...meld.cards] : [...meld.cards, card];

  if (meld.type === 'set') {
    return isValidSet(newCards);
  } else {
    return isValidRun(newCards);
  }
}

// =============================================================================
// Joker-Tausch
// =============================================================================

/**
 * Prüft ob ein Joker in einem Meld durch eine Karte ersetzt werden kann
 */
export function canSwapJoker(
  jokerInMeld: Card,
  meld: Meld,
  replacementCard: Card
): boolean {
  if (!isJoker(jokerInMeld)) {
    return false;
  }

  // Finde Position des Jokers im Meld
  const jokerIndex = meld.cards.findIndex((c) => c.id === jokerInMeld.id);
  if (jokerIndex === -1) {
    return false;
  }

  // Erstelle neues Meld mit Ersatzkarte statt Joker
  const newCards = [...meld.cards];
  newCards[jokerIndex] = replacementCard;

  return isValidMeld(newCards);
}

// =============================================================================
// Hilfsfunktionen
// =============================================================================

export function getCardDisplay(card: Card): string {
  if (isJoker(card)) {
    return '🃏';
  }

  const suitSymbols: Record<Suit, string> = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠',
  };

  return `${card.rank}${suitSymbols[card.suit as Suit]}`;
}

export function getSuitColor(suit: Suit | 'joker'): 'red' | 'black' | 'purple' {
  if (suit === 'joker') return 'purple';
  if (suit === 'hearts' || suit === 'diamonds') return 'red';
  return 'black';
}

/**
 * Findet alle möglichen Melds in einer Hand
 */
export function findPossibleMelds(hand: Card[]): Card[][] {
  const melds: Card[][] = [];

  // Gruppiere nach Rang für Sets
  const byRank = new Map<string, Card[]>();
  for (const card of hand) {
    if (isJoker(card)) continue;
    const key = card.rank;
    if (!byRank.has(key)) byRank.set(key, []);
    byRank.get(key)!.push(card);
  }

  // Finde Sets
  for (const [, cards] of byRank) {
    if (cards.length >= MIN_SET_SIZE) {
      // Alle Kombinationen von 3 und 4 Karten
      for (let size = MIN_SET_SIZE; size <= Math.min(cards.length, MAX_SET_SIZE); size++) {
        const combos = getCombinations(cards, size);
        for (const combo of combos) {
          if (isValidSet(combo)) {
            melds.push(combo);
          }
        }
      }
    }
  }

  // Gruppiere nach Farbe für Runs
  const bySuit = new Map<Suit, Card[]>();
  for (const card of hand) {
    if (isJoker(card)) continue;
    const suit = card.suit as Suit;
    if (!bySuit.has(suit)) bySuit.set(suit, []);
    bySuit.get(suit)!.push(card);
  }

  // Finde Runs
  for (const [, cards] of bySuit) {
    if (cards.length >= MIN_RUN_SIZE) {
      // Sortiere nach Rang
      const sorted = [...cards].sort(
        (a, b) => getRankIndex(a.rank as Rank) - getRankIndex(b.rank as Rank)
      );

      // Finde aufeinanderfolgende Sequenzen
      for (let start = 0; start < sorted.length - 2; start++) {
        for (let end = start + 2; end < sorted.length; end++) {
          const sequence = sorted.slice(start, end + 1);
          if (isValidRun(sequence)) {
            melds.push(sequence);
          }
        }
      }
    }
  }

  return melds;
}

function getCombinations<T>(arr: T[], size: number): T[][] {
  if (size === 1) return arr.map((x) => [x]);
  if (size === arr.length) return [arr];

  const result: T[][] = [];
  for (let i = 0; i <= arr.length - size; i++) {
    const head = arr[i];
    const tailCombos = getCombinations(arr.slice(i + 1), size - 1);
    for (const tail of tailCombos) {
      result.push([head, ...tail]);
    }
  }
  return result;
}
