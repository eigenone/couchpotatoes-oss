import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync(new URL('../src/high-card.ts', import.meta.url), 'utf8')
const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')

/** The homepage code sample as plain text. */
function homepageSample(): string[] {
  const block = /<pre class="code"[^>]*><code>([\s\S]*?)<\/code><\/pre>/.exec(page)
  expect(block, 'homepage code sample').not.toBeNull()
  const text = block![1]!
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
  return text.split('\n')
}

describe('homepage code sample', () => {
  it('is excerpted verbatim from the template source, so it cannot drift', () => {
    const real = new Set(source.split('\n'))
    const lines = homepageSample().filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))
    expect(lines.length).toBeGreaterThan(10)
    for (const line of lines) expect(real.has(line), `not in high-card.ts: ${line}`).toBe(true)
  })
})
