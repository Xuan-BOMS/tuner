import { degree, noteName, notes, octave, solfege, staffPosition } from './music.js'

const paths = {
  fork: 'M7 3v9a5 5 0 0 0 10 0V3m-5 14v5m-1 0h2M6 3h2m8 0h2',
  sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0ZM18 17a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0Z',
  down: 'm6 9 6 6 6-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.2 9a2.85 2.85 0 1 1 4.45 2.35C12.5 12 12 12.6 12 14m0 3h.02',
  history: 'M3 4v5h5m-5 0a9.3 9.3 0 1 1 .6 7M12 6.5V12l3.5 2',
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10.5v.5a7 7 0 0 0 14 0v-.5M12 18v4m-3 0h6',
  volume: 'M3 9h4l5-4v14l-5-4H3Zm13-.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  github: 'M9 22v-3.4C5.5 19.7 5 17 3.8 16m11.2 6v-3.4c0-1.1-.4-1.6-.8-2 3.1-.4 6-1.6 6-6.6 0-1.5-.5-2.6-1.4-3.6.3-.9.4-2.4-.1-3.7 0 0-1.2-.4-4.1 1.3a14 14 0 0 0-5.2 0C6.5 2.3 5.3 2.7 5.3 2.7c-.5 1.3-.4 2.8-.1 3.7A5 5 0 0 0 3.8 10c0 5 2.9 6.2 6 6.6-.5.5-.8 1-.8 2',
  close: 'M6 6l12 12M6 18 18 6',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 13 5 5L20 6',
  stop: 'M6 6h12v12H6z',
  wave: 'M2 12h4l3-8 4 16 3-10 2 2h4',
  pause: 'M9 5v14m6-14v14',
  resume: 'm9 5 11 7-11 7z'
}

export function icon(name) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="${name === 'stop' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}

export function formattedNote(midi) {
  const name = notes[midi % 12]
  return `${name[0]}${name[1] ? '<sup>♯</sup>' : ''}<sub>${octave(midi)}</sub>`
}

export function dial() {
  let ticks = ''
  for (let n = -50; n <= 50; n++) {
    const major = n % 10 === 0
    const length = major ? 24 : n % 5 === 0 ? 17 : 10
    const angle = n * 0.96
    const color = Math.abs(n) <= 3 ? 'var(--accent)' : major ? '#43443f' : '#a09e95'
    const label = major ? `<text y="36" transform="rotate(${-angle} 0 31)" fill="${n === 0 ? color : '#75756d'}" font-size="16" font-weight="${n === 0 ? 700 : 500}">${n > 0 ? '+' : ''}${n}</text>` : ''
    ticks += `<g transform="translate(320) rotate(${angle} 0 420)">
      <path d="M0 58v${length}" stroke="${color}" stroke-linecap="round" stroke-width="${major ? 2.3 : 1.4}"/>${label}</g>`
  }
  return `<path d="M299.8 58.6q20.2-1.2 40.4 0l-1.8 32q-18.4-1-36.8 0Z" fill="var(--accent)" opacity=".11"/>
    ${ticks}<g id="needle" fill="var(--accent)"><path d="M320 45 325 105Q320 116 315 105Z"/><circle cx="320" cy="104" r="5"/></g>`
}

const clefs = {
  treble: `<path fill="currentColor" d="M23 -14C20 -31 23 -46 38 -48C49 -24 10 -13 10 9C10 15 14 23 25 23C41 24 46 8 32 3C25 0 14 8 24 17C21 17 16 14 16 8C16 -8 44 -9 44 9C44 32 4 29 4 4C4 -16 39 -25 37 -40C30 -37 23 -25 25 -14Z"/>
    <path fill="currentColor" d="M23 -15L32 30C35 45 25 49 18 44C24 43 26 33 18 33C9 33 10 49 24 49C33 49 36 42 34 30L25 -15Z"/>`,
  bass: `<path fill="currentColor" d="M5 23C42 6 33 -24 17 -24C1 -24 2 -7 10 -7C18 -7 17 -19 8 -16C11 -26 26 -26 25 -8C24 9 13 17 5 22ZM36 -18a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0M36 -6a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0"/>`,
  alto: `<path fill="currentColor" d="M4 -24h6v48H4ZM13 -24h2v48h-2ZM16 0q5 -5 6 -12q1 8 5 8c8 0 8 -20 0 -19q-4 0 -4 3a4 4 0 1 1 -5 3c0 -11 22 -11 22 4q0 14 -16 9l-1 4 1 4Q40 -1 40 13c0 15 -22 15 -22 4a4 4 0 1 1 5 3q0 3 4 3c8 1 8 -19 0 -19q-4 0 -5 8q-1 -7 -6 -12"/>`
}

export function drawStaff(target, midi, clef) {
  const { offset, shift, sharp } = staffPosition(midi, clef)
  const y = -6 * offset
  const dir = offset < 0 ? -1 : 1
  const shiftText = shift ? (Math.abs(shift) * 7 + 1) + (shift > 0 ? 'va' : 'vb') : ''
  let ledger = ''
  for (let i = 6; i <= Math.abs(offset); i += 2) ledger += `<path d="M-14 ${-i * dir * 6}h28" stroke="currentColor" stroke-width="1.4"/>`
  target.setAttribute('aria-label', noteName(midi))
  target.innerHTML = `<svg width="100%" height="100%" aria-hidden="true">
    ${[-24,-12,0,12,24].map(d => `<rect y="50%" transform="translate(0 ${d})" width="100%" height="1" fill="#88867e" shape-rendering="crispEdges"/>`).join('')}
    <svg x="42" y="50%" overflow="visible">${clefs[clef]}</svg>
    <svg x="50%" y="50%" overflow="visible">${ledger}
      <g transform="translate(0 ${y})" fill="var(--orange)">
        <ellipse rx="8.3" ry="5.8" transform="rotate(-22)"/>
        <path d="M${-6.8 * dir} 0v${dir * 36}" stroke="var(--orange)" stroke-width="2"/>
        ${sharp ? '<text x="-26" y="8" font-size="25">♯</text>' : ''}
      </g>
    </svg>
    <text x="84%" y="50%" dy="-31" font-size="14" fill="currentColor">${shiftText}</text>
  </svg>`
}

export function drawDegree(target, midi, tonic) {
  const { index, sharp, dots } = degree(midi, tonic)
  const marks = '•'.repeat(Math.abs(dots)).split('').join('<br>')
  target.innerHTML = solfege.map((name, i) => {
    const on = i === index
    const sign = on && sharp ? '<sup>♯</sup>' : ''
    return `<div class="${on ? 'selected' : ''}"><b>${sign}${i + 1}${on && marks ? `<span class="${dots > 0 ? 'above' : 'below'}">${marks}</span>` : ''}</b><small>${name}</small></div>`
  }).join('')
}
