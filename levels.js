import { size } from './engine.js'

// Rows run north to south. Digits are heights, X is the rocket.
function level(name, par, square, rows) {
  const board = rows.join('')
  if (
    rows.length !== size ||
    rows.some((row) => row.length !== size || /[^.234X]/.test(row)) ||
    board.split('X').length !== 2 ||
    !/^[A-F][1-6]$/.test(square)
  ) throw new Error('Invalid board for ' + name)
  const robot = (Number(square[1]) - 1) * size + 'ABCDEF'.indexOf(square[0])
  const towers = []
  for (const [i, cell] of [...board].entries()) {
    if (cell !== '.' && cell !== 'X') towers.push([i, Number(cell)])
  }
  return { name, par, robot, towers, goal: board.indexOf('X') }
}

export default [
  level('Two Step', 2, 'C4', [
    '......',
    '....X.',
    '.3....',
    '..2...',
    '......',
    '......',
  ]),
  level('Switchback', 3, 'B4', [
    '....X.',
    '4.....',
    '..2...',
    '.3....',
    '......',
    '......',
  ]),
  level('Pit Stop', 3, 'B5', [
    '......',
    '......',
    '..22.X',
    '..2...',
    '.3....',
    '......',
  ]),
  level('Elbow Room', 3, 'C4', [
    '..X...',
    '......',
    '..23..',
    '..2...',
    '......',
    '......',
  ]),
  level('Ricochet', 4, 'B5', [
    '......',
    'X..2..',
    '....3.',
    '..2...',
    '.2....',
    '......',
  ]),
  level('Hairpin', 4, 'C3', [
    '.....X',
    '......',
    '..2..2',
    '....22',
    '...2..',
    '......',
  ]),
  level('Long Haul', 4, 'E4', [
    '.X....',
    '.....4',
    '...22.',
    '....2.',
    '......',
    '......',
  ]),
  level('Rush Hour', 4, 'C4', [
    '......',
    'X.....',
    '.333..',
    '..2...',
    '......',
    '......',
  ]),
  level('Round Trip', 5, 'A5', [
    '....X.',
    '......',
    '.3....',
    '..2.2.',
    '3.....',
    '...2..',
  ]),
  level('Drawbridge', 5, 'D6', [
    'X.....',
    '...24.',
    '...2..',
    '......',
    '..2...',
    '...2..',
  ]),
  level('Crossroads', 5, 'C6', [
    '...X..',
    '......',
    '...2..',
    '..2..2',
    '..23..',
    '..2...',
  ]),
  level('Zipper', 5, 'E4', [
    '......',
    'X.....',
    '.322..',
    '...22.',
    '......',
    '......',
  ]),
  level('Slingshot', 6, 'D6', [
    '......',
    'X.32..',
    '......',
    '....2.',
    '..2..2',
    '...2..',
  ]),
  level('Boomerang', 6, 'B5', [
    '...X..',
    '......',
    '.2.2..',
    '3..2..',
    '33....',
    '....4.',
  ]),
  level('Tight Knot', 6, 'E4', [
    '......',
    '.X....',
    '..32..',
    '..223.',
    '...2..',
    '......',
  ]),
  level('Skyline', 7, 'B6', [
    '.334.X',
    '......',
    '......',
    '3.2...',
    '...3..',
    '.3....',
  ]),
  level('Assembly Line', 7, 'B4', [
    '.X....',
    '....2.',
    '.23222',
    '.2....',
    '......',
    '......',
  ]),
  level('Forklift', 8, 'B5', [
    '...X..',
    '4.2.2.',
    '...2..',
    '..2...',
    '.3....',
    '.222..',
  ]),
  level('Split Shift', 8, 'A1', [
    '2....X',
    '..33..',
    '...2..',
    '32..2.',
    '...2..',
    '......',
  ]),
  level('Last Call', 9, 'D4', [
    'X...2.',
    '.32...',
    '.2.22.',
    '.222..',
    '......',
    '......',
  ]),
]
