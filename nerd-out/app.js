const $ = (id) => document.getElementById(id),
  modal = $('modal'),
  key = 'tempo.1',
  uid = () => crypto.randomUUID(),
  esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  date = (d) => new Date(d + 'T12:00:00'),
  iso = (d) =>
    [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
      '-',
    ),
  next = (d) => {
    let a = date(d)
    a.setDate(a.getDate() + 1)
    return iso(a)
  },
  mins = (s) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]),
  duration = (m) => (m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '') : m + 'm'),
  time = (m) =>
    (Math.floor(m / 60) % 12 || 12) +
    ':' +
    String(m % 60).padStart(2, '0') +
    (m % 1440 < 720 ? ' AM' : ' PM') +
    (m >= 1440 ? ' +' + Math.floor(m / 1440) + 'd' : ''),
  sum = (a) => a.reduce((v, t) => v + t.m, 0)
const paths = {
  edit: 'M4 16L16 4L20 8L8 20H4ZM13 7L17 11',
  clock: 'M12 7V12L16 14 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',
  coffee: 'M3 8H17V14Q17 19 12 19H8Q3 19 3 14ZM17 9H19A3 3 0 0 1 19 15H17M6 3V5M10 3V5M14 3V5',
  play: 'M8 4L20 12L8 20Z',
  cal: 'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',
  up: 'M5 15L12 8L19 15',
  down: 'M5 9L12 16L19 9',
  close: 'M6 6L18 18M18 6L6 18',
  settings: 'M3 7H8M12 7H21M3 17H13M17 17H21M8 4H12V10H8ZM13 14H17V20H13Z',
}
const icon = (n) =>
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[n] +
    '"/></svg>',
  ib = (n, title, fn) =>
    '<button type="button" class="icon" title="' +
    title +
    '" aria-label="' +
    title +
    '" onclick="' +
    fn +
    '">' +
    icon(n) +
    '</button>'
function task(name = '', m = 25, c = 0) {
  return {
    id: uid(),
    name,
    m,
    done: false,
    link: c ? 'https://janaalhumaizi.github.io/csc361-ai-practice/#practice?chapter=' + c : '',
    score: '',
    max: { 8: 19, 9: 40, 10: 22, 11: 21 }[c] || '',
    pin: 0,
  }
}
function day(dt, at = '09:00', rows = []) {
  return {
    dt,
    at,
    end: '',
    cap: 90,
    gap: 15,
    limit: 0,
    breaks: {},
    names: {},
    tasks: rows.map((r) => task(...r)),
  }
}
let seed={name:'My study day',days:[day(iso(new Date()),'09:00',[
  ['Review notes',25],['Practice questions',30],['Check answers',10],['Try a timed quiz',30]
])]}
let db = { plans: [seed], p: 0, d: 0 },
  p,
  d,
  draft,
  tid,
  toastId
try {
  let data = localStorage.getItem('nerd-out/'+key)
  if (data) db = JSON.parse(data)
} catch {}
function track() {
  for (let plan of db.plans)
    for (let day of plan.days)
      for (let t of day.tasks) {
        if (t.done && !t.completedOn) t.completedOn = day.dt
        if (!t.done) delete t.completedOn
        let a = t.timer
        if (a?.mark) {
          let seconds = Math.max(0, Math.floor((Math.min(Date.now(), a.end || Date.now()) - a.mark) / 1000))
          let stamp = iso(new Date(a.mark))
          t.log ??= {}
          if (seconds > 0) t.log[stamp] = (t.log[stamp] || 0) + seconds
          t.tracked = (t.tracked || 0) + seconds
          a.mark = a.end > Date.now() && !t.done ? a.mark + 1000 * seconds : 0
          if (t.done && a.end) {
            a.left = Math.max(0, Math.ceil((a.end - Date.now()) / 1000))
            a.end = 0
          }
        }
      }
}
function save() {
  track()
  if (window.accountMode?.()) {
    window.queueCloud?.()
    return
  }
  try {
    localStorage.setItem('nerd-out/'+key, JSON.stringify(db))
  } catch {
    $('saved').textContent = 'Storage unavailable'
    note('Storage unavailable. Export a backup.')
  }
}
function note(s) {
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(toastId)
  toastId = setTimeout(() => ($('toast').hidden = true), 3500)
}
function pack(x) {
  let a = [],
    cursor = mins(x.at)
  for (let [i, t] of x.tasks.entries()) {
    let last = a.at(-1),
      target = t.pin || 0
    if (!last || target > a.length || last.used + t.m > x.cap) {
      const count = Math.max(a.length + 1, target)
      while (a.length < count) {
        if (a.length) cursor += x.breaks[a.length] ?? x.gap
        a.push({ start: cursor, used: 0, items: [] })
      }
      last = a.at(-1)
    }
    last.items.push(i)
    last.used += t.m
    cursor += t.m
  }
  while (a.length < x.limit) {
    if (a.length) cursor += x.breaks[a.length] ?? x.gap
    a.push({ start: cursor, used: 0, items: [] })
  }
  let end = x.end ? mins(x.end) : null
  if (end !== null && end < mins(x.at)) end += 1440
  return {
    a,
    cursor,
    over: end === null ? 0 : Math.max(0, cursor - end),
    extra: x.limit ? Math.max(0, a.length - x.limit) : 0,
  }
}
function render() {
  p = db.plans[db.p]
  d = p.days[db.d]
  save()
  let { a, cursor, over, extra } = pack(d),
    total = sum(d.tasks),
    done = d.tasks.filter((t) => t.done),
    studied = sum(done),
    pct = total ? Math.round((100 * studied) / total) : 0
  $('app').innerHTML =
    `<div class="spread top"><div><div class="title"><h1 dir="auto">${esc(p.name)}</h1>${ib('edit', 'Rename plan', 'renamePlan()')}</div><p class="muted sub">${a.length} sessions &nbsp;·&nbsp; ${d.tasks.length} tasks &nbsp;·&nbsp; ${duration(total)} of study</p></div><button class="primary" onclick="editor()">${icon('settings')} Edit plan</button></div>
 <div class="days">${p.days.map((x, i) => `<button class="${db.d === i ? 'active' : ''}" onclick="db.d=${i};render()">${icon('cal')}${date(x.dt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + time(mins(x.at))}</button>`).join('')}<button onclick="addDay()">+ Add day</button></div>
 <div id="trip"></div><div class="layout"><div>${over || extra ? `<div class="notice">${over ? 'Over your finish time by ' + duration(over) + '. ' : ''}${extra ? extra + ' extra session(s) needed. ' : ''}<button class="compact" onclick="moveOverflow()">Move overflow to next day</button></div>` : ''}
 ${a
   .map(
     (
       s,
       j,
     ) => `<div class="panel session"><div class="spread head"><div><h2 dir="auto">${esc(d.names[j + 1] || 'Session ' + (j + 1))}</h2><small>${s.items.filter((i) => d.tasks[i].done).length} / ${s.items.length} tasks · ${s.used} min</small></div><div class="row"><span class="tag clock">${icon('clock')}${time(s.start)} – ${time(s.start + s.used)}</span>${ib('edit', 'Session settings', 'session(' + (j + 1) + ')')}</div></div>
 ${s.items
   .map((i) => {
     let t = d.tasks[i]
     return `<div class="task"><label><input type="checkbox" ${t.done ? 'checked' : ''} onchange="finishTask(${i},this)"><span dir="auto">${esc(t.name)}</span></label>${/^https?:\/\//i.test(t.link) ? `<a class="link" href="${esc(t.link)}" target="_blank" rel="noopener">Open</a>` : ''}<span class="pill">${t.m} min</span>${ib('play', 'Timer and score', 'timer(' + i + ')')}</div>`
   })
   .join(
     '',
   )}${!s.items.length ? `<button class="icon" onclick="editor(${j + 1})">+ Add task</button>` : ''}</div>
 ${j < a.length - 1 ? `<div class="break">${icon('coffee')} Break · ${a[j + 1].start - s.start - s.used} min <span class="hide"> &nbsp; ${time(s.start + s.used)} – ${time(a[j + 1].start)}</span>${ib('edit', 'Edit break', 'session(' + (j + 1) + ')')}</div>` : ''}`,
   )
   .join('')}
 <button class="wide" onclick="editor(-1)">+ Add task</button></div>
 <aside class="stack side"><div class="panel progress"><h2>Daily progress</h2><div class="ring" data-target="${pct}" style="--v:${pct}%"><div><b>${pct}%</b><small>${done.length} of ${d.tasks.length} tasks</small></div></div><div class="stats"><div><small>Studied</small><b>${duration(studied)}</b></div><div><small>Remaining</small><b>${duration(total - studied)}</b></div></div></div>
 <div class="panel summary"><div class="spread"><h2>Schedule</h2>${ib('settings', 'Edit timing', 'editor()')}</div><div class="spread line">Start time <b>${time(mins(d.at))}</b></div><div class="spread line">Session limit <b>${d.cap} min</b></div><div class="spread line">Default break <b>${d.gap} min</b></div><div class="spread line">Finish time <b class="green">${time(cursor)}</b></div><button class="wide" onclick="resumePlan()">Reschedule remaining</button></div></aside></div>`
  globalThis.tempoDecorate?.()
  globalThis.journeyMount?.()
  globalThis.bindRows?.()
}
function popup(title, body, fn, submit = 'Save changes') {
  modal.innerHTML = `<form id="form"><div class="spread"><h2>${esc(title)}</h2>${ib('close', 'Close', 'modal.close()')}</div>${body}${fn ? `<div class="spread actions"><button type="button" onclick="modal.close()">Cancel</button><button class="primary">${submit}</button></div>` : ''}</form>`
  $('form').onsubmit = (e) => {
    e.preventDefault()
    if (fn && fn() !== false) {
      modal.close()
      render()
    }
  }
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('form').addEventListener(
    'invalid',
    (e) => {
      let a = e.target.closest('details')
      if (a) a.open = true
    },
    true,
  )
}
const field = (title, id, v, type = 'text', attrs = 'required') =>
    `<label>${title}<input id="${id}" type="${type}" value="${esc(v)}" ${attrs}></label>`,
  val = (id) => $(id).value
function renamePlan() {
  popup('Rename plan', '<div class="fields">' + field('Name', 'name', p.name) + '</div>', () => {
    p.name = val('name')
  })
}
function session(n) {
  popup(
    'Session ' + n,
    '<div class="fields">' +
      field('Session title', 'sn', d.names[n] || 'Session ' + n) +
      field('Break after (min)', 'sb', d.breaks[n] ?? d.gap, 'number', 'required min=0 max=720') +
      '</div><button type="button" onclick="editor(' +
      n +
      ')">+ Add task here</button>',
    () => {
      d.names[n] = val('sn')
      d.breaks[n] = +val('sb')
    },
  )
}
function timing(x) {
  return (
    '<div class="fields">' +
    field('Date', 'dt', x.dt, 'date') +
    field('Start time', 'at', x.at, 'time') +
    field('Break (min)', 'gap', x.gap, 'number', 'required min=0 max=720') +
    '</div><details class="more"><summary>Session settings · ' +
    x.cap +
    ' min max</summary><div class="fields">' +
    field('Session max (min)', 'cap', x.cap, 'number', 'required min=1 max=105') +
    field('Sessions (0 = auto)', 'limit', x.limit, 'number', 'required min=0 max=100') +
    field('Finish by (optional)', 'end', x.end, 'time', '') +
    '</div></details>'
  )
}
function readTime() {
  return {
    dt: val('dt'),
    at: val('at'),
    end: val('end'),
    cap: +val('cap'),
    gap: +val('gap'),
    limit: +val('limit'),
  }
}
function setupPlan(journey) {
  let x = day(iso(new Date()))
  popup(
    'New study plan',
    '<div class="fields">' +
      field('Plan name', 'name', '') +
      field('Number of tasks', 'size', 3, 'number', 'required min=1 max=150') +
      '</div>' +
      timing(x),
    () => {
      Object.assign(x, readTime())
      x.tasks = Array.from({ length: +val('size') }, (_, i) => task('Task ' + (i + 1), Math.min(25, x.cap)))
      db.p = db.plans.push({ name: val('name'), journey, days: [x] }) - 1
      db.d = 0
      render()
      editor()
      return false
    },
    'Set up tasks',
  )
}
function addDay() {
  let x = day(next(p.days.at(-1).dt))
  popup(
    'Add day',
    timing(x) + '<label><input id="copy" type="checkbox"> Copy tasks from selected day</label>',
    () => {
      Object.assign(x, readTime())
      if ($('copy').checked)
        x.tasks = d.tasks.map((t) => ({ ...t, id: uid(), done: false, score: '', m: Math.min(t.m, x.cap) }))
      db.d = p.days.push(x) - 1
      render()
      editor()
      return false
    },
    'Add day',
  )
}
function editor(pin = 0) {
  draft = structuredClone(d)
  if (pin) insert(pin)
  popup(
    'Edit day',
    timing(draft) +
      `<div class="spread"><h2>Tasks</h2><button type="button" class="primary compact" onclick="auto()">Auto arrange</button></div><p id="estimate"></p><div id="rows"></div><button type="button" class="wide" onclick="insert(-1);rows();focusLast()">+ Add task</button><details class="more"><summary>Day options</summary><div class="row wrap" style="margin-top:18px"><button type="button" onclick="deleteDay()">Delete day</button><button type="button" onclick="draft.breaks={};preview()">Reset custom breaks</button></div></details>`,
    () => {
      sync()
      let x = readTime()
      if (draft.tasks.some((t) => t.m > x.cap)) {
        alert('A task exceeds the session limit. Split it or change the duration.')
        return false
      }
      Object.assign(draft, x)
      p.days[db.d] = draft
    },
    'Apply schedule',
  )
  rows()
  $('form').oninput = preview
  if (pin === -1) focusLast()
}
function focusLast() {
  let a = document.querySelectorAll('.editrow input[type=text]')
  a[a.length - 1]?.focus()
}
function insert(n) {
  let i =
    n > 0
      ? (pack(draft)
          .a.slice(n)
          .flatMap((s) => s.items)[0] ?? draft.tasks.length)
      : draft.tasks.length
  if (i < 0) i = draft.tasks.length
  draft.tasks.splice(i, 0, { ...task('', Math.min(25, draft.cap)), pin: Math.max(n, 0) })
}
function sync() {
  document.querySelectorAll('.editrow').forEach((el, i) => {
    let t = draft.tasks[i]
    for (let e of el.querySelectorAll('input'))
      t[e.name] = e.type === 'number' && (e.name !== 'max' || e.value !== '') ? +e.value : e.value
  })
}
function auto() {
  sync()
  draft.tasks.forEach((t) => (t.pin = 0))
  $('limit').value = 0
  rows()
}
function change(i, dir) {
  sync()
  if (!dir) draft.tasks.splice(i, 1)
  else if (draft.tasks[i + dir]) draft.tasks.splice(i + dir, 0, draft.tasks.splice(i, 1)[0])
  rows()
}
function rows() {
  $('rows').innerHTML = draft.tasks
    .map(
      (t, i) =>
        `<div class="editrow"><div class="row"><input type="text" dir="auto" aria-label="Task name" name="name" required placeholder="Task name" value="${esc(t.name)}"><input aria-label="Minutes" name="m" type="number" required min="1" max="105" value="${t.m}"><small>min</small><div class="row tools">${ib('up', 'Move up', 'change(' + i + ',-1)')}${ib('down', 'Move down', 'change(' + i + ',1)')}${ib('close', 'Remove task', 'change(' + i + ',0)')}</div></div><details><summary>${t.pin ? 'Session ' + t.pin : 'Options'}</summary><div class="fields"><label>Earliest session (0 = auto)<input name="pin" type="number" min="0" max="100" value="${t.pin}"></label><label>Practice link<input name="link" type="url" pattern="https?://.+" value="${esc(t.link)}"></label><label>Max score<input name="max" type="number" min="1" value="${t.max || ''}"></label></div></details></div>`,
    )
    .join('')
  preview()
}
function preview() {
  sync()
  let x = { ...draft, ...readTime() }
  if (x.limit > 100 || x.tasks.some((t) => t.pin > 100)) return
  let r = pack(x)
  $('estimate').textContent = x.tasks.some((t) => t.m > x.cap)
    ? 'A task exceeds your session limit.'
    : x.tasks.length +
      ' tasks · ' +
      r.a.length +
      ' sessions · Finish ' +
      time(r.cursor) +
      (r.over ? ' · ' + duration(r.over) + ' overtime' : '')
}
function deleteDay() {
  if (p.days.length === 1) return alert('Keep one day or delete the plan in My plans.')
  if (confirm('Delete this day and its tasks?')) {
    p.days.splice(db.d, 1)
    db.d = 0
    modal.close()
    render()
  }
}
function moveOverflow() {
  let r = pack(d),
    cut = d.tasks.length,
    end = d.end ? mins(d.end) : Infinity
  if (end < mins(d.at)) end += 1440
  r.a.forEach((s, j) => {
    let at = s.start
    for (let i of s.items) {
      at += d.tasks[i].m
      if ((at > end || (d.limit && j >= d.limit)) && !d.tasks[i].done) cut = Math.min(i, cut)
    }
  })
  let moved = d.tasks.filter((t, i) => i >= cut && !t.done)
  if (!moved.length) return note('No pending tasks to move.')
  let dest = p.days.find((x) => x.dt === next(d.dt)) || day(next(d.dt))
  if (moved.some((t) => t.m > dest.cap)) return alert('Increase the next day’s session limit first.')
  if (!confirm('Move ' + moved.length + ' tasks to ' + dest.dt + '?')) return
  d.tasks = d.tasks.filter((t) => !moved.includes(t))
  dest.tasks.unshift(...moved.map((t) => ({ ...t, pin: 0 })))
  if (!p.days.includes(dest)) p.days.splice(db.d + 1, 0, dest)
  render()
}
function resumePlan() {
  let pending = d.tasks.filter((t) => !t.done)
  if (!pending.length) return note('No remaining tasks.')
  popup(
    'Reschedule remaining',
    '<p class="muted sub">Completed tasks stay in your history. Remaining tasks will use automatic sessions and default breaks.</p><div class="fields">' +
      field('Resume date', 'rd', d.dt, 'date') +
      field('Resume at', 'ra', new Date().toTimeString().slice(0, 5), 'time') +
      '</div>',
    () => {
      let finished = d.tasks.filter((t) => t.done)
      let x = {
        ...d,
        dt: val('rd'),
        at: val('ra'),
        tasks: pending.map((t) => ({ ...t, pin: 0 })),
        breaks: {},
        names: {},
        limit: 0,
      }
      if (finished.length) {
        d.tasks = finished
        d.limit = 0
        p.days.splice(++db.d, 0, x)
      } else p.days[db.d] = x
    },
  )
}
function plans() {
  popup(
    'My plans',
    db.plans
      .map(
        (x, i) =>
          `<div class="spread line"><button type="button" onclick="db.p=${i};db.d=0;modal.close();render()" style="white-space:normal">${esc(x.name)}</button><div class="row"><button type="button" class="compact" onclick="clonePlan(${i})">Copy</button>${db.plans.length > 1 ? ib('close', 'Delete plan', 'del(' + i + ')') : ''}</div></div>`,
      )
      .join('') +
      '<p class="muted sub">Saved in this browser. Export a backup to move plans to another device.</p><div class="row wrap actions"><button type="button" onclick="backup()">Export backup</button><button type="button" onclick="$(\'file\').click()">Import backup</button><input hidden id="file" type="file" accept=".json" onchange="restore(this)"></div>',
  )
}
function del(i) {
  if (confirm('Delete this plan?')) {
    db.plans.splice(i, 1)
    db.d = db.p = 0
    render()
    plans()
  }
}
function clonePlan(i) {
  let x = structuredClone(db.plans[i])
  x.name += ' copy'
  x.days.forEach((y) =>
    y.tasks.forEach((t) => {
      t.done = false
      t.score = ''
      t.id = uid()
    }),
  )
  db.p = db.plans.push(x) - 1
  db.d = 0
  modal.close()
  render()
}
function backup() {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db.plans)], { type: 'application/json' }))
  a.download = 'Tempo-plans.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
async function restore(el) {
  if (!el.files.length) return
  try {
    let list = JSON.parse(await el.files[0].text())
    if (!Array.isArray(list) || !list.length) throw 0
    for (let x of list) {
      if (!Array.isArray(x.days) || !x.days.length || typeof x.name !== 'string') throw 0
      for (let y of x.days) {
        if (
          !Array.isArray(y.tasks) ||
          !Number.isFinite(+date(y.dt)) ||
          ![y.at, y.end || '00:00'].every((v) => /^\d\d:\d\d$/.test(v)) ||
          ![y.limit, y.gap, y.cap].every((v) => Number.isInteger(v) && v >= 0 && v <= 720) ||
          y.cap > 105 ||
          !y.cap ||
          !y.breaks ||
          !y.names ||
          !Object.values(y.breaks).every(Number.isInteger)
        )
          throw 0
        for (let t of y.tasks) {
          if (
            typeof t.name !== 'string' ||
            !Number.isInteger(t.m) ||
            t.m < 1 ||
            t.m > y.cap ||
            !Number.isInteger(t.pin) ||
            t.pin < 0 ||
            t.pin > 100
          )
            throw 0
          t.id = uid()
          t.max = Number(t.max) || ''
          t.score = t.score === '' ? '' : Number(t.score) || 0
        }
      }
    }
    db.p = db.plans.length
    db.d = 0
    db.plans.push(...list)
    modal.close()
    render()
  } catch {
    alert('Choose a valid Nerd Out backup.')
  }
}
function timer(i) {
  let t = d.tasks[i]
  let a = t.timer || { left: t.m * 60, end: 0 }
  t.timer = a
  popup(
    t.name,
    `<div id="timerScene">${globalThis.timerBay?.(a.end > Date.now()) || ''}</div><div class="timer" id="digits" role="timer"></div><div class="row wrap" style="justify-content:center"><button type="button" id="run" class="primary">Start</button><button type="button" id="reset">Reset</button><button type="button" onclick="testBell()">Test sound</button>${/^https?:\/\//i.test(t.link) ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(t.link) + '">Open practice</a>' : ''}</div><div class="fields">${t.max ? field('Score out of ' + t.max, 'score', t.score, 'number', 'min=0 max=' + t.max) : ''}</div><label><input type="checkbox" id="complete" ${t.done ? 'checked' : ''}> Mark completed</label>`,
    () => {
      if (t.max) t.score = val('score')
      let was = t.done
      t.done = $('complete').checked
      if (t.done && !was) t.completedOn = iso(new Date())
      if (t.done && !was) rewardAfterTimer(t.m, i)
    },
  )
  function left() {
    return a.end ? Math.max(0, Math.ceil((a.end - Date.now()) / 1000)) : a.left
  }
  function tick() {
    let n = left()
    $('digits').textContent = n ? Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0') : 'Time’s up'
    $('run').textContent = a.end && n ? 'Pause' : 'Start'
    $('run').disabled = !n
  }
  $('run').onclick = () => {
    track()
    if (a.end) {
      a.left = left()
      a.end = 0
      a.mark = 0
    } else {
      delete a.notified
      a.mark = Date.now()
      a.end = a.mark + a.left * 1000
    }
    save()
    tick()
    $('timerScene').innerHTML = globalThis.timerBay?.(a.end > Date.now()) || ''
    globalThis.journeyMount?.()
  }
  $('reset').onclick = () => {
    track()
    a.left = t.m * 60
    a.end = 0
    a.mark = 0
    save()
    tick()
    $('timerScene').innerHTML = globalThis.timerBay?.(a.end > Date.now()) || ''
    globalThis.journeyMount?.()
  }
  tick()
  clearInterval(tid)
  tid = setInterval(tick, 500)
  modal.onclose = () => clearInterval(tid)
}
render()

setInterval(() => {
  if (d.tasks.some((t) => t.timer?.mark)) save()
}, 15000)
addEventListener('pagehide', save)
