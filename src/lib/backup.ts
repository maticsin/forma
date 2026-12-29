import { db, patchKV } from '../db'
const TABLES = ['workouts', 'templates', 'folders', 'exercises', 'exprefs', 'foods', 'entries', 'meals', 'recipes', 'days', 'measures', 'kv'] as const
export async function makeBackup() {
  const data: Record<string, unknown[]> = {}
  for (const t of TABLES) data[t] = await db.table(t).toArray()
  return JSON.stringify({ app: 'forma', v: 1, at: new Date().toISOString(), data })
}
export async function restoreBackup(text: string) {
  const j = JSON.parse(text)
  if (j?.app !== 'forma' || !j.data) throw new Error('To ni varnostna kopija aplikacije Forma.')
  await db.transaction('rw', TABLES.map(t => db.table(t)), async () => {
    for (const t of TABLES) if (Array.isArray(j.data[t])) { await db.table(t).clear(); await db.table(t).bulkPut(j.data[t]) }
  })
}
/** Podatki so samo v telefonu, zato po petih treningih enkrat na mesec opomni na kopijo. */
export const backupDue = (s: { lastBackup?: number; snooze?: number }, workouts: number, now = Date.now()) => workouts >= 5 && now - (s.lastBackup ?? 0) > 30 * 864e5 && now > (s.snooze ?? 0)
/** Na iPhonu odpre meni za deljenje (Shrani v Datoteke), drugje prenese datoteko. */
export async function saveFile(name: string, text: string, type: string) {
  const file = new File([text], name, { type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true } catch (e) { if ((e as Error).name === 'AbortError') return false }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4)
  return true
}
export async function backupNow(day: string) {
  const ok = await saveFile(`forma-${day}.json`, await makeBackup(), 'application/json')
  if (ok) await patchKV('settings', { lastBackup: Date.now() })
  return ok
}
