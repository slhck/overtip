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

[check.js](check.js) plays through the first level in Chromium at desktop and phone viewport sizes. It exercises hints, undo, keyboard controls and level navigation.

## Adding levels

Run `node generate.js` to print randomly generated, solvable boards as JSON lines. The generator leaves [levels.js](levels.js) unchanged. To add a board, copy its `robot`, `goal`, `towers` and `par` fields into the array in that file. Run `pnpm test` to verify the new level.

For example, the first level looks like this.

```json
{
  "robot": 25,
  "goal": 4,
  "towers": [[25, 2], [28, 3], [12, 4], [8, 2], [11, 2]],
  "par": 2
}
```

Each tower is a pair of `[cell, height]`. Cells are numbered from 0 (A1) to 35 (F6), going left to right across each row. The robot starts on the two-crate stack at B5.

Run `pnpm solve` to print one shortest route per level. For the first level, the route is `B5→ E5↑`. Tip east to cover C5 and D5, then walk to E5. Tip north to cover E4, E3 and E2. The rocket is one step away on E1.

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

Par measures the length of the shortest solution. The number of states reported by `pnpm solve` also depends on the order in which the solver tries moves. For example, the solver discovers 119 states on level 11 (five tips) and 53 on level 17 (seven tips).

When comparing puzzles with the same par, consider how many wrong turns look promising and how long it takes to notice a mistake. Useful playtest measures include median solve time without hints, resets and hint use.
