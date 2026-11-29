# Rubik's Cube solver — make.fun rubiks-cube-solver-01-run-20261129

One program, `main.ts`, answers a set of 10 scrambled 3x3x3 cubes in one run
of at most 60 seconds. Each cube arrives as `cube.txt` (54 facelets,
Kociemba order U R F D L B); the answer is `solution.txt`, a move string in
the half-turn metric, as short as possible.

## How it works

The solver is min2phase (cs0x7f) — an optimized Kociemba two-phase search —
vendored as `min2phase.js` (see `THIRD_PARTY_NOTICES.md`, dual GPLv3/MIT,
used here under MIT). `main.ts` (my own code) drives it:

- `initFull()` builds the pruning tables once, shared by all 10 cubes.
- Each cube is solved with `maxDepth 21, probeMin 10000`: the search keeps
  probing for shorter solutions instead of stopping at the first 21-move
  answer, and tries 3 axes × forward/inverse internally.
- Cubes still at ≥ 18 moves get a second pass at `probeMin 30000`, keeping
  the shorter answer.
- If a cube finds no solution at that budget (min2phase answers `"Error 7"`),
  it is retried at `probeMin 0`, which always finds a ≤21-move solution.
- The search is deterministic — fixed parameters, no clock, no randomness in
  the solve path — so two runs write identical bytes.

## Measured on the kit's practice set (local gate)

| Solver | Score / 1,000,000 | Time |
| --- | --- | --- |
| House baseline, two-phase 1.0.0 (`first: true`, maxLength 22) | 564,967 | 2.3 s |
| This entry, maxDepth 21 / probeMin 10000 (single pass) | 797,483 | ~7.3 s solve (+0.3 s init) |
| This entry, two-stage (10000, then 30000 for ≥ 18 moves) | **810,338** | ~15.6 s solve (+0.3 s init) |
| This entry, maxDepth 21 / probeMin 0 (fallback only) | 641,764 | 0.1 s |
| Rejected: probeMin 100000 | 823,193 | ~70 s — past the 60 s wall |
| Rejected: maxDepth 17 search | — | minutes per set, no solution in budget |

Practice-set solutions are 15–19 moves against par 14–16 (scramble length
16–18, par = length − 2). Score per cube is `200 + 800 × min(1, par/moves)²`.

Local gate: run twice on the practice set, `diff -r` identical;
kit scorer `passed: 1, answered: 10/10`. Repository size ≈ 45 KB, far under
the 1 MiB cap.

## Run it

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22, no dependencies, nothing installed before the run.
