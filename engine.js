export const size = 6
export const directions = [-size, 1, size, -1]
export function next(i, d) {
  const j = i + d
  return j < 0 ||
    j >= size * size ||
    (Math.abs(d) === 1 && Math.floor(i / size) !== Math.floor(j / size))
    ? -1
    : j
}
// 0 = gap, 1 = horizontal deck, 2..4 = upright, 5 = launch pad.
export function start({ robot, goal, towers }) {
  const cells = Array(size * size).fill(0)
  for (const [i, h] of towers) cells[i] = h
  cells[goal] = 5
  return { cells, robot }
}
export function reach({ cells, robot }) {
  const parent = new Map([[robot, null]])
  for (const i of parent.keys()) {
    for (const d of directions) {
      const j = next(i, d)
      if (cells[j] && !parent.has(j)) parent.set(j, i)
    }
  }
  return parent
}
export function walk(state, to) {
  const parent = reach(state)
  if (!parent.has(to)) return null
  const path = []
  for (let i = to; i !== state.robot; i = parent.get(i)) path.unshift(i)
  return path
}
export function landing(cells, i, d) {
  const h = cells[i]
  if (!(h >= 2 && h <= 4) || !directions.includes(d)) return null
  const tiles = []
  for (let n = 0; n < h; n++) {
    i = next(i, d)
    if (i === -1 || cells[i]) return null
    tiles.push(i)
  }
  return tiles
}
export function tip(state, d) {
  const tiles = landing(state.cells, state.robot, d)
  if (!tiles) return null
  const cells = state.cells.slice()
  cells[state.robot] = 0
  for (const j of tiles) cells[j] = 1
  return { cells, robot: tiles.at(-1) }
}
// Each BFS edge combines a free walk and one irreversible tip.
export function solve(initial) {
  const seen = new Set(),
    queue = []
  function enqueue(state, path) {
    const component = [...reach(state).keys()]
    const key = state.cells.join('') + '@' + Math.min(...component)
    if (seen.has(key)) return
    seen.add(key)
    queue.push({ state, path, component })
  }
  enqueue(initial, [])
  for (const { state, path, component } of queue) {
    if (component.some((i) => state.cells[i] === 5))
      return { path, visited: seen.size }
    for (const robot of component) {
      for (const d of directions) {
        const child = tip({ ...state, robot }, d)
        if (child) enqueue(child, [...path, { robot, d }])
      }
    }
  }
  return null
}
