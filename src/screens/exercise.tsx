import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { REC_NAME, counts, e1rm, records, setNos, setScores, setVol, type RecKind } from '../lib/calc'
import { fromKey, mmss, shortDay } from '../lib/date'
import { EQUIP, MUSCLES, TYPES, useLib } from '../lib/exercises'
import { num, plSets } from '../lib/fmt'
import { Demo } from '../figure/Figure'
import { Chart } from '../ui/chart'
import { ExerciseForm, setText } from '../ui/ex'
import { active, toast } from '../lib/store'
import { Confirm, Icon, Seg, Sheet } from '../ui/kit'

const recVal = (k: RecKind, v: number) => (k === 'd' ? mmss(v) : k === 'km' ? num(v, 2) + ' km' : k === 'reps' ? num(v) : num(v, 1) + ' kg')
export function ExerciseSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const lib = useLib(), x = lib.get(id), pref = useLiveQuery(() => db.exprefs.get(id), [id])
  const [tab, setTab] = useState<'o' | 'z' | 'g'>('o'), [del, setDel] = useState(false), [edit, setEdit] = useState(false), [metric, setMetric] = useState<string>()
  const hist = useMemo(() => lib.workouts.filter(w => w.items.some(i => i.ex === id)).sort((a, b) => b.start - a.start), [lib.workouts, id])
  if (!x) return null
  const recs = records(hist, id, x.t)
  const metrics: [string, string][] = x.t === 'W' ? [['rm', '1RM'], ['w', 'Teža'], ['tot', 'Volumen'], ['reps', 'Ponovitve']] : x.t === 'D' ? [['d', 'Čas']] : x.t === 'C' ? [['km', 'Razdalja'], ['d', 'Čas']] : [['reps', 'V seriji'], ['treps', 'Skupaj']]
  const met = metric ?? metrics[0][0]
  const pts = [...hist].reverse().map(w => {
    const sets = w.items.filter(i => i.ex === id).flatMap(i => i.sets).filter(counts)
    const y = met === 'tot' ? sets.reduce((s, q) => s + setVol(x.t, q), 0) : met === 'treps' ? sets.reduce((s, q) => s + (q.r ?? 0), 0) : met === 'reps' ? Math.max(0, ...sets.map(s => s.r ?? 0)) : Math.max(0, ...sets.map(s => setScores(x.t, s)[met as RecKind] ?? 0))
    return { x: fromKey(w.day).getTime() / 864e5, y: met === 'd' ? y / 60 : y, label: shortDay(w.day) }
  }).filter(p => p.y > 0)
  const put = (p: object) => db.exprefs.put({ ...(pref ?? { id }), ...p })
  return <Sheet full title={x.n} onClose={onClose} action={<button className="icb" aria-label={pref?.fav ? 'Odstrani iz priljubljenih' : 'Dodaj med priljubljene'} aria-pressed={!!pref?.fav} style={pref?.fav ? { color: 'var(--yellow)' } : undefined} onClick={() => put({ fav: pref?.fav ? 0 : 1 })}><Icon n="star" /></button>}>
    <Seg label="Pogled" v={tab} set={setTab} opts={[['o', 'O vaji'], ['z', 'Zgodovina'], ['g', 'Napredek']]} />
    <div style={{ height: 14 }} />
    {tab === 'o' && <div className="stack">
      <Demo key={x.id} x={x} />
      <p><b>{MUSCLES[x.m]}</b>{x.s.length ? <span className="mute"> · pomagajo {x.s.map(s => MUSCLES[s].toLowerCase()).join(', ')}</span> : null}<span className="t2">{EQUIP[x.e]} · {TYPES[x.t].toLowerCase()}</span></p>
      {x.c.length > 0 && <ol className="cues">{x.c.map((c, i) => <li key={i} lang={x.x || x.custom ? 'sl' : 'en'}>{c}</li>)}</ol>}
      <label className="fld"><span>Stalna opomba, vidna pri vsakem treningu</span><textarea className="inp" key={pref ? 'y' : 'n'} defaultValue={pref?.note ?? ''} placeholder="npr. sedež na 4, ozek prijem" onBlur={e => { const v = e.target.value.trim(); if (v !== (pref?.note ?? '')) void put({ note: v || undefined }) }} /></label>
      {x.custom && <button className="btn sec2" onClick={() => setEdit(true)}><Icon n="edit" s />Uredi vajo</button>}
      {x.custom && <button className="btn warn" onClick={async () => {
        const has = (d?: { items: { ex: string }[] } | null) => !!d?.items.some(i => i.ex === id)
        if (hist.length || has(active.get()) || (await db.templates.toArray()).some(has)) toast('Vaja je v zgodovini ali predlogi, zato je ni mogoče izbrisati.'); else setDel(true)
      }}>Izbriši vajo</button>}
    </div>}
    {tab === 'z' && (hist.length ? <div className="stack">{hist.slice(0, 60).map(w => <div key={w.id}><p className="b">{w.name}</p><p className="t2">{shortDay(w.day)}</p>
      {w.items.filter(i => i.ex === id).map(i => <div key={i.id}>{i.sets.map((s, k) => <p key={s.id} style={{ display: 'flex', gap: 10 }}><span className="mute n" style={{ width: 20 }}>{setNos(i.sets)[k]}</span><span className="g">{setText(x.t, s)}{s.rpe ? <span className="mute"> @{num(s.rpe)}</span> : null}</span>{x.t === 'W' && counts(s) && <span className="mute small">1RM {num(e1rm(s.w ?? 0, s.r ?? 0), 0)}</span>}</p>)}{i.note && <p className="t2">{i.note}</p>}</div>)}</div>)}</div>
      : <p className="empty">Te vaje še nimaš v zgodovini.</p>)}
    {tab === 'g' && (hist.length ? <div className="stack">
      {metrics.length > 1 && <Seg label="Merilo" v={met} set={setMetric} opts={metrics} />}
      {pts.length > 1 ? <Chart title={metrics.find(m => m[0] === met)![1]} pts={pts} unit={met === 'km' ? 'km' : met === 'd' ? 'min' : met === 'reps' || met === 'treps' ? 'pon.' : 'kg'} /> : <p className="small mute">Graf se izriše po dveh treningih s to vajo.</p>}
      <h2>Rekordi</h2><div className="list">{(Object.keys(recs) as RecKind[]).map(k => <div className="row" key={k}><span className="g"><span className="t1">{REC_NAME[k]}</span><span className="t2">{shortDay(recs[k]!.day)}{k === 'rm' || k === 'vol' ? ` · ${num(recs[k]!.w, 2)} kg × ${recs[k]!.r}` : ''}</span></span><b className="n">{recVal(k, recs[k]!.v)}</b></div>)}
        <div className="row"><span className="g">Opravljeno</span><b className="n">{plSets(hist.reduce((s, w) => s + w.items.filter(i => i.ex === id).reduce((n, i) => n + i.sets.filter(counts).length, 0), 0))}</b></div></div></div>
      : <p className="empty">Rekordi in graf se pojavijo po prvem treningu s to vajo.</p>)}
    {del && <Confirm title={`Izbrišem vajo ${x.n}?`} yes="Izbriši" onClose={() => setDel(false)} onYes={() => { onClose(); void db.exercises.delete(id); void db.exprefs.delete(id); toast('Vaja je izbrisana.', () => void db.exercises.put(x)) }} />}
    {edit && <ExerciseForm init={x} onClose={() => setEdit(false)} />}
  </Sheet>
}
export { recVal }
