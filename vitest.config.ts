import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // Run dependent packages against workspace sources, so tests do not need a build first.
    alias: {
      '@couchpotatoes/engine': fileURLToPath(new URL('./packages/engine/src/index.ts', import.meta.url)),
      '@couchpotatoes/example-crazy-eights': fileURLToPath(new URL('./packages/example-crazy-eights/src/index.ts', import.meta.url)),
      '@couchpotatoes/template-card-game': fileURLToPath(new URL('./packages/template-card-game/src/index.ts', import.meta.url)),
      '@couchpotatoes/react': fileURLToPath(new URL('./packages/react/src/index.ts', import.meta.url)),
      '@couchpotatoes/ui-core': fileURLToPath(new URL('./packages/ui-core/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['packages/*/test/**/*.test.{ts,tsx}'],
  },
})
