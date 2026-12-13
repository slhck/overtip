import './style.css'
import {
  createIcons,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Music2,
  Volume2,
  CircleHelp,
  Undo2,
  RotateCcw,
  Lightbulb,
  Rotate3d,
  Box,
  X,
} from 'lucide'
import levels from './levels.js'
import { start, walk, tip, solve, directions, landing, reach } from './engine.js'
import { show, animate, launch, pick, rotate, localDirection } from './scene.js'
import { fx } from './audio.js'
createIcons({
  icons: {
    ChevronLeft,
    ChevronRight,
    LayoutGrid,
    Music2,
    Volume2,
    CircleHelp,
    Undo2,
    RotateCcw,
    Lightbulb,
    Rotate3d,
    Box,
    X,
  },
})
const $ = (id) => document.getElementById(id)
const dialog = document.querySelector('dialog'),
  section = document.querySelector('section')
for (const [x, y, w] of [
  [-8, 20, 30],
  [78, 10, 31],
  [62, 29, 12],
  [23, 9, 10],
  [-5, 55, 18],
  [82, 51, 25],
  [-15, 75, 53],
  [60, 78, 58],
  [25, 88, 45],
]) {
  $('sky').insertAdjacentHTML(
    'beforeend',
    `<svg class="cloud" style="left:${x}%;top:${y}%;width:${w}%;animation-delay:-${w}s" viewBox="0 0 400 150"><path id="c${y}" d="M37 132C-8 132 2 82 48 88Q59 37 119 58C153 -17 272 5 279 74Q338 41 357 101C405 100 408 132 360 132Z" fill="#d3f6ff"/><use href="#c${y}" y="-11" fill="white" style="filter:brightness(1.13)"/></svg>`,
  )
}
let index = 0,
  state,
  history = [],
  busy = false,
  won = false
const done = new Set()
try {
  for (const name of JSON.parse(localStorage.getItem('overtip-cleared') || '[]'))
    done.add(name)
} catch {
  /* Offline file storage can be disabled. */
}
const num = (i) => String(i + 1).padStart(2, '0')
function load(i) {
  if (busy) return
  dialog.close()
  index = (i + levels.length) % levels.length
  state = start(levels[index])
  history = []
  won = false
  const { name, par } = levels[index]
  const difficulty =
    par <= 3 ? 'Easy' : par <= 4 ? 'Medium' : par <= 6 ? 'Hard' : 'Expert'
  $('level').innerHTML = `${name}<small>Level ${num(index)} · ${difficulty}</small>`
  $('par').textContent = par
  render()
}
function render(message, focus) {
  show(state, fall, focus, history)
  $('count').textContent = history.length
  $('undo').disabled = !history.length
  $('notice').innerHTML = message || instructions()
}
function instructions() {
  if (won) return 'Cargo delivered!'
  const connected = reach(state)
  if (connected.has(levels[index].goal))
    return 'Tap the <strong>rocket</strong> to finish!'
  const canTip = (i) => directions.some((d) => landing(state.cells, i, d))
  const other = [...connected.keys()].some((i) => i !== state.robot && canTip(i))
  if (canTip(state.robot))
    return other
      ? 'Tap a <strong>stack</strong> to walk or an <strong>arrow</strong> to tip'
      : 'Tap an <strong>arrow</strong> to tip the stack'
  if (other) return 'Tap a connected stack to walk'
  return 'Stranded! <strong>Undo</strong> to try another route.'
}
async function fall(d) {
  if (busy || won) return
  const result = tip(state, d)
  if (!result) {
    fx('bad')
    return
  }
  busy = true
  fx('fall')
  await animate([], d)
  fx('land')
  const goal = levels[index].goal
  if (reach(result).has(goal) && !reach(state).has(goal)) fx('ready')
  history.push(state)
  state = result
  busy = false
  render()
}
async function go(i, hint) {
  if (busy || won) return
  const path = walk(state, i)
  if (!path) {
    fx('bad')
    $('notice').textContent = 'Walk only on connected cargo.'
    return
  }
  if (path.length) {
    busy = true
    fx('step')
    await animate(path)
    busy = false
    state = { ...state, robot: i }
  }
  won = i === levels[index].goal
  render(
    hint ? 'Tip in the <strong>highlighted</strong> direction' : null,
    hint,
  )
  if (won) {
    busy = true
    fx('launch')
    await launch()
    busy = false
    win()
  }
}
function popup(html) {
  section.innerHTML = html
  dialog.showModal()
}
function win() {
  done.add(levels[index].name)
  try {
    localStorage.setItem('overtip-cleared', JSON.stringify([...done]))
  } catch {
    /* Keep progress in memory. */
  }
  fx('win')
  popup(
    `<h2>Lift off!</h2><p style="text-align:center">Level ${num(index)} cleared in ${history.length} tips.<br>${history.length === levels[index].par ? 'Perfect route!' : 'Par is ' + levels[index].par + '.'}</p><button class="gold" id="advance">${index === levels.length - 1 ? 'All levels' : 'Next level'}</button>`,
  )
  $('advance').onclick = () =>
    index === levels.length - 1 ? choose() : load(index + 1)
  for (let i = 0; i < 80; i++) {
    const c = document.createElement('div')
    c.className = 'confetti'
    c.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;background:' +
      ['#ff577d', '#ffdf21', '#58ffc6', '#fff'][i % 4] +
      ';animation-delay:' +
      Math.random() +
      's'
    document.body.append(c)
    setTimeout(() => c.remove(), 3400)
  }
}
function choose() {
  if (busy) return
  popup(
    '<h2>Choose level</h2><div class="levels">' +
      levels
        .map(
          ({ name, par }, i) =>
            `<button title="${name}" class="${i === index ? 'active' : done.has(name) ? 'done' : ''}">${num(i)}${done.has(name) ? ' ✓' : ''}<small>${par} tips</small></button>`,
        )
        .join('') +
      '</div>',
  )
  section
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => load(i)))
}
$('choose').onclick = choose
$('close').onclick = () => dialog.close()
$('prev').onclick = () => load(index - 1)
$('next').onclick = () => load(index + 1)
$('restart').onclick = () => load(index)
$('undo').onclick = () => {
  if (!busy && history.length) {
    state = history.pop()
    won = false
    fx('step')
    render()
  }
}
$('hint').onclick = () => {
  if (busy || won) return
  const solution = solve(state)
  if (!solution) {
    const steps = history.length - history.findLastIndex((s) => solve(s))
    render(
      `No route left. <strong>Undo</strong> ${steps} ${steps === 1 ? 'tip' : 'tips'}.`,
    )
    return
  }
  const move = solution.path[0]
  if (move) go(move.robot, move.d)
  else render('Tap the <strong>rocket</strong> to finish!')
}
$('help').onclick = () =>
  !busy &&
  popup(`<h2>How to play</h2>
<p>Get the robot to the red rocket. Tap any connected crate to walk there for free. You can climb any height, but you can't cross a gap or walk diagonally.</p>
<p>Tap a yellow arrow to tip the stack you're on. You need one empty square per crate in the stack. You'll ride to the far end, leaving the old square empty.</p>
<p>Tap the rocket once connected. Par is the fewest tips possible. Hint walks you to the next stack and highlights a direction.</p>
<p>Arrow keys walk or tip. Z undoes, R resets, H hints. Use the cube for a bird’s-eye view.</p>`)
$('left').onclick = () => rotate(-1)
$('right').onclick = () => rotate(1)
$('top').onclick = () => rotate(0)
$('board').onclick = (e) => {
  const i = pick(e)
  if (i !== undefined) go(i)
}
addEventListener('keydown', (e) => {
  if (dialog.open || busy || e.ctrlKey || e.altKey || e.metaKey) return
  const n = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key)
  if (n >= 0 && !won) {
    e.preventDefault()
    const d = localDirection(n)
    const i = state.robot + d
    if (state.cells[i] && Math.abs((i % 6) - (state.robot % 6)) <= 1) go(i)
    else fall(d)
  }
  const action = { z: 'undo', r: 'restart', h: 'hint' }[e.key.toLowerCase()]
  if (action) $(action).click()
})
load(0)
