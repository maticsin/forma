import { db, getKV, uid } from '../db'
import type { ActiveWorkout, Doc, Template, WItem, Workout, WSet } from '../types'
import { dayKey } from './date'
import { active, rest, toast, workoutOpen } from './store'
import { unlockAudio } from './sound'
import { lastItem } from './calc'

export const partOfDay = (h = new Date().getHours()) => (h < 5 ? 'Nočni' : h < 10 ? 'Jutranji' : h < 13 ? 'Dopoldanski' : h < 18 ? 'Popoldanski' : 'Večerni') + ' trening'
export const cleanSet = (s: WSet): WSet => { const { done: _, rpe: __, ...r } = s; return { ...r, id: uid() } }
export const cloneItems = (items: WItem[]) => items.map(i => ({ ...i, id: uid(), sets: i.sets.map(cleanSet) }))

export function startWorkout(from?: { name: string; items: WItem[]; note?: string; tpl?: string }) {
  if (active.get()) { workoutOpen.set(true); toast('Trening že poteka. Najprej ga zaključi.'); return }
  unlockAudio()
  rest.set(null)
  active.set({ id: uid(), start: Date.now(), name: from?.name ?? partOfDay(), note: from?.note, tpl: from?.tpl, items: from ? cloneItems(from.items) : [] })
  workoutOpen.set(true)
}
/** Predloga začne z zadnjimi dejanskimi vrednostmi; prazna polja so namigi, ne vnosi. */
export function startTemplate(t: Template, ws: Workout[]) {
  const items = t.items.map(i => {
    const last = lastItem(ws, i.ex)?.item
    if (!last) return i
    const pool = { W: last.sets.filter(s => s.t === 'W'), N: last.sets.filter(s => s.t !== 'W') }
    let w = 0, n = 0
    return { ...i, sets: i.sets.map(s => { const p = s.t === 'W' ? pool.W[w++] : pool.N[n++] ?? pool.N.at(-1); return p && s.w === undefined ? { ...s, w: p.w } : s }) }
  })
  startWorkout({ name: t.name, items, note: t.note, tpl: t.id })
}
export const filled = (s: WSet) => s.r !== undefined || s.d !== undefined || s.km !== undefined
export async function finishWorkout(a: ActiveWorkout): Promise<{ w: Workout; plan: Doc } | null> {
  const items = a.items.map(i => ({ ...i, sets: i.sets.filter(s => s.done) })).filter(i => i.sets.length)
  if (!items.length) return null
  const w: Workout = { id: a.id, name: a.name.trim() || partOfDay(), note: a.note, tpl: a.tpl, start: a.start, end: Date.now(), day: dayKey(a.start), items }
  await db.workouts.put(w)
  if (a.tpl) await db.templates.update(a.tpl, { used: Date.now() })
  active.set(null); rest.set(null)
  /* načrt vsebuje tudi izpuščene serije, da jih posodobitev predloge ne izbriše */
  return { w, plan: { name: w.name, note: a.note, items: a.items } }
}
/** Ali se je zgradba treninga spremenila glede na predlogo? */
export const shape = (d: Pick<Doc, 'items'>) => d.items.map(i => `${i.ex}:${i.sets.map(s => s.t).join('')}:${i.ss ?? ''}`).join('|')
export async function saveAsTemplate(d: Doc, id?: string) {
  const old = id ? await db.templates.get(id) : undefined
  await db.templates.put({ ...(old ?? { id: uid(), order: Date.now() }), name: old?.name ?? d.name, note: old?.note ?? d.note, items: cloneItems(d.items) })
}
export async function startRest(sec: number) {
  if (sec > 0) rest.set({ end: Date.now() + sec * 1000, total: sec })
}
export async function restFor(ex: string, item: WItem, warm: boolean) {
  const s = await getKV('settings'), p = await db.exprefs.get(ex)
  if (!s.autoRest) return 0
  return warm ? s.warmRest : item.rest ?? p?.rest ?? s.rest
}
