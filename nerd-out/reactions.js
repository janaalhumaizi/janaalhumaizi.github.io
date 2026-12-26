;(() => {
  let player
  function hiss(a, volume) {
    for (let i = 0; i < 3; i++) {
      let n = a.createBufferSource(),
        b = a.createBuffer(1, Math.round(a.sampleRate * 0.24), a.sampleRate)
      let arr = b.getChannelData(0)
      for (let j = 0; j < arr.length; j++)
        arr[j] = (Math.random() - 0.5) * Math.sin((Math.PI * j) / arr.length)
      n.buffer = b
      let filter = a.createBiquadFilter(),
        g = a.createGain()
      filter.type = 'bandpass'
      filter.frequency.value = 3650 - 410 * i
      filter.Q.value = 0.82
      g.gain.value = volume * 0.37
      n.connect(filter).connect(g).connect(a.destination)
      n.start(a.currentTime + i * 0.32)
    }
  }
  window.performVoice = (a, c, m) => {
    let v = c.voice || 'Soft cartoon',
      volume = ((pref.catLevel ?? 55) * pref.volume) / 10000
    player?.pause()
    window.speechSynthesis?.cancel()
    if (v === 'Custom' && c.custom?.startsWith('data:audio/')) {
      player = new Audio(c.custom)
      player.volume = volume
      let cur = player
      player.play().catch(() => note('Could not play this recording.'))
      setTimeout(() => cur.pause(), 5000)
      return true
    }
    if (v === 'Hiss hiss hiss') {
      hiss(a, volume)
      return true
    }
    if (v === 'Angry cartoon') {
      sample('soft', 0.68, 0.72)
      sample('soft', 0.53, 0.86, 0.31)
      return true
    }
    if (v === 'Soft cartoon') return false
    let word =
      m === 'angry' || v === 'Annoyed'
        ? 'Ugh!'
        : v === 'Hmm' || (v === 'Expressive' && ['ask', 'sad'].includes(m))
          ? 'Hmm…'
          : 'Yay!'
    if (!window.speechSynthesis) return false
    let line = new SpeechSynthesisUtterance(word),
      female = c.gender === 'Female'
    let available = speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang))
    let names = female
      ? /samantha|victoria|aria|karen|zira|susan|female|ava|joanna/i
      : /daniel|alex|fred|guy|david|aaron|tom|james|\bmale\b/i
    let chosen = available.find((x) => names.test(x.name))
    if (chosen) line.voice = chosen
    line.lang = chosen?.lang || 'en-US'
    line.pitch = (female ? 1.18 : 0.87) * (word === 'Ugh!' ? 0.86 : 1)
    line.rate = 0.94
    line.volume = volume
    speechSynthesis.speak(line)
    return true
  }
  window.speechSynthesis?.getVoices()
})()
