import { start, solve } from './engine.js'
const counts = {}
for (let n = 0; n < 60000; n++) {
  const pool = Array.from({ length: 36 }, (_, i) => i)
  const pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
  const goal = pick(),
    towers = Array.from({ length: 6 + Math.floor(Math.random() * 7) }, () => [
      pick(),
      Math.random() < 0.66 ? 2 : Math.random() < 0.8 ? 3 : 4,
    ])
  const robot = towers[0][0]
  if (
    goal > 17 ||
    robot < 18 ||
    towers.some(([i, h]) => i === goal + 6 || (i === goal + 12 && h > 2))
  )
    continue
  const level = { robot, goal, towers }
  const result = solve(start(level))
  if (!result) continue
  const par = result.path.length
  if (par < 2 || counts[par] >= 50 || towers.length > par + 6) continue
  counts[par] = (counts[par] || 0) + 1
  console.log(JSON.stringify({ ...level, par, ...result }))
}
