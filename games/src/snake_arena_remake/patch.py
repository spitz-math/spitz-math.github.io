#!/usr/bin/env python3
"""Snake Arena v6 -> mp1: shared-arena multiplayer (2-4 players), solo unchanged.
python3 patch.py <v6_source.html> <snake_mp.js> <firebase_config.js> <out.html>"""
import sys
src, mpjs, fbcfg, out = sys.argv[1:5]
s = open(src, encoding='utf8').read()
def R(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:120])
    s = s.replace(a, b)

# ---------- helpers: who is a human, whose record ----------
R("""  rank = (a, b) => b.len - a.len || a.id - b.id;""",
"""  rank = (a, b) => b.len - a.len || a.id - b.id;
// mp1: humans and their records. Solo: only you (id 0), record = S. Multiplayer: snakes with .hum, records in S.pl.
const isH = (s) => (S.mp ? s.hum != null : !s.id),
  P = (s) => (s === player || !S.mp ? S : S.pl[s.hum]);
function prey(s) {
  if (!S.mp) return player;
  let best = player, d = Infinity;
  for (let h of S.snakes) if (h.hum != null && h.alive) { let e = dist(s, h); if (e < d) { d = e; best = h; } }
  return best;
}
function shortest() {
  if (!S.mp) return player.len;
  let m = Infinity;
  for (let h of S.snakes) if (h.hum != null) m = min(m, h.len || T.start);
  return m === Infinity ? player.len : m;
}
function ev(s, e) { if (S.mp === 'host' && s !== player && s.hum != null && S.pl[s.hum]) (S.pl[s.hum].ev ||= []).push(e); }""")
R("""  mult = () => min(T.streakMax, 1 + S.streak * T.streakStep) + S.powers[3] * T.sharp,
  factor = () => mult() * (S.act === 2 ? T.frenzy : 1),""",
"""  mult = (R = S) => min(T.streakMax, 1 + R.streak * T.streakStep) + R.powers[3] * T.sharp,
  factor = (R = S) => mult(R) * (S.act === 2 ? T.frenzy : 1),""")
R("""function add(value) {
  let n = round(value * factor());
  S.score += n;
  return n;
}""", """function add(value, s = player) {
  let R = P(s), n = round(value * factor(R));
  R.score += n;
  return n;
}""")

# ---------- food ids (multiplayer only) ----------
R("""  S.food.push({ x, y, v, owner, k: floor(rand() * 4) });""",
  """  S.food.push({ x, y, v, owner, k: floor(rand() * 4), ...(S.mp ? { n: ++S.fid } : {}) });""")

# ---------- crash ----------
R("""function crash(s, other) {
  if (!s.id && S.shield) {
    S.shield--;
    s.safe = T.hz * T.safety;
    if (!other) {
      s.a = s.want = atan2(-s.y, -s.x);
      s.x *= 0.94;
      s.y *= 0.94;
    }
    sound('shield');
    juice('medium', s.x, s.y, ['#cfe9ff', '#ffffff'], { ring: 40, stop: 0 });
    message('Thick Skin saved you!');
    return;
  }
  if (!s.id) {
    S.crashes++;
    sound('crash');
    juice('medium', s.x, s.y, ['#a6ff3c', '#e9ffd0', '#061715'], { sharp: true, stop: 0, tr: 0.3 });
    message('Back in 2 seconds • You keep ' + round(T.keep * 100) + '% of your length');
  } else if (other === player) {
    S.cuts++;
    let n = add(T.cut + T.bounty * S.powers[7]);
    sound('cut');
    popup(s, (S.powers[7] ? 'BOUNTY +' : 'CUT-OFF +') + n, '#ffe15d');
    juice(S.powers[7] || S.act === 2 ? 'large' : 'medium', s.x, s.y, [colors[s.id], '#ffe15d', '#ffffff'], { ring: 46, n: S.powers[7] ? 24 : 16 });
  } else if (abs(s.x - S.camX) < 520 && abs(s.y - S.camY) < 300) {
    juice('small', s.x, s.y, colors[s.id], { tr: 0 });
  }
  let count =
    min(T.drops, round(s.len / 4)) * (s.id ? 1 + S.powers[5] * T.split : 1) * (S.act === 2 ? T.pile : 1);""",
"""function crash(s, other) {
  let me = isH(s), R = me ? P(s) : null;
  if (me && R.shield) {
    R.shield--;
    s.safe = T.hz * T.safety;
    if (!other) {
      s.a = s.want = atan2(-s.y, -s.x);
      s.x *= 0.94;
      s.y *= 0.94;
    }
    if (s === player) {
      sound('shield');
      juice('medium', s.x, s.y, ['#cfe9ff', '#ffffff'], { ring: 40, stop: 0 });
      message('Thick Skin saved you!');
    } else ev(s, ['shield']);
    return;
  }
  if (me) {
    R.crashes++;
    if (s === player) {
      sound('crash');
      juice('medium', s.x, s.y, ['#a6ff3c', '#e9ffd0', '#061715'], { sharp: true, stop: 0, tr: 0.3 });
      message('Back in 2 seconds • You keep ' + round(T.keep * 100) + '% of your length');
    } else ev(s, ['crash']);
  }
  if (other && other !== s && isH(other) && (!me || S.mp)) {
    let O = P(other);
    O.cuts++;
    let n = add(T.cut + T.bounty * O.powers[7], other);
    if (other === player) {
      sound('cut');
      popup(s, (O.powers[7] ? 'BOUNTY +' : 'CUT-OFF +') + n, '#ffe15d');
      juice(O.powers[7] || S.act === 2 ? 'large' : 'medium', s.x, s.y, [colors[s.id], '#ffe15d', '#ffffff'], { ring: 46, n: O.powers[7] ? 24 : 16 });
    } else ev(other, ['cut', n, round(s.x), round(s.y), s.id, O.powers[7] ? 1 : 0]);
  } else if (!me && abs(s.x - S.camX) < 520 && abs(s.y - S.camY) < 300) {
    juice('small', s.x, s.y, colors[s.id], { tr: 0 });
  }
  let count =
    min(T.drops, round(s.len / 4)) * (!me ? 1 + (S.mp ? (other && isH(other) ? P(other).powers[5] : 0) : S.powers[5]) * T.split : 1) * (S.act === 2 ? T.pile : 1);""")
R("""  s.keep = max(T.start, round(s.len * (s.id ? T.aiKeep : T.keep)));""",
  """  s.keep = max(T.start, round(s.len * (!me ? T.aiKeep : T.keep)));""")

# ---------- eat ----------
R("""  let r = rad(s) + 5 + (!s.id ? S.powers[9] * T.reach : 0),
    pull = r + (!s.id ? S.powers[0] * T.magnet : 0),
    f = S.food;""", """  let me = isH(s), R = me ? P(s) : null,
    r = rad(s) + 5 + (me ? R.powers[9] * T.reach : 0),
    pull = r + (me ? R.powers[0] * T.magnet : 0),
    f = S.food;""")
R("""    s.len += T.growth * b.v * (s.id ? T.aiGrowth""", """    s.len += T.growth * b.v * (!me ? T.aiGrowth""")
R("""T.earlyCap * player.len)) ? T.leadSlow : 1) : 1 + T.feast * S.powers[2]);
    if (!s.id) {
      let n = add(T.eat * b.v);
      sound('eat');
      J.gulp = 0.16;
      if (b.v > 1) juice('small', b.x, b.y, '#fff4ab', { tr: 0, n: 5, speed: 0.6 });
      if (b.v > 1) popup(s, '+' + n, '#fff4ab');
    }""", """T.earlyCap * shortest())) ? T.leadSlow : 1) : 1 + T.feast * R.powers[2]);
    if (me) {
      let n = add(T.eat * b.v, s);
      if (s === player) {
        sound('eat');
        J.gulp = 0.16;
        if (b.v > 1) juice('small', b.x, b.y, '#fff4ab', { tr: 0, n: 5, speed: 0.6 });
        if (b.v > 1) popup(s, '+' + n, '#fff4ab');
      } else ev(s, b.v > 1 ? ['eat', n, round(b.x), round(b.y)] : ['eat']);
    }""")

# ---------- move ----------
R("""  let turn = ((s.id ? T.aiTurn : T.turn) * (1 - T.longDrag * min(1, s.len / 190))) / T.hz;
  s.a += max(-turn, min(turn, delta(s.want - s.a)));
  let speed = s.id
    ? T.aiSpeed[S.act] * (s.boost ? (s.id === 4 ? T.pounce : T.aiSprint) : s.id === 4 ? T.lurk : 1)
    : T.speed * (s.boost ? T.boost + T.turbo * S.powers[1] : 1);""",
"""  let me = isH(s), R = me ? P(s) : null,
    turn = ((!me ? T.aiTurn : T.turn) * (1 - T.longDrag * min(1, s.len / 190))) / T.hz;
  s.a += max(-turn, min(turn, delta(s.want - s.a)));
  let speed = !me
    ? T.aiSpeed[S.act] * (s.boost ? (s.id === 4 ? T.pounce : T.aiSprint) : s.id === 4 ? T.lurk : 1)
    : T.speed * (s.boost ? T.boost + T.turbo * R.powers[1] : 1);""")
R("""  if (!s.id && s.boost && s.len > T.floor) {
    s.shed += (T.cost * (1 - T.thrift) ** S.powers[1]) / T.hz;
    if (s.shed >= 1) {
      s.shed--;
      s.len = max(T.floor, s.len - 1);
      let p = s.body.at(-1);
      food(p.x, p.y, 0.5, 0);""", """  if (me && s.boost && s.len > T.floor) {
    s.shed += (T.cost * (1 - T.thrift) ** R.powers[1]) / T.hz;
    if (s.shed >= 1) {
      s.shed--;
      s.len = max(T.floor, s.len - 1);
      let p = s.body.at(-1);
      food(p.x, p.y, 0.5, s.id);""")

# ---------- hit (wall) ----------
R("""    if (!s.safe && s.id) {
      crash(s, null);
      return;
    }
    if (!s.safe && !s.id) {
      // v2: the hedge wall bumps you back instead of ending your snake
      s.len = max(T.floor, s.len * (1 - T.bonk));
      s.safe = round(T.bonkSafe * T.hz);
      S.bonks = (S.bonks || 0) + 1;
      sound('bonk');
      juice('small', s.x, s.y, ['#3f9a4f', '#7fd36b'], { n: 5 });
      S.recentBonks = (S.recentBonks || []).filter((t) => S.ticks - t < 6 * T.hz).concat(S.ticks);
      message(S.recentBonks.length >= 3 ? 'Steer away from the wall! Turn with the arrows or WASD' : 'Bonk! The wall pushed you back');
    }""", """    if (!s.safe && !isH(s)) {
      crash(s, null);
      return;
    }
    if (!s.safe && isH(s)) {
      // v2: the hedge wall bumps you back instead of ending your snake
      let R = P(s);
      s.len = max(T.floor, s.len * (1 - T.bonk));
      s.safe = round(T.bonkSafe * T.hz);
      R.bonks = (R.bonks || 0) + 1;
      R.recentBonks = (R.recentBonks || []).filter((t) => S.ticks - t < 6 * T.hz).concat(S.ticks);
      let say = R.recentBonks.length >= 3 ? 'Steer away from the wall! Turn with the arrows or WASD' : 'Bonk! The wall pushed you back';
      if (s === player) {
        sound('bonk');
        juice('small', s.x, s.y, ['#3f9a4f', '#7fd36b'], { n: 5 });
        message(say);
      } else ev(s, ['bonk', say]);
    }""")

# ---------- guide / ai: Rivals hunt the nearest human ----------
R("""  let attacking = s.hunting && s.hunt > T.windup * T.hz && player.alive;
  s.boost = false;
  if (attacking) {
    let p = player,""", """  let tg = S.mp && s.hunting ? S.snakes[s.tgt] || player : player,
    attacking = s.hunting && s.hunt > T.windup * T.hz && tg.alive;
  s.boost = false;
  if (attacking) {
    let p = tg,""")
R("""  } else if (s.id === 3 && player.alive && dist(s, player) < 35000) {
    aim = angle(player, s);""", """  } else if (s.id === 3 && (tg = S.mp ? prey(s) : player).alive && dist(s, tg) < 35000) {
    aim = angle(tg, s);""")
R("""      if (!human && s.hunting && S.act === 0 && o === player) continue; // v3: Act 1 hunters are reckless""",
  """      if (!human && s.hunting && S.act === 0 && (S.mp ? o.id === s.tgt : o === player)) continue; // v3: Act 1 hunters are reckless""")
R("""function ai(s) {
  if (s.cool > 0) s.cool--;
  if (s.hunting) {
    s.hunt++;
    if (!player.alive || s.hunt > (T.windup + T.pursuit) * T.hz) {""", """function ai(s) {
  if (s.cool > 0) s.cool--;
  let tg = !S.mp ? player : s.hunting ? S.snakes[s.tgt] || player : prey(s);
  if (s.hunting) {
    s.hunt++;
    if (!tg.alive || s.hunt > (T.windup + T.pursuit) * T.hz) {""")
R("""    s.id !== 3 &&
    player.alive &&
    !player.safe &&
    !s.safe &&
    dist(s, player) < T.detection ** 2
  ) {
    s.cool = T.hz;
    if (S.snakes.filter((o) => o.hunting).length < T.aggression[S.act] && rand() < T.chase[S.act]) {
      s.hunting = true;
      s.hunt = 0;
      if (!S.toldHunt) {""", """    s.id !== 3 &&
    tg.alive &&
    !tg.safe &&
    !s.safe &&
    dist(s, tg) < T.detection ** 2
  ) {
    s.cool = T.hz;
    if (S.snakes.filter((o) => o.hunting).length < T.aggression[S.act] && rand() < T.chase[S.act]) {
      s.hunting = true;
      s.hunt = 0;
      s.tgt = tg.id;
      if (tg === player && !S.toldHunt) {""")

# ---------- act change: every human's shield refills ----------
R("""    S.shield = S.powers[4] * T.shield;""",
  """    S.shield = S.powers[4] * T.shield;
    if (S.mp) for (let k in S.pl) S.pl[k].shield = S.pl[k].powers[4] * T.shield;""")

# ---------- step ----------
R("""function step() {
  if (phase !== 'play') return;
  if (S.final) {""", """function step() {
  if (phase !== 'play') return;
  if (S.mp === 'guest') return MPX.gstep();
  if (S.final) {
    if (S.mp && S.final % 6 === 0) MPX.snap();""")
R("""        spawn(s);
        if (!s.id) s.safe += S.powers[6] * T.guard * T.hz""", """        spawn(s);
        if (isH(s)) s.safe += P(s).powers[6] * T.guard * T.hz""")
R("""    if (s.id) ai(s);
    move(s);""", """    if (!isH(s)) ai(s);
    move(s);""")
R("""  if (S.act && leader() === player && ++S.crownTicks >= T.hz) {
    S.crownTicks = 0;
    add(T.crown * (1 + T.royal * S.powers[8]));
  }""", """  let L = S.act && leader();
  if (L && isH(L) && ++P(L).crownTicks >= T.hz) {
    P(L).crownTicks = 0;
    add(T.crown * (1 + T.royal * P(L).powers[8]), L);
  }""")
R("""    S.place = 1 + S.snakes.filter((s) => rank(s, player) < 0).length;
    save();
  } else if (player.alive && S.ticks >= round((T.first + T.interval * S.molts) * S.scale * T.hz)) {
    S.molts++;
    S.marks = [];
    sound('molt');
    nextQuestion();""", """    S.place = 1 + S.snakes.filter((s) => rank(s, player) < 0).length;
    if (S.mp) for (let o of S.snakes) if (o.hum != null && o !== player) S.pl[o.hum].place = 1 + S.snakes.filter((s) => rank(s, o) < 0).length;
    save();
  } else if ((player.alive || S.mp) && S.ticks >= round((T.first + T.interval * S.molts) * S.scale * T.hz)) {
    S.molts++;
    S.marks = [];
    S.lastPick = -1;
    sound('molt');
    if (S.mp) MPX.molt();
    nextQuestion();""")
R("""  } else if (S.ticks % (2 * T.hz) === 0) save();
}""", """  } else if (S.ticks % (2 * T.hz) === 0) save();
  if (S.mp && S.ticks % 6 === 0) MPX.snap();
}""")

# ---------- finish: no score code in multiplayer; every human gets the length bonus ----------
R("""  S.bonus = add(floor(player.len) * T.finish + (S.place === 1 ? T.champion : 0));
  S.over = true;""", """  S.bonus = add(floor(player.len) * T.finish + (S.place === 1 ? T.champion : 0));
  if (S.mp) for (let o of S.snakes) if (o.hum != null && o !== player) { let R = S.pl[o.hum]; R.bonus = add(floor(o.len) * T.finish + (R.place === 1 ? T.champion : 0), o); }
  S.over = true;""")
R("""  if (bot) report();
  !bot && window.SpitzHooks &&""", """  if (bot) report();
  if (S.mp) MPX.over();
  !bot && !S.mp && window.SpitzHooks &&""")
R("""  $('collection').innerHTML = build(true) || 'No mutations this match. Two right at a molt grows one!';""",
  """  $('collection').innerHTML = build(true) || 'No mutations this match. Two right at a molt grows one!';
  // mp8: solo shows the Spitz score code (scorecode.js on the public page); friends matches never make one
  $('sn-codebox').hidden = !!S.mp || !window.SpitzCode;
  if (!S.mp && window.SpitzCode) SpitzCode.show('sn', 'snake_arena', { name: S.name, score: S.score, answered: S.answered, correct: S.correct });
  if (S.mp) MPX.endBoard();
  else { MPX.fitEnd(false); requestAnimationFrame(() => MPX.fitEnd(false)); setTimeout(() => MPX.fitEnd(false), 1200); }""")

# ---------- molt outcome: multiplayer waits for the room instead of going straight back ----------
R("""  } else {
    if (player.alive) player.len = max(T.floor, player.len - T.penalty);
    message('Plain molt • No mutation this time');
    show('play');
  }""", """  } else {
    if (player.alive) player.len = max(T.floor, player.len - T.penalty);
    message('Plain molt • No mutation this time');
    S.mp ? MPX.done() : show('play');
  }""")
R("""  sound('pick');
  message(powers[k][1] + ' equipped!');
  show('play');""", """  sound('pick');
  message(powers[k][1] + ' equipped!');
  S.lastPick = k;
  S.mp ? MPX.done() : show('play');""")

# ---------- screens, saves, pause, restart ----------
R("""  for (let id of ['title', 'hud', 'quiz', 'mutate', 'pause', 'end'])""",
  """  for (let id of ['title', 'hud', 'quiz', 'mutate', 'pause', 'end', 'lobby', 'mpwait'])""")
R("""  if (S && !bot) write(key, JSON.stringify(S));""", """  if (S && !bot && !S.mp && !MPX.live && phase !== 'lobby' && phase !== 'mpwait') write(key, JSON.stringify(S));""")  # mp8: opening the lobby never rewrites the solo save
R("""function pause() {
  if (phase === 'paused') {""", """function pause() {
  if (S && S.mp) return; // mp1: a shared match never pauses
  if (phase === 'paused') {""")
R("""$('again').onclick = $('restart').onclick = start;""",
  """$('again').onclick = () => (S && S.mp ? MPX.again() : start());
$('restart').onclick = start;""")
R("""  if (e.target === $('name')) {
    if (k === 'Escape') e.target.blur();
    return;
  }""", """  if (e.target.matches && e.target.matches('input')) {
    if (k === 'Escape') e.target.blur();
    return;
  }
  if (phase === 'lobby') {
    if (k === 'Escape') MPX.back();
    return;
  }""")
R("""    if ((k === 'Enter' || k === 'Space') && (phase === 'title' || uiTime >= T.endLock)) start();
    return;""", """    if ((k === 'Enter' || k === 'Space') && (phase === 'title' || uiTime >= T.endLock)) S && S.mp && phase === 'end' ? MPX.again() : start();
    return;""")
R("""  if (k === 'KeyR' && e.shiftKey) {
    if (performance.now()""", """  if (k === 'KeyR' && e.shiftKey && S && S.mp) {
    toast('Friends match: no restart');
    return;
  }
  if (k === 'KeyR' && e.shiftKey) {
    if (performance.now()""")
R("""  if (phase === 'play') {
    held[k] = true;
    steer();
  }
});""", """  if (phase === 'play' || phase === 'mpwait') {
    // mp6: count a FRESH steering press once (not every tick while held, not key auto-repeat), so a friend's quick repeat tap is never lost without flooding the room
    if (phase === 'play' && !e.repeat && /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(k)) window.snTurns = (window.snTurns || 0) + 1;
    held[k] = true;
    if (phase === 'play') steer();
  }
});""")

# ---------- drawing: "you" is player, not id 0; friends show their name; the ! shows only for the snake it hunts ----------
old_snake_start = """  let r = rad(s),
    id = s.id,
    body = s.body,
    main = colors[id],
    bead = !id && S.powers[3] ? '#FFF786' : dark[id],"""
R(old_snake_start, """  let r = rad(s),
    id = s.id,
    me = s === player,
    body = s.body,
    main = colors[id],
    bead = me && S.powers[3] ? '#FFF786' : dark[id],""")
a = s.index("function snake(s, king, cx, cy) {"); b = s.index("let backdrop = null,", a)
body = s[a:b]
for o, n in [("!id && S.powers[6]", "me && S.powers[6]"), ("!id && S.powers[1]", "me && S.powers[1]"),
             ("if (!id && S.powers[9])", "if (me && S.powers[9])"), ("if (!id && S.powers[0])", "if (me && S.powers[0])"),
             ("let g = !id && J.gulp", "let g = me && J.gulp"), ("if (!id && phase === 'play'", "if (me && phase === 'play'"),
             ("if (!id && S.shield)", "if (me && S.shield)"), ("  if (!id) {\n    c.beginPath();\n    c.arc(s.x, s.y, r * 1.12 + 9", "  if (me) {\n    c.beginPath();\n    c.arc(s.x, s.y, r * 1.12 + 9"),
             ("!id && S.powers[8] ? 1.25 : 1", "me && S.powers[8] ? 1.25 : 1"),
             ("  if (id) {\n    let nm = s.name + ' · ' + styles[id];", "  if (!me) {\n    let nm = s.hum != null ? s.name : s.name + ' · ' + styles[id];"),
             ("  if (s.hunting) {\n    let x = max(cx - 460", "  if (s.hunting && (!S.mp || s.tgt === player.id)) {\n    let x = max(cx - 460")]:
    assert body.count(o) == 1, o
    body = body.replace(o, n)
assert '!id' not in body, body[body.index('!id')-80:body.index('!id')+80]
s = s[:a] + body + s[b:]
R("""    c.fillStyle = s.hunting ? '#FF9AA8' : '#E9FFF4';""", """    c.fillStyle = s.hunting ? '#FF9AA8' : s.hum != null ? colors[id] : '#E9FFF4';""")

# ---------- loop hooks ----------
R("""function draw() {
  c.imageSmoothingEnabled""", """function draw() {
  if (S && S.mp === 'guest' && phase !== 'title' && phase !== 'end' && phase !== 'lobby') MPX.frame();
  c.imageSmoothingEnabled""")
R("""  if (phase === 'title' || phase === 'end') menu(phase === 'end');""",
  """  if (phase === 'title' || phase === 'end' || phase === 'lobby') menu(phase !== 'title');""")
R("""  groove();
  juiceStep(dt);""", """  groove();
  juiceStep(dt);
  MPX.tick(dt);""")
R("""  } else waiting(dt);
  if (dirty || phase === 'play') draw();""", """  } else waiting(dt);
  if (dirty || phase === 'play' || (S && S.mp === 'guest' && phase === 'mpwait')) draw();""")

# ---------- HTML: friends button, lobby, waiting card ----------
R("""    <div class="hint">Press F for full screen</div><div class="credit">Made by Spitz</div>
  </section>
  <section id="hud" hidden>""", """    <div class="hint">Press F for full screen</div><div class="credit">Made by Spitz</div>
  </section>
  <section class="overlay" id="lobby" hidden>
    <a href="/arcade/" class="back">← Back to Arcade</a>
    <article class="lob">
      <h1>PLAY WITH FRIENDS</h1>
      <p class="lobsub">2 to 4 players in one arena. Bots fill the other spots.</p>
      <div id="lobMain">
        <label for="mpName">Your name</label><input id="mpName" maxlength="20" autocomplete="off" placeholder="Kody S" />
        <div class="lobrow"><button type="button" class="big" id="mpMake">MAKE A ROOM</button></div>
        <div class="lobrow"><span>or join a friend:</span><input id="mpCode" maxlength="4" autocomplete="off" placeholder="CODE" /><button type="button" id="mpJoin">JOIN</button></div>
      </div>
      <div id="lobRoom" hidden>
        <div class="lobcode">Room code <b id="lobCode"></b></div>
        <ol id="lobList"></ol>
        <button type="button" class="big" id="mpStart" hidden>START MATCH</button>
      </div>
      <p id="lobStatus"></p>
      <button type="button" class="secondary" id="mpBack">← Back</button>
    </article>
  </section>
  <section class="overlay" id="mpwait" hidden>
    <article class="lob"><h1>NICE MOLT!</h1><p>Waiting for friends to finish…</p><ol id="waitList"></ol><p id="waitTime"></p></article>
  </section>
  <section id="hud" hidden>""")
R("""</style>""", """/* mp1: play with friends */
/* mp8: Play with friends sits beside START (like Brick Breaker's 1v1 Race); START stays the form's Enter action */
.sn-gorow { display: flex; justify-content: center; align-items: center; gap: 16px; margin: 13px auto; }
.sn-gorow .big { margin: 0; }
#sn-mp { font: 400 24px var(--display); border: 3px solid var(--pink); border-radius: 999px; background: #2a0b20; color: #ffe3f3; padding: 12px 22px; box-shadow: 0 6px #7a1d58, 0 10px #020806; cursor: pointer; white-space: nowrap; }
#sn-mp:focus-visible, #sn-go:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
#sn-codebox { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 12px; margin: 6px auto 8px; padding: 8px 12px; border: 2px solid var(--line); border-radius: 14px; background: #06110f; }
#sn-codebox[hidden] { display: none; }
#sn-codebox .l { font: 700 14px var(--body); color: #93b8ab; }
#sn-codebox .v { font: 800 28px/1 ui-monospace, Menlo, Consolas, monospace; letter-spacing: .05em; color: #fff; }
#sn-codebox .b, #sn-codebox .spz-board { flex-basis: 100%; font: 800 15px/1.3 var(--body) !important; color: var(--gold) !important; margin: 0 !important; }
#sn-codebox a { font: 800 16px/1 var(--body); color: #0b2200; background: var(--lime); padding: 8px 14px; border-radius: 10px; text-decoration: none; }
#sn-codebox .n { flex-basis: 100%; font: 600 13px var(--body); color: #93b8ab; }
.lob { width: 600px; padding: 16px 26px 18px; background: #061d19f5; border: 3px solid var(--pink); border-radius: 25px; box-shadow: 0 9px #020e09; }
.lob h1 { font-size: 44px; color: var(--pink); text-shadow: 0 4px #5a1240, 0 7px #03120c; }
.lob p, .lob label { font: 700 17px var(--body); color: #e9fff4; }
.lob label { display: block; margin: 6px 0 4px; }
.lobrow { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 8px 0; }
.lobrow .big { margin: 6px auto 4px; }
#mpCode { width: 110px; margin: 0; text-transform: uppercase; letter-spacing: 3px; }
#mpJoin { border: 3px solid var(--pink); border-radius: 14px; padding: 7px 18px; background: #3a0d2b; }
.lobcode { font: 700 20px var(--body); }
.lobcode b { display: block; font: 400 64px var(--display); letter-spacing: 8px; color: var(--gold); }
.lob ol { list-style: none; padding: 0; margin: 8px auto; width: 380px; text-align: left; }
.lob li { font: 700 19px var(--body); padding: 6px 12px; margin: 5px 0; border-radius: 12px; background: #0c2a24; border: 2px solid #2e5a4e; }
#lobStatus { min-height: 24px; color: #ffe9a8; }
#lobStatus.bad { color: #ff9aa8; }
#mpwait { background: #01110b88; }
.roomboard { font: 700 14px var(--body); color: #e9fff4; margin: 4px auto; }
#end article.mpend { width: 584px; padding: 9px 18px; transform-origin: center; }
.mpend #place { font-size: 36px; margin: 0; }
.mpend #total { font-size: 36px; line-height: 1.05; }
.mpend #bonus { margin: 4px 0; font-size: 15px; }
.mpend #stats { margin: 5px auto; }
.mpend #stats b { font-size: 23px; }
.mpend #collection { margin: 4px; gap: 4px; }
.mpend #collection span { padding: 2px 7px; font-size: 13px; }
.mpend .big { font-size: 28px; padding-top: 6px; padding-bottom: 6px; }
.roomwin { display: flex; gap: 12px; justify-content: center; margin: 6px auto 2px; }
.rwin { flex: 1 1 0; min-width: 0; max-width: 280px; border: 2px solid var(--lime); border-radius: 12px; background: #0e1a24; padding: 4px 10px; display: flex; flex-direction: column; align-items: center; line-height: 1.15; }
.rwin small { font: 700 12px var(--body); color: var(--lime); letter-spacing: 1px; }
.rwin b { font: 400 21px var(--display); overflow-wrap: anywhere; line-height: 1.1; }
.rwin em { font: 700 14px var(--body); font-style: normal; color: #e9fff4; }
.roomboard > span { display: inline-block; margin: 0 7px; }
</style>""")


# ===================== mp2: ChatGPT play-test fixes =====================
R("""      sound('spurt');
    }
    let options""", """      sound('spurt');
    } else if (S.mp) player.keep = (player.keep || T.start) + T.spurt; // mp2: a respawning snake keeps its spurt
    let options""")
R("""    if (player.alive) player.len = max(T.floor, player.len - T.penalty);
    message('Plain molt""", """    if (player.alive) player.len = max(T.floor, player.len - T.penalty);
    else if (S.mp) player.keep = max(T.start, (player.keep || T.start) - T.penalty);
    message('Plain molt""")
R("""  if (!(k === 'KeyR' && e.shiftKey) && !k.startsWith('Shift') && confirmUntil) confirmUntil = 0; // v6: any other key cancels a restart arm
""", "")
R("""  if (k === 'KeyF') {
    (document""", """  if (!(k === 'KeyR' && e.shiftKey) && !k.startsWith('Shift') && confirmUntil) { confirmUntil = 0; $('toast').hidden = true; } // mp2: any other key (M, N, F too) cancels a restart arm
  if (k === 'KeyF') {
    (document""")
R("""    if (performance.now() < confirmUntil && performance.now() > confirmUntil - 2500) {
      $('toast').hidden = true;
      start();
    } else {""", """    if (performance.now() < confirmUntil) {
      // mp2: second press within 3 s restarts; a bounce under 0.25 s is ignored (it no longer re-arms)
      if (performance.now() > confirmUntil - 2750) {
        $('toast').hidden = true;
        start();
      }
    } else {""")
R("""      : 'Best streak: ' + S.best + '. Can you finish #1 again?');""",
  """      : 'Best streak: ' + S.best + (S.place === 1 ? '. Can you finish #1 again?' : '. Can you take #1 next time?'));""")
R("""  $('bonus').textContent = S.bonus ? 'Includes +' + S.bonus + ' for length' + (S.place === 1 ? ' and first place!' : '') : '';""",
  """  $('bonus').textContent = S.bonus // mp2: show how the length bonus was worked out
    ? 'Bonus +' + S.bonus.toLocaleString() + ' = (' + floor(player.len) + ' length × 1.5' + (S.place === 1 ? ' + 295 for #1' : '') + ') × Math ' + mult().toFixed(2).replace(/0$/, '').replace(/\\.0$/, '') + (S.act === 2 ? ' × 2' : '') + ', rounded'
    : '';""")


# ===================== mp4 =====================
R("""  if (x || y) {
    player.want = atan2(y, x);""", """  if (x || y) {
    player.want = atan2(y, x);""")
R("""  if (e.ctrlKey || e.altKey || e.metaKey) return;""", """  if (confirmUntil && !k.startsWith('Shift') && (e.ctrlKey || e.altKey || e.metaKey)) { confirmUntil = 0; $('toast').hidden = true; } // mp4: Ctrl/Alt cancel a restart arm too
  if (e.ctrlKey || e.altKey || e.metaKey) return;""")

# ===================== mp7 =====================
# one length measure: final places use WHOLE lengths (what students see); tied leaders all get #1 and the champion bonus
R("""    S.place = 1 + S.snakes.filter((s) => rank(s, player) < 0).length;
    if (S.mp) for (let o of S.snakes) if (o.hum != null && o !== player) S.pl[o.hum].place = 1 + S.snakes.filter((s) => rank(s, o) < 0).length;""",
"""    const wholePlace = (o) => 1 + S.snakes.filter((s) => floor(s.len) > floor(o.len)).length; // mp7: ties share a place
    S.place = wholePlace(player);
    if (S.mp) for (let o of S.snakes) if (o.hum != null && o !== player) S.pl[o.hum].place = wholePlace(o);""")
# brighter ring arrow: bigger, white outline so it reads over snakes
R("""    path('M48 -9L63 0L48 9L51 0Z', '#FF4FB8', ink, 2);""", """    path('M50 -13L72 0L50 13L55 0Z', '#FF4FB8', '#ffffff', 3); // mp7: bigger, white outline""")

# ===================== mp8 (release candidate) =====================
R("""      <button class="big" id="sn-go"><span class="triangle"></span> START</button>""",
  """      <div class="sn-gorow"><button class="big" id="sn-go"><span class="triangle"></span> START</button><button type="button" id="sn-mp">👥 Play with friends</button></div>""")

# mp8: equal whole-length head-on in a friends match = both bounce apart with brief protection (no ID tie-break, which always favored the host)
R("""    if (dist(s, o) < d) {
      if (rank(s, o) > 0) {""", """    if (dist(s, o) < d) {
      if (S.mp && floor(s.len) === floor(o.len)) {
        let a = atan2(s.y - o.y, s.x - o.x), mx = (s.x + o.x) / 2, my = (s.y + o.y) / 2, h = sqrt(d) / 2 + 3;
        s.x = mx + cos(a) * h; s.y = my + sin(a) * h; o.x = mx - cos(a) * h; o.y = my - sin(a) * h;
        s.a = s.want = a; o.a = o.want = a + pi;
        s.safe = max(s.safe, round(T.bumpSafe * T.hz)); o.safe = max(o.safe, round(T.bumpSafe * T.hz));
        if (abs(mx - S.camX) < 520 && abs(my - S.camY) < 300) sound('bonk');
        return;
      }
      if (rank(s, o) > 0) {""")
R("""  bonk: 0.15,""", """  bumpSafe: 0.6, // mp8: seconds of protection after an equal-length head-on bounce (friends matches)
  bonk: 0.15,""")
# mp8: friends match crown = every human tied (whole length) with the leader earns crown points; solo unchanged
R("""  let L = S.act && leader();
  if (L && isH(L) && ++P(L).crownTicks >= T.hz) {
    P(L).crownTicks = 0;
    add(T.crown * (1 + T.royal * P(L).powers[8]), L);
  }""", """  let L = S.act && leader();
  if (L) for (let o of S.mp ? S.snakes : [L]) if (o.alive && isH(o) && floor(o.len) === floor(L.len) && ++P(o).crownTicks >= T.hz) {
    P(o).crownTicks = 0;
    add(T.crown * (1 + T.royal * P(o).powers[8]), o);
  }""")

# mp8: score code box on the results (filled by scorecode.js), answer log fields, Back links count as the hub link
R("""      ><div id="collection"></div><button id="again" class="big">Play again</button></article""",
  """      ><div id="collection"></div><div class="spz-code" id="sn-codebox" hidden><span class="l">Score code</span><span class="v" id="sn-endcode"></span></div><button id="again" class="big">Play again</button></article""")
R("""  S.chosen = i;
  S.answered++;""", """  S.chosen = S.picked = i; // mp8: scorecode.js reads picked for the Class Stats answer log
  S.answered++;""")
R("""  if (window.SpitzQ && !ch.ok) SpitzQ.missed(q);""", """  if (window.SpitzQ && !ch.ok && (S.mp || !window.SpitzCode)) SpitzQ.missed(q); // mp8: with scorecode.js loaded, it re-queues solo misses from the save (no double)""")
R("""<a href="/arcade/" class="back">← Back to Arcade</a
    ><article
      ><h1 id="place">""", """<a href="/arcade/" class="back spz-hub">← Back to Arcade</a
    ><article
      ><h1 id="place">""")
R('''    <a href="/arcade/" class="back">← Back to Arcade</a>
    <form id="entry"''', '''    <a href="/arcade/" class="back spz-hub">← Back to Arcade</a>
    <form id="entry"''')

# ---------- mp9 (go-live review, ChatGPT 12-17): one save per assignment, never shared with another set or the classic game ----------
# The site page's tabs lock per set (scorecode.js), so two assignments in two tabs each kept a run under ONE key and the second tab
# restored the first one's card. Now the key carries the question set + topics (SpitzQ suffix), with an "_r" so it can never equal a
# classic save key (snake_arena_v1_<set>_...), and a restore checks the save belongs to this assignment.
R("""  key = 'snake_arena_v1',""", """  assign = (window.SpitzQ && SpitzQ.forGame('sn')?.suffix) || '', // mp9: this page's set + topics
  key = 'snake_arena_v1_r' + assign, // mp9: one save per assignment ("_r" = the rebuild; classic keys were snake_arena_v1_<set>_...)""")
R("""  if (!data || data.ver !== 4 || data.over || !data.snakes?.length) return;""", """  if (!data || data.ver !== 4 || data.over || !data.snakes?.length || data.assign !== assign) return; // mp9: only this assignment's run""")
R("""    topics: {},
    ticks: 0,
    duration,""", """    topics: {},
    assign, // mp9
    ticks: 0,
    duration,""")

# ---------- the multiplayer layer itself ----------
mp = open(mpjs, encoding='utf8').read()
cfg = open(fbcfg, encoding='utf8').read().strip()
R("""<script>
'use strict';
const TUNE = {""", """<script>/* Arcade Firebase project (same config as the shared multiplayer kit) */
window.SpitzMP = window.SpitzMP || {};
""" + cfg + """
</script>
<script>
'use strict';
const TUNE = {""")
R("""window.__G = {
  state: () => S,""", mp + """
window.__G = {
  mp: () => MPX,
  state: () => S,""")
R("<title>Spitz Arcade - Snake Arena</title>", "<title>Spitz Arcade - Snake Arena</title>")
open(out, 'w', encoding='utf8').write(s)
print('ok', len(s))
