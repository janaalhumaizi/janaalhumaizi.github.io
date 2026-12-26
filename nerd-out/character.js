;(() => {
  const key = 'nerd.actor.1',
    voices = [
      'Soft cartoon',
      'Angry cartoon',
      'Hiss hiss hiss',
      'Expressive',
      'Yay',
      'Hmm',
      'Annoyed',
      'Custom',
    ]
  const base = {
    type: 'Cat',
    coat: 0,
    color: '#df527c',
    neck: 'None',
    hat: 'None',
    outfit: 'None',
    gender: 'Female',
    skin: '#cd946a',
    body: '#cd946a',
    hair: '#39271d',
    length: 'Medium',
    eyes: '#432e22',
    brows: 'Natural',
    mouth: 'Smile',
    voice: 'Soft cartoon',
  }
  let saved = { ...base, ...catChoice() }
  try {
    Object.assign(saved, JSON.parse(localStorage.getItem('nerd-out/'+key) || '{}'))
  } catch {}
  window.catChoice = () => ({ ...saved })
  let draft,
    faceCache = new Map()
  window.faceMap = (uri) => {
    if (!uri?.startsWith('data:image/')) return
    if (!faceCache.has(uri)) {
      let img = new Image()
      faceCache.set(uri, null)
      img.onload = () => {
        let can = document.createElement('canvas')
        can.width = img.naturalWidth; can.height = img.naturalHeight
        let ctx = can.getContext('2d')
        ctx.drawImage(img, 0, 0)
        faceCache.set(uri, {canvas:can, pixels:ctx.getImageData(0,0,can.width,can.height).data})
        if(faceCache.size>3) faceCache.delete(faceCache.keys().next().value)
      }
      img.src = uri
    }
    return faceCache.get(uri)
  }
  const read = (f) =>
    new Promise((resolve, reject) => {
      let r = new FileReader()
      r.onload = () => resolve(r.result)
      r.onerror = reject
      r.readAsDataURL(f)
    })
  async function upload(input, isFace) {
    let f = input.files[0]
    if (!f) return
    try {
      if (isFace) {
        if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 8000000)
          throw Error('Choose a JPG, PNG or WebP up to 8 MB.')
        let img = new Image()
        img.src = await read(f)
        await img.decode()
        let can = document.createElement('canvas')
        can.width = 768
        can.height = 912
        let w = Math.min(img.width, (img.height * 768) / 912),
          h = (w * 912) / 768
        can.getContext('2d').imageSmoothingQuality = 'high'
        can.getContext('2d').drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, 768, 912)
        $('mirror').classList.add('closeup')
        $('zoomFace').textContent='Full body'
        draft.photo = can.toDataURL('image/jpeg', 0.95)
      } else {
        if (!f.type.startsWith('audio/') || f.size > 1000000) throw Error('Choose audio up to 1 MB.')
        draft.custom = await read(f)
        draft.voice = 'Custom'
      }
      edit()
    } catch (e) {
      $('actorMsg').textContent = e.message
    }
  }
  function edit() {
    let human = draft.type === 'Human'
    const list = (k, label, a) =>
      `<label>${label}<select data-field="${k}">${a.map((v) => '<option ' + (draft[k] === v ? 'selected' : '') + '>' + v + '</option>').join('')}</select></label>`
    const color = (k, label) =>
      `<label class="shade">${label}<input data-field="${k}" type="color" value="${esc(draft[k])}"></label>`
    const toggle = (k, label) =>
      `<label><input type="checkbox" data-field="${k}" ${draft[k] ? 'checked' : ''}> ${label}</label>`
    $('actorFields').innerHTML =
      `<div class="switcher"><button type="button" class="${human ? 'primary' : ''}" data-kind="Human">Be a Human</button><button type="button" class="${!human ? 'primary' : ''}" data-kind="Cat">Be a Cat</button></div>
 <div class="actorGrid">${human ? list('gender', 'Character', ['Female', 'Male']) + list('length', 'Hair length', ['Short', 'Medium', 'Long', 'Shaved']) + color('skin', 'Skin tone') + color('body', 'Body color') + color('hair', 'Hair color') + color('eyes', 'Eye color') + list('mouth', 'Mouth', ['Smile', 'Neutral', 'Soft smile']) + list('brows', 'Eyebrows', ['Natural', 'Arched', 'Straight', 'Bold']) : list('coat', 'Coat', ['Black', 'White', 'Orange tabby', 'Persian', 'Saudi street cat', 'Sand cat', 'Siamese', 'Calico'])}
 ${list('outfit', 'Outfit', ['None', 'Gown', 'Dress', 'Tuxedo', 'Varsity', 'Hoodie', 'Blazer', 'Sailor', 'Sweater', 'Overalls']) + list('hat', 'Headwear', ['None', 'Bow', 'Flower', 'Beret', 'Crown', 'Cap', 'Headband']) + list('neck', 'Neckwear', ['None', 'Tie', 'Bow tie', 'Bell', 'Scarf']) + color('color', 'Accent')}</div>
 <div class="row wrap">${toggle('mascara', 'Eyelashes') + toggle('makeup', 'Makeup') + toggle('blush', 'Blush')}</div>
 ${human ? '<label>Upload face image<input type="file" accept="image/jpeg,image/png,image/webp" id="faceFile"></label><small>Use a centered portrait. The center crop covers facial styling.</small>' + (draft.photo ? '<button type="button" id="clearFace">Remove face</button>' : '') : ''}
 <div class="actorGrid">${list('voice', 'Voice', voices)}<button type="button" id="testVoice">Play voice</button></div>
 <label>Upload voice<input type="file" id="voiceFile" accept="audio/*"></label>${draft.custom ? '<button type="button" id="clearVoice">Remove recording</button>' : ''}
 <small>Face and voice stay in this browser. Audio up to 1 MB.</small><p id="actorMsg" role="alert"></p>`
    if (!human) modal.querySelector('[data-field="coat"]').selectedIndex = draft.coat
    modal.querySelectorAll('[data-kind]').forEach(
      (b) =>
        (b.onclick = () => {
          draft.type = b.dataset.kind
          draft.voice = draft.type === 'Human' ? 'Expressive' : 'Soft cartoon'
          edit()
        }),
    )
    modal.querySelectorAll('[data-field]').forEach(
      (f) =>
        (f.oninput = () => {
          let k = f.dataset.field
          draft[k] = k === 'coat' ? f.selectedIndex : f.type === 'checkbox' ? f.checked : f.value
          if (k === 'skin') {
            draft.body = f.value
            modal.querySelector('[data-field="body"]').value = f.value
          }
        }),
    )
    $('zoomFace').hidden = !human
    if ($('faceFile')) $('faceFile').onchange = (e) => upload(e.target, true)
    $('voiceFile').onchange = (e) => upload(e.target, false)
    if ($('clearFace'))
      $('clearFace').onclick = () => {
        delete draft.photo
        edit()
      }
    if ($('clearVoice'))
      $('clearVoice').onclick = () => {
        delete draft.custom
        draft.voice = human ? 'Expressive' : 'Soft cartoon'
        edit()
      }
    $('testVoice').onclick = () => catSay($('mirror').querySelector('canvas'), 'win', draft)
  }
  window.wardrobe = (after) => {
    draft = { ...saved }
    popup(
      'Character studio',
      `<div class="actorLayout"><div id="mirror"><button type="button" id="zoomFace" onclick="this.closest('#mirror').classList.toggle('closeup');this.textContent=this.closest('#mirror').classList.contains('closeup')?'Full body':'Face close-up'">Face close-up</button>${garageHTML({ i: 4, place: 'Studio', cat: draft }, 0, 1, false, 'studio')}</div><div id="actorFields"></div></div>`,
      () => {
        if (draft.voice === 'Custom' && !draft.custom) {
          $('actorMsg').textContent = 'Upload a recording or select another voice.'
          return false
        }
        try {
          localStorage.setItem('nerd-out/'+key, JSON.stringify(draft))
        } catch {
          $('actorMsg').textContent = 'Storage is full. Try a shorter recording.'
          return false
        }
        saved = { ...draft }
        brand()
        render()
        if (after) {
          after()
          return false
        }
      },
      'Save character',
    )
    edit()
    if (after)
      for (let b of [modal.querySelector('.actions button'), modal.querySelector('.spread button')])
        b.onclick = after
  }
  function brand() {
    let b = $('catbrand')
    b.setAttribute('aria-label', 'Character studio')
    b.title = 'Character studio'
    b.onclick = () => wardrobe()
    b.innerHTML =
      saved.type === 'Cat'
        ? '<svg viewBox="-45 -70 90 95">' + kitArt('idle', false, 0.32, saved) + '</svg>'
        : '<span class="humanMark">N</span>'
  }
  brand()
})()
