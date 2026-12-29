import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, patchDay } from '../src/db'
import { setNos, tidySS } from '../src/lib/calc'
import { backupDue, makeBackup, restoreBackup } from '../src/lib/backup'
import { parseNum } from '../src/lib/fmt'
import { saveFood } from '../src/lib/foods'
import { active } from '../src/lib/store'
import { finishWorkout, startTemplate } from '../src/lib/workout'
import type { SavedFood, Template, Workout } from '../src/types'

const T0 = new Date(2026, 11, 1, 18).getTime()
const wk = (id: string, start: number, w: number): Workout => ({ id, name: 'A', day: '2026-12-01', start, end: start + 36e5, items: [{ id: 'i' + id, ex: 'bp', sets: [{ id: 's' + id, t: 'N', w, r: 8, done: true }] }] })
const tpl = (w: number, x: Partial<Template> = {}): Template => ({ id: 't', name: 'A', order: 1, items: [{ id: 'i', ex: 'bp', sets: [{ id: 's', t: 'N', w, r: 8 }] }], ...x })
beforeEach(async () => { active.set(null); await Promise.all(db.tables.map(t => t.clear())) })

describe('podatki', () => {
  it('ponovno dodajanje živila ne izbriše zvezdice', async () => {
    const f = { id: 'a', n: 'Skuta', m: [100, 10, 5, 4], s: [], src: 'me', uses: 1, last: 1, fav: 0 } as unknown as SavedFood
    await db.foods.put(f); await db.foods.update('a', { fav: 1 })
    await saveFood(f, { amt: 100, pi: 0 })
    expect(await db.foods.get('a')).toMatchObject({ fav: 1, uses: 2, amt: 100 })
  })
  it('hitri dotiki se ne izgubijo', async () => {
    await Promise.all([1, 2, 3].map(() => patchDay('2026-12-29', d => ({ water: (d.water ?? 0) + 250 }))))
    await Promise.all(['x', 'y'].map(h => patchDay('2026-12-29', d => ({ habits: { ...d.habits, [h]: true } }))))
    expect(await db.days.get('2026-12-29')).toMatchObject({ water: 750, habits: { x: true, y: true } })
  })
  it('predloga začne z zadnjo dvignjeno težo', () => {
    startTemplate(tpl(80), [wk('1', T0, 85)])
    expect(active.get()!.items[0].sets[0].w).toBe(85)
  })
  it('po urejanju predloge velja teža iz predloge', () => {
    startTemplate(tpl(90, { mod: T0 + 864e5 }), [wk('1', T0, 85)])
    expect(active.get()!.items[0].sets[0].w).toBe(90)
  })
  it('pozabljen trening se konča ob zadnji seriji', async () => {
    const now = Date.now(), start = now - 10 * 36e5, last = start + 36e5
    active.set({ id: 'w', name: 'A', start, items: [{ id: 'i', ex: 'bp', sets: [{ id: 's', t: 'N', w: 80, r: 8, done: true, at: last }] }] })
    const r = await finishWorkout(active.get()!)
    expect(r!.w.end).toBe(last)
    expect(r!.w.items[0].sets[0]).not.toHaveProperty('at')
  })
  it('običajen trening se konča zdaj', async () => {
    const now = Date.now()
    active.set({ id: 'w', name: 'A', start: now - 36e5, items: [{ id: 'i', ex: 'bp', sets: [{ id: 's', t: 'N', w: 80, r: 8, done: true, at: now - 6e5 }] }] })
    expect((await finishWorkout(active.get()!))!.w.end).toBeGreaterThanOrEqual(now)
  })
  it('kopija in obnova vrneta iste podatke', async () => {
    await db.workouts.put(wk('1', T0, 85)); await patchDay('2026-12-29', { water: 500 })
    const b = await makeBackup(); await db.workouts.clear(); await db.days.clear(); await restoreBackup(b)
    expect(await db.workouts.get('1')).toEqual(wk('1', T0, 85)); expect((await db.days.get('2026-12-29'))!.water).toBe(500)
  })
  it('pokvarjena kopija ne pokvari obstoječih podatkov', async () => {
    await db.workouts.put(wk('1', T0, 85))
    await expect(restoreBackup(JSON.stringify({ app: 'forma', data: { workouts: [{ brez: 'id' }] } }))).rejects.toThrow()
    expect(await db.workouts.count()).toBe(1)
  })
  it('opomnik za kopijo', () => {
    const now = T0
    expect(backupDue({}, 4, now)).toBe(false); expect(backupDue({}, 5, now)).toBe(true)
    expect(backupDue({ lastBackup: now - 5 * 864e5 }, 50, now)).toBe(false); expect(backupDue({ lastBackup: now - 31 * 864e5 }, 50, now)).toBe(true)
    expect(backupDue({ snooze: now + 1 }, 50, now)).toBe(false)
  })
  it('oznake serij in superset z eno vajo', () => {
    expect(setNos((['W', 'W', 'N', 'N', 'D', 'N'] as const).map((t, i) => ({ id: '' + i, t })))).toEqual(['O', 'O', '1', '2', 'D', '4'])
    expect(tidySS([{ id: '1', ex: 'a', sets: [], ss: 1 }, { id: '2', ex: 'b', sets: [] }])[0].ss).toBeUndefined()
  })
  it('zapis s tisočico in decimalko', () => { expect(parseNum('1.234,5')).toBe(1234.5); expect(parseNum('1,234.5')).toBe(1234.5); expect(parseNum('82.5')).toBe(82.5) })
})
