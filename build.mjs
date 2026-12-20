import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });

const comum = { bundle: true, sourcemap: true, logLevel: 'info' };

await Promise.all([
  build({ ...comum, entryPoints: ['src/main.ts'], outfile: 'dist/main.js', platform: 'node', external: ['electron', 'node-pty'] }),
  build({ ...comum, entryPoints: ['src/preload.ts'], outfile: 'dist/preload.js', platform: 'node', external: ['electron'] }),
  // o CSS importado por app.ts sai em dist/app.css
  build({ ...comum, entryPoints: ['src/renderer/app.ts'], outfile: 'dist/app.js', platform: 'browser', format: 'iife', loader: { '.ttf': 'file' } }),
  copyFile('src/renderer/index.html', 'dist/index.html'),
]);
