# Overtip

A single-player 3D puzzle game inspired by [TipOver](https://world-of-board-games.com.sg/docs/TipOver.pdf). Tip over stacks of crates to get the robot to the rocket in as few moves as possible.

**[Play Overtip](https://slhck.info/overtip/)**

![The first level of Overtip, with the robot on a yellow stack beside a green one](screenshot.png)

## Features

- 20 puzzles, from two to nine tips
- Hints based on your current position
- Mouse, touch and keyboard controls
- Rotatable board with an optional top-down view
- Music and sound effects you can switch on and off separately

## Requirements and installation

All you need to play is a browser with WebGL 2 support. To play offline, save [the game](https://slhck.info/overtip/index.html) as an HTML file and open it in your browser.

To run Overtip from source, install Node.js 24 and pnpm 12.16.0, then run these commands in the project directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed in the terminal.

## How to play

1. Click or tap a crate to walk to it. You can climb stacks of any height, but you can't cross gaps or walk diagonally.
2. Click a yellow arrow to tip the stack you're standing on. You need one empty square per crate in that direction. Hover over an arrow to see where the stack will land.
3. The robot rides the stack to the far end, leaving a gap where it stood. Keep tipping stacks until you can walk to the rocket, then click it to finish.

Only tips count as moves. **Par** is the fewest tips you need to finish a level. You can walk to another stack before your first tip, and sometimes it pays to leave a stack standing.

If you get stuck, **Hint** shows the next tip or tells you how many tips to undo.

You can also use the keyboard.

- **Arrow keys** walk one square or tip the stack in that direction.
- **H** walks you to the next stack on a shortest route and highlights the direction to tip it.
- **Z** undoes the last tip and any walking since then.
- **R** resets the level.

See [DEVELOPMENT.md](DEVELOPMENT.md) for build instructions, tests, level generation and an explanation of the solver.

## License

Copyright (c) Werner Robitza. Licensed under the [MIT License](LICENSE).
