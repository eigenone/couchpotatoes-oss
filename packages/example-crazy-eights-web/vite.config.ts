import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const src = (pkg: string) => fileURLToPath(new URL(`../${pkg}/src/index.ts`, import.meta.url))

export default defineConfig({
  // Bundle the workspace sources directly so `npm run build` does not depend on build order.
  resolve: {
    alias: {
      '@couchpotatoes/engine': src('engine'),
      '@couchpotatoes/ui-core': src('ui-core'),
      '@couchpotatoes/react/styles.css': fileURLToPath(new URL('../react/src/styles.css', import.meta.url)),
      '@couchpotatoes/react': src('react'),
      '@couchpotatoes/example-crazy-eights': src('example-crazy-eights'),
    },
  },
  base: './',
})
