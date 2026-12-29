import { useSyncExternalStore } from 'react'
import type { ActiveWorkout } from '../types'

/** Majhna shramba v localStorage: zapis je sinhron, zato trening preživi, tudi če iOS aplikacijo ubije. */
export function persisted<T>(key: string, init: T) {
  let v: T = init
  try { const s = localStorage.getItem(key); if (s) v = JSON.parse(s) } catch { /* poškodovan zapis */ }
  const subs = new Set<() => void>()
  return {
    get: () => v,
    set(n: T | ((o: T) => T)) {
      v = typeof n === 'function' ? (n as (o: T) => T)(v) : n
      try { v === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(v)) } catch { /* poln prostor */ }
      subs.forEach(f => f())
    },
    sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
  }
}
export const useStore = <T,>(s: { get: () => T; sub: (f: () => void) => () => void }) => useSyncExternalStore(s.sub, s.get)

export const active = persisted<ActiveWorkout | null>('forma.active', null)
export const rest = persisted<{ end: number; total: number } | null>('forma.rest', null)

/* ---------- odprt zaslon treninga ---------- */
function plain<T>(init: T) {
  let v = init; const subs = new Set<() => void>()
  return { get: () => v, set: (n: T) => { v = n; subs.forEach(f => f()) }, sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } } }
}
export const workoutOpen = plain(false)
export const toastStore = plain<{ id: number; text: string; undo?: () => void } | null>(null)
let tid = 0
export const toast = (text: string, undo?: () => void) => toastStore.set({ id: ++tid, text, undo })

/* ---------- navigacija ---------- */
const parse = () => { const h = location.hash.replace(/^#\/?/, ''); try { return decodeURIComponent(h) || 'danes' } catch { return 'danes' } }
const route = plain(typeof location === 'undefined' ? 'danes' : parse())
if (typeof window !== 'undefined') window.addEventListener('popstate', () => route.set(parse()))
/* globina je zapisana v zgodovini, zato je pravilna tudi po potegu nazaj z roba zaslona */
const depth = () => (history.state as { d?: number } | null)?.d ?? 0
export const useRoute = () => useStore(route).split('/')
export function go(path: string, replace = false) {
  if (parse() === path) return
  replace ? history.replaceState({ d: depth() }, '', '#/' + encodeURI(path)) : history.pushState({ d: depth() + 1 }, '', '#/' + encodeURI(path))
  route.set(path)
}
export function back(fallback = 'danes') { if (depth() > 0) history.back(); else go(fallback, true) }
