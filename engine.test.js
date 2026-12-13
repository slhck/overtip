import test from 'node:test'
import assert from 'node:assert/strict'
import { start, walk, tip, solve, landing } from './engine.js'
import levels from './levels.js'
import { analyze } from './analysis.js'

// Independent bounded search. Track exact foot positions, using coordinate
// pairs for bounds and zero-cost individual steps instead of components.
function shorter({ cells, robot }, budget, seen = new Map()) {
  if (cells[robot] === 5) return true
  const key = cells.join('') + '/' + robot
  if (seen.get(key) >= budget) return false
  seen.set(key, budget)
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const at = (n) => {
      const x = (robot % 6) + dx * n,
        y = Math.floor(robot / 6) + dy * n
      return x < 0 || x >= 6 || y < 0 || y >= 6 ? -1 : y * 6 + x
    }
    if (cells[at(1)]) {
      if (shorter({ cells, robot: at(1) }, budget, seen)) return true
    } else if (budget && cells[robot] > 1) {
      const run = Array.from({ length: cells[robot] }, (_, i) => at(i + 1))
      if (run.some((j) => cells[j] !== 0)) continue
      const copy = cells.slice()
      copy[robot] = 0
      for (const j of run) copy[j] = 1
      if (shorter({ cells: copy, robot: run.at(-1) }, budget - 1, seen))
        return true
    }
  }
  return false
}
test('level names identify progress and par never decreases', () => {
  assert.equal(new Set(levels.map((l) => l.name)).size, levels.length)
  for (let i = 1; i < levels.length; i++)
    assert.ok(levels[i].par >= levels[i - 1].par)
})
for (const [i, level] of levels.entries()) {
  test(level.name + ' has one route, a false start and no spare stacks', () => {
    const { wins, wrong, spare } = analyze(level)
    assert.equal(wins, 1)
    assert.ok(wrong >= 2, 'a wrong opening should still allow another tip')
    assert.ok(level.towers.length <= level.par + 1)
    assert.deepEqual(spare, [])
  })
  test(
    'Level ' + (i + 1) + ' is solvable in exactly ' + level.par + ' tips',
    () => {
      let s = start(level)
      assert.equal(s.cells.filter(Boolean).length, level.towers.length + 1)
      assert.ok(level.towers.some(([i]) => i === s.robot))
      assert.ok(level.towers.every(([, h]) => [2, 3, 4].includes(h)))
      const result = solve(s)
      assert.ok(result)
      assert.equal(result.path.length, level.par)
      assert.equal(shorter(s, level.par - 1), false)
      for (const { robot, d } of result.path) {
        assert.ok(walk(s, robot))
        s = tip({ ...s, robot }, d)
        assert.ok(s)
      }
      assert.ok(walk(s, level.goal))
    },
  )
}
test('no diagonals, jumps or row wrapping', () => {
  const s = start({
    robot: 5,
    goal: 6,
    towers: [
      [5, 2],
      [10, 2],
      [17, 3],
    ],
  })
  for (const i of [6, 10, 17]) assert.equal(walk(s, i), null)
  for (const d of [1, -6, 5, 6]) assert.equal(tip(s, d), null)
})
test('fall clears the origin, covers the run and preserves the input', () => {
  const s = start({ robot: 1, goal: 5, towers: [[1, 3]] })
  const t = tip(s, 1)
  assert.deepEqual(t.cells.slice(0, 6), [0, 0, 1, 1, 1, 5])
  assert.equal(t.robot, 4)
  assert.equal(s.cells[1], 3)
  assert.equal(tip(t, 6), null)
  assert.equal(solve(t).path.length, 0)
})
test('occupied cells block falls even at the far end', () => {
  const s = start({ robot: 0, goal: 3, towers: [[0, 3]] })
  assert.equal(landing(s.cells, 0, 1), null)
  assert.equal(solve(s), null)
})
test('identical layouts can have disconnected components', () => {
  const s = start({
    robot: 0,
    goal: 35,
    towers: [
      [0, 2],
      [34, 2],
    ],
  })
  assert.equal(solve(s), null)
  assert.deepEqual(solve({ ...s, robot: 34 }).path, [])
})
test('analysis flags an isolated spare stack and an immediate dead end', () => {
  const result = analyze({
    robot: 0,
    goal: 3,
    towers: [[0, 2], [35, 2]],
  })
  assert.deepEqual(result.spare, [[35, 2]])
  assert.equal(result.forks, 0)
  assert.equal(result.wrong, 1)
})
test('analysis counts both ways around a diagonal gap', () => {
  const result = analyze({ robot: 0, goal: 7, towers: [[0, 2]] })
  assert.equal(result.wins, 2)
  assert.equal(result.wrong, 0)
})
