import type { Exercise, ExType, WItem, Workout, WSet } from '../types'
import { dayKey } from './date'
import { norm } from './fmt'

export function parseCSV(text: string): string[][] {
  text = text.replace(/^\uFEFF/, '')
  const first = text.slice(0, text.indexOf('\n') + 1 || undefined)
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row) }
  return rows.filter(r => r.some(x => x.trim()))
}
function parseDur(s: string) {
  if (/^\d+$/.test(s.trim())) return +s * 1000
  const g = (re: RegExp) => +(s.match(re)?.[1] ?? 0)
  return (g(/(\d+)\s*h/) * 3600 + g(/(\d+)\s*m/) * 60 + g(/(\d+)\s*s/)) * 1000
}
const LB = 0.45359237
/** Strongova imena, ki se od naših razlikujejo samo v zapisu. */
const ALIAS: Record<string, string> = {
  'Triceps Pushdown (Cable - Straight Bar)': 'Triceps Pushdown (Bar)', 'Triceps Pushdown (Cable)': 'Triceps Pushdown (Rope)', 'Triceps Extension (Cable)': 'Overhead Triceps Extension (Cable)', 'Triceps Extension (Dumbbell)': 'Overhead Triceps Extension (Dumbbell)',
  'Skullcrusher (Barbell)': 'Skullcrusher (EZ Bar)', 'Pec Deck (Machine)': 'Chest Fly (Machine)', 'Chest Fly': 'Chest Fly (Dumbbell)', 'Cable Crossover (Cable)': 'Cable Crossover',
  'Lat Pulldown - Wide Grip (Cable)': 'Lat Pulldown (Cable)', 'Lat Pulldown - Underhand (Cable)': 'Lat Pulldown (Underhand)', 'Lat Pulldown - Close Grip (Cable)': 'Lat Pulldown (Close Grip)', 'Incline Row (Dumbbell)': 'Chest Supported Row (Dumbbell)',
  'Reverse Fly (Dumbbell)': 'Rear Delt Fly (Dumbbell)', 'Bulgarian Split Squat': 'Bulgarian Split Squat (Dumbbell)', 'Strict Military Press (Barbell)': 'Overhead Press (Barbell)', 'Calf Press on Leg Press': 'Calf Press (Leg Press)', 'Seated Calf Raise (Plate Loaded)': 'Seated Calf Raise (Machine)',
  'Crunch (Machine)': 'Ab Crunch (Machine)', 'Hip Thrust': 'Hip Thrust (Barbell)', 'Hack Squat': 'Hack Squat (Machine)', 'Goblet Squat (Kettlebell)': 'Goblet Squat (Dumbbell)', 'Trap Bar Deadlift': 'Deadlift (Trap Bar)',
}
/** Uvoz izvoza iz Stronga (iPhone in Android različica). */
export function importStrong(text: string, lib: Exercise[], unit: 'kg' | 'lb' = 'kg') {
  const rows = parseCSV(text), head = (rows.shift() ?? []).map(h => h.trim().toLowerCase())
  const col = (re: RegExp) => head.findIndex(h => re.test(h))
  const C = {
    date: col(/^date/), name: col(/^workout name/), dur: col(/^(workout )?duration/), ex: col(/^exercise name/), ord: col(/^set order/), w: col(/^weight( \(|$)/), wu: col(/^weight unit/),
    r: col(/^reps/), rpe: col(/^rpe/), dist: col(/^distance( \(|$)/), sec: col(/^seconds/), note: col(/^notes/), wn: col(/^workout notes/),
  }
  if (C.date < 0 || C.ex < 0 || C.ord < 0) throw new Error('Datoteka ni izvoz iz Stronga.')
  const lbs = unit === 'lb' || /lb/.test(head[C.w] ?? ''), meters = /\(m/.test(head[C.dist] ?? '')
  const at = (r: string[], i: number) => (i < 0 ? '' : (r[i] ?? '').trim())
  const n = (s: string) => { const v = parseFloat(s.replace(',', '.')); return isFinite(v) && v !== 0 ? v : undefined }
  const byName = new Map(lib.filter(x => x.x || x.custom).map(x => [norm(x.n), x]))
  for (const x of lib) if (!byName.has(norm(x.n))) byName.set(norm(x.n), x)
  for (const a in ALIAS) { const x = byName.get(norm(ALIAS[a])); if (x && !byName.has(norm(a))) byName.set(norm(a), x) }
  const custom: Exercise[] = [], ws = new Map<string, Workout>()
  const kinds = new Map<string, { w: boolean; r: boolean; km: boolean; d: boolean }>()
  for (const r of rows) { const k = at(r, C.ex); const o = kinds.get(k) ?? { w: false, r: false, km: false, d: false }; o.w ||= !!n(at(r, C.w)); o.r ||= !!n(at(r, C.r)); o.km ||= !!n(at(r, C.dist)); o.d ||= !!n(at(r, C.sec)); kinds.set(k, o) }
  for (const r of rows) {
    const date = at(r, C.date), start = new Date(date.replace(' ', 'T')).getTime(), exn = at(r, C.ex)
    if (!isFinite(start) || !exn) continue
    const key = date + '|' + at(r, C.name)
    let w = ws.get(key)
    if (!w) ws.set(key, w = { id: 'strong_' + norm(key).replace(/ /g, '_'), name: at(r, C.name) || 'Trening', day: dayKey(start), start, end: start + (parseDur(at(r, C.dur)) || 36e5), note: at(r, C.wn) || undefined, items: [] })
    let x = byName.get(norm(exn))
    if (!x) {
      const k = kinds.get(exn)!
      const t: ExType = k.km ? 'C' : k.r ? (k.w ? 'W' : 'B') : k.d ? 'D' : 'W'
      x = { id: 'u_' + norm(exn).replace(/ /g, '_'), n: exn, t, m: 'drugo', s: [], e: /barbell/i.test(exn) ? 'palica' : /dumbbell/i.test(exn) ? 'rocke' : /cable/i.test(exn) ? 'skripec' : /machine/i.test(exn) ? 'naprava' : 'drugo', a: '', c: [], custom: 1 }
      custom.push(x); byName.set(norm(exn), x)
    }
    let it: WItem | undefined = w.items.at(-1)?.ex === x.id ? w.items.at(-1) : w.items.find(i => i.ex === x!.id)
    if (!it) w.items.push(it = { id: `${w.id}_${w.items.length}`, ex: x.id, sets: [] })
    const ord = at(r, C.ord), note = at(r, C.note)
    if (note) it.note = it.note && it.note !== note ? it.note + '\n' + note : note
    if (/rest|note/i.test(ord)) continue
    const wt = n(at(r, C.w)), dist = n(at(r, C.dist))
    const lb = C.wu >= 0 ? /lb/i.test(at(r, C.wu)) : lbs
    const s: WSet = { id: `${it.id}_${it.sets.length}`, t: /^w/i.test(ord) ? 'W' : /^d/i.test(ord) ? 'D' : /^f/i.test(ord) ? 'F' : 'N', done: true }
    if (wt) s.w = lb ? Math.round(wt * LB * 100) / 100 : wt
    s.r = n(at(r, C.r)); s.d = n(at(r, C.sec)); s.rpe = n(at(r, C.rpe)); s.km = dist && meters ? dist / 1000 : dist
    it.sets.push(s)
  }
  const workouts = [...ws.values()].map(w => ({ ...w, items: w.items.filter(i => i.sets.length) })).filter(w => w.items.length)
  return { workouts, custom }
}
const esc = (s: unknown) => { const v = String(s ?? ''); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v }
export function exportCSV(ws: Workout[], name: (id: string) => string) {
  const out = ['Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE']
  const p = (x: number) => String(x).padStart(2, '0')
  for (const w of [...ws].sort((a, b) => a.start - b.start)) {
    const d = new Date(w.start), date = `${w.day} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`, m = Math.round((w.end - w.start) / 6e4)
    for (const i of w.items) { let n = 0; for (const s of i.sets) out.push([date, w.name, m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`, name(i.ex), s.t === 'N' ? ++n : s.t, s.w ?? 0, s.r ?? 0, s.km ?? 0, s.d ?? 0, i.note, w.note, s.rpe].map(esc).join(',')) }
  }
  return out.join('\n')
}
