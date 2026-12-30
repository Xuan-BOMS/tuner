import { instruments, keys, notes, pitch, frequency, closest, noteName, octave, mod } from './music.js'
import { headstock } from './instruments.js'
import { icon, formattedNote, dial, drawStaff, drawDegree } from './graphics.js'
import { startInput, stopInput, playTone, stopTone } from './audio.js'
import { smoother } from './pitch.js'

const $ = id => document.getElementById(id)
const defaults = { instrument: 'violin', a4: 440, key: 0, clef: 'treble', staff: true, degree: true }
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback }
  catch { return fallback }
}
function write(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)) }
  catch { notify('浏览器无法保存数据，关闭页面后更改会丢失。') }
}

const settings = { ...defaults, ...read('tingyin-settings', {}) }
const records = read('tingyin-records', [])
const saveSettings = () => write('tingyin-settings', settings)
const preset = () => instruments[settings.instrument]
const displayedNote = value => !preset().strings && $('auto').checked ? target : Math.round(value)
let target, measurement, snapshot, lastHeard, lastDrawing, noticeTimer
let listening = false, playing = false, held = false
let trackPitch

function notify(message) {
  clearTimeout(noticeTimer)
  $('notice').hidden = false
  $('notice').textContent = message
  noticeTimer = setTimeout(() => { $('notice').hidden = true }, 5500)
}

function openDialog(id, title) {
  for (const section of document.querySelectorAll('#modal > section')) section.hidden = section.id !== id
  $('title').textContent = title
  $('modal').showModal()
}

function drawReading() {
  const live = measurement != null && !playing
  const value = live ? pitch(measurement, settings.a4) : target
  const midi = displayedNote(value)
  const cents = (value - target) * 100
  const centered = Math.abs(cents) <= 3
  const hz = live ? measurement : frequency(target, settings.a4)
  const state = playing ? '正在播放参考音' : !listening ? '麦克风未开启'
    : held ? '已保留上次读数' : live ? '正在拾音' : '请发出单音'
  if ($('state').textContent !== state) $('state').textContent = state
  $('led').classList.toggle('on', listening && !playing)
  $('tuner').classList.toggle('in-tune', live && centered)
  $('needle').style.transform = `rotate(${Math.max(-50, Math.min(50, cents)) * 0.96}deg)`
  $('hz').textContent = hz.toFixed(2)
  const offset = Math.round(cents)
  const direction = centered ? '音准' : cents < 0 ? '偏低' : '偏高'
  const goal = midi !== target ? '目标 ' + noteName(target) + ' · ' : ''
  $('deviation').textContent = live ? `${goal}${direction}  ${offset > 0 ? '+' : ''}${offset} 音分` : '参考频率'
  const drawing = [midi, target, settings.key, settings.clef, settings.instrument].join(',')
  if (lastDrawing === drawing) return
  lastDrawing = drawing
  $('note').innerHTML = formattedNote(midi)
  drawStaff($('staff'), midi, settings.clef)
  drawDegree($('scale'), midi, settings.key)
  if (preset().strings) {
    const index = preset().strings.indexOf(target)
    Array.from($('strings').children).forEach((button, i) => {
      button.setAttribute('aria-pressed', index === i)
      $('headstock').querySelectorAll('.wire')[i].classList.toggle('active', i === index)
    })
  } else {
    $('octave').textContent = '第 ' + octave(target) + ' 组'
    $('lower').disabled = octave(target) <= 0
    $('higher').disabled = octave(target) >= 8
    Array.from($('notes').children).forEach((button, i) => button.setAttribute('aria-pressed', mod(target, 12) === i))
  }
}

function receive(frame, now) {
  const hz = trackPitch(frame, now)
  if (hz) {
    const previous = measurement && now - lastHeard < 300 ? target : null
    lastHeard = now
    held = false
    measurement = hz
    if ($('auto').checked) target = closest(pitch(hz, settings.a4), preset().strings, previous)
    drawReading()
  } else if (measurement && !held && now - lastHeard > 300) {
    held = true
    drawReading()
  }
}

function resetReading() {
  trackPitch = smoother(!preset().strings)
  held = false
  measurement = null
  stopPlayback()
}

function chooseNote(midi) {
  target = midi
  $('auto').checked = false
  resetReading()
}

function drawStrings() {
  const { strings } = preset()
  if (!strings) return
  $('strings').innerHTML = strings.map((midi, i) =>
    `<button aria-label="${strings.length - i} 弦 ${noteName(midi)}"><strong>${formattedNote(midi)}</strong><span>${frequency(midi, settings.a4).toFixed(2)} <small>Hz</small></span></button>`
  ).join('')
  Array.from($('strings').children).forEach((button, i) => button.onclick = () => chooseNote(strings[i]))
  lastDrawing = null
}

function loadInstrument() {
  const instrument = preset()
  const { name, strings, initial } = instrument
  target = initial ?? strings[0]
  $('auto').checked = true
  $('auto-text').textContent = strings ? '自动选弦' : '自动识音'
  $('instrument').querySelector('span').textContent = name
  $('strings-panel').hidden = !strings
  $('chromatic').hidden = !!strings
  $('headstock').innerHTML = strings ? headstock(instrument) : ''
  $('headstock').querySelectorAll('.wire').forEach((wire, i) => {
    wire.onclick = () => chooseNote(strings[i])
  })
  $('strings').classList.toggle('compact', strings?.length > 4)
  $('clef').value = settings.clef
  drawStrings()
  resetReading()
}

function drawOptions() {
  for (const type of ['staff', 'degree']) {
    $(type + '-card').hidden = !settings[type]
    $('show-' + type).checked = settings[type]
  }
  document.querySelector('main').classList.toggle('single', settings.staff !== settings.degree)
}

function calibrate(value) {
  settings.a4 = value
  $('standard').textContent = value
  $('cal-value').textContent = value + ' Hz'
  $('minus').disabled = value <= 415
  $('plus').disabled = value >= 466
  $('range').value = value
  drawStrings()
  resetReading()
  saveSettings()
}

function stopPlayback() {
  stopTone()
  playing = false
  $('play').innerHTML = icon('volume') + '<span>播放参考音</span>'
  drawReading()
}

$('play').onclick = async () => {
  if (playing) return stopPlayback()
  try {
    playing = true
    $('play').innerHTML = icon('stop') + '<span>停止播放</span>'
    drawReading()
    await playTone(frequency(target, settings.a4), stopPlayback)
  } catch {
    stopPlayback()
    notify('无法播放，请检查浏览器的音频权限。')
  }
}

function disconnect() {
  stopInput()
  listening = false
  $('mic').innerHTML = icon('mic') + '<span>开启麦克风</span>'
  $('mic').classList.remove('listening')
  resetReading()
}

$('mic').onclick = async () => {
  if (listening) return disconnect()
  resetReading()
  $('mic').disabled = true
  $('mic').querySelector('span').textContent = '等待授权'
  try {
    await startInput(receive, () => {
      disconnect()
      notify('麦克风已断开，请检查设备后重新开启。')
    })
    listening = true
    $('mic').innerHTML = icon('stop') + '<span>关闭麦克风</span>'
    $('mic').classList.add('listening')
    drawReading()
  } catch (error) {
    disconnect()
    const reason = {
      NotAllowedError: '麦克风权限未开启。请在地址栏的网站设置中允许使用麦克风，再重试。',
      NotFoundError: '未检测到麦克风，请接入麦克风后重试。',
      AbortError: '麦克风启动被中断，请检查输入设备和系统权限后重试。',
      NotReadableError: '麦克风不可用，请检查系统权限或关闭独占设备的应用。'
    }
    notify(reason[error.name] ?? (error.message === 'unsupported'
      ? '请使用支持麦克风的浏览器，通过 HTTPS 打开此页。'
      : '麦克风未能启动，请确认设备已连接并允许浏览器使用麦克风。'))
  } finally {
    $('mic').disabled = false
  }
}
window.addEventListener('pagehide', disconnect)

$('instrument').onclick = () => {
  $('instruments').innerHTML = ['free', ...Object.keys(instruments).filter(id => id !== 'free')].map(id => {
    const { strings, name } = instruments[id]
    return `<button class="row" data-id="${id}" aria-pressed="${id === settings.instrument}">
      <span>${name}</span><small>${strings?.map(noteName).join(' · ') ?? '任意单音 · 尺子等物品'}</small>${icon('check')}</button>`
  }).join('')
  openDialog('instruments', '选择乐器')
}
$('instruments').onclick = e => {
  const id = e.target.closest('button')?.dataset.id
  if (!id) return
  settings.instrument = id
  settings.clef = preset().clef ?? 'treble'
  loadInstrument()
  saveSettings()
  $('modal').close()
}
$('auto').onchange = () => {
  if ($('auto').checked && measurement) target = closest(pitch(measurement, settings.a4), preset().strings)
  drawReading()
}
$('lower').onclick = () => chooseNote(target - 12)
$('higher').onclick = () => chooseNote(target + 12)
$('notes').innerHTML = notes.map(n => `<button>${n}</button>`).join('')
Array.from($('notes').children).forEach((button, i) => button.onclick = () => chooseNote(12 * (octave(target) + 1) + i))

$('calibrate').onclick = () => openDialog('tuning', '标准音频率')
$('minus').onclick = () => calibrate(settings.a4 - 1)
$('plus').onclick = () => calibrate(settings.a4 + 1)
$('range').oninput = e => calibrate(Number(e.target.value))
$('reset').onclick = () => calibrate(440)
$('display').onclick = () => openDialog('options', '显示设置')
for (const type of ['staff', 'degree']) {
  $('show-' + type).onchange = e => {
    settings[type] = e.target.checked
    saveSettings()
    drawOptions()
  }
}
$('clef').onchange = e => {
  settings.clef = e.target.value
  saveSettings()
  drawReading()
}
$('key').innerHTML = keys.map((k, i) => `<option value="${i}">1 = ${k}</option>`).join('')
$('key').value = settings.key
$('key').onchange = e => {
  settings.key = Number(e.target.value)
  saveSettings()
  drawReading()
}

function drawLog() {
  $('log').replaceChildren()
  records.forEach(({ label, hz, midi }, i) => {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = `<span></span><b>${noteName(midi)}</b><small>${hz.toFixed(2)} Hz</small><button type="button" aria-label="删除记录">${icon('close')}</button>`
    row.firstChild.textContent = label
    row.lastChild.onclick = () => {
      records.splice(i, 1)
      write('tingyin-records', records)
      drawLog()
    }
    $('log').append(row)
  })
}

$('history').onclick = () => {
  snapshot = !playing && measurement ? { hz: measurement, midi: displayedNote(pitch(measurement, settings.a4)) } : null
  $('snapshot').textContent = snapshot ? `本次读数   ${noteName(snapshot.midi)}  ·  ${snapshot.hz.toFixed(2)} Hz`
    : '开启麦克风，测到音高后再打开这里，即可保存当次读数。'
  $('save').disabled = $('label').disabled = !snapshot
  $('label').value = ''
  drawLog()
  openDialog('records', '测音记录')
}
$('save-form').onsubmit = e => {
  e.preventDefault()
  if (!snapshot) return
  records.unshift({ ...snapshot, label: $('label').value.trim() || new Date().toLocaleTimeString('zh-CN') })
  records.splice(100)
  write('tingyin-records', records)
  snapshot = null
  $('save').disabled = true
  $('label').disabled = true
  $('label').value = ''
  $('snapshot').textContent = '已保存，关闭窗口即可继续测音。'
  drawLog()
}
$('help').onclick = () => openDialog('guide', '使用帮助')
$('close').onclick = () => $('modal').close()
$('modal').onclick = e => {
  if (e.target !== $('modal')) return
  const r = $('modal').getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('modal').close()
}
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon) })
$('gauge').innerHTML = dial()
$('standard').textContent = settings.a4
$('range').value = settings.a4
$('cal-value').textContent = settings.a4 + ' Hz'
$('minus').disabled = settings.a4 === 415
$('plus').disabled = settings.a4 === 466
drawOptions()
loadInstrument()
