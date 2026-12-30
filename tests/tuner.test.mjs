import test from 'node:test'
import assert from 'node:assert/strict'
import { makeDetector, smoother } from '../pitch.js'
import { drawStaff } from '../graphics.js'
import { frequency, pitch, noteName, degree, staffPosition, instruments, closest } from '../music.js'

function tone(hz, rate, harmonics = [1], decay = 0) {
  const samples = new Float32Array(2 ** Math.ceil(Math.log2(rate * 0.12)))
  for (let i = 0; i < samples.length; i++) {
    const phase = 2 * Math.PI * hz * i / rate
    harmonics.forEach((amp, n) => { samples[i] += amp * Math.sin(phase * (n + 1)) * Math.exp(-decay * i / rate) })
  }
  return samples
}

function check(detector, hz, rate, harmonics, decay) {
  const result = detector(tone(hz, rate, harmonics, decay))
  const error = 1200 * Math.log2(result / hz)
  assert.ok(Math.abs(error) < 2, `${hz} Hz @ ${rate}: ${result} (${error} cents)`)
}

test('chromatic range, detuned and reference frequencies', () => {
  for (const rate of [44100, 48000, 96000]) {
    const detect = makeDetector(rate)
    for (let midi = 21; midi <= 108; midi++) check(detect, frequency(midi), rate)
    for (const hz of [25, 41.2, 110.41, 442, 415.3, 878, 4290]) check(detect, hz, rate)
  }
})

test('bowed and plucked strings, decaying tones', () => {
  const detect = makeDetector(48000)
  for (const { strings } of Object.values(instruments)) {
    for (const note of strings ?? []) {
      check(detect, frequency(note), 48000, [0.25, 0.5, 0.22, 0.11, 0.08])
      check(detect, frequency(note), 48000, [0.5, 0.2, 0.1], 12)
    }
  }
})

test('silence, constant offset, and noise', () => {
  const detect = makeDetector(48000)
  const buffer = new Float32Array(8192)
  assert.equal(detect(buffer), null)
  assert.equal(detect(buffer.fill(0.2)), null)
  let seed = 3
  assert.equal(detect(buffer.map(() => (seed = (seed * 16807) % 2147483647) / 2147483647)), null)
})

test('outliers and new notes after a pause', () => {
  const filter = smoother()
  assert.equal(filter(440, 0), 440)
  assert.equal(filter(440, 33), 440)
  assert.equal(filter(880, 66), 440)
  assert.equal(filter(220, 99), 440)
  assert.equal(filter(220, 132), 440)
  assert.equal(filter(220, 165), 440)
  assert.equal(filter(659, 198), 440)
  assert.equal(filter(659, 231), 440)
  assert.equal(filter(659, 264), 659)
  assert.equal(filter(220, 500), 220)
})

test('ledger lines follow the note above and below the staff', () => {
  const staff = { setAttribute() {} }
  drawStaff(staff, 55, 'treble')
  assert.match(staff.innerHTML, /M-14 36h28/)
  assert.match(staff.innerHTML, /M-14 48h28/)
  drawStaff(staff, 81, 'treble')
  assert.match(staff.innerHTML, /M-14 -36h28/)
})

test('string matching, reference changes, notation and octaves', () => {
  const strings = instruments.violin.strings
  assert.deepEqual(strings.map(noteName), ['G3', 'D4', 'A4', 'E5'])
  assert.deepEqual(strings.map(n => frequency(n).toFixed(2)), ['196.00', '293.66', '440.00', '659.26'])
  assert.equal(closest(pitch(450), strings), 69)
  assert.equal(closest(pitch(461)), 70)
  assert.equal(frequency(81, 442), 884)
  assert.deepEqual(strings.map(n => staffPosition(n, 'treble').offset), [-9, -5, -1, 3])
  assert.equal(staffPosition(48, 'bass').offset, -1)
  assert.equal(staffPosition(60, 'alto').offset, 0)
  assert.deepEqual(degree(69, 0), {index: 5, sharp: false, dots: 0})
  assert.deepEqual(degree(55, 0), {index: 4, sharp: false, dots: -1})
  assert.deepEqual(degree(76, 0), {index: 2, sharp: false, dots: 1})
  assert.deepEqual(degree(61, 2), {index: 6, sharp: false, dots: -1})
  assert.deepEqual(degree(66, 0), {index: 3, sharp: true, dots: 0})
})
