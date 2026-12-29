import { createContext, useContext } from 'react'
import type { Exercise, Workout } from '../types'
import { norm } from './fmt'

export const MUSCLES: Record<string, string> = {
  prsi: 'Prsi', hrbet: 'Hrbet', ramena: 'Ramena', biceps: 'Biceps', triceps: 'Triceps', podlakti: 'Podlakti', noge: 'Kvadriceps',
  zadnja: 'Zadnja loža', zadnjica: 'Zadnjica', meca: 'Meča', trebuh: 'Trebuh', kardio: 'Kardio', raztezanje: 'Raztezanje', drugo: 'Drugo',
}
export const EQUIP: Record<string, string> = {
  palica: 'Palica', rocke: 'Ročke', naprava: 'Naprava', skripec: 'Škripec', telo: 'Lastna teža', kettlebell: 'Kettlebell', elastika: 'Elastika', kardio: 'Kardio', drugo: 'Drugo',
}
export const TYPES: Record<string, string> = {
  W: 'Teža in ponovitve', B: 'Lastna teža (+ utež)', A: 'S pomočjo (− teža)', R: 'Samo ponovitve', D: 'Trajanje', C: 'Razdalja in čas',
}

export interface Lib { list: Exercise[]; get: (id: string) => Exercise | undefined; workouts: Workout[] }
export const LibCtx = createContext<Lib>({ list: [], get: () => undefined, workouts: [] })
export const useLib = () => useContext(LibCtx)
export const typeOf = (lib: Lib) => (id: string) => lib.get(id)?.t ?? 'W'

const cache = new WeakMap<Exercise, string>()
const hay = (x: Exercise) => { let h = cache.get(x); if (h === undefined) cache.set(x, h = ' ' + norm(`${x.n} ${x.a} ${MUSCLES[x.m]} ${EQUIP[x.e]}`)); return h }
export function searchEx(list: Exercise[], q: string, m?: string, e?: string, all = false) {
  const t = norm(q).split(' ').filter(Boolean)
  const nq = norm(q)
  return list.filter(x => (all || t.length > 0 || x.x || x.custom) && (!m || x.m === m) && (!e || x.e === e) && t.every(w => hay(x).includes(' ' + w)))
    .map(x => ({ x, s: (x.custom ? 3 : x.x ? 2 : 0) + (nq && norm(x.n).startsWith(nq) ? 4 : 0) }))
    .sort((a, b) => b.s - a.s || (nq ? a.x.n.localeCompare(b.x.n) : 0)).map(o => o.x)
}
