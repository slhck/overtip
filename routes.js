import levels from './levels.js'
import { directions } from './engine.js'
import { analyze } from './analysis.js'
const square = (i) => 'ABCDEF'[i % 6] + (1 + Math.floor(i / 6))
console.log(
  'Rows run north to south, columns west to east, before camera rotation.',
)
console.table(
  levels.map((level, i) => {
    const { path, visited, forks, wrong } = analyze(level)
    return {
      level: i + 1,
      name: level.name,
      tips: path.length,
      forks,
      wrong,
      discovered: visited,
      route: path
        .map(({ robot, d }) => square(robot) + '↑→↓←'[directions.indexOf(d)])
        .join(' '),
      rocket: square(level.goal),
    }
  }),
)
