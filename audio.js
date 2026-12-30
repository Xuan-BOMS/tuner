import { makeDetector } from './pitch.js'

let context, stream, timer, source, playing
let mutedUntil = 0

function init() {
  context ??= new (window.AudioContext || window.webkitAudioContext)()
  return context.resume()
}

export function stopInput() {
  clearInterval(timer)
  source?.disconnect()
  stream?.getTracks().forEach(track => track.stop())
  source = stream = null
}

export async function startInput(onPitch, onEnd, exploreMode, onSpectrum) {
  if (!navigator.mediaDevices?.getUserMedia) throw Error('unsupported')
  await init()
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
  })
  const track = stream.getAudioTracks()[0]
  track.onended = onEnd
  const analyser = context.createAnalyser()
  analyser.fftSize = Math.min(32768, 2 ** Math.ceil(Math.log2(context.sampleRate * 0.11)))
  const buffer = new Float32Array(analyser.fftSize)
  const detect = makeDetector(context.sampleRate)
  const spectrum = context.createAnalyser()
  spectrum.fftSize = context.sampleRate > 48000 ? 4096 : 2048
  spectrum.smoothingTimeConstant = 0
  const bins = new Float32Array(spectrum.frequencyBinCount)
  const step = context.sampleRate / spectrum.fftSize
  source = context.createMediaStreamSource(stream)
  source.connect(analyser)
  source.connect(spectrum)
  timer = setInterval(() => {
    const now = performance.now()
    if (playing || now < mutedUntil) return
    if (exploreMode()) {
      spectrum.getFloatFrequencyData(bins)
      onSpectrum(bins, step, now)
      return
    }
    analyser.getFloatTimeDomainData(buffer)
    onPitch(detect(buffer), now)
  }, 33)
}

export function stopTone() {
  if (playing) {
    const { oscillator, gain } = playing
    gain.gain.cancelScheduledValues(context.currentTime)
    gain.gain.setTargetAtTime(0, context.currentTime, 0.01)
    oscillator.stop(context.currentTime + 0.06)
    playing = null
    mutedUntil = performance.now() + 320
  }
}

export async function playTone(hz, onFinish) {
  stopTone()
  await init()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const t = context.currentTime
  oscillator.frequency.value = hz
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(0.18, t + 0.05)
  gain.gain.setValueAtTime(0.18, t + 2.7)
  gain.gain.linearRampToValueAtTime(0, t + 3)
  oscillator.connect(gain).connect(context.destination)
  playing = { oscillator, gain }
  oscillator.onended = () => {
    oscillator.disconnect()
    gain.disconnect()
    if (playing?.oscillator !== oscillator) return
    playing = null
    mutedUntil = performance.now() + 320
    onFinish()
  }
  oscillator.start(t)
  oscillator.stop(t + 3)
}
