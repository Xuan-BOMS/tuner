import test from 'node:test'
import assert from 'node:assert/strict'
import { spectrumFrame, timeline, duration } from '../spectrum.js'

const step = 48000 / 2048
function binsWith(...peaks) {
  return Float32Array.from({ length: 1024 }, (_, i) =>
    Math.max(-118, ...peaks.map(([hz, db]) => db - 4.5 * (i - hz / step) ** 2)))
}

test('reports interpolated peaks, their levels, and the strongest frequency', () => {
  const bins = binsWith([523.3, -29], [812.5, -17], [1890.9, -35], [2300, -45])
  const frame = spectrumFrame(bins, step, 60, 42)
  assert.deepEqual(frame.peaks.map(p => p.hz.toFixed(1)), ['812.5', '523.3', '1890.9'])
  assert.ok(Math.abs(frame.peaks[0].db - (-17)) < 0.001)
  assert.equal(frame.hz, frame.peaks[0].hz)
  assert.equal(frame.time, 42)
  bins.fill(0)
  assert.notEqual(frame.levels[0], bins[0])
})

test('higher sensitivity accepts a quieter peak but rejects broadband noise', () => {
  const quiet = binsWith([333, -83])
  assert.equal(spectrumFrame(quiet, step, 30, 0).hz, null)
  assert.equal(spectrumFrame(quiet, step, 60, 0).hz, null)
  assert.ok(Math.abs(spectrumFrame(quiet, step, 90, 0).hz - 333) < 0.1)
  const noise = Float32Array.from({ length: 1024 }, (_, i) => -69 + 6 * Math.sin(i * 97))
  assert.equal(spectrumFrame(noise, step, 90, 0).hz, null)
  assert.equal(spectrumFrame(new Float32Array(1024).fill(-Infinity), step, 100, 0).hz, null)
})

test('each frame captures a moving peak or a single short event', () => {
  const frequencies = [null, 255, 360, 470, 662, null, 1393, null]
  const track = frequencies.map((hz, i) => spectrumFrame(hz ? binsWith([hz, -42]) : binsWith(), step, 60, 33 * i).hz)
  track.forEach((hz, i) => hz == null ? assert.equal(frequencies[i], null) : assert.ok(Math.abs(hz - frequencies[i]) < 0.1))
})

test('timeline retains ten seconds and seeks the nearest measurable frame', () => {
  const history = timeline()
  for (const [time, hz] of [[0, 220], [500, 320], [3000, 400], [4500, null], [8000, 550], [duration + 1, null]]) {
    history.append({ time, hz })
  }
  assert.equal(history.frames[0].time, 500)
  assert.equal(history.nearest(4500).hz, 400)
  assert.equal(history.nearest(6500).hz, 550)
  history.clear()
  assert.equal(history.frames.length, 0)
  assert.equal(history.nearest(8000), undefined)
})
