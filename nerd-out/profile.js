;(() => {
  function profile() {
    let days = {},
      count = 0
    for (let plan of db.plans)
      for (let day of plan.days)
        for (let task of day.tasks) {
          let dt = task.completedOn || day.dt
          for (let [stamp, seconds] of Object.entries(task.log || {})) {
            let row = (days[stamp] ??= { m: 0, tasks: [], study: 0 })
            row.study += seconds
          }
          let m = task.log ? 0 : task.tracked || 0
          if (!task.done && !m) continue
          let a = (days[dt] ??= { m: 0, tasks: [], study: 0 })
          a.study += m
          if (task.done) {
            count++
            a.m += task.m
            a.tasks.push(task)
          }
        }
    popup(
      'My profile',
      `<p class="muted sub">Guest · Saved in this browser</p>
 <h2 class="result">${count} tasks completed</h2>${Object.keys(days)
   .sort()
   .reverse()
   .map((dt) => {
     let a = days[dt]
     return `<section class="person"><b>${esc(dt)}</b><p>${a.tasks.length} done · ${duration(a.m)} completed work · ${duration(Math.floor(a.study / 60))} timed</p>${a.tasks.map((t) => '<div class="spread line"><span dir="auto">' + esc(t.name) + '</span></div>').join('')}</section>`
   })
   .join('')}`,
    )
  }
  $('profile').onclick=profile
})()