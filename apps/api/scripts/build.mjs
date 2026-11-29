// Production build: bundles the API and the shared workspace package into dist/.
// Third-party packages stay external and are installed normally in the container.
import { cp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const external = Object.keys(pkg.dependencies).filter((name) => !name.startsWith('@charge-pk/'));

await rm(path.join(root, 'dist'), { recursive: true, force: true });
await build({
  entryPoints: { main: 'src/main.ts', migrate: 'src/db/migrate.ts' },
  absWorkingDir: root,
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: true,
  external,
  logLevel: 'info',
});
await cp(path.join(root, 'src/db/migrations'), path.join(root, 'dist/migrations'), { recursive: true });
console.log('Built dist/main.js and dist/migrate.js');
