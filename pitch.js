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
    const frame = { hz: null, rms: Math.sqrt(energy[length] / length) }
    if (frame.rms < 0.002) return frame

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
    if (best < 0.72) return frame
    const threshold = Math.max(0.70, best * 0.925)
    for (let i = first; i < maxLag; i++) {
      const a = score[i - 1], b = score[i], c = score[i + 1]
      if (b < a || b <= c) continue
      const delta = (a - c) / (2 * (a - 2 * b + c))
      if (b + 0.25 * (c - a) * delta < threshold) continue
      // Check longer lags to reduce the influence of other, weaker tones.
      const cycles = Math.min(16, Math.floor(rate * 0.02 / i))
      let period = i + delta
      for (let n = 2; n <= cycles; n++) {
        let j = Math.round(period * n)
        if (score[j - 1] > score[j]) j--
        else if (score[j + 1] > score[j]) j++
        const x = score[j - 1], y = score[j], z = score[j + 1]
        if (y >= x && y > z && y > 0.7) period = (j + (x - z) / (2 * (x - 2 * y + z))) / n
      }
      const hz = rate / period
      if (hz >= 24.95 && hz <= 4505) frame.hz = hz
      break
    }
    return frame
  }
}

const distance = (a, b) => Math.abs(1200 * Math.log2(a / b))

export function smoother(quick = false) {
  let peak = 0, valley = 0, lastFrame = -Infinity, lastUpdate = -Infinity
  let stable = null
  const recent = []
  return ({ hz, rms }, time) => {
    // Ignore a fading note's residual sound until another attack.
    const attack = valley < peak * 0.4 && rms > Math.max(0.002, valley * 1.8)
    if (attack || time - lastFrame > 180) {
      peak = valley = 0
      recent.length = 0
      stable = null
    }
    lastFrame = time
    if (rms < valley) valley = rms
    if (!hz || rms < peak * 0.15) {
      recent.length = 0
      return null
    }
    if (rms >= peak) peak = valley = rms
    // Require a cluster before locking, especially for possible subharmonics.
    if (recent.length && distance(hz, recent[0]) > 28) recent.length = 0
    recent.push(hz)
    if (recent.length > 5) recent.shift()
    const jump = !stable || distance(hz, stable) > 28
    if (jump) {
      const required = stable && hz < stable * 0.6 ? 5 : quick ? 2 : 3
      // A different note during a pronounced decay is usually a partial or background sound.
      if (recent.length < required || (stable && rms < peak * 0.55)) return null
    }
    const values = recent.slice(-3).sort((a, b) => a - b)
    const reading = values.length === 3 ? values[1] : (values[0] + values.at(-1)) / 2
    if (jump) stable = reading
    else {
      const response = quick || distance(reading, stable) > 10 ? 70 : 145
      stable += (reading - stable) * (1 - Math.exp(-(time - lastUpdate) / response))
    }
    lastUpdate = time
    return stable
  }
}
