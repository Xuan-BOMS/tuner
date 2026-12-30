// Normalized square difference (McLeod). Search across positive lobes to reject overtones.
export function makeDetector(sampleRate) {
  const step = Math.max(1, Math.floor(sampleRate / 24000))
  const rate = sampleRate / step
  const length = Math.ceil(rate * 0.105)
  const maxLag = Math.ceil(rate / 25) + 1
  const minLag = Math.floor(rate / 4500)
  const signal = new Float32Array(length)
  const energy = new Float64Array(length + 1)
  const score = new Float64Array(maxLag + 1)

  return samples => {
    const start = samples.length - length * step
    if (start < 0) throw Error('Audio buffer too short')
    let mean = 0
    for (let i = 0, j = start; i < length; i++) {
      let sum = 0
      for (let k = 0; k < step; k++) sum += samples[j++]
      mean += signal[i] = sum / step
    }
    mean /= length
    for (let i = 0; i < length; i++) {
      const x = signal[i] -= mean
      energy[i + 1] = energy[i] + x * x
    }
    const rms = Math.sqrt(energy[length] / length)
    if (rms < 0.002) return null

    let best = 0
    let first = 0
    for (let lag = 1; lag <= maxLag; lag++) {
      let sum = 0
      for (let i = 0; i < length - lag; i++) sum += signal[i] * signal[i + lag]
      const value = 2 * sum / (energy[length] + energy[length - lag] - energy[lag])
      score[lag] = value
      if (!first && value <= 0) first = Math.max(minLag, lag + 1)
      if (first && lag >= first && value > best) best = value
    }
    if (best < 0.72) return null
    const threshold = Math.max(0.70, best * 0.925)
    for (let i = first; i < maxLag; i++) {
      const a = score[i - 1], b = score[i], c = score[i + 1]
      if (b < a || b <= c) continue
      const delta = (a - c) / (2 * (a - 2 * b + c))
      if (b + 0.25 * (c - a) * delta < threshold) continue
      // Refine short periods over several cycles to reduce high-frequency rounding error.
      const cycles = Math.max(1, Math.floor(96 / i))
      let period = i + delta
      if (cycles > 1) {
        const j = Math.round(period * cycles)
        const x = score[j - 1], y = score[j], z = score[j + 1]
        if (y >= x && y > z && y > 0.65) period = (j + (x - z) / (2 * (x - 2 * y + z))) / cycles
      }
      const hz = rate / period
      return hz >= 24.95 && hz <= 4505 ? hz : null
    }
    return null
  }
}

export function smoother() {
  let last = 0, recent = [], stable
  return (hz, time) => {
    if (time - last > 180) {
      recent = []
      stable = null
    }
    last = time
    recent.push(hz)
    if (recent.length > 5) recent.shift()
    // Wait a full analysis window before accepting a possible subharmonic.
    if (stable && Math.abs(hz / stable - 1) > 0.04) {
      const required = hz < stable * 0.6 ? 5 : 3
      if (recent.filter(f => Math.abs(f / hz - 1) < 0.04).length < required) return stable
    }
    const close = recent.filter(f => Math.abs(f / hz - 1) < 0.012)
    stable = close.reduce((sum, f) => sum + f, 0) / close.length
    return stable
  }
}
