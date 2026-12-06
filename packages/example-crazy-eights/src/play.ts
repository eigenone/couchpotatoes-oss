/**
 * Watch bots play a full game: `npm run build && npm run play -w @couchpotatoes/example-crazy-eights -- [seed] [players]`
 * The same seed always produces the same game.
 */
import { createGame, createRandom, type Card } from '@couchpotatoes/engine'
import { crazyEights } from './crazy-eights.js'

const seed = process.argv[2] ?? 'couch'
const numPlayers = Number(process.argv[3] ?? 2)

const name = (c: Card) => `${({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' } as Record<number, string>)[c.rank] ?? c.rank} of ${c.suit}`

const game = createGame(crazyEights, { numPlayers, seed })
const bot = createRandom(`${seed}:bot`) // separate from the game's own randomness
console.log(`Crazy Eights, ${numPlayers} players, seed "${seed}". Starter: ${name(game.state.discard[0]!)}`)

while (!game.result) {
  const player = game.currentPlayer
  const hand = game.state.hands[player]!
  const call = bot.pick(game.legalMoves())
  const [index, suit] = call.args as [number?, string?]
  const what = call.move === 'play' ? `plays ${name(hand[index!]!)}${suit ? ` and calls ${suit}` : ''}` : call.move === 'draw' ? 'draws' : 'passes'
  console.log(`P${player} ${what}`)
  ;(game.move as (n: string, ...a: unknown[]) => unknown)(call.move, ...call.args)
}
console.log(`Winner(s): ${game.result.winners.map((w) => `P${w}`).join(', ')} after ${game.log.length} moves`)
