import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, getKV, patchProfile, setKV } from '../src/db'
import { calcGoals, complete, goalDrift, topLifts, weekStreak } from '../src/lib/calc'
import { ageOn, bornKey } from '../src/lib/date'
import type { Profile, Workout } from '../src/types'

const P: Profile = { sex: 'm', age: 30, height: 180, weight: 80, activity: 1.45, rate: 0 }
const w = (day: string, ...ex: string[]): Workout => ({ id: day, name: 'T', day, start: 0, end: 1, items: ex.map(e => ({ id: e, ex: e, sets: [] })) })
const pts = (...y: number[]) => y.map((v, i) => ({ x: i * 7, y: v }))
beforeEach(() => db.kv.clear())

describe('profil', () => {
  it('starost se spremeni na rojstni dan', () => {
    expect(ageOn('1996-12-29', '2026-12-28')).toBe(29); expect(ageOn('1996-12-29', '2026-12-29')).toBe(30)
    expect(ageOn('2004-02-29', '2027-02-28')).toBe(22); expect(ageOn('2004-02-29', '2027-03-01')).toBe(23)
  })
  it('datum rojstva iz številk', () => {
    const t = '2026-12-29'
    expect(bornKey('5', '6', '1996', t)).toBe('1996-06-05'); expect(bornKey('29', '2', '2004', t)).toBe('2004-02-29')
    for (const [d, m, y] of [['29', '2', '2003'], ['31', '4', '1990'], ['1', '13', '1990'], ['0', '1', '1990'], ['1', '1', '96'], ['1', '1', '1899'], ['30', '12', '2026'], ['', '', '']]) expect(bornKey(d, m, y, t)).toBeUndefined()
  })
  it('stari zapis s starostjo še deluje, datum ima prednost', () => {
    expect(complete(P)).toBe(true)
    const y = new Date().getFullYear() - 50
    expect(calcGoals({ ...P, born: `${y}-01-01` }).kcal).toBeLessThan(calcGoals(P).kcal)
    expect(complete({ ...P, born: `${new Date().getFullYear() - 10}-01-01` })).toBe(false); expect(complete({ name: 'A' })).toBe(false)
  })
  it('dopolnjevanje ohrani ostala polja in odstrani prazna', async () => {
    await setKV('profile', P); await patchProfile({ name: 'Ana', born: '1996-01-01', age: undefined })
    const p = (await getKV('profile'))!
    expect(p).toMatchObject({ name: 'Ana', height: 180, weight: 80 }); expect(p).not.toHaveProperty('age')
  })
  it('nov izračun samo ob opazni spremembi teže', () => {
    const k = calcGoals(P).kcal
    expect(goalDrift(P, k, pts(80, 79.5, 81))).toBeNull()
    expect(goalDrift(P, k, pts(80, 85))?.diff).toBeGreaterThan(2)
    expect(goalDrift(P, k, pts(80, 74, 74, 74))?.next).toBeLessThan(k)
    expect(goalDrift({ ...P, weight: 74 }, k, pts(80, 74, 74, 74))).toBeNull()
    expect(goalDrift(null, k, pts(70))).toBeNull(); expect(goalDrift(P, k, [])).toBeNull()
  })
  it('zaporedni tedni', () => {
    const l = [w('2026-12-10'), w('2026-12-17'), w('2026-12-22')]
    expect(weekStreak(l, '2026-12-29')).toBe(3); expect(weekStreak([...l, w('2026-12-28')], '2026-12-29')).toBe(4)
    expect(weekStreak(l, '2027-01-05')).toBe(0); expect(weekStreak([], '2026-12-29')).toBe(0)
  })
  it('najpogostejše vaje z utežjo', () => expect(topLifts([w('1', 'a', 'b', 'c'), w('2', 'b', 'c')], x => (x === 'c' ? 'D' : 'W'), 2)).toEqual([['b', 2], ['a', 1]]))
})
