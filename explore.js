import { icon } from './graphics.js'
import { frequency, noteName, pitch } from './music.js'
import { duration, spectrumFrame, timeline } from './spectrum.js'
import { drawSpectrum, drawTrace } from './charts.js'

const el = id => document.getElementById(id)

export function explorer(settings, saveSettings, drawNotation, openRecords) {
  const history = timeline()
  const trace = el('trace'), spectrum = el('spectrum'), scrub = el('scrub')
  let end = 0, frame, selected, latest, paused = false, listening = false

  function render() {
    if (el('explore').hidden) return
    const visible = paused ? selected : frame
    const hz = visible?.hz
    const midi = hz ? Math.round(pitch(hz, settings.a4)) : null
    el('explore-hz').textContent = hz ? hz.toFixed(1) : '—'
    el('explore-note').hidden = midi == null
    el('explore-note').textContent = midi == null ? '' : '≈ ' + noteName(midi)
    const peaks = visible?.peaks ?? []
    el('peak-list').innerHTML = peaks.length ? peaks.map(({ hz, db }) => {
      const midi = Math.round(pitch(hz, settings.a4))
      const rel = Math.round(100 * 10 ** ((db - peaks[0].db) / 20))
      const cents = Math.round(1200 * Math.log2(hz / frequency(midi, settings.a4)))
      return `<tr><td>${hz.toFixed(1)} <small>Hz</small></td><td>${noteName(midi)} <small>${cents > 0 ? '+' : ''}${cents}¢</small></td>
        <td><div class="peak-strength"><span style="--level:${rel}%"></span><small>${rel}%</small></div></td></tr>`
    }).join('') + (peaks.length < 3 ? '<tr aria-hidden="true"><td colspan="3" style="height:' + 28 * (3 - peaks.length) + 'px"></td></tr>' : '')
      : '<tr><td class="peaks-empty" colspan="3">暂无明显频率</td></tr>'
    el('trace-empty').hidden = !!latest
    el('trace-empty').textContent = listening ? '等待可辨识的声音' : '开启麦克风，然后滑动或轻弹物品'
    el('freeze').disabled = !latest || (paused && !listening)
    el('mark').disabled = !(paused ? selected : latest)
    el('clear-trace').disabled = !history.frames.length
    drawTrace(trace, history.frames, end, paused ? selected : null)
    drawSpectrum(spectrum, visible)
    drawNotation(midi)
  }

  function status(waiting = false) {
    const mode = waiting ? '等待麦克风授权' : paused ? (listening ? '已暂停 · 回看频谱' : '已停止 · 回看频谱')
      : listening ? '正在拾音' : '麦克风未开启'
    const state = el('explore-state')
    if (state.textContent !== mode) state.textContent = mode
    state.classList.toggle('on', listening && !paused)
  }

  function seek(value) {
    scrub.value = Math.round(value)
    selected = history.nearest(end - duration + duration * value / 1000)
    if (!selected) return
    el('scrub-time').textContent = ((selected.time - end) / 1000).toFixed(1) + ' s'
    render()
  }

  function freeze(value) {
    paused = value && !!latest
    el('scrub-row').hidden = !paused
    el('freeze').setAttribute('aria-pressed', paused)
    el('freeze').innerHTML = icon(paused ? 'resume' : 'pause') + '<span>' + (paused ? '继续探索' : '暂停回看') + '</span>'
    status()
    if (paused) seek((latest.time - end + duration) / duration * 1000)
    else {
      selected = null
      render()
    }
  }

  function setLevel(value) {
    settings.sensitivity = value
    el('sensitivity').value = value
    el('sensitivity-value').textContent = value + '%'
    for (const button of document.querySelectorAll('[data-level]')) {
      button.setAttribute('aria-pressed', Number(button.dataset.level) === value)
    }
  }

  scrub.oninput = () => seek(Number(scrub.value))
  trace.onclick = e => {
    if (!latest) return
    if (!paused) freeze(true)
    const bounds = trace.getBoundingClientRect()
    const value = (e.clientX - bounds.left - 43) / (bounds.width - 59)
    seek(1000 * Math.min(1, Math.max(0, value)))
  }
  el('freeze').onclick = () => freeze(!paused)
  el('mark').onclick = () => {
    if (!paused) freeze(true)
    if (selected) openRecords(selected.hz, Math.round(pitch(selected.hz, settings.a4)), true)
  }
  el('explore-log').onclick = () => openRecords()
  el('clear-trace').onclick = () => {
    history.clear()
    selected = frame = latest = null
    freeze(false)
  }
  el('sensitivity').oninput = e => setLevel(Number(e.target.value))
  el('sensitivity').onchange = saveSettings
  for (const button of document.querySelectorAll('[data-level]')) {
    button.onclick = () => {
      setLevel(Number(button.dataset.level))
      saveSettings()
    }
  }
  const observer = new ResizeObserver(render)
  observer.observe(trace)
  observer.observe(spectrum)
  setLevel(settings.sensitivity)

  return {
    render,
    receive(bins, step, now) {
      if (paused) return
      frame = spectrumFrame(bins, step, settings.sensitivity, now)
      end = now
      history.append(frame)
      if (frame.hz) latest = frame
      else if (latest && latest.time < now - duration) latest = null
      render()
    },
    microphone(active, waiting = false) {
      const starting = active && !listening
      listening = active
      if (starting && paused && !el('explore').hidden) freeze(false)
      if (!active && latest && !paused) freeze(true)
      status(waiting)
      render()
    }
  }
}
