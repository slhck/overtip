import levels from './levels.js'
import { start, solve, directions } from './engine.js'
const square = (i) => 'ABCDEF'[i % 6] + (1 + Math.floor(i / 6))
console.log(
  'Rows run north to south, columns west to east, before camera rotation.',
)
console.table(
  levels.map((level, i) => {
    const { path, visited } = solve(start(level))
    return {
      level: i + 1,
      tips: path.length,
      discovered: visited,
      route: path
        .map(({ robot, d }) => square(robot) + '↑→↓←'[directions.indexOf(d)])
        .join(' '),
      rocket: square(level.goal),
    }
  }),
)
