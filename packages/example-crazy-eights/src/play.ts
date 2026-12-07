/**
 * Watch bots play a full game: `npm run build && npm run play -w @couchpotatoes/example-crazy-eights -- [seed] [players]`
 * The same seed always produces the same game.
 */
import { createGame, playRandomGame, type Card, type Suit } from '@couchpotatoes/engine'
import { crazyEights } from './crazy-eights.js'

const seed = process.argv[2] ?? 'couch'
const numPlayers = Number(process.argv[3] ?? 2)

const name = (c: Card) => `${({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' } as Record<number, string>)[c.rank] ?? c.rank} of ${c.suit}`

const options = { numPlayers, seed }
const { game, outcome } = playRandomGame(crazyEights, options)
if (outcome !== 'finished' || !game.result) throw new Error(`Crazy Eights did not finish: ${outcome}`)
const { winners } = game.result

// Replay the log to translate each recorded hand index into the card it meant at the time.
const playback = createGame(crazyEights, options)
console.log(`Crazy Eights, ${numPlayers} players, seed "${seed}". Starter: ${name(playback.state.discard[0]!)}`)
for (const { player, move, args } of game.log) {
  if (move === 'play') {
    const [index, suit] = args as [number, Suit?]
    const card = playback.state.hands[player]![index]!
    console.log(`P${player} plays ${name(card)}${suit ? ` and calls ${suit}` : ''}`)
    playback.move('play', index, suit)
  } else if (move === 'draw' || move === 'pass') {
    console.log(`P${player} ${move === 'draw' ? 'draws' : 'passes'}`)
    playback.move(move)
  }
}
console.log(`Winner(s): ${winners.map((w) => `P${w}`).join(', ')} after ${game.log.length} moves`)
