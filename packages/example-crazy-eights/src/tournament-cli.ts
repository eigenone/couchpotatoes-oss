/**
 * Compare two strategies: `npm run build && npm run tournament -w @couchpotatoes/example-crazy-eights -- [games] [seed] [a] [b]`
 * Defaults: 200 games, seed "tournament", bot against random. The same arguments always print the same result.
 */
import { runTournament, strategies } from './tournament.js'

const games = Number(process.argv[2] ?? 200)
const seed = process.argv[3] ?? 'tournament'
const [nameA, nameB] = [process.argv[4] ?? 'bot', process.argv[5] ?? 'random']
const [a, b] = [strategies[nameA], strategies[nameB]]
if (!Number.isInteger(games) || games < 1 || !a || !b) {
  console.error(`Usage: tournament [games] [seed] [a] [b]   (strategies: ${Object.keys(strategies).join(', ')})`)
  process.exit(1)
}

const { wins, other } = runTournament(a, b, games, seed)
const pct = (n: number) => `${((100 * n) / games).toFixed(1)}%`
console.log(`${games} two-player games, seed "${seed}", seats alternate`)
console.log(`${nameA}: ${wins.a} wins (${pct(wins.a)})`)
console.log(`${nameB}: ${wins.b} wins (${pct(wins.b)})`)
if (other > 0) console.log(`no single winner: ${other}`)
