// "Cloud Cargo" — 32 bars in F, with lightly swung eighths.
const beat = 60 / 108
const bar = 4 * beat
const rate = 32000

// Bass root, fifth and right-hand electric piano voicing.
const chords = {
  F: [41, 48, 57, 60, 62, 67],
  A7: [45, 40, 55, 61, 64, 69],
  Dm: [38, 45, 53, 60, 64, 69],
  Cm: [36, 43, 58, 62, 63, 67],
  F7: [41, 48, 57, 60, 63, 67],
  Bb: [34, 41, 57, 62, 65, 72],
  Bbm: [34, 41, 55, 61, 65, 72],
  Gm: [43, 38, 58, 62, 65, 69],
  C7: [36, 43, 58, 62, 64, 69],
  Am: [45, 40, 55, 60, 64, 71],
  D7: [38, 45, 54, 60, 64, 69],
  G7: [43, 38, 53, 59, 62, 69],
}

// Each row holds one bar. A second chord takes over on beat three.
// Melody pitches are MIDI notes. Zeros leave space for the rhythm section.
const theme = [
  ['F', 72, 0, 69, 72, 0, 74, 0, 77],
  ['A7', 76, 0, 0, 73, 0, 69, 0, 0],
  ['Dm', 0, 69, 72, 74, 0, 76, 77, 0],
  ['Cm F7', 79, 0, 75, 0, 0, 72, 0, 69],
  ['Bb', 74, 0, 0, 72, 0, 69, 70, 0],
  ['Bbm', 0, 67, 70, 73, 0, 72, 0, 0],
  ['F D7', 69, 0, 67, 65, 0, 66, 69, 0],
  ['Gm C7', 67, 0, 0, 0, 0, 64, 67, 69],
]
const score = [
  ...theme,
  theme[0],
  ['A7', 76, 0, 0, 73, 0, 76, 0, 79],
  ['Dm', 77, 0, 76, 74, 0, 72, 0, 69],
  ['Cm F7', 0, 67, 70, 72, 0, 75, 0, 72],
  theme[4],
  theme[5],
  ['F C7', 69, 0, 72, 0, 67, 0, 64, 0],
  ['F', 65, 0, 0, 0, 0, 0, 0, 0],
  ['Am', 0, 64, 67, 0, 71, 0, 72, 0],
  ['D7', 69, 0, 0, 66, 0, 64, 0, 0],
  ['Gm', 0, 65, 69, 0, 72, 0, 74, 0],
  ['C7', 70, 0, 0, 67, 0, 64, 0, 0],
  ['Am D7', 72, 0, 71, 69, 0, 66, 0, 69],
  ['G7', 71, 0, 74, 0, 0, 77, 0, 0],
  ['Gm', 0, 77, 74, 72, 0, 70, 69, 0],
  ['C7', 67, 0, 0, 0, 0, 0, 67, 69],
  ...theme.slice(0, 4),
  ['Bb', 74, 0, 77, 81, 0, 79, 77, 0],
  ['Bbm', 0, 73, 77, 0, 0, 75, 73, 0],
  ['F D7', 72, 0, 69, 65, 0, 66, 69, 72],
  ['Gm C7', 70, 0, 69, 67, 0, 0, 0, 0],
]

const hz = (note) => 440 * 2 ** ((note - 69) / 12)

// Cache the short instrument samples, then mix them into one stereo loop.
// Wrap the tails of notes and echoes across the loop boundary.
export function renderMusic() {
  const size = Math.round(score.length * bar * rate)
  const buffer = new AudioBuffer({
    numberOfChannels: 2,
    length: size,
    sampleRate: rate,
  })
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)
  const keys = -0.25,
    lead = 0.13,
    center = 0,
    brushes = 0.34
  const samples = new Map()
  function instrument(freq, duration, type, slide, attack) {
    const key = [freq, duration, type, slide, attack].join('/')
    if (samples.has(key)) return samples.get(key)
    const data = new Float32Array(Math.round(duration * rate))
    let phase = 0,
      seed = 43,
      previous = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate
      let value
      if (freq) {
        const pitch = slide
          ? freq * (slide / freq) ** Math.min(1, t / 0.085)
          : freq
        phase = (phase + pitch / rate) % 1
        value =
          type === 'triangle'
            ? 1 - 4 * Math.abs(phase - 0.5)
            : Math.sin(2 * Math.PI * phase)
      } else {
        seed = (seed * 16807) % 2147483647
        const noise = seed / 1073741824 - 1
        value = (noise - previous) * 0.65
        previous = noise
      }
      const envelope =
        t < attack
          ? t / attack
          : Math.exp((-6.2 * (t - attack)) / (duration - attack))
      data[i] = value * envelope * Math.min(1, (data.length - i) / 100)
    }
    samples.set(key, data)
    return data
  }
  function mix(sample, time, volume, pan) {
    const start = Math.round(time * rate)
    const l = volume * Math.sqrt(1 - pan),
      r = volume * Math.sqrt(1 + pan)
    for (let i = 0; i < sample.length; i++) {
      const index = (start + i) % size
      left[index] += sample[i] * l
      right[index] += sample[i] * r
    }
  }
  function sound(bus, t, freq, volume, duration, type = 'sine', slide) {
    const sample = instrument(
      freq,
      duration,
      type,
      slide,
      bus === keys ? 0.014 : 0.004,
    )
    mix(sample, t, volume, bus)
    if (bus === lead) mix(sample, t + beat * 0.75, volume * 0.16, -0.4)
  }
  for (let n = 0; n < score.length; n++) {
    const [names, ...melody] = score[n]
    const [first, second = first] = names.split(' ').map((name) => chords[name])
    const bridge = n >= 16 && n < 24
    const sparse = n === 15 || n === 23 || n === 31
    for (let j = 0; j < 8; j++) {
      const t = n * bar + (j / 2 + (j % 2) * 0.075) * beat
      const chord = j < 4 ? first : second
      const note = melody[j]
      if (note) {
        const f = hz(note)
        const v = j % 2 ? 0.098 : 0.125
        const length = melody[j + 1] ? 0.48 : 1.05
        sound(lead, t, f, v, length, bridge ? 'triangle' : 'sine')
        sound(lead, t, f * 2, v * 0.3, 0.32)
        sound(lead, t, f * 4.01, v * 0.21, 0.115)
      }
      if (sparse && j > 3) continue

      // Offbeat piano chords, with a slight roll between the notes.
      const accents = bridge ? [0, 5] : n % 2 ? [1, 4, 7] : [0, 3, 5]
      if (accents.includes(j)) {
        chord.slice(2).forEach((pitch, k) => {
          const time = t + k * 0.006
          sound(keys, time, hz(pitch), 0.033, j % 2 ? 0.68 : 1.1, 'triangle')
          sound(keys, time, hz(pitch) * 2.003, 0.009, 0.25)
        })
      }
      if (j === 0 || j === 4 || (j === 7 && n % 2)) {
        const pitch = chord[j === 4 && first === second ? 1 : 0]
        const f = hz(pitch + (j === 7 ? 12 : 0))
        const len = j === 7 ? 0.34 : 1.15
        sound(center, t, f, 0.15, len, 'triangle')
        sound(center, t, f * 2, 0.05, len * 0.6)
      }
      if (j === 0 || (!bridge && j === 4))
        sound(center, t, 155, 0.17, 0.32, 'sine', 52)
      if (j === 2 || j === 6) {
        sound(center, t + 0.009, 0, 0.064, 0.16)
        sound(center, t + 0.009, 370, 0.045, 0.092, 'sine', 230)
      }
      if (!bridge || j % 2)
        sound(brushes, t, 0, j % 2 ? 0.056 : 0.026, j === 7 ? 0.17 : 0.085)
    }
  }
  return buffer
}
