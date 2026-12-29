import Dexie, { type EntityTable, type Table } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Day, Entry, Exercise, Folder, Goals, Habit, Measure, Profile, Recipe, SavedFood, SavedMeal, Settings, Template, Workout } from './types'

export interface ExPref { id: string; rest?: number; note?: string; fav?: 0 | 1 }

class FormaDB extends Dexie {
  workouts!: EntityTable<Workout, 'id'>
  templates!: EntityTable<Template, 'id'>
  folders!: EntityTable<Folder, 'id'>
  exercises!: EntityTable<Exercise, 'id'>
  exprefs!: EntityTable<ExPref, 'id'>
  foods!: EntityTable<SavedFood, 'id'>
  entries!: EntityTable<Entry, 'id'>
  meals!: EntityTable<SavedMeal, 'id'>
  recipes!: EntityTable<Recipe, 'id'>
  days!: EntityTable<Day, 'day'>
  measures!: EntityTable<Measure, 'id'>
  kv!: Table<{ k: string; v: unknown }, string>
  constructor() {
    super('forma')
    this.version(1).stores({
      workouts: 'id, day, start', templates: 'id, folder, order', folders: 'id, order', exercises: 'id', exprefs: 'id',
      foods: 'id, code, last', entries: 'id, day, [day+meal]', meals: 'id', recipes: 'id', days: 'day',
      measures: 'id, day, type, [type+day]', kv: 'k',
    })
  }
}
export const db = new FormaDB()

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const DEFAULTS = {
  settings: {
    theme: 'auto', rest: 120, warmRest: 60, autoRest: true, sound: true, awake: true, bar: 20,
    plates: [25, 20, 15, 10, 5, 2.5, 1.25], checkin: true, water: true, cup: 250, onboarded: false,
  } as Settings,
  goals: { kcal: 2200, p: 140, c: 240, f: 75, water: 2500 } as Goals,
  profile: null as Partial<Profile> | null,
  habits: [] as Habit[],
}
type KV = typeof DEFAULTS

export async function getKV<K extends keyof KV>(k: K): Promise<KV[K]> {
  const v = (await db.kv.get(k))?.v as KV[K] | undefined
  const d = DEFAULTS[k]
  if (v === undefined || v === null) return d
  return d && !Array.isArray(d) ? { ...d, ...v } : v
}
export const setKV = <K extends keyof KV>(k: K, v: KV[K]) => db.kv.put({ k, v })
export async function patchKV<K extends 'settings' | 'goals'>(k: K, p: Partial<KV[K]>) {
  await db.transaction('rw', db.kv, async () => { await setKV(k, { ...(await getKV(k)), ...p } as KV[K]) })
}
/** Dopolni profil; undefined polje odstrani. */
export async function patchProfile(p: Partial<Profile>) {
  await db.transaction('rw', db.kv, async () => {
    const n = { ...(await getKV('profile')), ...p }
    await setKV('profile', Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)))
  })
}
/** undefined, dokler se ne naloži */
export const useKV = <K extends keyof KV>(k: K) => useLiveQuery(() => getKV(k), [k])

/** Funkcija dobi sveže stanje, da se hitri zaporedni dotiki ne prepišejo. */
export async function patchDay(day: string, p: Partial<Day> | ((d: Partial<Day>) => Partial<Day>)) {
  await db.transaction('rw', db.days, async () => {
    const o = (await db.days.get(day)) ?? {}
    await db.days.put({ ...o, ...(typeof p === 'function' ? p(o) : p), day })
  })
}
export async function setMeasure(type: string, day: string, v: number) {
  await db.measures.put({ id: `${type}_${day}`, type, day, v })
}
