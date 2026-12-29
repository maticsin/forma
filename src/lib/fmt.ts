/** Slovenski zapis: decimalna vejica, pika za tisočice. */
export function num(v: number | undefined | null, dec = 1) {
  if (v === undefined || v === null || !isFinite(v)) return '–'
  const r = Math.round(v * 10 ** dec) / 10 ** dec
  const [i, f] = Math.abs(r).toString().split('.')
  return (r < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '')
}
export const int = (v: number | undefined | null) => num(v, 0)
/** Če sta v zapisu pika in vejica, je decimalno zadnje ločilo. */
export function parseNum(s: string): number | undefined {
  s = s.replace(/\s/g, '')
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '') : s.replace(/,/g, '')
  const v = parseFloat(s.replace(',', '.'))
  return isFinite(v) ? v : undefined
}
/** iskanje brez šumnikov in velikih črk */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9%]+/g, ' ').trim()
/** 1 serija, 2 seriji, 3 serije, 5 serij */
export function pl(n: number, one: string, two: string, few: string, many: string) {
  const r = Math.abs(n) % 100
  return `${num(n)} ${!Number.isInteger(n) ? few : r === 1 ? one : r === 2 ? two : r === 3 || r === 4 ? few : many}`
}
export const plSets = (n: number) => pl(n, 'serija', 'seriji', 'serije', 'serij')
export const plWorkouts = (n: number) => pl(n, 'trening', 'treninga', 'treningi', 'treningov')
export const plEx = (n: number) => pl(n, 'vaja', 'vaji', 'vaje', 'vaj')
export const plDays = (n: number) => pl(n, 'dan', 'dneva', 'dni', 'dni')
