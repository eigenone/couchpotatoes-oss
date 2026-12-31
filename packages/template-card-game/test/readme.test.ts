import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const root = new URL('../', import.meta.url)
const readme = readFileSync(new URL('README.md', root), 'utf8')

describe('template README', () => {
  it('only points at files that exist', () => {
    const paths = [...readme.matchAll(/`((?:src|test)\/[\w.-]+)`/g)].map((m) => m[1]!)
    expect(paths.length).toBeGreaterThan(0)
    for (const path of paths) expect(existsSync(new URL(path, root)), path).toBe(true)
  })

  it('names the game hooks that high-card.ts really defines', () => {
    const source = readFileSync(new URL('src/high-card.ts', root), 'utf8')
    for (const hook of ['setup', 'moves', 'playerView', 'candidates', 'endIf']) {
      expect(readme).toContain(`\`${hook}\``)
      expect(source).toMatch(new RegExp(`\\b${hook}:`))
    }
  })

  it('names the workspace package the commands build', () => {
    const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { name: string }
    expect(readme).toContain(`# ${pkg.name}`)
  })
})
