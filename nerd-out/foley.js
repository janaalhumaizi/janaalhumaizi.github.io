;(() => {
  let bus,
    noise,
    enabled = false
  function ready() {
    if (!enabled || pref.sound === 'Muted' || !+pref.volume) return false
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)()
      if (ac.state === 'suspended') ac.resume().catch(() => {})
      if (!bus) {
        bus = ac.createGain()
        bus.connect(ac.destination)
        noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
        let s = noise.getChannelData(0)
        for (let i = 0; i < s.length; i++) s[i] = 2 * Math.random() - 1
      }
      bus.gain.value = pref.volume / 100
      return true
    } catch {
      return false
    }
  }
  function play(kind, level = 1) {
    if (!ready()) return
    let base = ac.currentTime
    function layer(freq, to, d, v, type = 'sine', delay = 0, attack = 0.009) {
      let start = base + delay,
        g = ac.createGain(),
        n
      if (type === 'noise') {
        n = ac.createBufferSource()
        n.buffer = noise
        n.loop = true
        let filter = ac.createBiquadFilter()
        filter.type = 'bandpass'
        filter.Q.value = 0.78
        filter.frequency.setValueAtTime(freq, start)
        filter.frequency.exponentialRampToValueAtTime(to, start + d)
        n.connect(filter).connect(g)
      } else {
        n = ac.createOscillator()
        n.type = type
        n.frequency.setValueAtTime(freq, start)
        n.frequency.exponentialRampToValueAtTime(to, start + d)
        n.connect(g)
      }
      g.gain.setValueAtTime(0.00001, start)
      g.gain.linearRampToValueAtTime(v * level, start + attack)
      g.gain.exponentialRampToValueAtTime(0.00001, start + d)
      g.connect(bus)
      if (type === 'noise') n.start(start, Math.random())
      else n.start(start)
      n.stop(start + d + 0.02)
      n.onended = () => g.disconnect()
    }
    let air = (a, b, d, v, l = 0, h = 0.01) => layer(a, b, d, v, 'noise', l, h)
    switch (kind) {
      case 'tap':
        layer(490, 225, 0.108, 0.079)
        air(2100, 700, 0.06, 0.07)
        break
      case 'flip':
        air(690, 2240, 0.26, 0.21, 0, 0.06)
        break
      case 'metal':
        layer(162, 63, 0.19, 0.25)
        air(3010, 410, 0.14, 0.38)
        layer(1132, 1098, 0.36, 0.057)
        layer(1820, 1650, 0.23, 0.027)
        break
      case 'wood':
        layer(244, 102, 0.18, 0.23)
        air(1200, 220, 0.16, 0.31)
        break
      case 'lock':
        air(3640, 740, 0.16, 0.28)
        layer(390, 270, 0.18, 0.12)
        layer(615, 580, 0.21, 0.11, 'sine', 0.08)
        break
      case 'rope':
        for (let q = 0; q < 7; q++) air(900 + Math.random() * 1450, 420, 0.105, 0.25, q * 0.031)
        air(410, 1350, 0.34, 0.21)
        break
      case 'snap':
        air(1050, 4320, 0.22, 0.48)
        layer(330, 90, 0.25, 0.17)
        break
      case 'wave':
        air(340, 610, 2.54, 0.52, 0, 0.73)
        air(1900, 900, 2.25, 0.11, 0.24, 0.58)
        break
      case 'jet':
        air(170, 1080, 1.85, 0.56, 0, 0.42)
        layer(96, 204, 1.59, 0.085, 'triangle', 0, 0.34)
        layer(390, 760, 1.85, 0.031, 'sine', 0, 0.4)
        break
      case 'rocket':
        air(110, 350, 1.82, 1.25, 0, 0.23)
        air(940, 350, 1.7, 0.26, 0, 0.28)
        layer(79, 42, 1.68, 0.16, 'triangle', 0, 0.21)
        break
      case 'wind':
        air(435, 235, 1.77, 0.26, 0, 0.45)
        break
      case 'steps':
        air(710, 190, 0.24, 0.29)
        layer(155, 70, 0.16, 0.19)
        break
      case 'diploma':
        air(1400, 3300, 0.4, 0.14)
        ;[294, 370, 440, 587].forEach((f, q) => layer(f, f, 0.97, 0.095, 'sine', q * 0.14, 0.04))
        break
      case 'crowd':
        for (let q = 0; q < 45; q++) air(800 + Math.random() * 1700, 550, 0.14, 0.13, Math.random() * 1.65)
        break
      case 'bird':
        layer(1160, 1620, 0.21, 0.032)
        layer(1470, 1210, 0.32, 0.028, 'sine', 0.2)
        break
      case 'night':
        layer(640, 620, 1.42, 0.033, 'sine', 0, 0.16)
        air(300, 450, 1.52, 0.23)
        break
      case 'pulse':
        layer(154, 115, 0.37, 0.12)
        layer(104, 84, 0.28, 0.084, 'sine', 0.17)
        break
    }
  }
  let last = 0
  function ui(e) {
    if (e.type === 'change' && e.target.dataset?.k === 'sound' && e.target.value === 'Muted' && bus) {
      bus.gain.value = 0
      return
    }
    if (e.type === 'keydown' && !['Enter', ' ', 'Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    enabled = true
    if (!ready() || pref.uiFX === false) return
    if (e.target.closest?.('#pet,canvas,[data-voice]')) return
    let now = performance.now()
    if (now - last < 85) return
    last = now
    if (e.type === 'click' && !e.target.closest?.('button,input,select,a,summary,label')) return
    play(
      e.type === 'change' || e.type === 'dragend' || e.target.closest?.('#nextJ,#prevJ,.days')
        ? 'flip'
        : 'tap',
    )
  }
  for (let type of ['click', 'change', 'dragend', 'keydown']) document.addEventListener(type, ui, true)
  document.addEventListener('visibilitychange', () => {
    if (bus && document.hidden) bus.gain.value = 0
  })
  window.pageTurn = () => {
    enabled = true
    if (pref.uiFX !== false) play('flip')
  }
  window.storyFX = (el, i, t, mode, work, step, win, b, flight, arrived, span, end, n) => {
    if (
      (!mode && !arrived) ||
      !enabled ||
      pref.storyFX === false ||
      mode === 'stamp' ||
      !el ||
      !el.isConnected ||
      document.hidden
    )
      return
    let history = (el.foley ??= {})
    if (i === 1 && (!history.surf || t - history.surf >= 7.45) && ready()) {
      history.surf = t + 0.00001
      sample('waves', win ? 0.98 : 0.68, 1, 0, el)
    }
    if (i === 2 && win && b > 1.05 && !history.flight && ready()) {
      history.flight = true
      sample('plane', 0.83, 1, 0, el)
    }
    function cue(key, sound, idx = 0, level = 1) {
      if (history[key] === idx) return
      history[key] = idx
      play(sound, level)
    }
    let loop = (name, gap, level) => cue(name, name, Math.floor(t / gap), level)
    if (arrived) {
      if (win) cue('arrive', 'crowd')
      if (!win || flight > 11) return

      if (i === 3) loop('bird', 4, 0.58)
      if (i === 2) loop('wind', 2, 0.55)
      return
    }
    if (i === 4) {
      let duration = mode === 'preview' ? end / n : end
      if (step && b < 0 && t % duration > duration * 0.72) cue('stair', 'steps', Math.floor(t / duration))
      if (win && b > 0) cue('stage', 'steps')
      if (win && flight > 1.35) cue('paper', 'diploma')
      if (win && flight > 2.6) cue('cheers', 'crowd')
      return
    }
    if (i === 3) {
      if (work) cue('tug', 'rope', Math.floor((t * 10) / 6.283), 0.8)
      if (step && b >= 0) cue('untie', 'snap')
      if (win && b > 0.88) loop('steps', 0.253)
      else if (work) loop('pulse', 2.9, 0.65)
      return
    }
    if (win && b > 0.16) cue('board', 'steps')
    if (win && b > 1.1) {
      cue('belt', 'lock')
      if (i === 1) loop('wind', 1.53, 0.46)
      else if (i === 2) loop('wind', 1.34, 0.55)
      else if (flight < 1.5) loop('rocket', 0.74)
      else loop('night', 1)
      return
    }

    if (work && Math.sin(t * 8) < -0.59)
      cue('hit', i === 1 ? 'wood' : 'metal', Math.floor((t * 8) / 6.283), mode === 'work' ? 0.54 : 1)
    if (step && t >= 0.93 * span)
      cue('join', 'lock', Math.min(Math.round(end / span) - 1, Math.floor(t / span + 0.07)))
  }
})()
