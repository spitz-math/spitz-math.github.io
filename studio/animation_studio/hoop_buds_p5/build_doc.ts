import { newDoc, normalize, check, previewStrip, warnKey } from '/home/user/spitz-arcade/studio/sprite-drop/supabase/functions/sprite-drop/animdoc.ts'
import { decodePng } from '/home/user/spitz-arcade/studio/sprite-drop/supabase/functions/sprite-drop/proof.ts'
import { decode, encode } from 'npm:fast-png@6.3.0'
const meta = JSON.parse(await Deno.readTextFile('/tmp/p5/sheet.json'))
const sheet = { id: '8abc3da3-4506-4958-adc1-d3f5ef482a3a', sha256: '8faea5fcc305e62f2fae51b2f53e9818baa6e2084ffb08f2e3c521ec683ff151', width: 1440, height: 1200, anim: { frame_w: 360, frame_h: 400, frame_ms: 120 } }
const px = decodePng(await Deno.readFile('/tmp/p5/hoop_bud_hero_jump_shot_sheet_v2.png'), decode) as any
const ballPx = decodePng(await Deno.readFile('/tmp/p5/hoop_bud_ball_96.png'), decode) as any
const d = newDoc(sheet)
d.groundY = meta.foot; d.pivot = { x: 180, y: meta.foot }
for (const c of meta.cells) if (c.ball) { d.cells[c.cell].points.held_object = { x: c.ball[0], y: c.ball[1] }; d.cells[c.cell].points.right_hand = { x: c.ball[0], y: c.ball[1] } }
d.cells[4].offset = { x: 0, y: -50 }   // release: in the air
d.cells[5].offset = { x: 0, y: -35 }   // follow-through: coming down
const C: Record<string, number> = Object.fromEntries(meta.cells.map((c: any) => [c.name, c.cell]))
const fr = (cell: number, ms: number, events: string[] = []) => ({ cell, ms, excluded: false, events })
d.sequences = [
  { name: 'idle', mode: 'loop', requiredEvents: [], frames: [fr(C.ready, 400)] },
  { name: 'dribble', mode: 'loop', requiredEvents: [], frames: [fr(C.ready, 170), fr(C.dribble, 170, ['impact'])] },
  { name: 'run', mode: 'loop', requiredEvents: ['foot_contact'], frames: [1, 2, 3, 4, 5, 6].map((k) => fr(C['run' + k], 85, k === 1 || k === 4 ? ['foot_contact'] : [])) },
  { name: 'jump_shot', mode: 'once', requiredEvents: ['jump_start', 'ball_release', 'land'], releaseFrame: 2,
    frames: [fr(C.gather, 130), fr(C.load, 110, ['jump_start']), fr(C.release, 150, ['ball_release']), fr(C.follow_through, 260), fr(C.load, 120, ['land']), fr(C.ready, 250)] },
]
d.attachments = [{ id: 'ball', name: 'basketball', sha256: '3c552b33805f4db9c763291757ca091a4276fbba90bce5356b02d7d662375a6f', assetId: 'd48d972f-0cec-408c-91bf-be60c3826760',
  width: 96, height: 96, point: 'held_object', anchor: { x: 48, y: 48 }, scale: 1, behind: false, visible: true, leaveOnRelease: true, launch: { vx: 160, vy: -720, g: 1500 } }]
d.ackWarnings = ['never_released|sequences[0] (idle) · basketball', 'never_released|sequences[1] (dribble) · basketball', 'attachment_unplaced|sequences[2] (run) · basketball', 'never_released|sequences[2] (run) · basketball']
const n = normalize(d, sheet)
let r = check(n, sheet, px)
console.log(r.summary); for (const x of [...r.failures, ...r.warnings]) console.log(x.code, '|', x.where, '|', x.message)
await Deno.writeTextFile('/tmp/p5d/doc.json', JSON.stringify(n))
for (const s of ['jump_shot', 'run', 'dribble']) {
  const p = previewStrip(n, s, px, { [n.attachments[0].sha256]: ballPx }, { maxWidth: 1600 })
  await Deno.writeFile(`/tmp/p5d/${s}.png`, encode({ width: p.width, height: p.height, data: p.rgba, channels: 4 }))
}
