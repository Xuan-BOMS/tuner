import { duration, minHz, maxHz } from './spectrum.js'

const freqs = [50, 100, 200, 500, 1000, 2000, 5000, 12000]
const grid = '#e7ebe6', ink = '#576b65', accent = '#167563'
const frequencyLabel = hz => hz < 1000 ? String(hz) : (hz / 1000) + 'k'
const at = (value, low, high) => Math.log(value / low) / Math.log(high / low)

function chart(canvas) {
  const { width, height } = canvas.getBoundingClientRect()
  if (width < 1 || height < 1) return
  const ratio = Math.min(2, window.devicePixelRatio)
  const pixels = [Math.round(width * ratio), Math.round(height * ratio)]
  if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) [canvas.width, canvas.height] = pixels
  const ctx = canvas.getContext('2d')
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.font = '11px Consolas, monospace'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = ink
  ctx.strokeStyle = grid
  ctx.lineWidth = 1
  return { ctx, width, height }
}

function line(ctx, x, y, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

export function drawTrace(canvas, frames, end, selected) {
  const plot = chart(canvas)
  if (!plot) return
  const { ctx, width, height } = plot
  const left = 43, right = width - 16, top = 17, bottom = height - 27
  const start = end - duration
  const x = time => left + (time - start) / duration * (right - left)
  let low = 100, high = 2000
  let smallest = Infinity, largest = 0
  for (const frame of frames) {
    if (frame.hz) {
      smallest = Math.min(smallest, frame.hz)
      largest = Math.max(largest, frame.hz)
    }
  }
  if (Number.isFinite(smallest)) {
    low = freqs.findLast(hz => hz <= smallest * 0.84) ?? minHz
    high = freqs.find(hz => hz >= largest * 1.18) ?? maxHz
  }
  const y = hz => bottom - at(hz, low, high) * (bottom - top)
  ctx.textAlign = 'right'
  for (const hz of freqs.filter(hz => hz >= low && hz <= high)) {
    const yy = y(hz)
    ctx.fillText(frequencyLabel(hz), left - 8, yy)
    line(ctx, left, yy, right, yy)
  }
  ctx.fillText('Hz', left - 8, 6)
  for (let i = 0; i <= 5; i++) {
    const xx = x(start + i * duration / 5)
    line(ctx, xx, top, xx, bottom)
    ctx.textAlign = i === 5 ? 'right' : i === 0 ? 'left' : 'center'
    ctx.fillText(i === 5 ? '0 s' : (i * 2 - 10) + ' s', xx, height - 10)
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(left - 3, top - 4, right - left + 6, bottom - top + 8)
  ctx.clip()
  ctx.strokeStyle = accent
  ctx.fillStyle = accent
  ctx.lineWidth = 1.8
  ctx.lineCap = 'round'
  let last
  for (const frame of frames) {
    if (frame.hz) {
      const xx = x(frame.time), yy = y(frame.hz)
      if (last?.hz && frame.time - last.time < 90) line(ctx, x(last.time), y(last.hz), xx, yy)
      else {
        ctx.beginPath()
        ctx.arc(xx, yy, 2, 0, 2 * Math.PI)
        ctx.fill()
      }
    }
    last = frame
  }
  if (selected?.hz) {
    const xx = x(selected.time), yy = y(selected.hz)
    ctx.strokeStyle = '#2a7e6d88'
    ctx.setLineDash([3, 4])
    line(ctx, xx, top, xx, bottom)
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(xx, yy, 4, 0, 2 * Math.PI)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.stroke()
  }
  ctx.restore()
}

export function drawSpectrum(canvas, frame) {
  const plot = chart(canvas)
  if (!plot) return
  const { ctx, width, height } = plot
  const left = 33, right = width - 10, top = 17, bottom = height - 23
  const x = hz => left + at(hz, minHz, maxHz) * (right - left)
  const y = db => bottom - Math.min(1, Math.max(0, (db + 105) / 105)) * (bottom - top)
  ctx.textAlign = 'right'
  ctx.fillText('dB', left - 6, 6)
  for (const db of [0, -35, -70, -105]) {
    const yy = y(db)
    ctx.fillText(db, left - 6, yy)
    line(ctx, left, yy, right, yy)
  }
  const ticks = width < 320 ? [50, 200, 1000, 5000, 12000] : freqs
  for (const hz of ticks) {
    const xx = x(hz)
    line(ctx, xx, top, xx, bottom)
    ctx.textAlign = hz === maxHz ? 'right' : 'center'
    ctx.fillText(frequencyLabel(hz), xx, height - 8)
  }
  if (!frame) return
  ctx.beginPath()
  ctx.moveTo(left, bottom)
  for (let i = Math.ceil(minHz / frame.step); i <= maxHz / frame.step && i < frame.levels.length; i++) {
    ctx.lineTo(x(i * frame.step), y(frame.levels[i]))
  }
  ctx.lineTo(right, bottom)
  ctx.closePath()
  const fill = ctx.createLinearGradient(0, top, 0, bottom)
  fill.addColorStop(0, '#47ac8d89')
  fill.addColorStop(1, '#bbe4d341')
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = '#308c75'
  ctx.stroke()
  ctx.fillStyle = accent
  for (const { hz, db } of frame.peaks) {
    ctx.beginPath()
    ctx.arc(x(hz), y(db), 3.2, 0, 2 * Math.PI)
    ctx.fill()
  }
}
