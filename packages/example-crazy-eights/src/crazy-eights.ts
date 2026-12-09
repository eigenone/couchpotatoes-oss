import { defineGame, invalid, standardDeck, type Card, type GameResult, type MoveCall, type Suit } from '@couchpotatoes/engine'

export interface CrazyEightsState {
  /** Face-down draw pile. The top is the end of the array. */
  stock: Card[]
  /** Face-up pile. The top (last) card is what players must match. */
  discard: Card[]
  hands: Card[][]
  /** The suit to match. Usually the top card's suit, but an 8 lets its player name any suit. */
  activeSuit: Suit
}

/** What one seat may see: its own hand, but only counts for the draw pile and the other hands. */
export interface CrazyEightsView {
  /** Your own cards. Other seats' entries are `null`; use `handSizes` for how many they hold. */
  hands: (Card[] | null)[]
  handSizes: number[]
  stockCount: number
  discard: Card[]
  activeSuit: Suit
}

const SUITS: readonly Suit[] = ['clubs', 'diamonds', 'hearts', 'spades']
const WILD = 8

const top = (s: CrazyEightsState): Card => s.discard[s.discard.length - 1]!

function matches(card: Card, s: CrazyEightsState): boolean {
  return card.rank === WILD || card.suit === s.activeSuit || card.rank === top(s).rank
}

const canPlay = (s: CrazyEightsState, hand: readonly Card[]): boolean => hand.some((card) => matches(card, s))

/** Nothing left to draw, even after recycling the discard pile. */
const stockExhausted = (s: CrazyEightsState): boolean => s.stock.length === 0 && s.discard.length <= 1

/**
 * Crazy Eights, a public-domain shedding game for 2-4 players.
 *
 * Deal 7 cards each (5 with three or four players) and flip one card to start the discard pile.
 * On your turn, play a card that matches the top card's suit or rank. An 8 is wild: play it on
 * anything and name the suit to match next. If you cannot play, draw one card: if it fits you play it, otherwise your turn ends.
 * The first player to empty their hand wins.
 *
 * Simplifications for a first example: no special cards besides the 8, and you must draw
 * (one card) rather than being allowed to draw while holding a playable card.
 */
export const crazyEights = defineGame({
  name: 'Crazy Eights',
  players: { min: 2, max: 4 },
  // Turns are open-ended: `play` and `pass` end the turn, `draw` only does when the drawn card is no use.
  turn: { movesPerTurn: Infinity },

  setup: ({ numPlayers, random }): CrazyEightsState => {
    const stock = random.shuffle(standardDeck())
    const handSize = numPlayers === 2 ? 7 : 5
    const hands = Array.from({ length: numPlayers }, () => stock.splice(stock.length - handSize, handSize))
    const starter = stock.pop()!
    return { stock, discard: [starter], hands, activeSuit: starter.suit }
  },

  moves: {
    /** Play the card at `index` in your hand. When it is an 8, also pass the `suit` to call. */
    play: ({ state, player, endTurn }, index: number, suit?: Suit) => {
      const hand = state.hands[player]!
      if (!Number.isInteger(index) || index < 0 || index >= hand.length) return invalid('No such card in your hand')
      const card = hand[index]!
      if (!matches(card, state)) {
        return invalid(`That card does not match the ${top(state).rank} of ${top(state).suit} (suit in play: ${state.activeSuit})`)
      }
      if (card.rank === WILD) {
        if (suit === undefined) return invalid('Playing an 8: choose a suit to call')
        if (!SUITS.includes(suit)) return invalid(`"${String(suit)}" is not a suit`)
      }
      hand.splice(index, 1)
      state.discard.push(card)
      state.activeSuit = card.rank === WILD ? suit! : card.suit
      endTurn()
    },

    /**
     * Draw one card when you have nothing to play. Your turn then ends, unless the drawn card
     * can be played, in which case you keep the turn and must play it.
     */
    draw: ({ state, player, random, endTurn }) => {
      if (canPlay(state, state.hands[player]!)) return invalid('You have a playable card')
      if (state.stock.length === 0) {
        if (state.discard.length <= 1) return invalid('There are no cards left to draw')
        // Recycle everything under the top card into a freshly shuffled stock.
        state.stock = random.shuffle(state.discard.splice(0, state.discard.length - 1))
      }
      const hand = state.hands[player]!
      hand.push(state.stock.pop()!)
      if (!canPlay(state, hand)) endTurn()
    },

    /** Skip your turn. Only allowed when nothing can be played or drawn. */
    pass: ({ state, player, endTurn }) => {
      if (canPlay(state, state.hands[player]!)) return invalid('You have a playable card')
      if (!stockExhausted(state)) return invalid('You must draw a card instead')
      endTurn()
    },
  },

  playerView: (state, player): CrazyEightsView => ({
    hands: state.hands.map((hand, seat) => (seat === player ? hand : null)),
    handSizes: state.hands.map((hand) => hand.length),
    stockCount: state.stock.length,
    discard: state.discard,
    activeSuit: state.activeSuit,
  }),

  candidates: ({ state, player }) => {
    const calls: MoveCall[] = [{ move: 'draw', args: [] }, { move: 'pass', args: [] }]
    state.hands[player]!.forEach((card, index) => {
      if (card.rank === WILD) for (const suit of SUITS) calls.push({ move: 'play', args: [index, suit] })
      else calls.push({ move: 'play', args: [index] })
    })
    return calls
  },

  endIf: ({ state }): GameResult | undefined => {
    const empty = state.hands.flatMap((h, seat) => (h.length === 0 ? [seat] : []))
    if (empty.length > 0) return { winners: empty }
    // Deadlock: nobody can play and nothing can be drawn. The smallest hand(s) win.
    if (stockExhausted(state) && !state.hands.some((h) => canPlay(state, h))) {
      const fewest = Math.min(...state.hands.map((h) => h.length))
      return { winners: state.hands.flatMap((h, seat) => (h.length === fewest ? [seat] : [])) }
    }
    return undefined
  },
})
