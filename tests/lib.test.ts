import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { calcGoals, e1rm, newRecords, platesFor, prevSet, records, warmups, trend } from '../src/lib/calc'
import { exportCSV, importStrong, parseCSV } from '../src/lib/csv'
import { addDays, dayDiff, mmss, weekStart } from '../src/lib/date'
import { num, parseNum, plSets, norm } from '../src/lib/fmt'
import { codeVariants, parseOff, recipeFood, suspicious, validEan } from '../src/lib/foods'
import type { Exercise, Workout } from '../src/types'

const ex = (id: string, n: string, t: Exercise['t'] = 'W'): Exercise => ({ id, n, t, m: 'prsi', s: [], e: 'palica', a: '', c: [], x: 1 })
const wk = (id: string, start: number, sets: [number, number, ('N' | 'W')?][]): Workout => ({
  id, name: 'T', day: '2026-01-01', start, end: start + 1, items: [{ id: id + 'i', ex: 'bp', sets: sets.map(([w, r, t], i) => ({ id: id + i, t: t ?? 'N', w, r, done: true })) }],
})

describe('trening', () => {
  it('1RM', () => { expect(e1rm(100, 1)).toBe(100); expect(e1rm(100, 10)).toBeCloseTo(133.33, 1); expect(e1rm(100, 0)).toBe(0) })
  it('rekordi ne upoštevajo ogrevanja', () => {
    const r = records([wk('a', 1, [[200, 5, 'W'], [100, 5]])], 'bp', 'W')
    expect(r.w?.v).toBe(100)
  })
  it('nov rekord samo ob izboljšanju in ne prvič', () => {
    const a = wk('a', 1, [[100, 5]]), b = wk('b', 2, [[105, 5]])
    expect(newRecords(a, [a], () => 'W')).toEqual([])
    expect(newRecords(b, [a, b], () => 'W').map(x => x.kind).sort()).toEqual(['rm', 'vol', 'w'])
    expect(newRecords({ ...b, items: a.items }, [a], () => 'W')).toEqual([])
  })
  it('prejšnja serija loči ogrevalne', () => {
    const p = wk('a', 1, [[20, 10, 'W'], [100, 5], [100, 4]]).items[0]
    const now = wk('b', 2, [[0, 0], [0, 0]]).items[0]
    expect(prevSet(p, now.sets, 1)?.r).toBe(4)
  })
  it('plošče', () => {
    expect(platesFor(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25])).toEqual({ plates: [25, 15], rest: 0 })
    expect(platesFor(101, 20, [20, 1.25]).rest).toBe(1)
    expect(platesFor(15, 20, [20]).plates).toEqual([])
  })
  it('ogrevanje je pod delovno težo', () => { for (const w of [22.5, 40, 100, 180]) expect(warmups(w, 20, true).every(s => s.w < w)).toBe(true) })
})

describe('Strong CSV', () => {
  const lib = [ex('bp', 'Bench Press (Barbell)')]
  it('iPhone oblika', () => {
    const csv = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2025-03-01 18:05:00,"Push, A",1h 5m,"Bench Press (Barbell)",W,40,10,0,0,"","",
2025-03-01 18:05:00,"Push, A",1h 5m,"Bench Press (Barbell)",1,82.5,8,0,0,"","",8.5
2025-03-01 18:05:00,"Push, A",1h 5m,"Moja vaja",1,0,12,0,0,"","",`
    const { workouts, custom } = importStrong(csv, lib)
    expect(workouts).toHaveLength(1)
    expect(workouts[0].name).toBe('Push, A')
    expect(workouts[0].end - workouts[0].start).toBe(65 * 6e4)
    expect(workouts[0].items[0]).toMatchObject({ ex: 'bp', sets: [{ t: 'W', w: 40 }, { t: 'N', w: 82.5, r: 8, rpe: 8.5 }] })
    expect(custom[0]).toMatchObject({ n: 'Moja vaja', t: 'B' })
  })
  it('Android oblika', () => {
    const csv = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (kg);Reps;RPE;Distance (meters);Seconds;Notes;Workout Notes
"1";"2025-03-01 18:05:00";"A";"3600";"Bench Press (Barbell)";"1";"80,5";"5";"";"";"0";"";""
"1";"2025-03-01 18:05:00";"A";"3600";"Bench Press (Barbell)";"Rest Timer";"";"";"";"";"120";"";""`
    const { workouts } = importStrong(csv, lib)
    expect(workouts[0].items[0].sets).toHaveLength(1)
    expect(workouts[0].items[0].sets[0].w).toBe(80.5)
  })
  it('izvoz in ponoven uvoz', () => {
    const w = { ...wk('a', new Date(2026, 0, 1, 18).getTime(), [[40, 10, 'W'], [100, 5]]), end: new Date(2026, 0, 1, 19, 10).getTime() }
    const r = importStrong(exportCSV([w], () => 'Bench Press (Barbell)'), lib).workouts[0]
    expect(r.start).toBe(w.start); expect(r.end).toBe(w.end)
    expect(r.items[0].sets.map(s => [s.t, s.w, s.r])).toEqual([['W', 40, 10], ['N', 100, 5]])
  })
  it('zavrne tujo datoteko', () => expect(() => importStrong('a,b\n1,2', lib)).toThrow())
  it('narekovaji', () => expect(parseCSV('a,b\n"x ""y"", z",2')[1]).toEqual(['x "y", z', '2']))
})

describe('prehrana', () => {
  it('cilj ima spodnjo mejo', () => {
    const g = calcGoals({ sex: 'z', age: 30, height: 160, weight: 50, activity: 1.3, rate: -1 })
    expect(g.floored).toBe(true); expect(g.kcal).toBeGreaterThanOrEqual(1200)
  })
  it('makri se seštejejo v kalorije', () => {
    const g = calcGoals({ sex: 'm', age: 28, height: 182, weight: 82, activity: 1.45, rate: -0.5 })
    expect(Math.abs(g.p * 4 + g.c * 4 + g.f * 9 - g.kcal)).toBeLessThan(15)
  })
  it('EAN', () => { expect(validEan('3017620422003')).toBe(true); expect(validEan('3017620422004')).toBe(false); expect(validEan('96385074')).toBe(true); expect(codeVariants('0012345678905')).toContain('12345678905') })
  it('Open Food Facts s kJ', () => {
    const f = parseOff('1', { product_name: 'X', quantity: '1 l', nutriments: { 'energy-kj_100g': 418.4, proteins_100g: '3' } })
    expect(f?.m[0]).toBe(100); expect(f?.u).toBe('ml'); expect(f?.m[1]).toBe(3)
  })
  it('sumljive vrednosti', () => { expect(suspicious([539, 6.3, 57.5, 30.9, 0, 0, 0, 0])).toBe(false); expect(suspicious([53, 6.3, 57.5, 30.9, 0, 0, 0, 0])).toBe(true) })
  it('recept na 100 g', () => {
    const f = recipeFood({ id: 'a', n: 'R', servings: 2, items: [{ g: 300, m: [300, 0, 0, 0, 0, 0, 0, 0] }, { g: 100, m: [500, 0, 0, 0, 0, 0, 0, 0] }] })
    expect(f.m[0]).toBe(200); expect(f.s[0][1]).toBe(200)
  })
})

describe('zapis', () => {
  it('številke', () => { expect(num(1234.56)).toBe('1.234,6'); expect(num(-0.5)).toBe('−0,5'); expect(parseNum('82,5')).toBe(82.5); expect(num(1000000, 0)).toBe('1.000.000') })
  it('sklanjanje', () => { expect([1, 2, 3, 4, 5, 101, 102].map(plSets)).toEqual(['1 serija', '2 seriji', '3 serije', '4 serije', '5 serij', '101 serija', '102 seriji']) })
  it('datumi čez premik ure', () => { expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); expect(dayDiff('2026-03-30', '2026-03-28')).toBe(2); expect(weekStart('2026-12-29')).toBe('2026-12-28') })
  it('čas', () => { expect(mmss(95)).toBe('1:35'); expect(mmss(3700)).toBe('1:01:40') })
  it('šumniki', () => expect(norm('Piščančje prsi')).toBe('piscancje prsi'))
  it('trend sledi', () => { const t = trend([{ x: 0, y: 80 }, { x: 1, y: 82 }]); expect(t[1].y).toBeGreaterThan(80); expect(t[1].y).toBeLessThan(81) })
})
