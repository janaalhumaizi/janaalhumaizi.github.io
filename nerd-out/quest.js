;(() => {
  const trips = [
    [
      'Najm',
      'Space voyage',
      ['Mars', 'Saturn', 'The Moon', 'Pluto', 'Mercury', 'Venus', 'Jupiter', 'Uranus', 'Neptune'],
      'rocket',
      '#282858',
      '#7464c5',
      '#9fe4ff',
      'Build a rocket',
    ],
    [
      'Mawj',
      'Island voyage',
      ['Socotra', 'Hawaii', 'Farasan Islands', 'Bali', 'Maldives', 'Santorini'],
      'boat',
      '#006176',
      '#49c8ce',
      '#ffbd76',
      'Build a sailboat',
    ],
    [
      'Rish',
      'City flight',
      ['Tokyo', 'Paris', 'Riyadh', 'London', 'Dubai', 'New York', 'Cairo', 'Sydney', 'Kuala Lumpur'],
      'plane',
      '#354c91',
      '#8bb5ec',
      '#f9aecc',
      'Build a plane',
    ],
    [
      'Miftah',
      'Great escape',
      ['Firefly Forest', 'Crystal Valley', 'Moonlit Woods'],
      'escape',
      '#1f384e',
      '#4d8284',
      '#b8e6a8',
      'Untie the knots',
    ],
    [
      'Qalam',
      'Graduation day',
      ['Graduation Hall', 'Campus Garden', 'Grand Auditorium'],
      'grad',
      '#713c71',
      '#f4998b',
      '#ffdc82',
      'Reach the ceremony',
    ],
  ]
  const get = (x) => {
    let j = x.journey || p.journey || {},
      i = Number.isInteger(j.i) && trips[j.i] ? j.i : 4,
      t = trips[i]
    return { i, t, place: t[2].includes(j.place) ? j.place : t[2][0], name: t[0], cat: j.cat }
  }
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
  const scene = garageHTML
  const heritage = [
    'Najm · Astrolabe workshop · Inspired by Maryam al-Asturlabi',
    'Mawj · Navigation · Inspired by Ahmad ibn Majid',
    'Rish · Flight · Inspired by Abbas ibn Firnas',
    'Miftah · Mechanics · Inspired by Al-Jazari',
    'Qalam · Learning · Inspired by Fatima al-Fihri',
  ]
  function stats(x) {
    const r = pack(x),
      a = r.a.filter((s) => s.items.length),
      k = a.filter((s) => s.items.every((i) => x.tasks[i].done)).length,
      n = a.length
    let stop = date(x.dt)
    stop.setHours(0, 0, 0, 0)
    stop.setMinutes(x.end ? mins(x.end) + (mins(x.end) < mins(x.at) ? 1440 : 0) : Math.max(1440, r.cursor))
    return { k, n, win: n > 0 && n === k, sad: n > k && Date.now() > stop.getTime() }
  }
  let stamps = [],
    useJourney = true
  try {
    stamps = JSON.parse(localStorage.getItem('nerd-out/'+'tempo.passport') || '[]')
    useJourney = localStorage.getItem('nerd-out/'+'tempo.show') !== 'no'
  } catch {}
  function stamp(j) {
    let code = d.dt + '|' + j.i + '|' + j.place + '|' + p.name
    if (!stamps.some((s) => s.code === code)) {
      stamps.unshift({
        code,
        place: j.place,
        i: j.i,
        name: j.name,
        cat: (({ photo, custom, ...rest }) => rest)(catChoice()),
        date: d.dt,
      })
      try {
        localStorage.setItem('nerd-out/'+'tempo.passport', JSON.stringify(stamps))
      } catch {
        note('Stamp available this visit only')
      }
    }
  }
  function passport() {
    popup(
      'My passport',
      `<p class="muted sub">${stamps.length} arrivals · Saved on this device</p><div class="souvenirs">${stamps.map((s) => `<article>${scene(get({ journey: s }), 1, 1, false, 'stamp')}<b>${esc(s.place)}</b><small>${esc(s.date)} · ${esc(s.name)}</small></article>`).join('') || '<p>Finish all sessions in a day to earn a destination stamp.</p>'}</div>`,
    )
  }
  function picker(callback, choice = get(d)) {
    let i = choice.i,
      picks = trips.map((t, index) => ({ i: index, name: t[0], place: t[2][0] }))
    picks[i] = { i, name: choice.name, place: choice.place }
    popup(
      'Where do you want to go?',
      `<div id="carousel"></div><div class="spread wrap"><button type="button" id="skipQuest">No journey</button><button class="primary" id="chooseQuest">Choose journey</button></div>`,
      () => {
        callback({ ...picks[i] })
        return false
      },
    )
    $('form').querySelector('.actions').remove()
    $('skipQuest').onclick = () => callback({ off: true })
    function paint() {
      let t = trips[i],
        j = picks[i]
      $('carousel').innerHTML =
        `<div class="swipe">${scene({ ...j, t }, 2, 3)}<button type="button" aria-label="Previous journey" id="prevJ">‹</button><button type="button" aria-label="Next journey" id="nextJ">›</button></div><div class="dots">${rep(5, (a) => '<button type="button" data-trip="' + a + '" class="' + (a === i ? 'chosen' : '') + '" aria-label="' + trips[a][1] + '"></button>')}</div><h2>${t[1]}</h2><p class="muted">${heritage[i]}<br>${t[7]} · One step per completed session</p><div class="fields"><button type="button" id="dress" style="align-self:end">Character studio</button><label>Destination<select id="place">${t[2].map((v) => '<option ' + (v === j.place ? 'selected' : '') + '>' + v + '</option>').join('')}</select></label></div>`
      let go = (a) => {
        window.pageTurn?.()
        i = (a + 5) % 5
        paint()
      }
      $('dress').onclick = () => wardrobe(() => picker(callback, j))
      $('place').onchange = (e) => {
        j.place = e.target.value
        document.querySelector('.swipe canvas').outerHTML = scene({ ...j, t }, 2, 3)
      }
      $('prevJ').onclick = () => go(i - 1)
      $('nextJ').onclick = () => go(i + 1)
      $('carousel')
        .querySelectorAll('[data-trip]')
        .forEach((b) => (b.onclick = () => go(+b.dataset.trip)))
      let start,
        sw = document.querySelector('.swipe')
      sw.onpointerdown = (e) => {
        if (!e.target.closest('button')) {
          start = e.clientX
          sw.setPointerCapture(e.pointerId)
        }
      }
      sw.onpointerup = (e) => {
        if (start != null && Math.abs(e.clientX - start) > 40) go(i + Math.sign(start - e.clientX))
        start = null
      }
    }
    paint()
  }
  window.newPlan = () => picker((j) => setupPlan(j), get({ journey: { i: 4 } }))
  window.chooseToday = () =>
    picker((j) => {
      d.journey = j
      modal.close()
      render()
    })
  window.passport = passport
  function finishScene(j, r, replay = false) {
    if (!replay && r.win) stamp(j)
    popup(
      r.win ? 'You made it to ' + j.place + '!' : 'Session complete',
      `<div class="swipe">${scene(j, r.k, r.n, false, r.win ? 'win' : 'step')}</div><h2>${esc(j.name)} · ${r.k} / ${r.n} sessions</h2><p class="muted sub">${r.win ? 'Destination stamp unlocked' : progress(j, r)}</p><div class="actions spread">${r.win ? '<button type="button" onclick="passport()">My passport</button>' : '<span></span>'}<button type="button" class="primary" onclick="modal.close()">${r.win ? 'Done' : 'Continue'}</button></div>`,
    )
  }
  function progress(j, r) {
    if (r.win) return 'Arrived in ' + j.place
    if (r.sad) return 'Time’s up. Your progress is safe.'
    if (!r.n) return 'Add tasks to begin.'
    if (j.i === 4) return 'Step ' + (r.k + 1) + ' of ' + r.n + ' · Climb to the stage'

    return nextPart(j.i, r.k, r.n) + ' · ' + (r.n - r.k) + ' session' + (r.n - r.k === 1 ? '' : 's') + ' left'
  }
  window.timerBay = (on) =>
    d.journey?.off || !useJourney ? '' : scene(get(d), stats(d).k, stats(d).n || 1, false, on ? 'work' : '')
  function mount() {
    let dest = $('trip')
    if (!dest) return
    let j = get(d),
      r = stats(d),
      busy = d.tasks.some((t) => !t.done && t.timer?.end > Date.now()),
      on = d.working || busy
    if (!window.entrySeen && (j.i !== 4 || d.journey?.off || !useJourney)) {
      dest.innerHTML = `<div class="travel"><div class="land">${scene(get({ journey: { i: 4 } }), 0, 3)}</div><div class="tripcopy"><small>NERD OUT</small><h2>Graduation day</h2><p>Climb one step per session.</p><button class="primary" id="resumeTrip">Continue my plan</button></div></div>`
      $('resumeTrip').onclick = () => {
        window.entrySeen = true
        mount()
      }
      return
    }
    window.entrySeen = true
    if (d.journey?.off || !useJourney) {
      dest.innerHTML =
        '<div class="row"><button class="compact" onclick="chooseToday()">Choose journey</button><button class="compact" onclick="passport()">Passport</button></div>'
      return
    }
    dest.innerHTML = `<div class="travel"><button class="land" aria-label="Interact with ${esc(j.name)}" id="pet">${scene(j, r.k, r.n || 1, r.sad && !on, on && !r.win ? 'work' : '')}</button><div class="tripcopy"><div class="spread"><small>${esc(j.name)} · ${j.t[1]}</small><button class="icon compact" onclick="passport()">Passport (${stamps.length})</button></div><h2>${esc(j.place)}</h2><p class="muted">${esc(progress(j, r))}</p><div class="journeybar"><i style="width:${(100 * r.k) / (r.n || 1)}%"></i></div><div class="spread"><b>${r.k} / ${r.n} sessions</b><div class="catActions"><button class="compact" onclick="wardrobe()">Character</button><button class="compact" onclick="chooseToday()">Change journey</button></div></div><small>Tap to talk · Triple tap for a grumpy reaction</small><div class="baybuttons">${r.n && !r.win ? '<button class="compact primary" id="build" ' + (busy ? 'disabled' : '') + '>' + (busy ? 'Timer running' : on ? 'Pause work' : 'Start session') + '</button>' : ''}${r.win ? '<button class="compact" id="replayTrip">Replay arrival</button>' : ''}<button class="compact" id="demo" ${r.k ? '' : 'disabled'}>${r.k ? 'Preview journey' : 'Preview locked · Finish session 1'}</button></div></div></div>`
    if ($('build'))
      $('build').onclick = () => {
        d.working = !d.working
        save()
        mount()
      }
    if ($('replayTrip')) $('replayTrip').onclick = () => finishScene(j, r, true)
    $('demo').onclick = () =>
      stats(d).k > 0 &&
      popup(
        'Preview · ' + j.place,
        `<div class="swipe">${scene(j, 3, 3, false, 'preview')}</div><p class="muted">Demo only · Your study progress stays the same.</p><button type="button" onclick="modal.close()">Close</button>`,
      )
    $('pet').onclick = () => {
      petTalk($('pet').querySelector('canvas'))
    }
    dest.dataset.sad = String(r.sad)
  }
  window.journeyMount = mount
  mount()
  setInterval(() => {
    if ($('trip') && String(stats(d).sad) !== $('trip').dataset.sad && !d.journey?.off) mount()
  }, 30000)
  function reward(prev) {
    let r = stats(d)
    if (r.k === prev.k) reactCat('clap')
    if (!d.journey?.off && r.k > prev.k) {
      d.working = false
      save()
      let j = get(d)
      finishScene(j, r)
      mount()
    }
  }
  const finish = window.finishTask
  window.finishTask = (i, box) => {
    let prev = stats(d)
    if (box.checked) d.tasks[i].completedOn = iso(new Date())
    finish(i, box)
    if (d.tasks[i].done) reward(prev)
  }
  const timerReward = window.rewardAfterTimer
  window.rewardAfterTimer = (m, i) => {
    let old = d
    d.tasks[i].done = false
    let prev = stats(d)
    d.tasks[i].done = true
    timerReward(m)
    setTimeout(() => {
      if (old === d) reward(prev)
    }, 40)
  }
  let clip = '',
    clipName = '',
    playing,
    ownKey = 'tempo.clip'
  try {
    let saved = JSON.parse(localStorage.getItem('nerd-out/'+ownKey) || '{}')
    clip = saved.url || ''
    clipName = saved.name || ''
  } catch {}
  function playClip() {
    if (!clip) {
      note('Choose an audio file first.')
      return
    }
    playing?.pause()
    let a = (playing = new Audio(clip))
    a.volume = pref.volume / 100
    a.play().catch(() => note('Could not play that file. Try MP3 or WAV.'))
    setTimeout(() => a.pause(), 5000)
  }
  window.customSound = playClip
  window.audioControls = () => {
    const label = $('audioNote')
    label.insertAdjacentHTML(
      'afterend',
      `<div><label><input type="checkbox" id="catVoice" ${pref.voice !== false ? 'checked' : ''}> Character voice</label><label>Voice volume<input type="range" data-k="catLevel" min="0" max="100" value="${pref.catLevel ?? 55}"></label><label><input type="checkbox" data-k="storyFX" ${pref.storyFX !== false ? 'checked' : ''}> Journey sounds</label><label><input type="checkbox" data-k="uiFX" ${pref.uiFX !== false ? 'checked' : ''}> Interface sounds</label><div class="row wrap">${['ask', 'angry', 'win'].map((m, i) => '<button class="compact" type="button" data-voice="' + m + '">' + ['Double meow', 'Grumpy', 'Victory'][i] + '</button>').join('')}</div></div>`,
    )
    $('catVoice').onchange = (e) => (pref.voice = e.target.checked)
    panel.querySelectorAll('[data-voice]').forEach((b) => (b.onclick = () => catSay(null, b.dataset.voice)))
    label.textContent = clipName || 'Up to 1 MB · Plays the first 5 seconds'
    $('uploadSound').onchange = async (e) => {
      let f = e.target.files[0]
      if (!f) return
      if (f.size > 1048576 || !f.type.startsWith('audio/')) {
        label.textContent = 'Choose an audio file under 1 MB.'
        return
      }
      try {
        let reader = new FileReader(),
          url = await new Promise((ok, no) => {
            reader.onload = () => ok(reader.result)
            reader.onerror = no
            reader.readAsDataURL(f)
          })
        let a = new Audio()
        await new Promise((ok, no) => {
          a.onloadedmetadata = ok
          a.onerror = no
          a.preload = 'metadata'
          a.src = url
        })
        localStorage.setItem('nerd-out/'+ownKey, JSON.stringify({ url, name: f.name }))
        clip = url
        clipName = f.name
        label.textContent = clipName
        pref.sound = 'Custom'
        panel.querySelector('[data-k="sound"]').value = 'Custom'
      } catch {
        label.textContent = 'Cannot save this clip. Try a shorter MP3.'
      }
    }
    $('removeClip').onclick = () => {
      playing?.pause()
      clip = clipName = ''
      try {
        localStorage.removeItem('nerd-out/'+ownKey)
      } catch {}
      label.textContent = 'Clip removed'
      if (pref.sound === 'Custom') {
        pref.sound = 'Chime'
        panel.querySelector('[data-k="sound"]').value = 'Chime'
      }
      if (before?.sound === 'Custom') before.sound = 'Chime'
    }
  }
})()
