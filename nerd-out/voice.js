;(() => {
  let source,
    last = 0,
    clicks = 0
  const calls = {
    win: [[0, 0.57, 317, 477, 310]],
    ask: [
      [0, 0.51, 308, 391, 322],
      [0.55, 0.56, 319, 431, 296],
    ],
    angry: [[0, 0.6, 296, 356, 221]],
    sad: [[0, 0.78, 352, 369, 235]],
    clap: [[0, 0.49, 327, 426, 315]],
  }
  function unlock() {
    if (pref.voice === false || pref.sound === 'Muted' || !+pref.volume) return
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)()
      if (ac.state !== 'running') ac.resume().catch(() => {})
      return ac
    } catch {}
  }
  for (let key of ['click', 'keydown'])
    document.addEventListener(
      key,
      (e) => {
        if (e.target.closest?.('button,input,canvas')) unlock()
      },
      true,
    )
  function say(el, m, actor = catChoice()) {
    let call = calls[m] || calls.ask
    if (el) {
      el.call = call
      el.spoke = performance.now()
    }
    let a = unlock()
    if (!a) return
    quietCat()
    if (performVoice(a, actor, m)) return
    let gain = (0.57 * (pref.catLevel ?? 55)) / 55
    if (m === 'ask') {
      sample('soft', gain * 0.81, 1.07)
      sample('soft', gain * 0.68, 0.966, 0.55)
    } else sample('soft', gain, m === 'win' ? 1.04 : m === 'angry' ? 0.81 : m === 'sad' ? 0.87 : 1)
  }
  window.catSay = say
  window.petTalk = (el) => {
    let time = performance.now()
    clicks = time - last < 1100 ? clicks + 1 : 1
    last = time
    let m = clicks >= 3 ? 'angry' : 'ask'
    el.mood = m === 'ask' ? 'nod' : m
    el.until = time + 1050
    say(el, m)
  }
})()
