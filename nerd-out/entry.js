;(() => {
  const hero = $('campus')
  hero.innerHTML = garageHTML({i:4,place:'Graduation Hall',cat:{type:'Cat',coat:0,hat:'None',neck:'None',outfit:'Gown',color:'#733b91'}},0,3)
  $('guest').onclick = () => {
    $('welcome').remove()
    document.body.classList.remove('entering')
    window.entrySeen=true
    render()
    unlock()
    $('app').focus()
  }
  function unlock(){
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)()
      ac.resume().catch(()=>{})
    } catch {}
  }
  function chime(){
    if(pref.sound==='Muted' || !+pref.volume) return note('Turn sound on in Customize.')
    unlock()
    if(!ac) return
    for(const offset of [0,.42]) for(const harmonic of [1,2.015]){
      const tone=ac.createOscillator(), gain=ac.createGain(), t=ac.currentTime+.025+offset
      tone.frequency.value=740*harmonic
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(pref.volume*.0035/harmonic**3,t+.012)
      gain.gain.exponentialRampToValueAtTime(.00001,t+.82)
      tone.connect(gain).connect(ac.destination)
      tone.start(t)
      tone.stop(t+.85)
    }
  }
  window.testBell=chime
  document.addEventListener('click',e=>{if(e.target.closest('#run')) unlock()},true)
  function check(){
    if($('welcome')) return
    const ended=[]
    for(const plan of db.plans) for(const day of plan.days) for(const task of day.tasks){
      const a=task.timer
      if(!task.done && a?.end && a.end<=Date.now() && a.notified!==a.end){
        a.notified=a.end
        ended.push(task.name)
      }
    }
    if(ended.length){
      save()
      chime()
      note('Time’s up · '+ended.join(', '))
    }
  }
  setInterval(check,350)
  document.addEventListener('visibilitychange',check)
})()
