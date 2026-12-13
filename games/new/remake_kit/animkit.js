// animkit.js: plays an Animation Studio animation (spitz.dev, approved on the Art page) inside a game.
// One file, no dependencies, works in a canvas 2D game or as a texture source for a 3D billboard.
//
//   const anim = SpitzAnim.load(doc, sheetImage, { basketball: ballImage })   // doc = the saved document or the editor's Export JSON
//   const hero = anim.player({ scale: 0.5 })
//   hero.on('ball_release', e => shootBall(e.world(x, feetY, { flip })))       // {x, y, vx, vy, g}: the game takes the ball over
//   hero.play('jump_shot')                                                    // play(name, { restart, then: 'idle' })
//   each frame:  hero.update(dt); hero.draw(ctx, x, feetY, { flip })          // x, feetY = where the pivot stands
//   hero.point('right_hand', x, feetY, { flip })  -> world spot of a point now  (gear, hit boxes, sparks)
//   hero.setGear('basketball', footballImage)                                 // swap gear without a new sheet
//
// Data: cells[] (points in raw cell pixels + an alignment offset), sequences[] (frames {cell, ms, excluded, events},
// mode loop|once|reverse|pingpong, loop markers and the release frame by frame id), attachments[] (gear that sits its
// anchor on a point and can leave it on the release frame). Timing is in milliseconds; update() takes seconds.
// Events fire when their frame starts. A held attachment fires `release` (and its frame's own events) with the
// launch speed already scaled and mirrored, then the player stops drawing it: the game owns the flying object.
// Pass { flyGear: true } to let the player draw the flight with the stored launch (previews, cut-scenes).
;(function (root) {
  'use strict'
  const MODES = ['loop', 'once', 'reverse', 'pingpong']

  // The editor's Export JSON stores markers as positions and points already aligned; the saved document stores ids
  // and raw points. Both become the same plain shape here.
  function normalize(doc) {
    if (!doc || typeof doc !== 'object') throw new Error('SpitzAnim: no animation document')
    const fw = doc.frameWidth, fh = doc.frameHeight
    if (!(fw > 0 && fh > 0 && doc.cols > 0)) throw new Error('SpitzAnim: the document has no frame size or grid')
    const cells = (doc.cells || []).map(c => ({ ox: c?.offset?.x || 0, oy: c?.offset?.y || 0, pts: c?.points || {} }))
    const seqs = {}
    for (const s of doc.sequences || []) {
      const exported = s.frames?.length && s.frames[0].points !== undefined && s.frames[0].id === undefined
      const pos = (id, p) => exported ? (Number.isInteger(p) ? p : -1) : (id == null ? -1 : s.frames.findIndex(f => f.id === id))
      const frames = (s.frames || []).map(f => {
        const c = cells[f.cell] || { ox: 0, oy: 0, pts: {} }
        const ox = exported ? f.offset?.x ?? c.ox : c.ox, oy = exported ? f.offset?.y ?? c.oy : c.oy
        const pts = {}
        if (exported) for (const k in f.points || {}) pts[k] = { x: f.points[k].x, y: f.points[k].y }
        else for (const k in c.pts) pts[k] = { x: c.pts[k].x + ox, y: c.pts[k].y + oy }
        return { cell: f.cell, ms: Math.max(10, f.ms | 0 || 100), excluded: !!f.excluded, events: (f.events || []).slice(), ox, oy, pts }
      })
      const rel = pos(s.release, s.releaseFrame), ls = pos(s.loopStart, s.loopStartFrame), le = pos(s.loopEnd, s.loopEndFrame)
      seqs[s.name] = { name: s.name, mode: MODES.includes(s.mode) ? s.mode : 'loop', frames, release: rel, loopStart: ls, loopEnd: le }
    }
    if (!Object.keys(seqs).length) throw new Error('SpitzAnim: the document has no sequences')
    const gear = (doc.attachments || []).map(t => ({ name: t.name, point: t.point, ax: t.anchor?.x ?? (t.width || 0) / 2, ay: t.anchor?.y ?? (t.height || 0) / 2,
      scale: t.scale || 1, behind: !!t.behind, visible: t.visible !== false, leave: !!t.leaveOnRelease,
      launch: { vx: t.launch?.vx || 0, vy: t.launch?.vy || 0, g: t.launch?.g || 0 } }))
    return { fw, fh, cols: doc.cols, rows: doc.rows, pivot: doc.pivot || { x: fw / 2, y: fh }, cells, seqs, gear }
  }

  // the order frames play in, for one lap; excluded frames are skipped
  function order(s) {
    const live = s.frames.map((f, i) => i).filter(i => !s.frames[i].excluded)
    if (s.mode === 'reverse') return live.reverse()
    if (s.mode === 'pingpong') return live.concat(live.slice(1, -1).reverse())
    return live
  }

  function load(doc, sheet, gearImages) {
    const A = normalize(doc)
    const imgs = Object.assign({}, gearImages || {})
    const anim = {
      data: A, sheet,
      sequences: () => Object.keys(A.seqs),
      has: name => !!A.seqs[name],
      length: name => order(A.seqs[name]).reduce((t, i) => t + A.seqs[name].frames[i].ms, 0) / 1000,
      player: (opts = {}) => makePlayer(A, sheet, imgs, opts),
      setGear: (name, img) => { imgs[name] = img },
    }
    return anim
  }

  function makePlayer(A, sheet, imgs, opts) {
    const scale = opts.scale || 1
    const listeners = {}
    let seq = null, steps = [], k = 0, t = 0, done = false, then = null, released = false, relAt = 0, relPt = null, playT = 0, held = {}
    const P = {
      name: null, get frame() { return seq ? steps[k] : -1 }, get done() { return done }, get released() { return released },
      on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return P },
      off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); return P },
      play(name, o = {}) {
        const s = A.seqs[name]
        if (!s) throw new Error(`SpitzAnim: no sequence "${name}" (have ${Object.keys(A.seqs).join(', ')})`)
        if (P.name === name && !o.restart && !done) return P
        seq = s; P.name = name; steps = order(s); k = 0; t = 0; done = !steps.length; then = o.then || null
        released = false; relPt = null; playT = 0; held = {}
        if (steps.length) enter(); return P
      },
      // advance by dt seconds; returns the events that fired (also sent to on() listeners)
      update(dt) {
        const fired = []
        if (!seq || done) return fired
        out = fired; t += dt * 1000; playT += dt
        let guard = 0
        while (!done && t >= seq.frames[steps[k]].ms && guard++ < 1000) { t -= seq.frames[steps[k]].ms; advance() }
        out = null; return fired
      },
      // where point `name` is in the world now; x, feetY = where the pivot stands (same as draw)
      point(name, x, feetY, o = {}) { const p = framePoint(name); return p ? toWorld(p, x, feetY, o) : null },
      draw(ctx, x, feetY, o = {}) {
        if (!seq) return
        const f = seq.frames[steps[k]], s = scale * (o.scale || 1), flip = !!o.flip
        ctx.save()
        if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha
        ctx.translate(x, feetY); if (flip) ctx.scale(-1, 1); ctx.scale(s, s); ctx.translate(-A.pivot.x, -A.pivot.y)
        for (const g of A.gear) if (g.behind) drawGear(ctx, g)
        const cx = (f.cell % A.cols) * A.fw, cy = Math.floor(f.cell / A.cols) * A.fh
        if (sheet) ctx.drawImage(sheet, cx, cy, A.fw, A.fh, f.ox, f.oy, A.fw, A.fh)
        for (const g of A.gear) if (!g.behind) drawGear(ctx, g)
        ctx.restore()
      },
      // where gear `name` is drawn now in frame pixels (null when hidden or handed to the game)
      gearAt(name) { const g = A.gear.find(x => x.name === name); return g ? gearSpot(g) : null },
      setGear(name, img) { imgs[name] = img; return P },
    }
    let out = null
    function emit(ev, e) { if (out) out.push(Object.assign({ name: ev }, e)); for (const fn of listeners[ev] || []) fn(e); for (const fn of listeners['*'] || []) fn(Object.assign({ name: ev }, e)) }
    function enter() {
      const i = steps[k], f = seq.frames[i]
      for (const n in f.pts) held[n] = f.pts[n]
      if (i === seq.release && !released) {
        released = true; relAt = playT; relPt = {}
        for (const g of A.gear) if (g.leave) {
          const p = framePoint(g.point); relPt[g.name] = p
          if (p) emit('release', gearLaunch(g, p))
        }
      }
      for (const ev of f.events) emit(ev, Object.assign({ seq: seq.name, frame: i }, launchFor(ev)))
    }
    // ball_release (any *_release) carries where the gear leaves and its launch, ready for the game
    function launchFor(ev) {
      if (!/release/.test(ev)) return {}
      const g = A.gear.find(x => x.leave); if (!g) return {}
      const p = (relPt && relPt[g.name]) || framePoint(g.point); return p ? gearLaunch(g, p) : {}
    }
    function gearLaunch(g, p) {
      const s = scale
      return { gear: g.name, frameX: p.x, frameY: p.y,
        // world(x, feetY, { flip, scale }): where the gear leaves and its launch (px/s, gravity px/s²) in game pixels
        world: (x, feetY, o = {}) => { const w = toWorld(p, x, feetY, o), k = s * (o.scale || 1)
          return { x: w.x, y: w.y, vx: g.launch.vx * k * (o.flip ? -1 : 1), vy: g.launch.vy * k, g: g.launch.g * k } } }
    }
    function advance() {
      const last = k === steps.length - 1
      if (!last) { k++; enter(); return }
      emit('end', { seq: seq.name })
      if (seq.mode === 'once') { if (then && A.seqs[then]) { const n = then; P.name = null; P.play(n) } else done = true; return }
      // loop (and reverse / pingpong): with loop markers, later laps run loopStart..loopEnd only
      if (seq.loopStart >= 0 || seq.loopEnd >= 0) {
        const from = Math.max(0, seq.loopStart), to = seq.loopEnd >= 0 ? seq.loopEnd : seq.frames.length - 1
        steps = steps.filter(i => i >= from && i <= to); if (!steps.length) { done = true; return }
      }
      k = 0; released = false; relPt = null; playT = 0; enter()
    }
    function framePoint(name) {
      if (!seq) return null
      const f = seq.frames[steps[k]]
      return f.pts[name] || held[name] || null   // a point missing on a frame holds its last spot (as in the editor)
    }
    function gearSpot(g) {
      if (!g.visible) return null
      if (g.leave && released) {
        if (!opts.flyGear) return null
        const p0 = relPt && relPt[g.name]; if (!p0) return null
        const sec = playT - relAt
        return { x: p0.x + g.launch.vx * sec, y: p0.y + g.launch.vy * sec + 0.5 * g.launch.g * sec * sec }
      }
      return framePoint(g.point)
    }
    function drawGear(ctx, g) {
      const im = imgs[g.name]; if (!im) return
      const p = gearSpot(g); if (!p) return
      ctx.drawImage(im, p.x + 0.5 - g.ax * g.scale, p.y + 0.5 - g.ay * g.scale, (im.naturalWidth || im.width) * g.scale, (im.naturalHeight || im.height) * g.scale)
    }
    function toWorld(p, x, feetY, o) {
      const s = scale * (o.scale || 1), dx = (p.x + 0.5 - A.pivot.x) * s
      return { x: x + (o.flip ? -dx : dx), y: feetY + (p.y + 0.5 - A.pivot.y) * s }
    }
    return P
  }

  root.SpitzAnim = { load, normalize, version: 1 }
  if (typeof module === 'object' && module.exports) module.exports = root.SpitzAnim
})(typeof window !== 'undefined' ? window : globalThis)
