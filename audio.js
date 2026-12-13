import { renderMusic } from './music.js'

let ctx, track, playing
let offset = 0
let music = false,
  sound = true
function tone(freq, duration, volume, type = 'sine', delay = 0, end = freq) {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function unlock() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
}
for (const name of ['pointerdown', 'keydown', 'click'])
  addEventListener(name, unlock, true)
const m = document.querySelector('#music'),
  s = document.querySelector('#sound')
m.classList.add('off')
m.onclick = () => {
  music = !music
  m.classList.toggle('off', !music)
  updateMusic()
}
s.onclick = () => {
  sound = !sound
  s.classList.toggle('off', !sound)
  fx('step')
}
const level = 0.82
function updateMusic() {
  if (!music || document.hidden) {
    if (!playing) return
    const { source, gain, started } = playing
    offset =
      (offset + ctx.currentTime - started) % (source.loopEnd - source.loopStart)
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.018)
    source.stop(ctx.currentTime + 0.1)
    playing = null
    return
  }
  track ??= renderMusic()
  if (playing) return
  const source = ctx.createBufferSource()
  source.buffer = track
  source.loop = true
  source.loopEnd = track.duration
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.gain.setTargetAtTime(level, ctx.currentTime, 0.025)
  source.connect(gain).connect(ctx.destination)
  playing = { source, gain, started: ctx.currentTime }
  source.start(ctx.currentTime, offset)
}
document.addEventListener('visibilitychange', updateMusic)

export function fx(name) {
  if (!sound || !ctx) return
  if (playing && (name === 'launch' || name === 'win')) {
    const volume = playing.gain.gain
    volume.cancelScheduledValues(ctx.currentTime)
    volume.setTargetAtTime(level * 0.32, ctx.currentTime, 0.04)
    volume.setTargetAtTime(level, ctx.currentTime + 0.85, 0.27)
  }
  if (name === 'launch') tone(95, 0.83, 0.15, 'triangle', 0, 1450)
  else if (name === 'fall') tone(520, 0.48, 0.12, 'triangle', 0, 94)
  else if (name === 'land') tone(170, 0.25, 0.25, 'sine', 0, 38)
  else if (name === 'bad') tone(165, 0.28, 0.09, 'triangle', 0, 80)
  else if (name === 'win')
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.5, 0.13, 'triangle', i * 0.095),
    )
  else tone(480, 0.14, 0.08, 'sine', 0, 840)
}
