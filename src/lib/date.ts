const p2 = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date | number = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}` }
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d) }
export const dayDiff = (a: string, b: string) => Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 864e5)
/** ponedeljek tega tedna */
export const weekStart = (k: string) => addDays(k, -((fromKey(k).getDay() + 6) % 7))
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

export const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december']
export const DOW = ['pon', 'tor', 'sre', 'čet', 'pet', 'sob', 'ned']
const LONG = ['nedelja', 'ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota']
export const dowLong = (k: string) => LONG[fromKey(k).getDay()]
export function relDay(k: string, today = dayKey()) {
  const n = dayDiff(k, today)
  if (n === 0) return 'Danes'
  if (n === -1) return 'Včeraj'
  if (n === 1) return 'Jutri'
  return shortDay(k, today)
}
export function shortDay(k: string, today = dayKey()) {
  const d = fromKey(k)
  return `${DOW[(d.getDay() + 6) % 7]}, ${d.getDate()}. ${d.getMonth() + 1}.${k.slice(0, 4) !== today.slice(0, 4) ? ' ' + d.getFullYear() : ''}`
}
/** Dopolnjena leta na dani dan. */
export const ageOn = (born: string, today = dayKey()) => +today.slice(0, 4) - +born.slice(0, 4) - (today.slice(5) < born.slice(5) ? 1 : 0)
/** Veljaven pretekli datum iz vpisanega dneva, meseca in leta. */
export function bornKey(d: string, m: string, y: string, today = dayKey()) {
  if (!/^\d{4}$/.test(y) || +y < 1900 || !+d || !+m || +m > 12) return undefined
  const k = `${y}-${p2(+m)}-${p2(+d)}`
  return dayKey(fromKey(k)) === k && k <= today ? k : undefined
}
export const clock = (t: number) => { const d = new Date(t); return `${d.getHours()}:${p2(d.getMinutes())}` }
/** 95 → 1:35, 3700 → 1:01:40 */
export function mmss(s: number) {
  s = Math.max(0, Math.round(s))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`
}
export function dur(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim()
}
