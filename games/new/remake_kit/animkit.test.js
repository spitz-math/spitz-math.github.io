// node games/new/remake_kit/animkit.test.js : the loader against Kody's approved Hoop Buds jump shot (Animation Studio P5)
const assert = require('assert')
const fs = require('fs'), path = require('path')
const SpitzAnim = require('./animkit.js')
const DOC = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../studio/animation_studio/hoop_buds_p5/hoop_bud_jump_shot.animation.json'), 'utf8'))
let n = 0
const ok = (name, fn) => { fn(); n++; console.log('ok', name) }
const fakeCtx = () => { const calls = []; return { calls, save() {}, restore() {}, translate() {}, scale() {}, drawImage(...a) { calls.push(a) }, globalAlpha: 1 } }

ok('loads the saved document: 4 sequences, 6-frame jump shot of 1.02 s', () => {
  const a = SpitzAnim.load(DOC, null)
  assert.deepStrictEqual(a.sequences(), ['idle', 'dribble', 'run', 'jump_shot'])
  assert.strictEqual(a.length('jump_shot'), 1.02)
})

ok('jump shot events fire in order at the right times, release carries the launch', () => {
  const a = SpitzAnim.load(DOC, null), p = a.player({ scale: 0.5 })
  const seen = []
  p.on('*', e => seen.push([e.name, +p_t.toFixed(2)]))
  let p_t = 0
  p.play('jump_shot')
  while (!p.done && p_t < 3) { p.update(0.01); p_t += 0.01 }
  assert.deepStrictEqual(seen.map(x => x[0]), ['jump_start', 'release', 'ball_release', 'land', 'end'])
  const at = Object.fromEntries(seen.map(x => [x[0], x[1]]))
  assert.ok(Math.abs(at.jump_start - 0.13) < 0.02 && Math.abs(at.ball_release - 0.24) < 0.02 && Math.abs(at.land - 0.65) < 0.02, JSON.stringify(at))
  assert.ok(p.done && p.name === 'jump_shot')
})

ok('release: world spot = ball in the hand, launch scaled and mirrored with the player', () => {
  const a = SpitzAnim.load(DOC, null), p = a.player({ scale: 0.5 })
  let rel = null
  p.on('ball_release', e => { rel = e })
  p.play('jump_shot'); p.update(0.25)
  assert.ok(rel, 'fired')
  // release cell 4: held_object (244,59) + offset (0,-50) = (244,9); pivot (180,386); scale .5; feet at (400,500)
  const w = rel.world(400, 500)
  assert.deepStrictEqual([w.x, w.y, w.vx, w.vy, w.g], [400 + 64.5 * 0.5, 500 + (9.5 - 386) * 0.5, 80, -360, 750])
  const m = rel.world(400, 500, { flip: true })
  assert.deepStrictEqual([m.x, m.vx], [400 - 64.5 * 0.5, -80])
  assert.strictEqual(p.gearAt('basketball'), null, 'after release the game owns the ball')
})

ok('the ball rides the hand before release and is drawn on top of the sheet cell', () => {
  const ball = { width: 96, height: 96 }, sheet = { width: 1440, height: 1200 }
  const a = SpitzAnim.load(DOC, sheet, { basketball: ball }), p = a.player()
  p.play('jump_shot'); p.update(0.15)   // load frame (cell 3)
  const ctx = fakeCtx(); p.draw(ctx, 0, 0)
  assert.strictEqual(ctx.calls.length, 2)
  assert.strictEqual(ctx.calls[0][0], sheet); assert.deepStrictEqual(ctx.calls[0].slice(1, 5), [1080, 0, 360, 400])
  assert.strictEqual(ctx.calls[1][0], ball)
  const spot = p.gearAt('basketball')
  assert.deepStrictEqual(ctx.calls[1].slice(1, 3), [spot.x + 0.5 - 48, spot.y + 0.5 - 48])
})

ok('then: a once sequence hands over to the next one; loops wrap and keep firing', () => {
  const a = SpitzAnim.load(DOC, null), p = a.player()
  p.play('jump_shot', { then: 'idle' }); p.update(1.1)
  assert.strictEqual(p.name, 'idle'); assert.ok(!p.done)
  const steps = []
  p.play('run'); p.on('foot_contact', () => steps.push(1)); p.update(0.51 * 2)
  assert.strictEqual(steps.length, 4, '2 contacts per 6-frame lap')
})

ok('swapping gear changes the picture without a new sheet', () => {
  const a = SpitzAnim.load(DOC, {}, { basketball: { width: 96, height: 96, id: 'ball' } }), p = a.player()
  const football = { width: 96, height: 96, id: 'football' }
  p.play('dribble'); p.setGear('basketball', football)
  const ctx = fakeCtx(); p.draw(ctx, 0, 0)
  assert.strictEqual(ctx.calls[1][0].id, 'football')
})

ok('the editor Export JSON plays the same as the saved document', () => {
  // build the export form the way the editor does (markers as positions, aligned points per frame)
  const ex = JSON.parse(JSON.stringify(DOC))
  ex.sequences = DOC.sequences.map(s => ({ name: s.name, mode: s.mode,
    releaseFrame: s.release ? s.frames.findIndex(f => f.id === s.release) : null, loopStartFrame: null, loopEndFrame: null,
    frames: s.frames.map(f => { const c = DOC.cells[f.cell], pts = {}
      for (const [k, q] of Object.entries(c.points)) pts[k] = { x: q.x + c.offset.x, y: q.y + c.offset.y }
      return { cell: f.cell, ms: f.ms, excluded: f.excluded, events: f.events, offset: c.offset, points: pts } }) }))
  const run = d => { const p = SpitzAnim.load(d, null).player(), ev = []; p.on('*', e => ev.push(e.name + '@' + p.frame)); p.play('jump_shot'); for (let i = 0; i < 120; i++) p.update(0.01); return [ev, p.point('right_hand', 0, 0)] }
  assert.deepStrictEqual(run(ex), run(DOC))
})

ok('bad input says what is wrong', () => {
  assert.throws(() => SpitzAnim.load(null), /no animation document/)
  assert.throws(() => SpitzAnim.load({ frameWidth: 10, frameHeight: 10, cols: 1, sequences: [] }), /no sequences/)
  assert.throws(() => SpitzAnim.load(DOC).player().play('moonwalk'), /no sequence "moonwalk"/)
})

console.log(n + ' passed')
