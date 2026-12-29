import type { Exercise, ExType, Goals, Macros, Profile, Workout, WItem, WSet } from '../types'
import { addDays, ageOn, dayKey, weekStart } from './date'

/* ---------- trening ---------- */
/** Epley; nad 12 ponovitvami ocena ni več smiselna, zato jo omejimo. */
export const e1rm = (w: number, r: number) => (r <= 0 || w <= 0 ? 0 : r === 1 ? w : w * (1 + Math.min(r, 12) / 30))
export const counts = (s: WSet) => s.t !== 'W'
export const setVol = (t: ExType, s: WSet) => (t === 'W' || t === 'B' ? (s.w ?? 0) * (s.r ?? 0) : 0)
export const roundTo = (v: number, step: number) => Math.round(v / step) * step

export function volume(items: WItem[], type: (id: string) => ExType) {
  let v = 0
  for (const i of items) for (const s of i.sets) if (counts(s)) v += setVol(type(i.ex), s)
  return v
}

export type RecKind = 'rm' | 'w' | 'vol' | 'reps' | 'd' | 'km'
export const REC_NAME: Record<RecKind, string> = { rm: 'Ocenjen 1RM', w: 'Največja teža', vol: 'Največji volumen serije', reps: 'Največ ponovitev', d: 'Najdaljši čas', km: 'Najdaljša razdalja' }
export interface Rec { v: number; day: string; w?: number; r?: number }
export type Recs = Partial<Record<RecKind, Rec>>

export function setScores(t: ExType, s: WSet): Partial<Record<RecKind, number>> {
  const w = s.w ?? 0, r = s.r ?? 0
  switch (t) {
    case 'W': return { rm: e1rm(w, r), w: r ? w : 0, vol: w * r }
    case 'B': return w > 0 ? { w: r ? w : 0, reps: r } : { reps: r }
    case 'A': case 'R': return { reps: r }
    case 'D': return { d: s.d ?? 0 }
    case 'C': return { km: s.km ?? 0, d: s.d ?? 0 }
  }
}
export function records(ws: Workout[], ex: string, t: ExType, before = Infinity): Recs {
  const out: Recs = {}
  for (const w of [...ws].sort((a, b) => a.start - b.start)) {
    if (w.start >= before) break
    for (const i of w.items) if (i.ex === ex) for (const s of i.sets) if (counts(s)) {
      const sc = setScores(t, s)
      for (const k in sc) { const v = sc[k as RecKind]!; if (v > (out[k as RecKind]?.v ?? 0)) out[k as RecKind] = { v, day: w.day, w: s.w, r: s.r } }
    }
  }
  return out
}
/** Novi rekordi v treningu; prvi nastop vaje ne šteje kot rekord. */
export function newRecords(w: Workout, ws: Workout[], type: (id: string) => ExType) {
  const out: { ex: string; kind: RecKind; v: number; old: number }[] = []
  for (const ex of new Set(w.items.map(i => i.ex))) {
    const t = type(ex), old = records(ws.filter(x => x.id !== w.id), ex, t, w.start), now = records([w], ex, t)
    for (const k in now) { const kk = k as RecKind, o = old[kk]?.v; if (o && now[kk]!.v > o + 1e-6) out.push({ ex, kind: kk, v: now[kk]!.v, old: o }) }
  }
  return out
}
/** Zadnja izvedba vaje. */
export function lastItem(ws: Workout[], ex: string, before = Infinity): { item: WItem; w: Workout } | undefined {
  let best: { item: WItem; w: Workout } | undefined
  for (const w of ws) if (w.start < before && (!best || w.start > best.w.start)) { const item = w.items.find(i => i.ex === ex && i.sets.length); if (item) best = { item, w } }
  return best
}
/** Superset z eno samo vajo ni več superset. */
export const tidySS = (items: WItem[]) => items.map(i => (i.ss !== undefined && items.filter(x => x.ss === i.ss).length < 2 ? { ...i, ss: undefined } : i))
/** Oznake serij: ogrevalne se ne štejejo v zaporedno številko. */
export const setNos = (sets: WSet[]) => { let n = 0; return sets.map(s => { if (s.t !== 'W') n++; return s.t === 'N' ? String(n) : s.t === 'W' ? 'O' : s.t === 'D' ? 'D' : 'X' }) }
/** Prejšnja serija istega zaporedja: ogrevalne se primerjajo z ogrevalnimi. */
export function prevSet(prev: WItem | undefined, sets: WSet[], idx: number) {
  if (!prev) return undefined
  const warm = sets[idx].t === 'W'
  const n = sets.slice(0, idx).filter(s => (s.t === 'W') === warm).length
  return prev.sets.filter(s => (s.t === 'W') === warm)[n]
}

export function platesFor(total: number, bar: number, avail: number[]) {
  let side = (total - bar) / 2
  const out: number[] = []
  if (side < 0) return { plates: out, rest: total - bar }
  for (const p of [...avail].sort((a, b) => b - a)) while (side >= p - 1e-9) { out.push(p); side -= p }
  return { plates: out, rest: Math.round(side * 200) / 100 }
}
export function warmups(work: number, bar: number, barbell: boolean): { w: number; r: number }[] {
  const out: { w: number; r: number }[] = []
  if (barbell && work > bar) out.push({ w: bar, r: 10 })
  for (const [p, r] of [[0.5, 6], [0.7, 4], [0.85, 2]] as const) {
    const w = roundTo(work * p, 2.5)
    if (w > (out.at(-1)?.w ?? 0) && w < work && (!barbell || w > bar)) out.push({ w, r })
  }
  return out
}

/** Delovne serije po mišicah: glavna 1, pomožna 0,5. */
export function muscleSets(ws: Workout[], ex: (id: string) => Exercise | undefined) {
  const out: Record<string, number> = {}
  for (const w of ws) for (const i of w.items) {
    const x = ex(i.ex), n = i.sets.filter(counts).length
    if (!x || !n) continue
    out[x.m] = (out[x.m] ?? 0) + n
    for (const s of x.s) out[s] = (out[s] ?? 0) + n / 2
  }
  return out
}

/** Zaporedni tedni z vsaj enim treningom; tekoči teden niza še ne prekine. */
export function weekStreak(ws: Workout[], today = dayKey()) {
  const has = new Set(ws.map(w => weekStart(w.day))), w0 = weekStart(today)
  let n = 0
  for (let k = has.has(w0) ? w0 : addDays(w0, -7); has.has(k); k = addDays(k, -7)) n++
  return n
}
/** Najpogostejše vaje z utežjo: [vaja, kolikokrat]. */
export function topLifts(ws: Workout[], type: (id: string) => ExType | undefined, n: number) {
  const f = new Map<string, number>()
  for (const w of ws) for (const i of w.items) f.set(i.ex, (f.get(i.ex) ?? 0) + 1)
  return [...f].filter(([id]) => type(id) === 'W').sort((a, b) => b[1] - a[1]).slice(0, n)
}

/* ---------- prehrana ---------- */
export const ZERO: Macros = [0, 0, 0, 0, 0, 0, 0, 0]
export const addM = (a: Macros, b: Macros) => ZERO.map((_, i) => (a[i] ?? 0) + (b[i] ?? 0))
export const scaleM = (m: Macros, f: number) => ZERO.map((_, i) => (m[i] ?? 0) * f)
export const sumM = (l: { m: Macros }[]) => l.reduce((s, x) => addM(s, x.m), ZERO)

export const ACTIVITY = [
  { v: 1.3, n: 'Večinoma sedim', d: 'pisarna, malo hoje' },
  { v: 1.45, n: 'Nekaj gibanja', d: '1–3 treningi na teden' },
  { v: 1.6, n: 'Aktivno', d: '3–5 treningov ali veliko hoje' },
  { v: 1.8, n: 'Zelo aktivno', d: 'fizično delo ali trening skoraj vsak dan' },
]
export const ageOf = (p: Partial<Profile>) => (p.born ? ageOn(p.born) : p.age)
/** Ali je podatkov dovolj za izračun (od 14. leta). */
export const complete = (p: Partial<Profile>): p is Profile => { const a = ageOf(p) ?? 0, h = p.height ?? 0, w = p.weight ?? 0; return !!p.sex && !!p.activity && p.rate !== undefined && a >= 14 && a < 100 && h >= 120 && h < 230 && w >= 35 && w < 300 }
export const bmr = (p: Profile) => 10 * p.weight + 6.25 * p.height - 5 * (ageOf(p) ?? 0) + (p.sex === 'm' ? 5 : -161)
/** Mifflin–St Jeor × aktivnost, 7700 kcal na kg. Spodnja meja prepreči prenizek cilj. */
export function calcGoals(p: Profile): Goals & { tdee: number; floored: boolean } {
  const tdee = bmr(p) * p.activity
  const want = tdee + (p.rate * 7700) / 7
  const floor = Math.max(p.sex === 'm' ? 1500 : 1200, bmr(p) * 0.95)
  const kcal = roundTo(Math.max(want, floor), 10)
  /* pri višjem ITM računamo beljakovine na težo pri ITM 27 */
  const ref = Math.min(p.weight, 27 * (p.height / 100) ** 2)
  const prot = Math.round(ref * (p.rate < 0 ? 2 : 1.8))
  const fat = Math.round(Math.max((kcal * 0.27) / 9, ref * 0.7))
  return { kcal, p: prot, f: fat, c: Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4)), water: roundTo(p.weight * 33, 250), tdee: roundTo(tdee, 10), floored: want < floor }
}
/** Nov izračun predlagamo, ko se glajena teža od zadnjega izračuna premakne za vsaj 2 kg in se cilj res spremeni. */
export function goalDrift(p: Partial<Profile> | null, kcal: number, pts: { x: number; y: number }[]) {
  if (!p || !complete(p) || !pts.length) return null
  const diff = trend(pts).at(-1)!.y - p.weight
  if (Math.abs(diff) < 2) return null
  const next = calcGoals({ ...p, weight: pts.at(-1)!.y }).kcal
  return Math.abs(next - kcal) < 50 ? null : { diff, next }
}
/** Eksponentno glajena teža, upošteva manjkajoče dni. */
export function trend(pts: { x: number; y: number }[], tau = 7) {
  let v = 0
  return pts.map((p, i) => { v = i ? v + (p.y - v) * (1 - Math.exp(-(p.x - pts[i - 1].x) / tau)) : p.y; return { x: p.x, y: v } })
}
