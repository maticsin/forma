import { addDays } from './date'

/** Aplikacija nima strežnika: mnenje je navadno besedilo, ki ga uporabnik sam pošlje osebi, ki ga je povabila. */
export interface Answers { good?: string; bad?: string; keep?: string; pay?: string }
export interface Usage { days: number; active: number; workouts: number }

/** Koliko dni od zadnjih 28 ima kakšen vnos. Vsebine vnosov ne vsebuje. */
export function usage(since: number, today: string, days: string[], workouts: string[], now = Date.now()): Usage {
  const from = addDays(today, -27), inRange = (d: string) => d >= from && d <= today
  return { days: Math.max(1, Math.floor((now - since) / 864e5) + 1), active: new Set([...days, ...workouts].filter(inRange)).size, workouts: workouts.filter(inRange).length }
}
export const usageText = (u: Usage) => `Dan uporabe: ${u.days}. V zadnjih 28 dneh: dni z vnosom ${u.active}, treningov ${u.workouts}.`
export function feedbackText(a: Answers, meta: string, u?: Usage) {
  const l = ['Mnenje o aplikaciji Forma', a.good?.trim() && `Všeč mi je: ${a.good.trim()}`, a.bad?.trim() && `Moti me ali ne deluje: ${a.bad.trim()}`, a.keep && `Bi jo uporabljal(a) naprej: ${a.keep}`, a.pay && `Enkratno bi plačal(a): ${a.pay}`, u && usageText(u), meta]
  return l.filter(Boolean).join('\n\n')
}
/** Za mnenje vpraša dvakrat: po enem tednu in po štirih. */
export const askStage = (since: number | undefined, now = Date.now()) => { const d = since ? (now - since) / 864e5 : 0; return d >= 28 ? 2 : d >= 7 ? 1 : 0 }
