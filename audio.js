import { renderMusic } from './music.js'

let ctx, track, playing, effects, noise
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
  osc.connect(gain).connect(effects)
  osc.start(t)
  osc.stop(t + duration)
}
function unlock() {
  if (!ctx) {
    ctx = new AudioContext()
    effects = ctx.createGain()
    effects.connect(ctx.destination)
  }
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
  effects.gain.setTargetAtTime(sound ? 1 : 0, ctx.currentTime, 0.006)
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

// Shape a shared noise sample into a short valve hiss or a sustained burn.
function exhaust(type, from, to, volume, delay, attack, hold, duration) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const source = ctx.createBufferSource()
  source.buffer = noise
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  const t = ctx.currentTime + delay
  filter.type = type
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + duration)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + attack)
  gain.gain.linearRampToValueAtTime(volume * 0.85, t + hold)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  source.connect(filter).connect(gain).connect(effects)
  source.start(t, Math.random() * 0.25)
  source.stop(t + duration)
}

function liftoff() {
  // Ignition kick, chamber rumble and jet wash as the ship recedes.
  tone(146, 0.36, 0.21, 'sine', 0, 39)
  exhaust('bandpass', 3800, 850, 0.32, 0, 0.01, 0.06, 0.32)
  exhaust('lowpass', 210, 95, 1.65, 0.035, 0.14, 0.74, 1.62)
  exhaust('bandpass', 480, 2100, 0.44, 0.08, 0.23, 0.81, 1.32)
  tone(290, 1.08, 0.046, 'triangle', 0.18, 1230)
}

export function fx(name) {
  if (!sound || !ctx) return
  if (playing && (name === 'launch' || name === 'win')) {
    const volume = playing.gain.gain
    volume.cancelScheduledValues(ctx.currentTime)
    volume.setTargetAtTime(level * 0.32, ctx.currentTime, 0.04)
    volume.setTargetAtTime(level, ctx.currentTime + 0.85, 0.27)
  }
  if (name === 'launch') liftoff()
  else if (name === 'ready') {
    exhaust('bandpass', 3100, 780, 0.16, 0.05, 0.025, 0.09, 0.42)
    tone(115, 0.34, 0.085, 'triangle', 0.1, 260)
  }
  else if (name === 'fall') tone(520, 0.48, 0.12, 'triangle', 0, 94)
  else if (name === 'land') tone(170, 0.25, 0.25, 'sine', 0, 38)
  else if (name === 'bad') tone(165, 0.28, 0.09, 'triangle', 0, 80)
  else if (name === 'win')
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, 0.5, 0.13, 'triangle', i * 0.095),
    )
  else tone(480, 0.14, 0.08, 'sine', 0, 840)
}
