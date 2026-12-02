/**
 * Her game skin's shape weights at every belly percent, for a game (gameSkin/gameShapes.ts): writes
 * docs/game-shape-weights.json (0..200, her default body controls, standing; only weights that are not 0) and prints the
 * table docs/GAME_EXPORT.md shows (every 10%).
 *   npx tsx scripts/gameSkin/shapeTable.mts
 */
import { writeFileSync } from 'node:fs';
import { gameShapeWeights } from '../../src/sarahlab/gameSkin/gameShapes';
import { DEFAULT_BELLY_CURVE } from '../../src/sarahlab/bellyInterpolation';

const rows: Record<string, Record<string, number>> = {};
for (let p = 0; p <= 200; p++) {
  const w = gameShapeWeights(p), row: Record<string, number> = {};
  for (const [k, v] of Object.entries(w)) if (Math.abs(v) > 1e-6) row[k] = +v.toFixed(5);
  rows[p] = row;
}
writeFileSync('docs/game-shape-weights.json', JSON.stringify({
  format: 'ccbs-game-shape-weights', version: 1, curve: DEFAULT_BELLY_CURVE,
  note: 'Her game skin\'s morph weights by name at each belly percent (0..200), her default body controls, standing; a name not listed at a percent is 0. Made by scripts/gameSkin/shapeTable.mts from src/sarahlab/gameSkin/gameShapes.ts. Between two percents, mix linearly.',
  weights: rows,
}, null, 1) + '\n');
const cols = ['belly', 'belly25', 'belly30', 'belly50', 'belly60', 'belly75', 'belly150', 'belly200', 'bellyUpper', 'breastGrow', 'bellyTilt'];
console.log(`| belly % | ${cols.map((c) => `\`${c}\``).join(' | ')} |`);
console.log(`|---|${cols.map(() => '---').join('|')}|`);
for (let p = 0; p <= 200; p += 10) console.log(`| ${p} | ${cols.map((c) => (rows[p][c] ? rows[p][c].toFixed(3) : '0')).join(' | ')} |`);
