import { db } from '../db'
import type { Entry, Food, Macros, Portion, SavedFood } from '../types'
import { ZERO, addM, scaleM } from './calc'
import { norm } from './fmt'

/* ---------- vgrajena zbirka ---------- */
let base: { f: Food; h: string; b: number }[] | undefined
/** Prvih toliko izdelkov v products.json je označenih kot slovenski. */
const SI = 3907
let loading: Promise<void> | undefined
/** products.json: [koda, ime, znamka, enota, porcija g, kcal, B, OH, M, vlaknine, sladkorji, nasičene, sol] */
type Row = [string, string, string, 0 | 1, number, ...number[]]
/** Imena s samimi velikimi črkami so težko berljiva. */
export const calm = (n: string) => (n.length > 4 && n === n.toUpperCase() ? n[0] + n.slice(1).toLowerCase() : n)
const fromRow = (r: Row): Food => ({
  id: 'o' + r[0], code: r[0], n: calm(r[1]), br: calm(r[2]) || undefined, u: r[3] ? 'ml' : 'g', src: 'off',
  s: r[4] ? [['porcija', r[4]]] : [], m: r.slice(5) as number[],
})
export function loadFoods() {
  return (loading ??= (async () => {
    const get = async (f: string) => { const r = await fetch(import.meta.env.BASE_URL + 'data/' + f); if (!r.ok) throw new Error(f); return r.json() }
    const [b, p] = await Promise.all([get('foods.json'), get('products.json')])
    const all: Food[] = [
      ...(b as { i: string; n: string; a: string; g: string; m: Macros; s: Portion[] }[]).map(x => ({ id: x.i, n: x.n, a: x.a, g: x.g, m: x.m, s: x.s, u: 'g' as const, src: 'base' as const })),
      ...(p as Row[]).map(fromRow),
    ]
    base = all.map((f, i) => ({ f, h: ' ' + norm(`${f.n} ${f.br ?? ''} ${f.a ?? ''}`), b: f.src === 'base' ? 4 : i - b.length < SI ? 1.5 : 0 }))
  })().catch(e => { loading = undefined; throw e }))
}
export function searchFoods(q: string, mine: SavedFood[], limit = 60): Food[] {
  const t = norm(q).split(' ').filter(Boolean)
  if (!t.length) return []
  const hits = match(t, norm(q), mine, limit)
  if (hits.length >= 3) return hits
  /* sklanjatve: »piščančji zrezki« najde tudi »piščančje« in »zrezek« */
  const stem = t.map(w => (w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w))
  const more = match(stem, norm(q), mine, limit)
  return [...hits, ...more.filter(f => !hits.some(h => h.id === f.id))].slice(0, limit)
}
function match(t: string[], nq: string, mine: SavedFood[], limit: number): Food[] {
  const out: { f: Food; s: number }[] = [], seen = new Set<string>()
  const add = (f: Food, h: string, bonus: number) => {
    if (seen.has(f.id) || !t.every(w => h.includes(' ' + w))) return
    seen.add(f.id)
    const n = norm(f.n)
    out.push({ f, s: bonus + (n === nq ? 6 : 0) + (n.startsWith(nq) ? 3 : 0) + (n.split(' ')[0] === t[0] ? 1 : 0) - n.length / 60 })
  }
  for (const f of mine) add(f, ' ' + norm(`${f.n} ${f.br ?? ''} ${f.a ?? ''}`), 6 + Math.min(f.uses, 10) / 5)
  for (const { f, h, b } of base ?? []) add(f, h, b)
  return out.sort((a, b) => b.s - a.s).slice(0, limit).map(o => o.f)
}

/* ---------- črtne kode ---------- */
/** UPC-A brez vodilne ničle in EAN-13 sta ista koda. */
export const codeVariants = (c: string) => [...new Set([c, c.replace(/^0+/, ''), c.padStart(13, '0'), c.length === 13 && c[0] === '0' ? c.slice(1) : c])]
export function validEan(c: string) {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c)) return false
  const d = [...c].map(Number), chk = d.pop()!
  return (10 - (d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === chk
}
type OffProduct = { product_name?: string; product_name_sl?: string; brands?: string; quantity?: string; serving_quantity?: number | string; nutriments?: Record<string, number | string> }
export function parseOff(code: string, p: OffProduct): Food | null {
  const n = p.nutriments ?? {}
  const v = (k: string) => { const x = Number(n[k + '_100g']); return isFinite(x) && x >= 0 ? x : undefined }
  const kj = v('energy-kj') ?? v('energy')
  const kcal = v('energy-kcal') ?? (kj === undefined ? undefined : kj / 4.184)
  const name = (p.product_name_sl || p.product_name || '').trim()
  if (!name && kcal === undefined) return null
  const sq = Number(p.serving_quantity)
  return {
    id: 'o' + code, code, src: 'off', n: calm(name) || 'Izdelek brez imena', br: p.brands?.split(',')[0].trim() || undefined,
    u: /\d\s*(ml|cl|dl|l)\b/i.test(p.quantity ?? '') ? 'ml' : 'g', s: sq > 0 && sq < 2000 ? [['porcija', sq]] : [],
    m: [kcal ?? 0, v('proteins') ?? 0, v('carbohydrates') ?? 0, v('fat') ?? 0, v('fiber') ?? 0, v('sugars') ?? 0, v('saturated-fat') ?? 0, v('salt') ?? 0].map(x => Math.round(x * 100) / 100),
  }
}
export type Lookup = { food: Food; from: 'saved' | 'local' | 'web' } | { food: null; reason: 'missing' | 'offline' }
export async function lookupCode(code: string): Promise<Lookup> {
  const vs = codeVariants(code)
  const s = await db.foods.where('code').anyOf(vs).first()
  if (s) return { food: s, from: 'saved' }
  await loadFoods().catch(() => {})
  const b = base?.find(x => x.f.code && vs.includes(x.f.code))
  if (b) return { food: b.f, from: 'local' }
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,product_name_sl,brands,quantity,serving_quantity,nutriments`, { signal: AbortSignal.timeout(9000) })
    if (r.status === 404) return { food: null, reason: 'missing' }
    if (!r.ok) return { food: null, reason: 'offline' }
    const j = await r.json()
    const f = j.product ? parseOff(code, j.product) : null
    return f ? { food: f, from: 'web' } : { food: null, reason: 'missing' }
  } catch { return { food: null, reason: 'offline' } }
}
/** Vrednosti, ki se ne ujemajo z energijo iz makrohranil, so verjetno tipkarska napaka. */
export function suspicious(m: Macros) {
  const est = m[1] * 4 + m[2] * 4 + m[3] * 9 + m[4] * 2
  if (m[1] + m[2] + m[3] > 105 || m[0] > 905) return true
  return Math.abs(est - m[0]) > Math.max(40, m[0] * 0.3) && est > 0
}

/* ---------- dnevnik ---------- */
export const MEALS = { z: 'Zajtrk', k: 'Kosilo', v: 'Večerja', p: 'Prigrizki' } as const
export const mealNow = (h = new Date().getHours()) => (h < 10 ? 'z' : h < 12 ? 'p' : h < 16 ? 'k' : h < 18 ? 'p' : h < 22 ? 'v' : 'p') as keyof typeof MEALS
export async function saveFood(f: Food, used?: { amt: number; pi: number }) {
  /* zvezdica in števci veljajo iz baze, ne iz morda zastarele kopije na zaslonu */
  const { fav: _, uses: __, last: ___, amt: ____, pi: _____, ...pure } = f as SavedFood
  await db.transaction('rw', db.foods, async () => {
    const o = await db.foods.get(f.id)
    await db.foods.put({ ...(o ?? { uses: 0, last: 0 }), ...pure, ...(used ? { uses: (o?.uses ?? 0) + 1, last: Date.now(), ...used } : {}) })
  })
}
export const entryOf = (f: Food, g: number, label?: string): Omit<Entry, 'id' | 'day' | 'meal' | 'at'> =>
  ({ food: f.id, n: f.n, br: f.br, g, u: f.u, label, m: scaleM(f.m, g / 100) })
/** Recept kot živilo: vrednosti na 100 g, porcija = skupna teža / število porcij. */
export function recipeFood(r: { id: string; n: string; servings: number; items: { g: number; m: Macros }[] }): Food {
  const g = r.items.reduce((s, i) => s + i.g, 0), m = r.items.reduce((s, i) => addM(s, i.m), ZERO)
  return { id: 'r' + r.id, n: r.n, src: 'rec', u: 'g', m: g ? scaleM(m, 100 / g) : ZERO, s: [['porcija', Math.round(g / Math.max(1, r.servings))]] }
}
