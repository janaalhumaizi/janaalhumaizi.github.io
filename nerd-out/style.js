const themes = {
  Tempo: ['#f7f7fc', '#ffffff', '#24223b', '#674bce', '#eeeaff', '#674bce'],
  Rose: ['#ffebf3', '#fffafd', '#492337', '#bd3973', '#ffd1e5', '#e44d8b'],
  Matcha: ['#eff6e8', '#fefffa', '#22372d', '#397055', '#daebcd', '#659d55'],
  Sky: ['#e7f3ff', '#fbfdff', '#203450', '#3065ba', '#d2e8ff', '#379bdf'],
  Peach: ['#fff2e7', '#fffdf9', '#502a21', '#aa4930', '#ffe0c7', '#ed7956'],
  Midnight: ['#161728', '#22243b', '#faf6ff', '#b7a2ff', '#39365e', '#dbabff'],
}
const colors = ['paper', 'surface', 'ink', 'p', 'header', 'arc'],
  palette = (n) => Object.fromEntries(colors.map((k, i) => [k, themes[n][i]])),
  fonts = {
    Classic: '-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif',
    Rounded: 'ui-rounded,"Arial Rounded MT Bold",system-ui',
    Book: 'Georgia,serif',
    Mono: 'ui-monospace,monospace',
  },
  reduce = matchMedia('(prefers-reduced-motion: reduce)'),
  defaults = {
    ...palette('Tempo'),
    pos: 'right',
    font: 'Classic',
    size: 16,
    radius: 18,
    sound: 'Chime',
    volume: 32,
    effect: reduce.matches ? 'Quiet' : 'Party',
    spark: !reduce.matches,
    label: 'Daily progress',
    phrase: 'Task complete!',
    brand: 'Nerd Out',
  },
  prefKey = 'tempo.appearance.v1'
let pref = { ...defaults },
  before,
  ac,
  frame,
  drag
try {
  Object.assign(pref, JSON.parse(localStorage.getItem('nerd-out/'+prefKey) || '{}'))
} catch {}
if (pref.brand === 'Tempo') pref.brand = 'Nerd Out'
const body = document.body,
  panel = $('studio')
function persist() {
  try {
    localStorage.setItem('nerd-out/'+prefKey, JSON.stringify(pref))
  } catch {
    note('Appearance is temporary. Browser storage unavailable.')
  }
}
function apply() {
  for (let k of colors) body.style.setProperty('--' + k, pref[k])
  let rgb = pref.p
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x < 0.04 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  body.style.setProperty(
    '--on',
    rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179 ? '#15131f' : 'white',
  )
  body.style.setProperty('--size', pref.size + 'px')
  body.style.setProperty('--radius', pref.radius + 'px')
  body.style.setProperty('--type', fonts[pref.font])
  body.dataset.pos = pref.pos
  document.querySelector('.logo').innerHTML =
    esc(pref.brand || 'Nerd Out') + '<i>.</i><span class="byline">by Jana Alhumaizi</span>'
  decorate()
}
function decorate() {
  const title = document.querySelector('.progress h2')
  title.innerHTML = esc(pref.label || 'Daily progress') + '<span class="grip">⠿</span>'
  title.title = 'Drag left, center or right to move'
  title.onpointerdown = (e) => {
    if (e.button !== 0) return
    title.setPointerCapture(e.pointerId)
    drag = e.clientX
  }
  title.onpointermove = (e) => {
    if (drag == null) return
    let box = title.closest('.progress')
    box.style.transform = 'translateX(' + (e.clientX - drag) + 'px)'
    box.style.zIndex = 3
    box.style.position = 'relative'
    box.style.pointerEvents = 'none'
  }
  title.onpointerup = (e) => {
    if (drag == null) return
    title.closest('.progress').removeAttribute('style')
    if (Math.abs(e.clientX - drag) > 20) {
      pref.pos = e.clientX < innerWidth * 0.4 ? 'left' : e.clientX > innerWidth * 0.6 ? 'right' : 'top'
      apply()
      if (panel.hidden) persist()
      else controls()
    }
    drag = null
  }
  title.onpointercancel = () => {
    drag = null
    title.closest('.progress').removeAttribute('style')
  }
}
globalThis.tempoDecorate = decorate
function studio() {
  if (panel.hidden) {
    before = { ...pref }
    panel.hidden = false
    panel.classList.toggle('flip', pref.pos === 'right' && innerWidth > 850)
    controls()
  } else closeStyle(false)
}
function closeStyle(ok) {
  if (ok) persist()
  else {
    pref = before
    apply()
  }
  panel.hidden = true
  $('custom').focus()
}
function controls() {
  const row = (label, content) => '<label class="spread">' + label + content + '</label>',
    select = (key, label, opts) =>
      row(
        label,
        '<select data-k="' +
          key +
          '">' +
          opts.map((v) => '<option ' + (v === pref[key] ? 'selected' : '') + '>' + v + '</option>').join('') +
          '</select>',
      ),
    range = (k, l, min, max) =>
      row(
        l,
        '<input type="range" min="' + min + '" max="' + max + '" data-k="' + k + '" value="' + pref[k] + '">',
      ),
    txt = (k, l, len) =>
      row(l, '<input type="text" maxlength="' + len + '" data-k="' + k + '" value="' + esc(pref[k]) + '">')
  panel.innerHTML =
    '<div class="fixed spread"><h2>Customize</h2><div class="row"><button class="hide" onclick="panel.classList.toggle(\'flip\')">Move panel</button>' +
    ib('close', 'Cancel', 'closeStyle(false)') +
    '</div></div><h3>Color themes</h3><div class="swatches">' +
    Object.entries(themes)
      .map(
        ([n, c]) =>
          `<button data-theme="${n}" class="${colors.every((k, i) => pref[k] === c[i]) ? 'selected' : ''}"><i style="background:linear-gradient(115deg,${c[0]} 33%,${c[4]} 33% 66%,${c[3]} 66%)"></i>${n}</button>`,
      )
      .join('') +
    '</div><h3>Daily progress</h3>' +
    select('pos', 'Position', ['left', 'top', 'right']) +
    txt('label', 'Card title', 28) +
    '<h3>Celebrations</h3>' +
    select('effect', 'On completion', ['Party', 'Confetti', 'Balloons', 'Quiet']) +
    row('Spark trail', '<input type="checkbox" data-k="spark" ' + (pref.spark ? 'checked' : '') + '>') +
    select('sound', 'Sound', [
      'Chime',
      'Pop',
      'Twinkle',
      'Bubble',
      'Sparkle',
      'Sonar',
      'Arcade',
      'Custom',
      'Muted',
    ]) +
    range('volume', 'Volume', 0, 100) +
    '<details class="more"><summary>My own sound</summary><input type="file" id="uploadSound" accept="audio/*"><small id="audioNote"></small><small>Local clip · Up to 1 MB · First 5 seconds</small><div class="row"><button onclick="customSound()">Play clip</button><button id="removeClip">Remove</button></div></details>' +
    txt('phrase', 'Message', 32) +
    '<button class="wide" onclick="celebrate(true)">Preview celebration</button><div class="ring" hidden id="sample" style="--v:85%"><div><b>85%</b><small>Preview</small></div></div><h3>Custom colors</h3>' +
    colors
      .map((k, i) =>
        row(
          ['Background', 'Cards', 'Text', 'Buttons', 'Session headers', 'Progress ring'][i],
          '<input type="color" data-k="' + k + '" value="' + pref[k] + '">',
        ),
      )
      .join('') +
    '<h3>Type & shape</h3>' +
    txt('brand', 'Planner name', 12) +
    select('font', 'Font', Object.keys(fonts)) +
    range('size', 'Task text size', 14, 24) +
    range('radius', 'Card corners', 0, 32) +
    '<div class="spread fixed foot"><button onclick="pref={...defaults};apply();controls()">Reset style</button><button class="primary" onclick="closeStyle(true)">Save style</button></div>'
  globalThis.audioControls?.()
  panel.querySelectorAll('[data-theme]').forEach(
    (b) =>
      (b.onclick = () => {
        Object.assign(pref, palette(b.dataset.theme))
        apply()
        controls()
      }),
  )
  panel.oninput = (e) => {
    let t = e.target,
      k = t.dataset.k
    if (!k) return
    pref[k] = t.type === 'checkbox' ? t.checked : t.value
    apply()
    if (t.type === 'color') panel.querySelectorAll('.selected').forEach((b) => b.classList.remove('selected'))
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden && !modal.open) closeStyle(false)
})
function chime() {
  if (pref.sound === 'Muted' || !+pref.volume) return
  if (pref.sound === 'Custom') return globalThis.customSound?.()
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)()
    ac.resume()
    let pop = pref.sound === 'Pop',
      extras = {
        Bubble: [260, 375, 510, 675],
        Sparkle: [985, 1480, 1680, 2240],
        Sonar: [580, 585],
        Arcade: [370, 490, 750, 980],
      }
    ;(
      extras[pref.sound] ||
      (pop ? [460, 810] : pref.sound === 'Twinkle' ? [660, 990, 1320, 1760] : [523, 659, 784])
    ).forEach((hz, i) => {
      let o = ac.createOscillator(),
        g = ac.createGain(),
        t = ac.currentTime + 0.01 + i * 0.085
      if (pref.sound === 'Arcade') o.type = 'triangle'
      o.frequency.setValueAtTime(hz, t)
      if (pref.sound === 'Bubble') o.frequency.exponentialRampToValueAtTime(hz * 1.6, t + 0.13)
      if (pop) o.frequency.exponentialRampToValueAtTime(hz * 1.8, t + 0.09)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.0016 * pref.volume, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t + (pop ? 0.14 : 0.49))
      o.connect(g)
      g.connect(ac.destination)
      o.start(t)
      o.stop(t + 0.52)
    })
  } catch {}
}
function animateProgress(from, to, ring = document.querySelector('.ring')) {
  const num = ring.querySelector('b')
  if (reduce.matches || !pref.spark || from === to) return
  cancelAnimationFrame(ring.anim)
  ring.querySelector('.spark')?.remove()
  const star = document.createElement('i')
  star.className = 'spark'
  ring.append(star)
  let start = performance.now()
  function step(now) {
    let f = Math.min(1, Math.max(0, (now - start) / 950)),
      v = from + (to - from) * (1 - (1 - f) ** 3)
    ring.style.setProperty('--v', v + '%')
    num.textContent = Math.round(v) + '%'
    star.style.setProperty('--angle', v * 3.6 + 'deg')
    if (f < 1) ring.anim = requestAnimationFrame(step)
    else star.remove()
  }
  ring.anim = requestAnimationFrame(step)
}
function celebrate(test = false) {
  chime()
  let layer = $('rewards')
  layer.replaceChildren()
  const ring = document.querySelector('.ring'),
    pct = Number(ring.dataset.target)
  if (test) {
    const sample = $('sample')
    sample.hidden = false
    animateProgress(20, 85, sample)
  }
  if (pref.effect === 'Quiet' && !test) return
  let msg = document.createElement('div')
  msg.className = 'win'
  msg.dir = 'auto'
  msg.textContent =
    (!test && pct === 100 ? 'All tasks complete!' : pref.phrase || 'Task complete!') +
    (test ? '' : ' · ' + pct + '%')
  layer.append(msg)
  setTimeout(() => msg.remove(), 1850)
  if (reduce.matches || pref.effect === 'Quiet' || !layer.animate) return
  const rand = Math.random,
    cols = [pref.arc, '#ff849f', '#ffcc55', '#74dbbc', '#a591ff', '#63bbf9']
  function fly(el, frames, ms, delay) {
    layer.append(el)
    let a = el.animate(frames, { duration: ms, delay, fill: 'both', easing: 'ease-out' })
    a.onfinish = () => el.remove()
  }
  if (pref.effect !== 'Confetti')
    for (let i = 0; i < 9; i++) {
      let el = document.createElement('i')
      el.className = 'balloon'
      el.style.left = i * 11 + rand() * 6 + '%'
      el.style.setProperty('--b', cols[i % 6])
      let scale = 0.52 + rand() * 0.65
      fly(
        el,
        [
          { transform: 'scale(' + scale + ')' },
          { transform: 'translate(' + (rand() * 130 - 65) + 'px,-55vh) rotate(9deg) scale(' + scale + ')' },
          { transform: 'translate(0,calc(-110vh - 160px)) rotate(-7deg) scale(' + scale + ')' },
        ],
        2450 + rand() * 950,
        i * 70,
      )
    }
  if (pref.effect !== 'Balloons')
    for (let i = 0; i < 74; i++) {
      let el = document.createElement('i')
      el.style.cssText = 'width:7px;height:12px;border-radius:2px;top:45%;left:50%;background:' + cols[i % 6]
      let x = rand() * 120 - 60
      fly(
        el,
        [
          { transform: 'scale(.2)' },
          { transform: 'translate(' + x * 0.75 + 'vw,' + -rand() * 55 + 'vh) rotate(240deg)', offset: 0.33 },
          { transform: 'translate(' + x + 'vw,60vh) rotate(800deg)', opacity: 0 },
        ],
        1250 + rand() * 800,
        rand() * 160,
      )
    }
}
function finishTask(i, box) {
  let from = Number(document.querySelector('.ring').dataset.target)
  d.tasks[i].done = box.checked
  render()
  if (d.tasks[i].done) {
    celebrate()
    animateProgress(from, Number(document.querySelector('.ring').dataset.target))
  }
}
function rewardAfterTimer(m) {
  let from = Number(document.querySelector('.ring').dataset.target)
  setTimeout(() => {
    celebrate()
    animateProgress(from, Number(document.querySelector('.ring').dataset.target))
  }, 0)
}
apply()
