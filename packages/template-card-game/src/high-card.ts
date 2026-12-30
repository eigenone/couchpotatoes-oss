import { ACE_HIGH, deal, defineGame, invalid, standardDeck, type Card, type GameResult, type MoveCall } from '@couchpotatoes/engine'

export interface HighCardState {
  hands: Card[][]
  /** Cards played this round, in seat order. Cleared once every player has played. */
  table: Card[]
  /** Rounds won so far, per seat. */
  wins: number[]
}

/** What one seat may see: its own hand, only counts for the others. */
export interface HighCardView {
  /** Your own cards. Other seats' entries are `null`. */
  hands: (Card[] | null)[]
  handSizes: number[]
  table: Card[]
  wins: number[]
}

const HAND_SIZE = 5
const strength = (card: Card): number => ACE_HIGH.indexOf(card.rank)

/**
 * High Card, the smallest complete game: everyone holds 5 cards and plays one per round.
 * The highest rank takes the round (aces are high; a tie for highest scores nothing).
 * After five rounds, whoever won the most rounds wins the game.
 */
export const highCard = defineGame({
  name: 'High Card',
  players: { min: 2, max: 6 },
  // Default turns: one move each, clockwise. A round is one trip round the table.

  setup: ({ numPlayers, random }): HighCardState => {
    const { hands } = deal(random.shuffle(standardDeck()), numPlayers, HAND_SIZE)
    return { hands, table: [], wins: Array<number>(numPlayers).fill(0) }
  },

  moves: {
    /** Play the card at `index` in your hand. */
    play: ({ state, player }, index: number) => {
      const hand = state.hands[player]!
      if (!Number.isInteger(index) || index < 0 || index >= hand.length) return invalid('No such card in your hand')
      state.table.push(hand.splice(index, 1)[0]!)
      if (state.table.length < state.hands.length) return
      // Everyone has played: the strictly highest card scores, then the table is cleared.
      const best = Math.max(...state.table.map(strength))
      const leaders = state.table.flatMap((card, seat) => (strength(card) === best ? [seat] : []))
      if (leaders.length === 1) state.wins[leaders[0]!]!++
      state.table = []
    },
  },

  playerView: (state, player): HighCardView => ({
    hands: state.hands.map((hand, seat) => (seat === player ? hand : null)),
    handSizes: state.hands.map((hand) => hand.length),
    table: state.table,
    wins: state.wins,
  }),

  candidates: ({ state, player }) =>
    state.hands[player]!.map((_, index): MoveCall => ({ move: 'play', args: [index] })),

  endIf: ({ state }): GameResult | undefined => {
    if (state.hands.some((hand) => hand.length > 0)) return undefined
    const most = Math.max(...state.wins)
    return { winners: state.wins.flatMap((n, seat) => (n === most ? [seat] : [])) }
  },
})
