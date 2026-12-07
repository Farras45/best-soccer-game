// main.ts — hands in the Street Cup Final entry: copies game/ and screenshots/
// beside this file into MAKEFUN_OUTPUT_DIR (or /output) and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Node 22 standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(src, dst, { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  // Clean any previous hand-in so stale files cannot linger.
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
  copyTree('game');
  copyTree('screenshots');
  try {
    const dossier = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    });
    writeFileSync(join(outDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`DossierError: ${err.message} (limit: ${err.limit ?? 'none'})`);
      process.exit(1);
    }
    throw err;
  }
  console.log(`wrote ${outDir}/dossier.json`);
}

main();
