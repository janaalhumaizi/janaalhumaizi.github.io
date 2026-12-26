;(() => {
  let previousUser = false,
    previous,
    drag,
    placeholder,
    ignore = 0
  const dates = () =>
    new Map(
      db.plans.flatMap((plan) =>
        plan.days.flatMap((day) =>
          pack(day).a.flatMap((s) => {
            let cursor = +date(day.dt)
            cursor = new Date(cursor).setHours(0, s.start, 0, 0)
            return s.items.map((i) => {
              let t = day.tasks[i]
              cursor += t.m * 60000
              return [t.id, { end: cursor, done: t.done }]
            })
          }),
        ),
      ),
    )
  function move(i, j, before) {
    const groups = pack(d).a.map((s) => s.items.filter((q) => q !== i))
    if (!groups[j]) groups[j] = []
    let target = groups[j],
      pos = target.indexOf(before)
    target.splice(pos < 0 ? target.length : pos, 0, i)
    const old = d.tasks
    d.tasks = groups.flatMap((a, k) => a.map((q) => ({ ...old[q], pin: k + 1 })))
    render()
  }
  function options(i, session) {
    let t = d.tasks[i],
      n = pack(d).a.length
    popup(
      'Task settings',
      `<p dir="auto">${esc(t.name)}</p><div class="fields"><label>Move to<select id="destGroup">${Array.from({ length: n + 1 }, (_, j) => '<option value="' + j + '" ' + (session === j ? 'selected' : '') + '>' + (j === n ? 'New session' : 'Session ' + (j + 1)) + '</option>').join('')}</select></label><label>Visibility<select id="privateTask"><option>Private</option><option ${t.shared ? 'selected' : ''}>Public</option></select></label></div><p class="muted">A public task appears in the community only after completion and only when your account is public.</p>`,
      () => {
        t.shared = $('privateTask').value === 'Public'
        if (+$('destGroup').value !== session) move(i, +$('destGroup').value)
      },
    )
  }
  function cancel() {
    drag = null
    placeholder?.remove()
    document.body.classList.remove('moving')
    document.querySelector('.lifted')?.classList.remove('lifted')
  }
  document.addEventListener('pointermove', (e) => {
    if (!drag) return
    if (!drag.live && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return
    drag.live = true
    drag.row.classList.add('lifted')
    document.body.classList.add('moving')
    let dest = document.elementFromPoint(e.clientX, e.clientY)?.closest('.session')
    if (!dest) {
      placeholder?.remove()
      drag.dest = null
      return
    }
    let next = [...dest.querySelectorAll('.task')].find(
      (x) => x !== drag.row && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2,
    )
    drag.dest = +dest.dataset.group
    drag.before = next ? +next.dataset.index : -1
    dest.insertBefore(placeholder, next || null)
    if (e.clientY < 55 || e.clientY > innerHeight - 55) scrollBy(0, e.clientY < 55 ? -24 : 24)
  })
  document.addEventListener('pointerup', () => {
    let a = drag
    cancel()
    if (a?.live) {
      ignore = performance.now() + 350
      if (a.dest != null) move(a.i, a.dest, a.before)
    }
  })
  document.addEventListener('pointercancel', cancel)
  window.bindRows = () => {
    const next = dates()
    let late =
      previous &&
      [...next].some(
        ([id, a]) => previous.has(id) && !a.done && !previous.get(id).done && a.end > previous.get(id).end,
      )
    previous = next
    if (late && previousUser === !!window.accountMode?.())
      queueMicrotask(() => {
        reactCat('angry')
        note('Moved later · Times recalculated')
        window.flashCompanion?.()
      })
    previousUser = !!window.accountMode?.()
    const groups = pack(d).a
    document.querySelectorAll('.session').forEach((section, j) => {
      section.dataset.group = j
      section.querySelectorAll('.task').forEach((row, k) => {
        let i = groups[j].items[k]
        row.dataset.index = i
        let h = document.createElement('button')
        h.className = 'grip'
        h.type = 'button'
        h.textContent = '⠿'
        h.title = 'Drag to move · Click for visibility and session'
        h.setAttribute('aria-label', 'Move or set privacy for ' + d.tasks[i].name)
        h.onpointerdown = (e) => {
          if (e.button !== 0) return
          placeholder = document.createElement('div')
          placeholder.className = 'dropLine'
          drag = { i, x: e.clientX, y: e.clientY, row }
          h.setPointerCapture(e.pointerId)
        }
        h.onclick = () => {
          if (performance.now() > ignore) options(i, j)
        }
        row.prepend(h)
        if (d.tasks[i].shared) row.querySelector('label').title = 'Public when completed on a public profile'
      })
    })
    window.queueCloud?.()
  }
  bindRows()
})()
window.flashCompanion = () => {
  let el = $('pet')
  if (el && el.getBoundingClientRect().bottom > 100) return
  $('angryPop')?.remove()
  let div = document.createElement('aside')
  div.id = 'angryPop'
  div.innerHTML = garageHTML({ i: 4, place: 'Reaction' }, 0, 1, false, 'studio')
  document.body.append(div)
  let canvas = div.querySelector('canvas')
  canvas.mood = 'angry'
  canvas.until = performance.now() + 1850
  if (!el) catSay(canvas, 'angry')
  setTimeout(() => div.remove(), 2250)
}
