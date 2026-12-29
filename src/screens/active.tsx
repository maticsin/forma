import { useEffect, useRef, useState } from 'react'
import { useKV } from '../db'
import { counts, newRecords, REC_NAME, setVol, volume } from '../lib/calc'
import { mmss, dur } from '../lib/date'
import { typeOf, useLib } from '../lib/exercises'
import { int, plSets } from '../lib/fmt'
import { beep, keepAwake } from '../lib/sound'
import { active, rest, toast, useStore, workoutOpen } from '../lib/store'
import { finishWorkout, saveAsTemplate, shape } from '../lib/workout'
import type { ActiveWorkout, Doc, Workout } from '../types'
import { db } from '../db'
import { Editor, RestSheet, addRest, skipRest } from '../ui/editor'
import { Confirm, Icon, IconBtn, Sheet, useNow } from '../ui/kit'
import { recVal } from './exercise'

/** Čas počitka teče iz ure, ne iz števca, zato je pravilen tudi po preklopu aplikacij. */
export function RestWatcher() {
  const r = useStore(rest), a = useStore(active), s = useKV('settings')
  useEffect(() => {
    if (!r) return
    const left = r.end - Date.now()
    if (left < -3000) { rest.set(null); return }
    const t = setTimeout(() => { if (Date.now() - r.end > 3000) { rest.set(null); return } if (s?.sound !== false) beep(); rest.set(null); toast('Počitek je končan. Naslednja serija!') }, Math.max(0, left))
    return () => clearTimeout(t)
  }, [r, s?.sound])
  useEffect(() => {
    const f = () => void keepAwake(!!a && s?.awake !== false)
    f(); document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [!!a, s?.awake])
  return null
}
export function MiniBar() {
  const a = useStore(active), open = useStore(workoutOpen), r = useStore(rest), now = useNow(500, !!a && !open)
  if (!a || open) return null
  return <button className="mini" onClick={() => workoutOpen.set(true)}><Icon n="lift" /><span className="g"><span className="t1 b">{a.name || 'Trening'}</span></span><span className="n">{r && r.end > now ? `Počitek ${mmss((r.end - now) / 1000)}` : mmss((now - a.start) / 1000)}</span><Icon n="up" s /></button>
}
function RestBar() {
  const r = useStore(rest), now = useNow(200, !!r)
  if (!r) return null
  const left = Math.max(0, r.end - now)
  return <div className="restbar" role="timer" aria-label="Počitek"><span className="fill" style={{ transform: `scaleX(${Math.min(1, left / 1000 / r.total)})` }} />
    <button className="btn sec2 lo fit" onClick={() => addRest(-15)}>−15</button><b>{mmss(Math.ceil(left / 1000))}</b><button className="btn sec2 lo fit" onClick={() => addRest(15)}>+15</button><button className="btn lo fit" onClick={skipRest}>Preskoči</button></div>
}
export function ActiveScreen() {
  const a = useStore(active), open = useStore(workoutOpen), now = useNow(1000, open && !!a)
  const [ask, setAsk] = useState<'finish' | 'cancel' | 'rest'>(), [done, setDone] = useState<{ w: Workout; plan: Doc; tplChanged: boolean }>()
  const orig = useRef<string>(undefined)
  useEffect(() => { orig.current = undefined; if (a?.tpl) void db.templates.get(a.tpl).then(t => { orig.current = t && shape(t) }) }, [a?.id])
  if (done) return <Summary {...done} onClose={() => setDone(undefined)} />
  if (!a || !open) return null
  const undone = a.items.flatMap(i => i.sets).filter(s => !s.done).length, ok = a.items.flatMap(i => i.sets).filter(s => s.done).length
  const finish = async () => {
    const before = orig.current, r = await finishWorkout(active.get()!)
    if (!r) { toast('Označi vsaj eno opravljeno serijo.'); return }
    workoutOpen.set(false); setDone({ ...r, tplChanged: !!r.w.tpl && before !== undefined && before !== shape(r.plan) })
  }
  return <div className="wo" role="dialog" aria-label="Trening v teku">
    <div className="wohead"><IconBtn n="down" label="Pomanjšaj trening" onClick={() => workoutOpen.set(false)} /><IconBtn n="timer" label="Zaženi počitek" onClick={() => setAsk('rest')} /><span className="mid">{mmss((now - a.start) / 1000)}</span><button className="btn go fit lo" onClick={() => (undone || !ok ? setAsk('finish') : void finish())}>Zaključi</button></div>
    <Editor mode="active" doc={a} set={fn => active.set(o => (o ? ({ ...o, ...fn(o) } as ActiveWorkout) : o))} before={a.start} bottom={<RestBar />}
      footer={<button className="btn warn" onClick={() => setAsk('cancel')}>Zavrzi trening</button>} />
    {ask === 'cancel' && <Confirm title="Zavržem trening?" text="Vnesene serije tega treninga se ne bodo shranile." yes="Zavrzi" onClose={() => setAsk(undefined)} onYes={() => { active.set(null); rest.set(null); workoutOpen.set(false) }} />}
    {ask === 'finish' && (ok ? <Confirm title="Zaključim trening?" danger={false} text={`Neoznačene serije (${undone}) se ne bodo shranile.`} yes="Zaključi trening" onClose={() => setAsk(undefined)} onYes={() => void finish()} />
      : <Confirm title="Ni opravljenih serij" text="S kljukico označi opravljene serije ali pa trening zavrzi." yes="Zavrzi trening" onClose={() => setAsk(undefined)} onYes={() => { active.set(null); rest.set(null); workoutOpen.set(false) }} />)}
    {ask === 'rest' && <RestSheet v={120} onClose={() => setAsk(undefined)} onOk={v => rest.set(v ? { end: Date.now() + v * 1000, total: v } : null)} />}
  </div>
}
export function Totals({ w }: { w: Workout }) {
  const lib = useLib(), v = volume(w.items, typeOf(lib)), km = w.items.flatMap(i => i.sets).reduce((s, x) => s + (x.km ?? 0), 0)
  return <div className="stat3"><div><b>{dur(w.end - w.start)}</b><span className="t2">trajanje</span></div><div><b>{v || !km ? int(v) + ' kg' : km.toFixed(1).replace('.', ',') + ' km'}</b><span className="t2">{v || !km ? 'volumen' : 'razdalja'}</span></div><div><b>{w.items.reduce((s, i) => s + i.sets.filter(counts).length, 0)}</b><span className="t2">delovnih serij</span></div></div>
}
function Summary({ w, plan, tplChanged, onClose }: { w: Workout; plan: Doc; tplChanged: boolean; onClose: () => void }) {
  const lib = useLib(), forgot = Date.now() - w.end > 6e5, prs = newRecords(w, lib.workouts, typeOf(lib)), [saved, setSaved] = useState(false)
  const n = lib.workouts.filter(x => x.id !== w.id).length + 1
  const best = (i: Workout['items'][0]) => { const t = lib.get(i.ex)?.t ?? 'W'; return i.sets.filter(counts).sort((a, b) => setVol(t, b) - setVol(t, a) || (b.r ?? 0) - (a.r ?? 0))[0] }
  return <Sheet title={`Trening št. ${n} opravljen`} onClose={onClose}><div className="stack">
    <p className="mute">{w.name}</p><Totals w={w} />{forgot && <p className="small mute">Trening je ostal odprt, zato je konec zapisan ob zadnji seriji. Čas lahko popraviš v zgodovini.</p>}
    {prs.length > 0 && <div className="stack" style={{ gap: 8 }}><h2>Novi rekordi</h2>{prs.map((p, i) => <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="badge"><Icon n="trophy" s />{recVal(p.kind, p.v)}</span><span className="g"><span className="t1">{lib.get(p.ex)?.n}</span><span className="t2">{REC_NAME[p.kind]}, prej {recVal(p.kind, p.old)}</span></span></div>)}</div>}
    <div>{w.items.map(i => <p key={i.id} style={{ display: 'flex', gap: 10, padding: '4px 0' }}><span className="g">{lib.get(i.ex)?.n}</span><span className="mute">{plSets(i.sets.length)}{best(i)?.w ? ` · do ${best(i).w!.toString().replace('.', ',')} kg` : ''}</span></p>)}</div>
    {(tplChanged || !w.tpl) && !saved && <button className="btn sec2" onClick={async () => { await saveAsTemplate(w.tpl ? plan : w, w.tpl); setSaved(true); toast(w.tpl ? 'Predloga je posodobljena.' : 'Shranjeno med predloge.') }}>{w.tpl ? 'Posodobi predlogo s temi spremembami' : 'Shrani kot predlogo'}</button>}
    <button className="btn" onClick={onClose}>Končano</button></div></Sheet>
}
