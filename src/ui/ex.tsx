import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../db'
import { EQUIP, MUSCLES, TYPES, searchEx, useLib } from '../lib/exercises'
import { lastItem } from '../lib/calc'
import { num } from '../lib/fmt'
import type { Exercise, ExType, WSet } from '../types'
import { Thumb } from '../figure/Figure'
import { Find, Icon, Sheet } from './kit'
import { mmss, relDay } from '../lib/date'

export { Thumb }
/** 82,5 kg × 8 */
export function setText(t: ExType, s?: WSet) {
  if (!s) return '–'
  switch (t) {
    case 'W': return `${num(s.w ?? 0, 2)} kg × ${s.r ?? 0}`
    case 'B': return s.w ? `+${num(s.w, 2)} kg × ${s.r ?? 0}` : `${s.r ?? 0} pon.`
    case 'A': return `−${num(s.w ?? 0, 2)} kg × ${s.r ?? 0}`
    case 'R': return `${s.r ?? 0} pon.`
    case 'D': return mmss(s.d ?? 0)
    case 'C': return [s.km ? num(s.km, 2) + ' km' : '', s.d ? mmss(s.d) : ''].filter(Boolean).join(' · ') || '–'
  }
}
export function ExerciseList({ onPick, picked, auto }: { onPick: (x: Exercise) => void; picked?: string[]; auto?: boolean }) {
  const lib = useLib(), [q, setQ] = useState(''), [m, setM] = useState<string>(), [e, setE] = useState<string>(), [all, setAll] = useState(false), [n, setN] = useState(60), [mk, setMk] = useState(false)
  const favs = useLiveQuery(() => db.exprefs.filter(p => p.fav === 1).toArray(), [])
  const fs = new Set(favs?.map(f => f.id))
  let res = searchEx(lib.list, q, m, e, all)
  if (!q && fs.size) res = [...res.filter(x => fs.has(x.id)), ...res.filter(x => !fs.has(x.id))]
  const mus = Object.keys(MUSCLES).filter(k => k !== 'drugo')
  return <>
    <div className="cols" style={{ marginBottom: 10 }}><Find v={q} set={s => { setQ(s); setN(60) }} ph="Išči vajo, mišico ali opremo" auto={auto} /></div>
    <div className="chips" style={{ marginBottom: 7 }} role="group" aria-label="Mišica">{mus.map(k => <button key={k} className="chip" aria-pressed={m === k} onClick={() => { setM(m === k ? undefined : k); if (k === 'raztezanje') setAll(true); setN(60) }}>{MUSCLES[k]}</button>)}</div>
    <div className="chips" style={{ marginBottom: 12 }} role="group" aria-label="Oprema">{Object.keys(EQUIP).filter(k => k !== 'kardio').map(k => <button key={k} className="chip" aria-pressed={e === k} onClick={() => { setE(e === k ? undefined : k); setN(60) }}>{EQUIP[k]}</button>)}</div>
    <div className="list">
      {res.slice(0, n).map(x => { const l = lastItem(lib.workouts, x.id), on = picked?.includes(x.id); return (
        <button key={x.id} className="row" onClick={() => onPick(x)} aria-pressed={picked ? on : undefined}><Thumb x={x} />
          <span className="g"><span className="t1 b">{x.n}{fs.has(x.id) ? ' ★' : ''}</span><span className="t2">{MUSCLES[x.m]} · {EQUIP[x.e]}{l ? ` · ${relDay(l.w.day).toLowerCase()}` : ''}</span></span>
          {picked && <span className={'chk'} style={on ? { background: 'var(--green)', color: '#fff' } : undefined}>{on && <Icon n="check" />}</span>}</button>) })}
      {res.length > n && <button className="row link" style={{ justifyContent: 'center', margin: 0 }} onClick={() => setN(n + 100)}>Pokaži več</button>}
      {!all && !q && <button className="row" onClick={() => setAll(true)}><span className="g"><span className="t1 link" style={{ padding: 0 }}>Pokaži celotno knjižnico</span><span className="t2">Še 770 vaj z angleškimi navodili</span></span></button>}
      <button className="row" onClick={() => setMk(true)}><Icon n="plus" /><span className="g">{q && !res.length ? `Ustvari vajo »${q}«` : 'Ustvari svojo vajo'}</span></button>
    </div>
    {mk && <ExerciseForm init={{ n: q, m }} onClose={() => setMk(false)} onDone={onPick} />}
  </>
}
export function ExerciseForm({ init, onClose, onDone }: { init?: Partial<Exercise>; onClose: () => void; onDone?: (x: Exercise) => void }) {
  const [n, setN] = useState(init?.n ?? ''), [t, setT] = useState<ExType>(init?.t ?? 'W'), [m, setM] = useState(init?.m ?? 'prsi'), [e, setE] = useState(init?.e ?? 'palica'), [c, setC] = useState(init?.c?.join('\n') ?? '')
  return <Sheet title={init?.id ? 'Uredi vajo' : 'Nova vaja'} onClose={onClose}><div className="stack">
    <label className="fld"><span>Ime</span><input className="inp" value={n} onChange={v => setN(v.target.value)} autoFocus /></label>
    <label className="fld"><span>Kaj beležiš</span><select className="inp" value={t} onChange={v => setT(v.target.value as ExType)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <div className="cols"><label className="fld"><span>Mišica</span><select className="inp" value={m} onChange={v => setM(v.target.value)}>{Object.entries(MUSCLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="fld"><span>Oprema</span><select className="inp" value={e} onChange={v => setE(v.target.value)}>{Object.entries(EQUIP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label></div>
    <label className="fld"><span>Navodila (neobvezno)</span><textarea className="inp" value={c} onChange={v => setC(v.target.value)} /></label>
    <button className="btn" disabled={!n.trim()} onClick={async () => {
      const x: Exercise = { s: [], a: '', ...init, id: init?.id ?? 'u_' + uid(), n: n.trim(), t, m, e, c: c.split('\n').map(s => s.trim()).filter(Boolean), custom: 1 }
      await db.exercises.put(x); onClose(); onDone?.(x)
    }}>Shrani vajo</button></div></Sheet>
}
export function ExercisePicker({ title, single, onDone, onClose }: { title: string; single?: boolean; onDone: (ids: string[]) => void; onClose: () => void }) {
  const [sel, setSel] = useState<string[]>([])
  return <Sheet title={title} full onClose={onClose} action={!single && sel.length > 0 ? <button className="btn fit lo" onClick={() => { onClose(); onDone(sel) }}>Dodaj ({sel.length})</button> : undefined}>
    <ExerciseList picked={single ? undefined : sel} onPick={x => { if (single) { onClose(); onDone([x.id]) } else setSel(s => (s.includes(x.id) ? s.filter(i => i !== x.id) : [...s, x.id])) }} /></Sheet>
}
