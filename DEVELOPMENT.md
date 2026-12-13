# Overtip development

Follow the [installation instructions](README.md#requirements-and-installation) to set up the development server. To build the standalone game, run `pnpm build`. Vite bundles the JavaScript, CSS and fonts into `dist/index.html`.

On pushes to `master`, [GitHub Actions](.github/workflows/deploy.yml) runs the unit tests, builds the game and publishes `dist/` to [GitHub Pages](https://slhck.info/overtip/).

[main.js](main.js) handles input, level progress and undo. [scene.js](scene.js) draws the board and animates the pieces with Three.js. [audio.js](audio.js) handles playback and sound effects. [music.js](music.js) synthesizes the soundtrack on demand using Web Audio.

## Running the tests

Run `pnpm test` to check the movement rules and every level's par. For each level, [engine.test.js](engine.test.js) replays the solver's route and verifies that the robot can walk to the rocket. A separate search tries to finish in at most one tip less than par. It tracks individual steps and uses its own bounds and collision checks.

To test the standalone build, install Chromium once and run the browser checks.

```sh
pnpm exec playwright install chromium
pnpm check
```

[check.js](check.js) plays through the first level in Chromium at desktop and phone viewport sizes. It takes a wrong turn, asks for a hint, undoes the mistake and finishes the board. It also checks the completion mark and wraps from the final level to the first.

## Adding levels

Each entry in [levels.js](levels.js) gives a unique name, par, starting square and six rows. A dot marks a gap, a digit gives the stack height and `X` marks the rocket. Columns run from A to F and rows from 1 to 6, starting in the top left before rotating the camera. The game saves completion by name, so you can reorder levels without moving the check marks.

```js
level('Two Step', 2, 'C4', [
  '......',
  '....X.',
  '.3....',
  '..2...',
  '......',
  '......',
])
```

Try to build a tempting mistake into the layout. In Two Step, tipping north from C4 puts you closer to the rocket and lets you climb onto B3. But the fallen stack now occupies C3, blocking the eastward fall you need. Tipping west from C4 also connects you to B3 and leaves the runway clear.

Run `node generate.js 3` to explore variations on level 3. It moves one stack to an empty square, tries each height and prints candidates as JSON lines. If the starting stack moves, the robot moves with it. Cell indices run from 0 (A1) to 35 (F6) in row order. The script leaves the level file untouched.

Run `pnpm test` after editing a board. Each puzzle must have one winning sequence of tips and at least one wrong opening that allows a second tip. At most one stack may remain upright. If it does, the tests check that removing it makes the puzzle unsolvable.

## How the solver works

[engine.js](engine.js) stores the board as an array of 36 integers and tracks the robot's cell separately.

- `0` is an empty square.
- `1` is a fallen crate.
- `2`, `3` and `4` are the heights of standing stacks.
- `5` is the rocket.

All fallen crates behave the same way, so only the renderer needs to know their original colors.

Walking is free and reversible. A flood fill finds every cell the robot can walk to. From each reachable stack, the solver tries tipping in all four directions. A legal tip clears the original cell, fills the landing squares and moves the robot to the far end.

Each edge in the search represents one tip. Breadth-first search therefore finds the minimum number of tips needed to reach the rocket on foot. The player still has to walk there to finish.

To avoid visiting equivalent positions twice, the solver combines the board contents with the lowest cell index the robot can reach. Two positions on the same connected set of crates share a key. Positions on separate islands have different keys, even when the crates are in exactly the same places.

## Estimating difficulty

Run `pnpm solve` to print the routes and compare puzzles. Par measures solution length. To see where players have to plan ahead, [analysis.js](analysis.js) also explores every sequence of tips until the rocket is reachable or no tips remain.

- `forks` counts positions along the winning route where at least two choices allow another tip. This excludes moves that immediately strand the robot.
- `wrong` gives the longest sequence that starts with a losing tip, including that first tip.
- `discovered` counts distinct states the breadth-first solver found before returning a solution. It depends on move order.

For example, Switchback and Pit Stop both take three tips. Switchback has one fork and Pit Stop has two. In Last Call, a wrong opening can keep you busy for eight tips. The game only announces that you're stranded when no moves remain. Asking for a hint runs the solver and can reveal a mistake earlier.

These are design checks. To measure how hard a level feels, compare unaided solve times, resets and hint use in playtests.
