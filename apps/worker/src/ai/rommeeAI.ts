import type { GameState, Card, GameAction, Meld } from '@senior-rommee/shared';
import {
  findPossibleMelds,
  isValidMeld,
  canLayOff,
  INITIAL_MELD_POINTS,
  getCardValue,
} from '@senior-rommee/shared';

/**
 * Einfache regel-basierte KI für Rommee
 *
 * Strategie:
 * 1. Ziehe vom Ablagestapel wenn die Karte zu einem Meld passt
 * 2. Lege Melds aus wenn möglich (Erstauslage beachten)
 * 3. Lege an bestehende Melds an
 * 4. Wirf die Karte mit dem höchsten Wert ab, die nicht zu Melds beiträgt
 */
export class RommeeAI {
  getAction(state: GameState, playerId: string, hand: Card[]): GameAction | null {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return null;

    // Phase 1: Ziehen
    if (state.turnPhase === 'draw') {
      return this.decideDraw(state, hand);
    }

    // Phase 2: Spielen
    // Versuche Melds auszulegen
    const meldAction = this.tryMeld(state, playerId, hand, player.hasInitialMeld);
    if (meldAction) return meldAction;

    // Versuche anzulegen
    if (player.hasInitialMeld) {
      const layOffAction = this.tryLayOff(state, hand);
      if (layOffAction) return layOffAction;
    }

    // Karte ablegen
    return this.decideDiscard(hand, state.melds);
  }

  private decideDraw(state: GameState, hand: Card[]): GameAction {
    // Prüfe ob oberste Ablagekarte nützlich ist
    if (state.discardPile.length > 0) {
      const topDiscard = state.discardPile[state.discardPile.length - 1];

      // Prüfe ob die Karte zu einem Meld beitragen kann
      const potentialHand = [...hand, topDiscard];
      const currentMelds = findPossibleMelds(hand);
      const newMelds = findPossibleMelds(potentialHand);

      // Wenn neue/bessere Melds möglich sind, ziehe vom Ablagestapel
      if (newMelds.length > currentMelds.length) {
        return { type: 'DRAW_FROM_DISCARD' };
      }

      // Prüfe auch, ob Karte fast ein Meld vervollständigt
      if (this.cardContributesToMeld(topDiscard, hand)) {
        return { type: 'DRAW_FROM_DISCARD' };
      }
    }

    // Standard: Ziehe vom Deck
    return { type: 'DRAW_FROM_DECK' };
  }

  private tryMeld(
    _state: GameState,
    _playerId: string,
    hand: Card[],
    hasInitialMeld: boolean
  ): GameAction | null {
    const possibleMelds = findPossibleMelds(hand);

    if (possibleMelds.length === 0) return null;

    // Erstauslage
    if (!hasInitialMeld) {
      // Finde Kombination mit mind. 40 Punkten
      const validInitialMelds = this.findValidInitialMeld(possibleMelds);

      if (validInitialMelds && validInitialMelds.length > 0) {
        // Lege das erste gültige Meld aus
        return { type: 'MELD', cards: validInitialMelds[0] };
      }

      return null;
    }

    // Nach Erstauslage: Lege größtes Meld aus
    const sortedMelds = possibleMelds.sort((a, b) => b.length - a.length);

    // Prüfe ob Auslegen sinnvoll ist (nicht zu viele Karten behalten)
    const bestMeld = sortedMelds[0];
    if (bestMeld && bestMeld.length >= 3) {
      return { type: 'MELD', cards: bestMeld };
    }

    return null;
  }

  private findValidInitialMeld(melds: Card[][]): Card[][] | null {
    // Sortiere Melds nach Punktwert
    const sortedMelds = melds
      .filter((m) => isValidMeld(m))
      .sort((a, b) => {
        const valueA = a.reduce((sum, c) => sum + getCardValue(c), 0);
        const valueB = b.reduce((sum, c) => sum + getCardValue(c), 0);
        return valueB - valueA;
      });

    // Finde erstes Meld mit >= 40 Punkten
    for (const meld of sortedMelds) {
      const value = meld.reduce((sum, c) => sum + getCardValue(c), 0);
      if (value >= INITIAL_MELD_POINTS) {
        return [meld];
      }
    }

    // Versuche Kombinationen von Melds
    for (let i = 0; i < sortedMelds.length; i++) {
      for (let j = i + 1; j < sortedMelds.length; j++) {
        const combined = [...sortedMelds[i], ...sortedMelds[j]];
        const value = combined.reduce((sum, c) => sum + getCardValue(c), 0);

        // Prüfe dass Karten nicht überlappen
        const ids = new Set(combined.map((c) => c.id));
        if (ids.size === combined.length && value >= INITIAL_MELD_POINTS) {
          return [sortedMelds[i], sortedMelds[j]];
        }
      }
    }

    return null;
  }

  private tryLayOff(state: GameState, hand: Card[]): GameAction | null {
    // Prüfe für jede Handkarte, ob sie angelegt werden kann
    for (const card of hand) {
      for (const meld of state.melds) {
        if (canLayOff(card, meld, 'start')) {
          return {
            type: 'LAY_OFF',
            cardId: card.id,
            meldId: meld.id,
            position: 'start',
          };
        }
        if (canLayOff(card, meld, 'end')) {
          return {
            type: 'LAY_OFF',
            cardId: card.id,
            meldId: meld.id,
            position: 'end',
          };
        }
      }
    }

    return null;
  }

  private decideDiscard(hand: Card[], melds: Meld[]): GameAction {
    // Bewerte jede Karte
    const cardScores: { card: Card; score: number }[] = hand.map((card) => ({
      card,
      score: this.evaluateCardForDiscard(card, hand, melds),
    }));

    // Sortiere nach Score (höher = besser zum Abwerfen)
    cardScores.sort((a, b) => b.score - a.score);

    // Wirf Karte mit höchstem Score ab
    return { type: 'DISCARD', cardId: cardScores[0].card.id };
  }

  private evaluateCardForDiscard(card: Card, hand: Card[], melds: Meld[]): number {
    let score = 0;

    // Hohe Karten sind teuer am Ende -> lieber abwerfen
    score += getCardValue(card);

    // Joker nie abwerfen
    if (card.suit === 'joker') {
      return -1000;
    }

    // Karten die zu möglichen Melds beitragen behalten
    const handWithoutCard = hand.filter((c) => c.id !== card.id);
    const meldsWithCard = findPossibleMelds(hand);
    const meldsWithoutCard = findPossibleMelds(handWithoutCard);

    if (meldsWithCard.length > meldsWithoutCard.length) {
      score -= 50; // Karte trägt zu Melds bei
    }

    // Karten die angelegt werden können behalten
    for (const meld of melds) {
      if (canLayOff(card, meld, 'start') || canLayOff(card, meld, 'end')) {
        score -= 30;
      }
    }

    // Doppelte Karten sind weniger wertvoll
    const sameRank = hand.filter(
      (c) => c.rank === card.rank && c.id !== card.id
    );
    if (sameRank.length > 0) {
      score += 5;
    }

    return score;
  }

  private cardContributesToMeld(card: Card, hand: Card[]): boolean {
    // Prüfe ob Karte mit 2 anderen einen Satz bilden könnte
    const sameRank = hand.filter((c) => c.rank === card.rank);
    if (sameRank.length >= 2) return true;

    // Prüfe ob Karte Teil einer Reihe sein könnte
    const sameSuit = hand.filter((c) => c.suit === card.suit);
    if (sameSuit.length >= 2) {
      // Vereinfachte Prüfung: Gibt es benachbarte Ränge?
      const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const cardRankIndex = ranks.indexOf(card.rank);

      for (const other of sameSuit) {
        const otherRankIndex = ranks.indexOf(other.rank);
        if (Math.abs(cardRankIndex - otherRankIndex) <= 2) {
          return true;
        }
      }
    }

    return false;
  }
}
