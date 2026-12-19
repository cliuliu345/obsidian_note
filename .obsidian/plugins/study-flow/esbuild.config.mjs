import { build } from 'esbuild'
await build({
  entryPoints: ['main.ts'],
  bundle: true,
  external: ['obsidian'],
  format: 'cjs',
  platform: 'node',
  target: 'es2022',
  outfile: 'main.js',
})
