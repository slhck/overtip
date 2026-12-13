// Explore variations on a specific layout by relocating one stack.
import levels from './levels.js'
import { start } from './engine.js'
import { analyze } from './analysis.js'

const level = levels[Number(process.argv[2] || 1) - 1]
if (!level) throw new Error('Choose a level from 1 to ' + levels.length)
const { cells } = start(level)
for (const [index, [from]] of level.towers.entries()) {
  for (const [to, occupied] of cells.entries()) {
    if (occupied) continue
    for (const height of [2, 3, 4]) {
      const towers = level.towers.with(index, [to, height])
      const robot = level.robot === from ? to : level.robot
      const result = analyze({ ...level, towers, robot })
      if (!result || result.wins !== 1 || result.wrong < 2 || result.spare.length)
        continue
      const { path, forks, wrong } = result
      if (towers.length > path.length + 1) continue
      console.log(
        JSON.stringify({ from, to, height, par: path.length, forks, wrong, path }),
      )
    }
  }
}
