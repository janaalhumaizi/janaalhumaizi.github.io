;(() => {
  const coats = [
    ['Midnight', 'Black shorthair', '#363538', '#262529', '#101014', '#17151a', '#cdcc79', '#544c4d'],
    ['Snow', 'White shorthair', '#ffffff', '#f8f6f2', '#c2c3cf', '#e0dfe5', '#75b6d3', '#f59e9b'],
    ['Mango', 'Orange tabby', '#ffd18b', '#ef994c', '#a84b20', '#af501e', '#a6be70', '#fd9e8c'],
    ['Cloud', 'Persian', '#fffdf4', '#e9dfcc', '#afa196', '#d1c0a9', '#d7a148', '#f9a8a1'],
    ['Sahab', 'Saudi street cat', '#e1d3ba', '#b1a18a', '#66584e', '#463e3e', '#8fbb84', '#d89082'],
    ['Dune', 'Sand cat', '#ffe3af', '#dec092', '#a47a54', '#80502e', '#dcb85d', '#aa6d5e'],
    ['Mocha', 'Siamese', '#fff4db', '#eddbc4', '#ab917b', '#493533', '#67bde3', '#674749'],
    ['Maple', 'Calico', '#fffefd', '#f9efe5', '#c9b4aa', '#2c2931', '#e6b951', '#ec938d'],
  ]
  const styles = ['None', 'Gown', 'Dress', 'Tuxedo', 'Varsity', 'Hoodie']
  const keyCat = 'tempo.cat.v1',
    first = { coat: 0, hat: 'None', outfit: 'None', neck: 'None', blush: false, color: '#e94c78' }
  let current = { ...first },
    serial = 0
  try {
    current = clean(JSON.parse(localStorage.getItem('nerd-out/'+keyCat)))
  } catch {}
  function clean(c) {
    return {
      coat: coats[c?.coat] && Number.isInteger(c.coat) ? c.coat : 0,
      hat: ['Bow', 'Beret', 'Crown', 'Flower', 'Cap', 'Headband'].includes(c?.hat) ? c.hat : 'None',
      outfit: 'None',
      neck: ['Tie', 'Bow tie', 'Scarf', 'Bell'].includes(c?.neck) ? c.neck : 'None',
      mascara: !!c?.mascara,
      outfit: styles.includes(c?.outfit) ? c.outfit : 'None',
      blush: !!c?.blush,
      color: /^#[0-9a-f]{6}$/i.test(c?.color) ? c.color : first.color,
    }
  }
  function draw(c, mood = 'idle', grad = false, mini = false) {
    let n = c.coat,
      [name, kind, glow, mid, edge, mark, iris, nose] = coats[n],
      id = 'kitty' + ++serial,
      url = (k) => 'url(#' + id + k + ')',
      P = (d, f, s = 'none', w = 1) =>
        `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
      E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`,
      L = (d, s, w) => P(d, 'none', s, w),
      twice = (fn) => fn(-1) + fn(1),
      mirror = (fn) => twice((s) => `<g transform="scale(${s} 1)">${fn(s)}</g>`),
      G = (k, cs, x = 40, y = 23, r = 77) =>
        `<radialGradient id="${id + k}" cx="${x}%" cy="${y}%" r="${r}%">${cs.map((v, i) => '<stop offset="' + i / (cs.length - 1) + '" stop-color="' + v + '"/>').join('')}</radialGradient>`,
      ink = n === 0 ? '#08080a' : '#402730',
      fur = url('fur'),
      accent = url('fabric'),
      pers = n === 3,
      wild = n === 5,
      tab = n === 2 || n === 4 || wild
    const shape = pers
      ? 'M-110 -10Q-105 -97 0 -99Q105 -97 110 -10L119 4L109 6L123 21L111 22L119 40L106 37L108 54L99 51Q75 87 22 93L12 99L6 94L-8 99L-15 94Q-77 90 -99 51L-108 54L-106 37L-119 40L-111 22L-123 21L-109 6L-119 4Z'
      : 'M-109 4C-109 -53 -73 -96 0 -96S109 -53 109 4C109 66 66 95 0 95S-109 66 -109 4Z'
    let defs =
      G('fur', [glow, mid, mid, edge]) +
      G('limb', [mid, mid, edge], 44, 32, 69) +
      G('fabric', ['#fff5', c.color, '#0005']) +
      G('eye', ['#39333d', '#17131b', '#060409', '#010102'], 40, 20, 76) +
      G('shine', ['#fff', '#fff9', '#fff0'], 50, 50, 50) +
      G('tint', ['#ff7799dd', '#fa7a9a00'], 50, 50, 50) +
      G('mask', [mark, mark, '#47322d00'], 50, 58, 53) +
      G('shadow', ['#271c253d', '#21122200'], 50, 50, 50) +
      G('iris', ['#21202a', iris, '#493d35'], 50, 52, 55) +
      G('ear', [n === 0 ? '#282529' : '#f5b3ac', n === 0 ? '#19191b' : '#ba777a'], 36, 63) +
      G('silk', ['#ffffff77', '#ffffff00', '#17081d44'], 35, 23, 78) +
      `<clipPath id="${id}face">${P(shape, 'white')}</clipPath>`
    function cloth(path) {
      return P(path, c.color) + P(path, url('silk'))
    }
    function bow() {
      return (
        mirror(() => cloth('M0 -6Q34 -34 35 -14Q42 2 33 17Q31 30 0 8Z') + L('M7 1L21 -3', '#60244659', 3)) +
        E(0, 0, 10, 12, c.color) +
        E(0, 0, 10, 12, url('silk'))
      )
    }
    let ear = mirror((s) => {
      let outer = wild
        ? 'M63 -62Q128 -104 132 -80Q141 -44 100 -9Z'
        : pers
          ? 'M42 -66Q84 -109 101 -104Q112 -95 103 -23Z'
          : 'M42 -65Q77 -83 114 -98Q121 -100 118 -90L102 -5Z'
      let inner = wild ? 'M81 -57Q134 -95 123 -63Q122 -44 102 -28Z' : 'M67 -66L107 -85L99 -26Z'
      return (
        P(outer, n === 6 || (n === 7 && s === -1) ? mark : n === 7 ? '#db7b3c' : url('limb')) +
        P(inner, url('ear')) +
        (pers ? L('M92 -65l-1 -20M96 -60l6 -12', glow, 4) : '')
      )
    })
    let face = P(shape, fur)
    let marks = ''
    if (tab) {
      marks = mirror(
        () =>
          P('M0 -95L12 -97Q10 -67 0 -53ZM26 -94L45 -88Q33 -60 20 -55ZM-1 -93L-1 -56L-8 -95Z', mark) +
          P('M118 5Q98 14 75 18Q94 24 116 15M110 30Q89 34 73 30Q90 43 105 42', mark),
      )
      if (wild) marks += mirror(() => P('M50 14Q73 36 88 44Q65 35 51 23', mark))
    }
    if (n === 7)
      marks =
        P('M-116 -84L-36 -104Q-4 -51 -40 -15Q-58 12 -111 0Z', mark) +
        P('M3 -103Q-11 -42 34 -22Q72 -12 87 -4L115 -48L90 -100Z', '#df8346')
    if (n === 6) marks = E(0, 5, 102, 90, url('mask'))
    if (n === 4 || n === 7) marks += P('M0 -35Q-5 22 -36 47L-57 90H57L36 47Q5 22 0 -35', '#fff6ed')
    if (tab || pers || n === 6) marks += mirror(() => E(16, 41, 24, 17, n === 6 ? '#d1ac9144' : '#fff8dd94'))
    face +=
      '<g clip-path="url(#' +
      id +
      'face)">' +
      marks +
      (mini
        ? ''
        : `<rect width="240" height="208" x="-120" y="-101" opacity=".115" fill="url(#catgrain)"/>`) +
      '<g opacity=".27">' +
      P(shape, url('silk')) +
      '</g>' +
      '</g>'
    const eyes = twice((s) => {
      let x = s * (pers ? 49 : 47),
        y = pers ? 10 : 3
      return `<g transform="translate(${x} ${y})">${E(0, 1, 35, 34, url('shadow'))}<g class="eyes">${E(0, 0, 25, 25, '#211b22') + E(0, 1, 23, 23, url('iris')) + E(-s * 1.5, -2, 20.5, 21.8, url('eye')) + E(-6, -8, 10, 10, url('shine')) + E(-6, -8, 4.3, 4.3, '#fff') + E(8, 9, 2.1, 2.1, '#ffffffe0') + L('M-18 10Q-14 19 -6 20', '#ffffff8c', 1.6)}</g><g class="smileEyes">${L('M-18 4Q0 -13 18 4', ink, 5)}</g><g class="cryEyes">${L('M-22 0Q0 -5 21 1', ink, 6) + L('M-19 2Q0 -1 18 3', '#4bccff', 3)}<g class="tear">${L('M0 3Q-4 11 1 19T0 40', '#22bdfd', 4) + E(0, 42, 4, 6, '#41cbff') + E(-1, 41, 1, 2, 'white')}</g></g></g>`
    })
    let muzzle = `<g transform="translate(0 ${pers ? 24 : 30})">${P('M-9 0Q-13 -6 0 -6Q13 -6 9 0L3 6Q0 9 -3 6Z', nose, ink, 1.2) + E(-2, -3, 4, 1.6, '#ffffff69') + L(mood === 'cry' ? 'M0 7V12' : 'M0 7V15M0 15Q-4 22 -10 20M0 15Q4 22 10 20', ink, 2.6)}</g>`
    let blush = c.blush ? mirror(() => E(67, 31, 24, 13, url('tint'))) : ''
    let hat = grad
      ? `<g class="capThrow">${P('M-74 -74V-107H74V-74Q0 -101 -74 -74M-114 -106L0 -143L114 -106L0 -73Z', '#25213e', '#625f81', 2) + L('M0 -106L88 -87V-49', '#ffc954', 6) + E(88, -46, 6, 10, '#ffcd55')}</g>`
      : c.hat === 'Cap'
        ? cloth('M-75 -70Q-63 -140 0 -129Q75 -123 74 -68Z') +
          E(0, -70, 71, 14, c.color) +
          E(0, -92, 10, 10, '#fff')
        : c.hat === 'Headband'
          ? L('M-98 -13Q-75 -118 0 -106Q75 -118 98 -13', c.color, 13)
          : c.hat === 'Bow'
            ? '<g transform="translate(78 -69) rotate(24) scale(1.18)">' + bow() + '</g>'
            : c.hat === 'Crown'
              ? cloth('M-32 -88L-45 -129L-15 -114L0 -143L15 -114L45 -129L32 -88Z') +
                E(0, -109, 6, 7, '#fff9cd')
              : c.hat === 'Beret'
                ? '<g transform="rotate(-12)">' +
                  L('M2 -114l3 -13', c.color, 8) +
                  cloth('M-72 -74C-93 -117 14 -131 70 -108Q108 -87 55 -75Q-2 -90 -72 -74Z') +
                  '</g>'
                : c.hat === 'Flower'
                  ? '<g transform="translate(76 -66)">' +
                    Array.from(
                      { length: 6 },
                      (_, a) =>
                        '<g transform="rotate(' +
                        60 * a +
                        ')">' +
                        E(0, 17, 12, 17, c.color) +
                        E(0, 17, 12, 17, url('silk')) +
                        '</g>',
                    ).join('') +
                    E(0, 0, 12, 12, '#ffdf79') +
                    '</g>'
                  : ''
    const neck =
      c.neck === 'Bow tie'
        ? '<g transform="translate(0 105) scale(.93)">' + bow() + '</g>'
        : c.neck === 'Tie'
          ? cloth('M-11 94H11L7 107L14 138L0 151L-14 138L-7 107Z')
          : c.neck === 'Scarf'
            ? cloth('M-57 83Q-5 100 57 83L51 105L24 109L45 138L23 146L0 112Q-35 112 -53 102Z')
            : c.neck === 'Bell'
              ? L('M-56 88Q0 113 56 88', c.color, 13) +
                E(0, 112, 14, 14, '#f6bc41') +
                E(-4, 107, 4, 3, '#fff7b2') +
                L('M0 115v10', '#80420d', 3)
              : ''
    const arms = twice(
      (s) =>
        `<g transform="translate(${s * 52} 99) scale(${s} 1)"><g class="paw">${P('M-9 -22Q20 -24 71 -5C94 6 84 34 59 30Q24 27 -9 12Z', url('limb')) + E(64, 12, 16, 14, '#ffffff08')}</g></g>`,
    )
    const torso =
      mirror(() => E(27, 175, 22, 24, url('limb'))) +
      P('M-64 82Q-76 166 -41 167Q0 176 41 167Q76 166 64 82Z', url('limb')) +
      (n === 4 || n === 7 || pers ? E(0, 117, 33, 39, '#fff8eb') : '') +
      E(0, 88, 76, 41, url('shadow'))
    const lashes = c.mascara ? mirror(() => L('M62 -14l7 -13M66 -10l12 -10M71 -4l13 -6', '#170d1a', 4)) : ''
    const dress = c.outfit === 'Dress' || c.outfit === 'Gown',
      formal = c.outfit === 'Gown' || c.outfit === 'Tuxedo',
      fabric = formal ? '#202239' : c.color
    const outfit =
      !c.outfit || c.outfit === 'None'
        ? ''
        : P(dress ? 'M-54 83H54L74 163Q0 185 -74 163Z' : 'M-59 83H59L64 157Q0 169 -64 157Z', fabric) +
          (formal
            ? P('M-31 89L0 148L31 89', '#fff') +
              L('M-31 89L0 148L31 89', c.outfit === 'Gown' ? '#eac065' : c.color, 6)
            : c.outfit === 'Hoodie'
              ? L('M-14 94v32M14 94v32M-27 145h54', '#fff', 5)
              : c.outfit === 'Dress'
                ? L('M-59 128H59', '#fff', 9)
                : L('M0 90v70M-58 151H58', '#fff', 6))
    const head =
      ear +
      face +
      blush +
      eyes +
      lashes +
      muzzle +
      '<g class="frown">' +
      P('M-28 55Q0 39 28 55Q0 50 -28 55', '#aa534d') +
      '</g>' +
      hat
    return `<defs>${defs}</defs><g class="kit ${mood}">${mini ? '' : torso + outfit + neck}<g class="kitHead">${head}</g>${mini ? '' : arms}</g>`
  }
  function pic(c, mood = 'idle', mini = false) {
    return `<svg class="catPic" aria-hidden="true" viewBox="${mini ? '-126 -113 252 224' : '-166 -154 332 374'}">${draw(c, mood, false, mini)}</svg>`
  }
  let work
  window.kitArt = (mood, grad = false, scale = 0.35, old) =>
    `<g transform="translate(0 ${33 - 199 * scale}) scale(${scale})">${draw(clean(old || current), mood, grad)}</g>`
  window.catChoice = () => ({ ...current })
  function logo() {
    const nav = document.querySelector('nav')
    let b = $('catbrand')
    if (!b) {
      nav.querySelector('svg').remove()
      b = document.createElement('button')
      b.id = 'catbrand'
      b.type = 'button'
      b.title = 'Customize cat'
      b.setAttribute('aria-label', 'Customize cat')
      b.onclick = () => wardrobe()
      nav.prepend(b)
    }
    b.innerHTML = pic(current, 'idle', true)
  }
  document.body.insertAdjacentHTML(
    'beforeend',
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="catgrain" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" filter="url(#furtexture)"/></pattern><filter id="furtexture"><feTurbulence type="fractalNoise" baseFrequency=".42" numOctaves="3" stitchTiles="stitch"/></filter></defs></svg>',
  )
  logo()
})()
