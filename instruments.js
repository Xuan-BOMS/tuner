const gradients = {
  wood: ['#522717','#9b4922','#d5853d','#ec9d50','#cf7631','#a74f22','#723418','#9f4926','#502515'],
  maple: ['#733318','#ca7134','#ffbe72','#c87535','#9d461b','#e99646','#f8b868','#b95c25','#612711'],
  varnish: ['#5b2a19','#ac5629','#e9883c','#f3ae65','#e59346','#ce7030','#bb602b','#70361d'],
  ebony: ['#151412','#454039','#262421','#211f1d','#181715','#11100f','#282523','#171615'],
  steel: ['#66564a','#ece6da','#ab9f8e','#fdf6e3','#72685b'],
  peg: ['#151210','#3c3731','#544d43','#312d28','#181614','#13110f','#2e2925','#100f0e'],
  ridge: ['#3c1c13','#9a4822','#db7731','#ffb761','#e18336','#91441e','#512314'],
  inside: ['#170f0c','#512719','#74391d','#351910','#180e0c'],
  silver: ['#554f47','#958979','#f0ede7','#a0988d','#ded7c9','#736e67','#332e29']
}

const defs = Object.entries(gradients).map(([id, colors]) =>
  `<linearGradient id="${id}" ${['ridge','inside','peg','silver'].includes(id) ? 'x2="0" y2="1"' : ''}>
    ${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}
  </linearGradient>`
).join('') + `<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".38 .05" numOctaves="3" seed="7" stitchTiles="stitch"/></filter>
  <g id="peg-shape">
    <rect x="107" y="-6" width="52" height="12" rx="3" fill="url(#peg)"/>
    <path d="M143 -8Q150 -4 157 -12C163 -21 178 -27 186 -18Q192 -12 191 1Q191 23 180 23Q168 23 157 12Q150 5 143 8Z" fill="url(#ebony)" stroke="#221e1b"/>
    <path d="M149 -5Q155 -6 160 -12Q178 -27 186 -15Q178 -21 166 -10Q155 -3 149 -5" fill="#988875" opacity=".48"/>
    <path d="M156 6Q177 29 187 13Q184 25 171 19Q163 16 156 6" fill="#040404" opacity=".55"/>
    <path d="M187 -6Q191 -3 188 10" stroke="#a79378" fill="none" opacity=".35"/>
    <rect x="137" y="-10" width="7" height="20" rx="3" fill="url(#peg)" stroke="#16120f"/>
    <rect x="144" y="-8" width="2" height="16" rx="1" fill="url(#silver)"/>
    <rect x="134" y="-8" width="3" height="16" rx="1" fill="url(#peg)"/>
  </g>`

function strings(positions, nut, spread) {
  return positions.map(([x, y], i) => {
    const dx = (i - (positions.length - 1) / 2) * spread
    const d = `M${x} ${y}L${100 + dx} ${nut}L${100 + dx * 1.22} 425`
    const w = 2.4 - i * 0.22
    return `<g class="wire"><path d="${d}" stroke="#000" stroke-width="${w + 1}" opacity=".7" transform="translate(1 1)"/>
      <path class="metal" d="${d}" stroke="#c8c1b4" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-width=".6" opacity=".58"/>
      <path d="${d}" stroke="transparent" stroke-width="${spread - 1}"/></g>`
  }).join('')
}

function neck(y, width) {
  return `<path d="M${100 - width} ${y}H${100 + width}L${106 + width} 420H${94 - width}Z" stroke="#58311e" stroke-width="5" fill="url(#ebony)"/>
  <rect x="${100 - width - 1}" y="${y - 5}" width="${width * 2 + 2}" height="13" rx="2" fill="url(#peg)" stroke="#100e0c"/>
  <path d="M${101 - width} ${y - 3}h${width * 2 - 2}" stroke="#8a8275"/>`
}

function violin() {
  const box = 'M76 60Q80 78 74 101L66 265Q64 288 69 305H131Q136 288 134 265L126 101Q120 78 124 60Z'
  const crown = 'M60 44Q60 13 70 10Q100 1 130 10Q140 13 140 44Q134 60 125 64Q117 74 123 84H77Q83 74 75 64Q66 60 60 44Z'
  return `<clipPath id="body-grain"><path d="${box}"/><path d="${crown}"/></clipPath>
    ${[122,167,211,256].map((y, i) => `<g transform="translate(0 ${y})"><use href="#peg-shape" ${i % 2 ? 'transform="translate(200) scale(-1 1)"' : ''}/><rect x="${i % 2 ? 121 : 66}" y="-6" width="13" height="12" rx="4" fill="url(#peg)"/></g>`).join('')}
    <path d="${box}" fill="url(#wood)" stroke="#502517" stroke-width="1.6"/>
    <path d="${crown}" fill="url(#varnish)" stroke="#5f2c18" stroke-width="1.5"/>
    <path d="M65 48Q63 15 73 12Q97 5 127 12Q137 15 135 48L126 59H74Z" fill="url(#wood)" stroke="#f6ab54" stroke-width="1.8"/>
    <path d="M70 49Q68 16 76 14Q99 8 124 14Q132 16 130 49Z" fill="url(#varnish)" stroke="#652b10" stroke-width="2"/>
    <path d="M73 28Q75 14 81 15Q102 10 120 15Q124 14 126 19Q97 13 73 28" fill="#ffc97c" opacity=".46"/>
    <path d="M62 30Q54 27 53 43V52Q54 59 64 57L69 53L70 34ZM138 30Q146 27 147 43V52Q146 59 136 57L131 53L130 34Z" fill="url(#ridge)" stroke="#682e17"/>
    <path d="M63 27Q56 30 59 54L66 58Q61 46 67 29ZM137 27Q144 30 141 54L134 58Q139 46 133 29Z" fill="url(#maple)" stroke="#793619"/>
    <path d="M67 40Q100 34 133 40Q137 62 124 75Q118 79 122 86L78 86Q82 79 76 75Q63 62 67 40" fill="url(#inside)"/>
    <path d="M67 44Q100 38 133 44L130 58Q99 53 70 58Z" fill="url(#varnish)" stroke="#552513" stroke-width="2"/>
    <path d="M72 59Q100 54 128 59L124 66Q99 62 76 66Z" fill="url(#ridge)"/>
    <path d="M76 70Q100 65 124 70L121 80Q96 78 79 80Z" fill="url(#maple)"/>
    <path d="M74 102L78 80Q100 77 122 80L126 102Q100 96 74 102" fill="url(#ridge)" stroke="#592818"/>
    <path d="M72 105L64 275Q64 300 69 304L78 301L84 106ZM128 105L136 275Q136 300 131 304L122 301L116 106Z" fill="url(#maple)" stroke="#773819"/>
    <path d="M84 104Q100 98 116 104L123 279L128 302H72L77 279Z" fill="#25150e" stroke="#562615" stroke-width="3"/>
    <path d="M87 105H113L118 277L123 296H77L82 277Z" fill="url(#inside)"/>
    <rect x="56" width="86" height="304" filter="url(#grain)" clip-path="url(#body-grain)" opacity=".21" style="mix-blend-mode:multiply"/>
    <path d="M75 107L67 268M126 107L133 263" stroke="#ffc572" stroke-width="2" opacity=".63"/>
    ${[122,167,211,256].map((y, i) => `<rect x="${83 - 2 * i}" y="${y - 6}" width="${34 + 4 * i}" height="12" fill="url(#peg)"/>
      <path d="M${[103,87,111,80][i]} ${y}h10" stroke="${['#bd7652','#b9a292','#ab9784','#afa599'][i]}" stroke-width="11" stroke-dasharray="1.3 .55"/>`).join('')}
    ${neck(304, 32)}
    ${strings([[84,256],[93,167],[107,122],[116,211]], 301, 14)}`
}

function guitar(count) {
  const points = []
  let tuners = ''
  for (let i = 0; i < count; i++) {
    const left = i < count / 2
    const y = 210 - Math.min(i, count - 1 - i) * 125 / (count / 2 - 1)
    const x = left ? 63 : 137
    points.push([x, y])
    tuners += `<g transform="translate(${x} ${y})">
      <rect x="${left ? -37 : 0}" y="-5" width="37" height="10" fill="url(#silver)"/>
      <rect x="${left ? -50 : 30}" y="-20" width="20" height="40" rx="7" fill="url(#steel)" stroke="#756c60"/>
      <circle r="12" fill="url(#silver)" stroke="#4e473e"/><circle r="7" fill="url(#steel)" stroke="#60564c"/></g>`
  }
  return `<path d="M36 25Q55 41 100 17Q145 41 164 25L157 234Q157 252 141 269V293H59V269Q43 252 43 234Z" fill="url(#wood)" stroke="#63391c" stroke-width="3"/>
    <path d="M41 33Q55 47 100 22Q145 47 159 33L152 232Q152 252 136 268V286H64V268Q48 252 48 232Z" fill="#422415" stroke="#c09868" stroke-width="2"/>
    ${tuners}${neck(290, 41)}
    <path d="M58 296h84" stroke="#ebdabb" stroke-width="10"/>
    <path d="M57 390h86" stroke="url(#steel)" stroke-width="5"/>
    ${strings(points, 293, 68 / (count - 1))}`
}

function erhu() {
  return `<path d="M76 19Q152 23 121 94L118 410H83V89Q93 47 64 36Z" stroke="#31211b" stroke-width="2" fill="url(#wood)"/>
    <path d="M69 17L60 34" stroke="#e0c79f" stroke-width="14"/>
    ${[117,205].map(y => `<g transform="translate(0 ${y})"><use href="#peg-shape"/><rect x="48" y="-6" width="92" height="12" rx="5" fill="url(#peg)"/></g>`).join('')}
    ${strings([[61,205],[70,117]], 310, 12)}
    <path d="M90 315h21" stroke="#c7a469" stroke-width="10"/>`
}

export function headstock({ head, strings }) {
  const art = head === 'guitar' ? guitar(strings.length) : head === 'erhu' ? erhu() : violin()
  return `<svg viewBox="0 0 200 398" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>${defs}</defs>${art}</svg>`
}
