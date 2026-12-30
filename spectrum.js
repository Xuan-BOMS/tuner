export const minHz = 50
export const maxHz = 12000
export const duration = 10000

// Use raw Blackman-windowed FFT magnitudes from Web Audio. One frame is enough for a peak.
export function spectrumFrame(bins, step, sensitivity, time) {
  const limit = Math.min(bins.length - 1, Math.ceil(maxHz / step) + 1)
  const start = Math.max(1, Math.round(minHz / step))
  const levels = bins.slice(0, limit + 1)
  const background = levels.slice(start, limit).sort()
  const floor = background[Math.floor(background.length * 0.65)]
  const threshold = Math.max(-40 - 0.55 * sensitivity, floor + 18 - 0.08 * sensitivity)
  const peaks = []
  for (let i = start; i < limit; i++) {
    const a = levels[i - 1], b = levels[i], c = levels[i + 1]
    if (b < threshold || b <= a || b < c) continue
    const delta = Number.isFinite(a + c) ? (a - c) / (2 * (a - 2 * b + c)) : 0
    const hz = (i + delta) * step
    if (hz < minHz || hz > maxHz) continue
    peaks.push({ hz, db: b + (c - a) * delta / 4 })
  }
  peaks.sort((a, b) => b.db - a.db)
  const strongest = []
  for (const peak of peaks) {
    if (strongest.length === 3 || peak.db < peaks[0].db - 40) break
    if (strongest.every(p => Math.abs(p.hz - peak.hz) > 2 * step)) strongest.push(peak)
  }
  return { time, levels, step, peaks: strongest, hz: strongest[0]?.hz ?? null }
}

export function timeline() {
  const frames = []
  return {
    frames,
    append(frame) {
      frames.push(frame)
      while (frames[0].time < frame.time - duration) frames.shift()
    },
    nearest(time) {
      let match
      for (const frame of frames) {
        if (frame.hz && (!match || Math.abs(frame.time - time) < Math.abs(match.time - time))) match = frame
      }
      return match
    },
    clear() { frames.length = 0 }
  }
}
