export const instruments = {
  violin: { name: '小提琴', strings: [55, 62, 69, 76], initial: 69 },
  viola: { name: '中提琴', strings: [48, 55, 62, 69], clef: 'alto' },
  cello: { name: '大提琴', strings: [36, 43, 50, 57], clef: 'bass' },
  doubleBass: { name: '低音提琴', strings: [28, 33, 38, 43], clef: 'bass' },
  guitar: { name: '吉他', strings: [40, 45, 50, 55, 59, 64], head: 'guitar' },
  bass: { name: '贝斯', strings: [28, 33, 38, 43], head: 'guitar', clef: 'bass' },
  ukulele: { name: '尤克里里', strings: [67, 60, 64, 69], head: 'guitar' },
  erhu: { name: '二胡', strings: [62, 69], head: 'erhu' },
  free: { name: '自由测音', initial: 69 }
}

export const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const keys = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const solfege = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const degrees = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]
export const mod = (n, divisor) => ((n % divisor) + divisor) % divisor
export const frequency = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12)
export const pitch = (hz, a4 = 440) => 69 + 12 * Math.log2(hz / a4)
export const octave = midi => Math.floor(midi / 12) - 1
export const noteName = midi => notes[mod(midi, 12)] + octave(midi)
export function closest(value, choices, previous) {
  const next = choices
    ? choices.reduce((a, b) => Math.abs(value - a) <= Math.abs(value - b) ? a : b)
    : Math.round(value)
  const margin = choices ? 0.25 : 0.07
  if (previous != null && Math.abs(value - previous) < Math.abs(value - next) + 2 * margin) return previous
  return next
}

export function degree(midi, tonic) {
  const relative = midi - (60 + tonic)
  const pc = mod(relative, 12)
  return { index: degrees[pc], sharp: notes[pc].length > 1, dots: Math.floor(relative / 12) }
}

export function staffPosition(midi, clef) {
  const pc = mod(midi, 12)
  const steps = 7 * (octave(midi) - 4) + degrees[pc]
  const center = { treble: 6, alto: 0, bass: -6 }[clef]
  let offset = steps - center
  let shift = 0
  while (Math.abs(offset) > 10) {
    shift += Math.sign(offset)
    offset -= 7 * Math.sign(offset)
  }
  return { offset, shift, sharp: notes[pc].length > 1 }
}
