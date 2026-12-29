/**
 * Risana figura s sklepi. Vsaka vaja je zaporedje drž; vmesne slike izračuna kinematika,
 * zato so gibi zvezni, udi ohranijo dolžino, mišice pa se obarvajo tam, kjer dejansko so.
 * Koordinate: x desno, y navzdol, tla pri y = 178. Figura v pogledu s strani gleda v desno.
 */
export type V = [number, number]
/** Roka: [x, y] cilj dlani · {a, e} kot nadlakti (0 visi, 90 naprej, 180 gor) in upogib komolca · {r, e} kot glede na trup */
export type Arm = V | { a: number; e: number } | { r: number; e: number }
/** Noga: [x, y] cilj gležnja · {a, k} kot stegna in upogib kolena */
export type Leg = V | { a: number; k: number }
export interface Side { h?: V; s?: V; t: number; n?: number; a: Arm; a2?: Arm; l: Leg; l2?: Leg; f?: number; f2?: number; w?: number; o?: V }
export interface Front { c: V; tl?: number; sh?: number; el: V; ha: V; el2?: V; ha2?: V; kn: V; an: V; kn2?: V; an2?: V; hd?: V; o?: V }
export type Prop =
  | ['bench', number, number, number] | ['pad', number, number, number, number, number?] | ['box', number, number, number, number] | ['line', number, number, number, number, number?] | ['dot', number, number, number] | ['ring', number, number, number]
  | ['bb', string?, number?] | ['db', number?] | ['kb'] | ['cable', number, number, string?] | ['lev', number, number, string?] | ['roll', string, number] | ['fbb', number?] | ['fdb'] | ['fcable', number, number, number?] | ['rope'] | ['wheel'] | ['plate'] | ['crank', number, number]
export interface Move { v?: 'f' | 'b'; p: (Side | Front)[]; q?: Prop[]; cyc?: 1; ms?: number; hold?: 1; rot?: number; one?: 1; thumb?: number }

export const LEN = { torso: 48, ua: 27, fa: 25, th: 40, sh: 38 }
const rad = Math.PI / 180, add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]], mul = (a: V, k: number): V => [a[0] * k, a[1] * k], len = (a: V) => Math.hypot(a[0], a[1])
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l] }
/** 0 = navzdol, 90 = v desno, 180 = navzgor */
const dir = (deg: number): V => [Math.sin(deg * rad), Math.cos(deg * rad)]
const ang = (a: V) => Math.atan2(a[0], a[1]) / rad
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixV = (a: V, b: V, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
/** Dvosegmentna obratna kinematika; `bend` izbere stran sklepa. */
function ik(a: V, b: V, l1: number, l2: number, bend: 1 | -1): [V, V] {
  let d = sub(b, a), L = len(d); const max = (l1 + l2) * 0.998, min = Math.abs(l1 - l2) + 1
  if (L > max) { d = mul(unit(d), max); L = max } else if (L < min) { d = mul(unit(d), min); L = min }
  const u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  return [add(a, add(mul(u, x), mul([u[1], -u[0]], y * bend))), add(a, d)]
}
type Limb = [V, V, V]
const solveArm = (s: V, a: Arm, t: number): Limb => {
  if (Array.isArray(a)) { const [e, h] = ik(s, a, LEN.ua, LEN.fa, -1); return [s, e, h] }
  const th = 'r' in a ? a.r - t : a.a, e = add(s, mul(dir(th), LEN.ua)); return [s, e, add(e, mul(dir(th + a.e), LEN.fa))]
}
const solveLeg = (h: V, l: Leg): Limb => {
  if (Array.isArray(l)) { const [k, a] = ik(h, l, LEN.th, LEN.sh, 1); return [h, k, a] }
  const k = add(h, mul(dir(l.a), LEN.th)); return [h, k, add(k, mul(dir(l.a - l.k), LEN.sh))]
}
/** Če sta drži zapisani različno, obe prevedemo v kote. */
const armAng = (s: V, a: Arm, t: number) => { const [p, e, h] = solveArm(s, a, t), u = ang(sub(e, p)); let f = ang(sub(h, e)) - u; while (f < -180) f += 360; while (f > 180) f -= 360; return { a: u, e: f } }
const mixArm = (a: Arm, b: Arm, t: number, sa: V, sb: V, ta: number, tb: number): Arm => {
  if (Array.isArray(a) && Array.isArray(b)) return mixV(a, b, t)
  if ('r' in a && 'r' in b) return { r: mix(a.r, b.r, t), e: mix(a.e, b.e, t) }
  const x = 'a' in a ? a : armAng(sa, a, ta), y = 'a' in b ? { ...b } : armAng(sb, b, tb); while (y.a - x.a > 180) y.a -= 360; while (y.a - x.a < -180) y.a += 360
  return { a: mix(x.a, y.a, t), e: mix(x.e, y.e, t) }
}
const legAng = (h: V, l: Leg) => { if (!Array.isArray(l)) return l; const [p, k, a] = solveLeg(h, l), u = ang(sub(k, p)); let f = u - ang(sub(a, k)); while (f < -90) f += 360; while (f > 270) f -= 360; return { a: u, k: f } }
const mixLeg = (a: Leg, b: Leg, t: number, ha: V, hb: V): Leg => { if (Array.isArray(a) && Array.isArray(b)) return mixV(a, b, t); const x = legAng(ha, a), y = { ...legAng(hb, b) }; while (y.a - x.a > 180) y.a -= 360; while (y.a - x.a < -180) y.a += 360; return { a: mix(x.a, y.a, t), k: mix(x.k, y.k, t) } }
const up = (t: number): V => [Math.sin(t * rad), -Math.cos(t * rad)]
const hipOf = (p: Side): V => p.h ?? sub(p.s!, mul(up(p.t), LEN.torso)), shOf = (p: Side): V => p.s ?? add(p.h!, mul(up(p.t), LEN.torso))

/* ---------- risanje ---------- */
const n1 = (v: number) => Math.round(v * 10) / 10
const P = (v: V) => `${n1(v[0])} ${n1(v[1])}`
/** Ud: gladka oblika med dvema krogoma različnih polmerov. */
function limb(a: V, b: V, ra: number, rb: number, c: string) {
  const d = sub(b, a), L = len(d)
  if (L < Math.abs(ra - rb) + 0.5) return `<circle class="${c}" cx="${n1(a[0])}" cy="${n1(a[1])}" r="${Math.max(ra, rb)}"/>`
  const u = unit(d), s = (ra - rb) / L, k = Math.sqrt(1 - s * s), p: V = [-u[1], u[0]]
  const n: V = add(mul(u, s), mul(p, k)), m: V = add(mul(u, s), mul(p, -k))
  return `<path class="${c}" d="M${P(add(a, mul(n, ra)))}L${P(add(b, mul(n, rb)))}A${rb} ${rb} 0 0 0 ${P(add(b, mul(m, rb)))}L${P(add(a, mul(m, ra)))}A${ra} ${ra} 0 ${s > 0 ? 1 : 0} 0 ${P(add(a, mul(n, ra)))}Z"/>`
}
/** Mišica kot vreteno ob kosti: od deleža `i` do `j`, odmik `o` proti sprednji strani, debelina `w`. */
function belly(a: V, b: V, front: V, i: number, j: number, o: number, w: number, c: string) {
  const p = add(mixV(a, b, i), mul(front, o)), q = add(mixV(a, b, j), mul(front, o)), d = sub(q, p)
  return `<ellipse class="${c}" cx="${n1((p[0] + q[0]) / 2)}" cy="${n1((p[1] + q[1]) / 2)}" rx="${n1(len(d) / 2)}" ry="${w}" transform="rotate(${n1(Math.atan2(d[1], d[0]) / rad)} ${P(mixV(p, q, 0.5))})"/>`
}
const line = (a: V, b: V, w: number, c: string) => `<path class="${c}" d="M${P(a)}L${P(b)}" style="stroke-width:${w}"/>`
const circ = (a: V, r: number, c: string) => `<circle class="${c}" cx="${n1(a[0])}" cy="${n1(a[1])}" r="${r}"/>`
const rect = (x: number, y: number, w: number, h: number, c: string, rot = 0, r = 3) => `<rect class="${c}" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}"${rot ? ` transform="rotate(${n1(rot)} ${n1(x + w / 2)} ${n1(y + h / 2)})"` : ''}/>`
const plateSide = (p: V, r = 19) => circ(p, r, 'pl') + circ(p, r * 0.62, 'pl2') + circ(p, 3, 'st')
const dumb = (p: V, a: number, s = 1) => { const u = dir(a), e = mul(u, 8 * s); return line(sub(p, e), add(p, e), 3, 'sl') + [-1, 1].map(k => { const c = add(p, mul(u, 8 * k * s)), h = mul([-u[1], u[0]] as V, 5.5 * s); return line(sub(c, h), add(c, h), 5 * s, 'wl') }).join('') }

const M = (m: string, s: string[]) => (k: string) => (k === m ? 'm1' : s.includes(k) ? 'm2' : '')
type Hot = (k: string) => string

function staticProps(q: Prop[] = []) {
  let o = ''
  for (const x of q) switch (x[0]) {
    case 'bench': o += rect(x[1], x[3], x[2] - x[1], 8, 'pd') + rect(x[1] + 12, x[3] + 8, 5, 170 - x[3], 'fr', 0, 1) + rect(x[2] - 17, x[3] + 8, 5, 170 - x[3], 'fr', 0, 1); break
    case 'pad': o += rect(x[1] - x[3] / 2, x[2] - x[4] / 2, x[3], x[4], 'pd', x[5] ?? 0, 4); break
    case 'box': o += rect(x[1], x[2], x[3], x[4], 'fr', 0, 2); break
    case 'line': o += line([x[1], x[2]], [x[3], x[4]], x[5] ?? 4, 'sl'); break
    case 'ring': o += circ([x[1], x[2]], x[3], 'rg'); break
    case 'dot': o += circ([x[1], x[2]], x[3], 'st'); break
  }
  return o
}
function drawSide(mv: Move, p: Side, hot: Hot) {
  const h = hipOf(p), s = shOf(p), u = up(p.t), fr: V = [-u[1], u[0]], off: V = p.o ?? [3, -1], h2 = add(h, off), s2 = add(s, off)
  const shift = (a: Arm | Leg) => (Array.isArray(a) ? add(a, off) : a)
  const A = solveArm(s, p.a, p.t), B = solveArm(s2, p.a2 ?? (shift(p.a) as Arm), p.t), L = solveLeg(h, p.l), K = solveLeg(h2, p.l2 ?? (shift(p.l) as Leg))
  const foot = (l: Limb, f: number | undefined, c: string) => { const sd = unit(sub(l[2], l[1])), fw: V = f === undefined ? [sd[1], -sd[0]] : [Math.cos(f * rad), Math.sin(f * rad)], dn: V = [-fw[1], fw[0]], a = l[2]; const heel = add(a, add(mul(fw, -3), mul(dn, 1.6))), toe = add(a, add(mul(fw, 12), mul(dn, 2.4))); return limb(heel, toe, 3.6, 2.6, c) }
  const hand = (l: Limb) => { const d = dir(ang(sub(l[2], l[1])) + (p.w ?? 0)); return add(l[2], mul(d, 5)) }
  const leg = (l: Limb, f: number | undefined, c: string, near: boolean) => {
    let o = foot(l, f, c) + limb(l[1], l[2], 6.4, 4, c) + limb(l[0], l[1], 9.4, 6.6, c)
    const tf = unit(sub(l[1], l[0])), F: V = [tf[1], -tf[0]], sf = unit(sub(l[2], l[1])), S: V = [sf[1], -sf[0]]
    if (near) { if (hot('noge')) o += belly(l[0], l[1], F, 0.18, 0.92, 3.4, 4.2, hot('noge')); if (hot('zadnja')) o += belly(l[0], l[1], F, 0.2, 0.9, -3.4, 4, hot('zadnja')); if (hot('meca')) o += belly(l[1], l[2], S, 0.05, 0.6, -2.6, 3.7, hot('meca')) }
    return o
  }
  const arm = (l: Limb, c: string, near: boolean) => {
    const H = hand(l); let o = limb(l[2], H, 3.2, 3, c) + limb(l[1], l[2], 4.7, 3.2, c) + limb(l[0], l[1], 6.6, 4.8, c)
    const af = unit(sub(l[1], l[0])), F: V = [af[1], -af[0]]
    if (near) { if (hot('biceps')) o += belly(l[0], l[1], F, 0.25, 0.95, 2.3, 3, hot('biceps')); if (hot('triceps')) o += belly(l[0], l[1], F, 0.2, 0.92, -2.4, 3.1, hot('triceps')); if (hot('podlakti')) o += belly(l[1], l[2], F, 0.05, 0.7, 0, 3.4, hot('podlakti')); if (hot('ramena')) o += circ(l[0], 7.2, hot('ramena')) }
    return o
  }
  const neck = add(s, mul(up(p.t + (p.n ?? 0) * 0.5), 9)), head = add(s, mul(up(p.t + (p.n ?? 0)), 20))
  const HA = hand(A), HB = hand(B), at = (k?: string): V => (k === 'back' ? add(s, add(mul(fr, -9), mul(u, 2))) : k === 'front' ? add(s, add(mul(fr, 11), mul(u, 1))) : k === 'hip' ? add(h, mul(fr, 14)) : k === 'ankle' ? L[2] : k === 'shin' ? add(L[2], mul(unit([sub(L[2], L[1])[1], -sub(L[2], L[1])[0]]), 8)) : k === 'calf' ? add(L[2], mul(unit([sub(L[2], L[1])[1], -sub(L[2], L[1])[0]]), -8)) : k === 'chest' ? add(mixV(h, s, 0.7), mul(fr, 13)) : k === 'sole' ? add(L[2], mul(unit(sub(L[2], L[1])), 7)) : HA)
  let behind = '', front = ''
  for (const x of mv.q ?? []) switch (x[0]) {
    case 'cable': behind += line([x[1], x[2]], at(x[3]), 1.6, 'cb') + circ([x[1], x[2]], 5, 'st'); break
    case 'lev': behind += line([x[1], x[2]], at(x[3]), 5, 'sl') + circ([x[1], x[2]], 4.5, 'st'); break
    case 'bb': front += plateSide(at(x[1]), x[2] ?? 19); break
    case 'db': { const g = (l: Limb, H: V) => dumb(H, x[1] !== undefined ? x[1] : ang(sub(l[2], l[1])) + 90); behind += mv.one ? '' : g(B, HB); front += g(A, HA); break }
    case 'kb': front += circ(add(HA, mul(unit(sub(A[2], A[1])), 9)), 8.5, 'wt') + circ(add(HA, mul(unit(sub(A[2], A[1])), 1)), 3.5, 'rg'); break
    case 'roll': front += circ(at(x[1]), x[2], 'pd'); break
    case 'wheel': front += circ(HA, 11, 'pl') + circ(HA, 3, 'st'); break
    case 'plate': { const d = unit(sub(L[2], L[1])), c = at('sole'), q: V = [-d[1], d[0]]; front += line(add(c, mul(q, -20)), add(c, mul(q, 20)), 6, 'sl'); break }
    case 'crank': { const c: V = [x[1], x[2]], ft = add(L[2], [3, 6]), f2 = add(K[2], [3, 6]); behind += circ(c, 9, 'rg') + line(c, f2, 3, 'sl'); front += line(c, ft, 3, 'sl') + line(add(ft, [-6, 0]), add(ft, [6, 0]), 3, 'wl'); break }
  }
  const mid = mixV(h, s, 0.5)
  let torso = limb(neck, s, 4.4, 5.5, 'bn') + limb(h, mid, 9.8, 9, 'bn') + limb(s, mid, 10.8, 9, 'bn')
  if (hot('hrbet')) torso += belly(h, s, fr, 0.12, 1.02, -5.2, 4.6, hot('hrbet'))
  if (hot('trebuh')) torso += belly(h, s, fr, 0.06, 0.62, 5, 3.7, hot('trebuh'))
  if (hot('prsi')) torso += belly(h, s, fr, 0.6, 1.02, 5.6, 4.9, hot('prsi'))
  const glute = hot('zadnjica') ? circ(add(h, add(mul(fr, -5), mul(u, -1))), 7, hot('zadnjica')) : ''
  return staticProps(mv.q) + behind + arm(B, 'bf', false) + leg(K, p.f2 ?? p.f, 'bf', false) + leg(L, p.f, 'bn', true) + torso + glute + circ(head, 9.6, 'bn') + arm(A, 'bn', true) + front
}
function drawFront(mv: Move, p: Front, hot: Hot, back: boolean, ph = 0) {
  const c = p.c, tl = p.tl ?? LEN.torso, S = p.sh ?? 0, side = (k: 1 | -1) => {
    const el = k === 1 ? p.el : p.el2 ?? p.el, ha = k === 1 ? p.ha : p.ha2 ?? p.ha, kn = k === 1 ? p.kn : p.kn2 ?? p.kn, an = k === 1 ? p.an : p.an2 ?? p.an
    const s: V = [c[0] + 17 * k, c[1] - tl + 3 + S], h: V = [c[0] + 8 * k, c[1]], e = add(s, [el[0] * k, el[1]]), H = add(e, [ha[0] * k, ha[1]]), K = add(h, [kn[0] * k, kn[1]]), A = add(K, [an[0] * k, an[1]]); return { s, h, e, H, K, A, k }
  }
  const R = side(1), L = side(-1), both = [L, R], top: V = [c[0], c[1] - tl + S], head: V = add(top, p.hd ?? [0, -17])
  const sy0 = c[1] - tl + S
  let o = '', legs = '', arms = '', body = '', fronts = ''
  for (const x of mv.q ?? []) switch (x[0]) {
    case 'fbb': { const y = (L.H[1] + R.H[1]) / 2, X = (L.H[0] + R.H[0]) / 2; const w = 62, r = x[1] ?? 17; const g = line([X - w - 14, y], [X + w + 14, y], 3.4, 'sl') + [-1, 1].map(k => rect(X + k * w - 3.5, y - r, 7, r * 2, 'wt', 0, 2.5) + rect(X + k * (w + 8) - 2.5, y - r * 0.7, 5, r * 1.4, 'wt', 0, 2)).join(''); fronts += g; break }
    case 'fdb': fronts += (mv.one ? [R] : both).map(q => dumb(q.H, 90, 0.95)).join(''); break
    case 'fcable': (x[3] ? [R] : both).forEach(q => { const t: V = [130 + (x[1] - 130) * q.k, x[2]]; o += line(t, q.H, 1.6, 'cb') + circ(t, 5, 'st') }); break
    case 'rope': { const cy = 87 + Math.cos(ph * 2 * Math.PI) * 108; o += `<path class="cb" style="stroke-width:2" d="M${P(L.H)}C${n1(L.H[0] - 26)} ${n1(cy)} ${n1(R.H[0] + 26)} ${n1(cy)} ${P(R.H)}"/>`; break }
  }
  for (const q of both) {
    legs += limb(q.A, add(q.A, [3.4 * q.k, 6]), 3.8, 3.4, 'bn') + limb(q.K, q.A, 6.3, 4, 'bn') + limb(q.h, q.K, 9, 6.6, 'bn')
    const t = back ? 'zadnja' : 'noge', out: V = [q.k, 0]
    if (hot(t)) legs += belly(q.h, q.K, out, 0.15, 0.9, 0.6, 4.9, hot(t))
    if (hot('meca')) legs += belly(q.K, q.A, out, 0.04, 0.55, 0, 4.4, hot('meca'))
    if (!back && hot('primik')) legs += belly(q.h, q.K, out, 0.1, 0.75, -4, 3.4, hot('primik'))
    arms += limb(q.e, q.H, 4.7, 3.3, 'bn') + limb(q.s, q.e, 6.6, 4.8, 'bn') + circ(q.H, 3.9, 'bn')
    const b = back ? 'triceps' : 'biceps'
    if (hot(b)) arms += belly(q.s, q.e, out, 0.25, 0.92, 0, 3.7, hot(b))
    if (hot('podlakti')) arms += belly(q.e, q.H, out, 0.05, 0.7, 0, 3.4, hot('podlakti'))
    if (hot('ramena')) arms += circ(add(q.s, [q.k, -0.5]), 7, hot('ramena'))
    if (hot('prsi') && !back) body += `<ellipse class="${hot('prsi')}" cx="${n1(c[0] + 8 * q.k)}" cy="${n1(c[1] - tl * 0.76 + S)}" rx="8.4" ry="${n1(6.4 * Math.min(1, tl / 40))}"/>`
    if (hot('hrbet') && back) body += `<path class="${hot('hrbet')}" d="M${P([c[0] + 1.5 * q.k, c[1] - tl * 0.9 + S])}L${P([c[0] + 17 * q.k, c[1] - tl * 0.74 + S])}Q${P([c[0] + 14 * q.k, c[1] - tl * 0.4])} ${P([c[0] + 2 * q.k, c[1] - tl * 0.18])}Z"/>`
    if (hot('hrbet') && !back) body += `<path class="${hot('hrbet')}" d="M${P([c[0] + 4.5 * q.k, sy0 - 7])}L${P([c[0] + 16 * q.k, sy0 + 0.5])}L${P([c[0] + 4 * q.k, sy0 + 1])}Z"/>`
    if (hot('zadnjica') && back) legs += circ(add(q.h, [0.5 * q.k, 3]), 7.4, hot('zadnjica'))
    if (hot('zadnjica') && !back) legs += circ(add(q.h, [4.5 * q.k, 0]), 4.6, hot('zadnjica'))
  }
  const sy = c[1] - tl + S, trunk = `<path class="bn" d="M${P([c[0] - 18, sy])}Q${P([c[0], sy - 5])} ${P([c[0] + 18, sy])}Q${P([c[0] + 22, sy + tl * 0.28])} ${P([c[0] + 13, c[1] - tl * 0.25])}L${P([c[0] + 15.5, c[1] + 4])}Q${P([c[0], c[1] + 11])} ${P([c[0] - 15.5, c[1] + 4])}L${P([c[0] - 13, c[1] - tl * 0.25])}Q${P([c[0] - 22, sy + tl * 0.28])} ${P([c[0] - 18, sy])}Z"/>`
  const abs = !back && hot('trebuh') ? rect(c[0] - 6.5, c[1] - tl * 0.58, 13, tl * 0.54, hot('trebuh'), 0, 6) : ''
  const g = legs + limb(top, add(top, mul(sub(head, top), 0.5)), 5.4, 4.6, 'bn') + trunk + abs + body + circ(head, 9.8, 'bn') + arms
  return staticProps(mv.q) + o + (mv.rot ? `<g transform="rotate(${mv.rot} ${P(c)})">${g + fronts}</g>` : g + fronts)
}

const ease = (t: number) => t * t * (3 - 2 * t)
const isFront = (p: Side | Front): p is Front => 'c' in p
function lerpF(a: V, b: V, t: number): V { // polarno, da roke potujejo v loku in ne skozi telo
  const la = len(a), lb = len(b); if (la < 6 || lb < 6) return mixV(a, b, t)
  const x = ang(a); let y = ang(b); while (y - x > 180) y -= 360; while (y - x < -180) y += 360
  return mul(dir(mix(x, y, t)), mix(la, lb, t))
}
function between(a: Side | Front, b: Side | Front, t: number): Side | Front {
  if (isFront(a) && isFront(b)) {
    const o = (x: V | undefined, y: V | undefined, dx: V, dy: V) => (x || y ? lerpF(x ?? dx, y ?? dy, t) : undefined)
    return { c: mixV(a.c, b.c, t), tl: mix(a.tl ?? 48, b.tl ?? 48, t), sh: mix(a.sh ?? 0, b.sh ?? 0, t), el: lerpF(a.el, b.el, t), ha: lerpF(a.ha, b.ha, t), el2: o(a.el2, b.el2, a.el, b.el), ha2: o(a.ha2, b.ha2, a.ha, b.ha), kn: lerpF(a.kn, b.kn, t), an: lerpF(a.an, b.an, t), kn2: o(a.kn2, b.kn2, a.kn, b.kn), an2: o(a.an2, b.an2, a.an, b.an), hd: a.hd || b.hd ? mixV(a.hd ?? [0, -17], b.hd ?? [0, -17], t) : undefined }
  }
  const x = a as Side, y = b as Side, sa = shOf(x), sb = shOf(y), ha = hipOf(x), hb = hipOf(y), m = (i?: number, j?: number) => (i === undefined && j === undefined ? undefined : mix(i ?? 0, j ?? 0, t))
  const pos = x.s && y.s ? { s: mixV(x.s, y.s, t) } : { h: mixV(ha, hb, t) }
  return { ...pos, t: mix(x.t, y.t, t), n: m(x.n, y.n), w: m(x.w, y.w), f: m(x.f, y.f), f2: m(x.f2, y.f2), o: x.o, a: mixArm(x.a, y.a, t, sa, sb, x.t, y.t), l: mixLeg(x.l, y.l, t, ha, hb), a2: x.a2 || y.a2 ? mixArm(x.a2 ?? x.a, y.a2 ?? y.a, t, sa, sb, x.t, y.t) : undefined, l2: x.l2 || y.l2 ? mixLeg(x.l2 ?? x.l, y.l2 ?? y.l, t, ha, hb) : undefined }
}
/** Risba ob fazi 0…1. Pri navadnih vajah gre gib tja (hitreje) in nazaj (počasneje) s kratkim postankom. */
export function drawMove(mv: Move, phase: number, m: string, s: string[]): string {
  const p = mv.p, n = p.length, hot = M(m, s); let pose = p[0]
  if (n > 1) {
    let x: number
    if (mv.cyc) { x = phase * n; const i = Math.floor(x) % n; pose = between(p[i], p[(i + 1) % n], x - Math.floor(x)) }
    else { const k = phase < 0.08 ? 0 : phase < 0.42 ? ease((phase - 0.08) / 0.34) : phase < 0.54 ? 1 : 1 - ease((phase - 0.54) / 0.46); x = k * (n - 1); const i = Math.min(n - 2, Math.floor(x)); pose = between(p[i], p[i + 1], x - i) }
  }
  return `<path class="gr" d="M8 178.5H252"/>` + (isFront(pose) ? drawFront(mv, pose, hot, mv.v === 'b', phase) : drawSide(mv, pose, hot))
}
/** Zemljevid mišic spredaj in zadaj za vaje brez animacije. */
export function drawBody(m: string, s: string[], only?: 'f' | 'b'): string {
  const f: Front = { c: [130, 92], el: [7, 26], ha: [3, 24], kn: [3, 39], an: [1, 37] }, hot = M(m, s), mv = { p: [] } as Move
  if (only) return drawFront(mv, f, hot, only === 'b')
  return `<g transform="translate(-52 6)">${drawFront(mv, f, hot, false)}</g><g transform="translate(52 6)">${drawFront(mv, f, hot, true)}</g>`
}
/** Kvadraten izrez okrog figure in uteži za majhne sličice. */
export function cropFor(svg: string): string {
  const xs: number[] = [], ys: number[] = []
  for (const m of svg.matchAll(/class="(?:bn|bf)" d="M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)) { xs.push(+m[1], +m[3]); ys.push(+m[2], +m[4]) }
  for (const m of svg.matchAll(/class="(?:bn|pl|wt)" cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="([\d.]+)"/g)) { xs.push(+m[1] - +m[3], +m[1] + +m[3]); ys.push(+m[2] - +m[3], +m[2] + +m[3]) }
  if (!xs.length) return '18 -28 212 212'
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z = Math.max(x1 - x0, y1 - y0) + 14
  return [(x0 + x1 - z) / 2, (y0 + y1 - z) / 2, z, z].map(n1).join(' ')
}
