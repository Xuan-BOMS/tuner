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
  const { hz: result } = detector(tone(hz, rate, harmonics, decay))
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
  assert.equal(detect(buffer).hz, null)
  assert.equal(detect(buffer.fill(0.2)).hz, null)
  let seed = 3
  assert.equal(detect(buffer.map(() => (seed = (seed * 16807) % 2147483647) / 2147483647)).hz, null)
})

test('rejects attack outliers and subharmonics but follows deliberate string changes', () => {
  const filter = smoother()
  let time = 0
  const step = hz => filter({ hz, rms: 0.1 }, time += 33)
  for (const hz of [420, 460, 440, 440]) assert.equal(step(hz), null)
  assert.equal(step(440), 440)
  for (const hz of [880, 220, 220, 220, 220, 659, 659]) assert.equal(step(hz), null)
  assert.equal(step(659), 659)
  for (let i = 0; i < 5; i++) step(196)
  assert.equal(step(196), 196)
})

test('a fading 438 Hz pluck holds its pitch over a quiet 469 Hz background', () => {
  const detect = makeDetector(48000), track = smoother()
  const audio = new Float32Array(96000)
  for (let i = 5760; i < audio.length; i++) {
    const t = i / 48000 - 0.12
    const wave = frequency => Math.sin(2 * Math.PI * frequency * t)
    audio[i] = 0.31 * Math.exp(-5.8 * t) * (wave(438) + 0.4 * wave(876)) + 0.008 * wave(469)
    if (t > 1.3) audio[i] += 0.048 * wave(294)
  }
  const readings = []
  for (let ms = 132; ms < 2000; ms += 33) {
    const frame = detect(audio.subarray(ms * 48 - 5040, ms * 48))
    const hz = track(frame, ms)
    if (hz) readings.push({ ms, hz })
  }
  assert.ok(readings[0].ms < 300)
  assert.ok(readings.filter(r => r.ms < 1420).every(r => Math.abs(r.hz - 438) < 0.5))
  assert.ok(!readings.some(r => r.ms > 700 && r.ms < 1420))
  assert.ok(Math.abs(readings.at(-1).hz - 294) < 0.5)
})

test('small jitter is damped without hiding a real tuning adjustment', () => {
  const track = smoother()
  let now = 0
  const step = hz => track({ hz, rms: 0.1 }, now += 33)
  for (let i = 0; i < 5; i++) step(440)
  for (let i = 0; i < 24; i++) assert.ok(Math.abs(step(i % 2 ? 442 : 438) - 440) < 0.5)
  for (let i = 0; i < 12; i++) step(446)
  assert.ok(Math.abs(step(446) - 446) < 0.4)
})

test('a weak subharmonic cannot replace a fading string even after a sustained tail', () => {
  const filter = smoother()
  for (let i = 0; i < 5; i++) filter({ hz: 294, rms: 0.035 }, i * 33)
  for (let i = 5; i < 45; i++) assert.equal(filter({ hz: 58.7, rms: 0.011 }, i * 33), null)
  for (let i = 45; i < 50; i++) filter({ hz: 443, rms: 0.025 }, i * 33)
  assert.equal(filter({ hz: 443, rms: 0.025 }, 1650), 443)
})

test('free mode captures a short pluck before it fades', () => {
  const filter = smoother(true)
  assert.equal(filter({ hz: 664, rms: 0.08 }, 33), null)
  assert.equal(filter({ hz: 664, rms: 0.04 }, 66), 664)
  assert.equal(filter({ hz: null, rms: 0.001 }, 99), null)
})

test('automatic targets resist flickering around the midpoint', () => {
  const strings = instruments.violin.strings
  assert.equal(closest(65.55, strings, 62), 62)
  assert.equal(closest(65.8, strings, 62), 69)
  assert.equal(closest(65.45, strings, 69), 69)
  assert.equal(closest(69.54, null, 69), 69)
  assert.equal(closest(69.6, null, 69), 70)
  assert.equal(closest(69.49, null, 70), 70)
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
