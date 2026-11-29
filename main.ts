// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261129.
//
// Strategy: min2phase (cs0x7f) — an optimized Kociemba two-phase search —
// with the pruning tables built once (initFull) and shared by all 10 cubes.
// Each cube is solved with a high probe budget (probeMin 10000, maxDepth 21),
// so the search keeps looking for shorter solutions instead of stopping at
// the first 21-move answer the house baseline (two-phase 1.0.0, first: true)
// returns. The search tries 3 axes x forward/inverse (built into min2phase)
// and is deterministic: fixed parameters, no clock, no randomness in the
// solve path, so two runs write identical bytes.
//
// Fallback: if a cube finds no solution at the high probe budget (returns
// "Error 7/8"), retry it at probeMin 0, which always finds a <=21-move
// solution for a valid cube. Every instance is answered.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=../kit/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
// Scoring (kit scorer): run program/scorer/score.ts with
//   MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=../kit/practice/reference
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// min2phase.js: vendored third-party solver, cs0x7f, dual GPLv3/MIT (see
// THIRD_PARTY_NOTICES.md). CommonJS module, loaded via createRequire.
const min2phase = require('./min2phase.js');

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Search settings, tuned on the practice set (see README.md):
//   pass 1: maxDepth 21, probeMin 10000 for every cube;
//   pass 2: maxDepth 21, probeMin 30000 only for cubes still at >= 18 moves,
//           keeping the shorter answer.
//   -> 810,338 / 1,000,000 in ~15.6 s locally, vs house baseline
//      two-phase 1.0.0 at 564,967 in 2.3 s. (Single pass at probeMin 10000
//      alone scores 797,483 in ~7.3 s; probeMin 100000 reaches 823,193 but
//      needs ~70 s, past the 60 s wall, so it is not used.)
const MAX_DEPTH = 21;
const PROBE_MAX = 1e9;
const PROBE_MIN = 10000;
const PROBE_MIN_HARD = 30000;
const HARD_THRESHOLD = 18;

min2phase.initFull();
const search = new min2phase.Search();

function normalize(sol: string): string {
  return sol.trim().split(/\s+/).join(' ');
}

function movesOf(sol: string): number {
  return sol === '' ? 99 : sol.trim().split(/\s+/).length;
}

function solveCube(facelets: string): string {
  let sol: string = search.solution(facelets, MAX_DEPTH, PROBE_MAX, PROBE_MIN);
  if (typeof sol !== 'string' || sol.startsWith('Error')) {
    sol = search.solution(facelets, MAX_DEPTH, PROBE_MAX, 0);
  }
  if (typeof sol !== 'string' || sol.startsWith('Error')) return '';
  sol = normalize(sol);
  // Second pass on the hard cubes only: a deeper probe budget sometimes
  // finds a shorter solution; keep whichever is shorter.
  if (movesOf(sol) >= HARD_THRESHOLD) {
    const sol2: string = search.solution(facelets, MAX_DEPTH, PROBE_MAX, PROBE_MIN_HARD);
    if (typeof sol2 === 'string' && !sol2.startsWith('Error') && movesOf(sol2) < movesOf(sol)) {
      sol = normalize(sol2);
    }
  }
  return sol;
}

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const sol = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), sol + '\n');
}
