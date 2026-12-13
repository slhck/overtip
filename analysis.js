import { directions, reach, solve, start, tip } from './engine.js'

// A tip consumes a stack, so the tree is finite. Keep different tip orders
// separate even if they reach the same board. Walking routes don't count.
function explore(state) {
  const component = [...reach(state).keys()]
  if (component.some((i) => state.cells[i] === 5))
    return { wins: 1, depth: 0, forks: 0 }

  let wins = 0,
    depth = 0,
    forks = 0,
    wrong = 0,
    continuing = 0
  for (const robot of component) {
    for (const d of directions) {
      const child = tip({ ...state, robot }, d)
      if (!child) continue
      const branch = explore(child)
      wins += branch.wins
      depth = Math.max(depth, 1 + branch.depth)
      if (branch.depth) continuing++
      if (branch.wins) forks = branch.forks
      else wrong = Math.max(wrong, 1 + branch.depth)
    }
  }
  // Count choices on the unique solution where two or more moves
  // leave at least one further tip available.
  if (wins === 1 && continuing >= 2) forks++
  return { wins, depth, forks, wrong }
}

export function analyze(level) {
  const initial = start(level)
  const solution = solve(initial)
  if (!solution) return null
  const { wins, forks, wrong } = explore(initial)
  const tipped = new Set(solution.path.map(({ robot }) => robot))
  const spare = level.towers.filter(([i]) => {
    if (tipped.has(i) || i === level.robot) return false
    const cells = initial.cells.slice()
    cells[i] = 0
    return solve({ ...initial, cells }) !== null
  })
  return { ...solution, wins, forks, wrong, spare }
}
