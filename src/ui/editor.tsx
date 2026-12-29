import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid, useKV, type ExPref } from '../db'
import { lastItem, prevSet, setNos, tidySS, warmups } from '../lib/calc'
import { mmss } from '../lib/date'
import { useLib } from '../lib/exercises'
import { num } from '../lib/fmt'
import { unlockAudio } from '../lib/sound'
import { rest, toast } from '../lib/store'
import { filled, restFor, startRest } from '../lib/workout'
import type { Doc, ExType, SetType, WItem, WSet } from '../types'
import { ExercisePicker, setText } from './ex'
import { Icon, IconBtn, Menu, Seg, Sheet } from './kit'
import { PlateView } from './plates'
import { ExerciseSheet } from '../screens/exercise'

type Field = 'w' | 'r' | 'km' | 'd'
const FIELDS: Record<ExType, Field[]> = { W: ['w', 'r'], B: ['w', 'r'], A: ['w', 'r'], R: ['r'], D: ['d'], C: ['km', 'd'] }
const HEAD = (t: ExType, f: Field) => ({ w: t === 'B' ? '+kg' : t === 'A' ? '−kg' : 'kg', r: 'pon.', km: 'km', d: 'čas' })[f]
const SETS: [SetType, string, string][] = [['N', 'Delovna serija', 'Šteje v volumen in rekorde'], ['W', 'Ogrevalna serija', 'Ne šteje v volumen in rekorde'], ['D', 'Drop serija', 'Zmanjšana teža brez počitka'], ['F', 'Do odpovedi', 'Zadnja ponovitev ni uspela']]
const SSC = ['var(--blue)', 'var(--red)', 'var(--yellow)', 'var(--green)']
const show = (f: Field, v?: number) => (v === undefined ? '' : f === 'd' ? mmss(v) : num(v, 2).replace(/\.(?=\d{3})/g, ''))

export type Mode = 'active' | 'edit' | 'template'
interface Props { doc: Doc; set: (fn: (d: Doc) => Doc) => void; mode: Mode; docId?: string; before?: number; footer?: React.ReactNode; bottom?: React.ReactNode }
interface Focus { i: string; s: string; f: Field }

export function Editor({ doc, set, mode, before, footer, bottom }: Props) {
  const lib = useLib(), settings = useKV('settings')
  const prefs = useLiveQuery(async () => Object.fromEntries((await db.exprefs.toArray()).map(p => [p.id, p])) as Record<string, ExPref>, []) ?? {}
  const [focus, setFocus] = useState<Focus | null>(null), [buf, setBuf] = useState<string | null>(null)
  const [menu, setMenu] = useState<string>(), [setMenuFor, setSetMenu] = useState<[string, string]>(), [pick, setPick] = useState<'add' | { replace: string }>()
  const [info, setInfo] = useState<string>(), [order, setOrder] = useState(false), [restFor_, setRestFor] = useState<string>(), [ssFor, setSsFor] = useState<string>(), [plates, setPlates] = useState<WItem>(), [rpe, setRpe] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)

  const item = (id: string, fn: (i: WItem) => WItem) => set(d => ({ ...d, items: d.items.map(i => (i.id === id ? fn(i) : i)) }))
  const setOf = (iid: string, sid: string, p: Partial<WSet>) => item(iid, i => ({ ...i, sets: i.sets.map(s => (s.id === sid ? { ...s, ...p } : s)) }))
  const typ = (i: WItem) => lib.get(i.ex)?.t ?? 'W'
  const prevOf = (i: WItem) => lastItem(lib.workouts, i.ex, before)?.item

  /** Predlagana vrednost za prazno polje: prejšnji trening, sicer teža iz zadnje vpisane serije. */
  const hint = (i: WItem, k: number, f: Field): number | undefined => {
    const p = prevSet(prevOf(i), i.sets, k)?.[f]
    if (p !== undefined || f !== 'w' || mode === 'template') return p
    return i.sets.slice(0, k).findLast(s => s.w !== undefined && (s.t === 'W') === (i.sets[k].t === 'W'))?.w
  }

  const fItem = focus && doc.items.find(i => i.id === focus.i), fSet = fItem && fItem.sets.find(s => s.id === focus.s)
  useEffect(() => { if (focus && !fSet) setFocus(null) }, [focus, fSet])
  useEffect(() => { if (focus) document.querySelector('.cell.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [focus])

  const open = (i: WItem, s: WSet, f: Field) => { setBuf(null); setFocus({ i: i.id, s: s.id, f }) }
  const type = (k: string) => {
    if (!focus || !fItem || !fSet) return
    let b = buf ?? ''
    if (k === 'del') b = buf === null ? show(focus.f, fSet[focus.f]).replace(/:/g, '').slice(0, -1) : b.slice(0, -1)
    else if (k === ',') { if (focus.f === 'r' || focus.f === 'd' || b.includes(',')) return; b = (b || '0') + ',' }
    else { if (!b.includes(',') && (focus.f === 'w' || focus.f === 'km') && b.length >= 4) return; if (b.replace(',', '').length >= (focus.f === 'r' ? 4 : 6) || (b.split(',')[1]?.length ?? 0) >= 2) return; b = b === '0' ? k : b + k }
    setBuf(b)
    let v: number | undefined
    if (focus.f === 'd') { const p = b.padStart(6, '0'); v = b ? +p.slice(0, 2) * 3600 + +p.slice(2, 4) * 60 + +p.slice(4) : undefined }
    else v = b ? parseFloat(b.replace(',', '.')) : undefined
    setOf(focus.i, focus.s, { [focus.f]: v })
  }
  const step = (dir: 1 | -1) => {
    if (!focus || !fItem || !fSet) return
    const by = focus.f === 'w' ? 2.5 : focus.f === 'r' ? 1 : focus.f === 'd' ? 5 : 0.1
    const from = fSet[focus.f] ?? hint(fItem, fItem.sets.indexOf(fSet), focus.f) ?? 0
    setBuf(null); setOf(focus.i, focus.s, { [focus.f]: Math.max(0, Math.round((from + dir * by) * 100) / 100) })
  }
  const next = () => {
    if (!focus || !fItem || !fSet) return
    const fs = FIELDS[typ(fItem)], k = fs.indexOf(focus.f)
    setBuf(null)
    if (k < fs.length - 1) return setFocus({ ...focus, f: fs[k + 1] })
    if (mode === 'active' && !fSet.done) { void toggle(fItem, fSet) ; setFocus(null); return }
    const n = fItem.sets[fItem.sets.indexOf(fSet) + 1]
    setFocus(n ? { i: fItem.id, s: n.id, f: fs[0] } : null)
  }
  /* fizična tipkovnica na računalniku */
  useEffect(() => {
    if (!focus) return
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input, textarea') || e.metaKey || e.ctrlKey) return
      if (/^\d$/.test(e.key)) type(e.key); else if (e.key === ',' || e.key === '.') type(','); else if (e.key === 'Backspace') type('del')
      else if (e.key === 'Enter' || e.key === 'Tab') next(); else if (e.key === 'Escape') setFocus(null); else return
      e.preventDefault()
    }
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h)
  })

  async function toggle(i: WItem, s: WSet) {
    if (s.done) { setOf(i.id, s.id, { done: false }); return }
    unlockAudio()
    const fill: Partial<WSet> = {}
    for (const f of FIELDS[typ(i)]) { const h = hint(i, i.sets.indexOf(s), f); if (s[f] === undefined && h !== undefined) fill[f] = h }
    const t = typ(i), full = { ...s, ...fill }
    if (!filled(full)) { toast(t === 'D' || t === 'C' ? 'Najprej vpiši čas.' : 'Najprej vpiši ponovitve.'); open(i, s, FIELDS[t].at(-1)!); return }
    setOf(i.id, s.id, { ...fill, done: true, at: Date.now() })
    setFocus(null)
    /* v supersetu počivaš šele po zadnji vaji kroga */
    const idx = doc.items.indexOf(i), n = i.sets.indexOf(s), later = i.ss !== undefined && doc.items.slice(idx + 1).some(x => x.ss === i.ss && x.sets[n] && !x.sets[n].done)
    if (!later && i.sets[n + 1]?.t !== 'D') void startRest(await restFor(i.ex, i, s.t === 'W'))
  }
  const addSet = (i: WItem) => { const e = i.sets.at(-1), l = e?.t === 'W' && mode !== 'template' ? undefined : e; item(i.id, x => ({ ...x, sets: [...x.sets, { id: uid(), t: 'N', w: l?.w, ...(mode === 'template' ? { r: l?.r, d: l?.d, km: l?.km } : {}) }] })) }
  const addEx = (ids: string[]) => {
    set(d => ({ ...d, items: [...d.items, ...ids.map(ex => {
      const p = lastItem(lib.workouts, ex, before)?.item, n = p?.sets.length ?? 3
      return { id: uid(), ex, sets: Array.from({ length: n }, (_, k) => ({ id: uid(), t: p?.sets[k].t ?? 'N', ...(mode === 'template' && p ? { r: p.sets[k].r, d: p.sets[k].d } : {}) })) } as WItem
    })] }))
    setTimeout(() => bodyRef.current?.querySelector('.exb:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }
  const mItem = doc.items.find(i => i.id === menu), rItem = doc.items.find(i => i.id === restFor_), sItem = doc.items.find(i => i.id === ssFor)
  const sm = setMenuFor && doc.items.find(i => i.id === setMenuFor[0]), ss = sm?.sets.find(s => s.id === setMenuFor![1])
  const groups = [...new Set(doc.items.map(i => i.ss).filter(x => x !== undefined))]
  const plateW = fItem && fSet ? fSet.w ?? hint(fItem, fItem.sets.indexOf(fSet), 'w') ?? 0 : 0
  const restDef = (i: WItem) => i.rest ?? prefs[i.ex]?.rest ?? settings?.rest ?? 120

  return <>
    <div className="wobody" ref={bodyRef}>
      <div className="in">
        <input className="namein" value={doc.name} onChange={e => { const v = e.target.value; set(d => ({ ...d, name: v })) }} aria-label="Ime treninga" placeholder="Ime treninga" />
        <textarea className="notein" rows={1} value={doc.note ?? ''} placeholder="Opomba" aria-label="Opomba" onChange={e => { const v = e.target.value; set(d => ({ ...d, note: v || undefined })) }} />
      </div>
      {doc.items.map(i => {
        const x = lib.get(i.ex), t = typ(i), fs = FIELDS[t], prev = prevOf(i), pn = prefs[i.ex]?.note
        const cls = 'sg' + (fs.length === 1 ? ' one' : '') + (mode !== 'active' && fs.length > 1 ? ' nochk' : '')
        const nos = setNos(i.sets)
        return <section key={i.id} className={'exb' + (i.ss !== undefined ? ' ss' : '')} style={i.ss !== undefined ? { ['--ssc' as string]: SSC[groups.indexOf(i.ss) % 4] } : undefined} aria-label={x?.n}>
          <header><button className="nm" onClick={() => setInfo(i.ex)}>{x?.n ?? 'Neznana vaja'}{i.ss !== undefined && <span className="t2">Superset {groups.indexOf(i.ss) + 1}</span>}</button><IconBtn n="more" label={`Možnosti: ${x?.n}`} onClick={() => setMenu(i.id)} /></header>
          {pn && <p className="small mute" style={{ padding: '0 16px 6px' }}>{pn}</p>}
          {i.note !== undefined && <textarea className="notein" rows={1} autoFocus={i.note === ''} value={i.note} placeholder="Opomba k vaji" aria-label="Opomba k vaji" onChange={e => { const v = e.target.value; item(i.id, o => ({ ...o, note: v })) }} onBlur={() => { if (!i.note) item(i.id, o => ({ ...o, note: undefined })) }} />}
          <div className={cls + ' sgh'}><span>Serija</span><span>Prej</span>{fs.map(f => <span key={f}>{HEAD(t, f)}</span>)}<span /></div>
          {i.sets.map((s, k) => {
            const p = prevSet(prev, i.sets, k)
            return <div key={s.id}><div className={cls + (s.done && mode === 'active' ? ' done' : '')}>
              <button className={'no ' + s.t} aria-label={`Serija ${k + 1}, vrsta in brisanje`} onClick={() => setSetMenu([i.id, s.id])}>{nos[k]}</button>
              <button className="pv" disabled={!p} aria-label={p ? `Prevzemi prejšnje: ${setText(t, p)}` : 'Ni prejšnje serije'} onClick={() => p && setOf(i.id, s.id, Object.fromEntries(fs.map(f => [f, p[f]])))}>{p ? setText(t, p) : '–'}</button>
              {fs.map((f, fi) => { const on = focus?.s === s.id && focus.f === f, v = s[f]; return (
                <button key={f} className={'cell' + (on ? ' on' : '') + (v === undefined ? ' ph' : '')} onClick={() => open(i, s, f)} aria-label={`${HEAD(t, f)}, serija ${k + 1}: ${show(f, v) || 'prazno'}`}>
                  {v !== undefined ? (on && buf !== null && f !== 'd' ? buf : show(f, v)) : show(f, hint(i, k, f)) || ' '}{fi === fs.length - 1 && s.rpe ? <small>@{num(s.rpe)}</small> : null}</button>) })}
              {mode === 'active' ? <button className="chk" aria-pressed={!!s.done} aria-label={`Serija ${k + 1} opravljena`} onClick={() => void toggle(i, s)}><Icon n="check" /></button>
                : <button className="chk" style={{ background: 'none', width: 34 }} aria-label={`Odstrani serijo ${k + 1}`} onClick={() => item(i.id, o => ({ ...o, sets: o.sets.filter(q => q.id !== s.id) }))}><Icon n="x" s /></button>}
            </div></div>
          })}
          <button className="addset" onClick={() => addSet(i)}>+ Serija <span className="mute" style={{ fontWeight: 450 }}>· počitek {mmss(restDef(i))}</span></button>
        </section>
      })}
      <div className="in stack" style={{ marginTop: 16 }}>
        {!doc.items.length && <p className="empty">Dodaj prvo vajo. Zadnje teže in ponovitve se izpišejo same.</p>}
        <button className="btn on-bg" onClick={() => setPick('add')}><Icon n="plus" />Dodaj vaje</button>
        {footer}
      </div>
    </div>
    {focus && fItem && fSet ? <div className="kp" role="group" aria-label="Številčnica">
      {['1', '2', '3'].map(k => <button key={k} onClick={() => type(k)}>{k}</button>)}<button className="f" aria-label="Skrij" onClick={() => setFocus(null)}><Icon n="down" /></button>
      {['4', '5', '6'].map(k => <button key={k} onClick={() => type(k)}>{k}</button>)}<div className="pm"><button className="f" aria-label="Zmanjšaj" onClick={() => step(-1)}>−</button><button className="f" aria-label="Povečaj" onClick={() => step(1)}>+</button></div>
      {['7', '8', '9'].map(k => <button key={k} onClick={() => type(k)}>{k}</button>)}
      {focus.f === 'w' && lib.get(fItem.ex)?.e === 'palica' ? <button className="f" onClick={() => setPlates(fItem)}>Plošče</button> : <button className="f" disabled={typ(fItem) === 'C' || typ(fItem) === 'D'} onClick={() => setRpe(true)}>RPE{fSet.rpe ? ' ' + num(fSet.rpe) : ''}</button>}
      <button className="f" disabled={focus.f === 'r' || focus.f === 'd'} onClick={() => type(',')} aria-label="Vejica" style={{ fontSize: 24 }}>,</button><button onClick={() => type('0')}>0</button><button className="f" aria-label="Briši" onClick={() => type('del')}><Icon n="del" /></button><button className="nx" onClick={next}>{mode === 'active' && focus.f === FIELDS[typ(fItem)].at(-1) && !fSet.done ? 'Opravljeno' : 'Naprej'}</button>
    </div> : bottom}

    {pick === 'add' && <ExercisePicker title="Dodaj vaje" onClose={() => setPick(undefined)} onDone={addEx} />}
    {pick && pick !== 'add' && <ExercisePicker title="Zamenjaj vajo" single onClose={() => setPick(undefined)} onDone={([ex]) => item(pick.replace, i => ({ ...i, ex, sets: i.sets.map(s => ({ id: s.id, t: s.t })) }))} />}
    {info && <ExerciseSheet id={info} onClose={() => setInfo(undefined)} />}
    {mItem && <Menu title={lib.get(mItem.ex)?.n ?? 'Vaja'} onClose={() => setMenu(undefined)} items={[
      { n: 'note', label: mItem.note === undefined ? 'Dodaj opombo' : 'Odstrani opombo', on: () => item(mItem.id, i => ({ ...i, note: i.note === undefined ? '' : undefined })) },
      { n: 'timer', label: 'Čas počitka', sub: mmss(restDef(mItem)), on: () => setRestFor(mItem.id) },
      typ(mItem) === 'W' && { n: 'bolt', label: 'Dodaj ogrevalne serije', sub: 'Izračunane iz delovne teže', on: () => {
        const p = prevOf(mItem), w = mItem.sets.find(s => s.t !== 'W' && s.w)?.w ?? p?.sets.find(s => s.t !== 'W')?.w
        if (!w) { toast('Najprej vpiši delovno težo.'); return }
        const wu = warmups(w, settings?.bar ?? 20, lib.get(mItem.ex)?.e === 'palica')
        if (!wu.length) { toast('Teža je prenizka za ogrevalne serije.'); return }
        item(mItem.id, i => ({ ...i, sets: [...wu.map(x => ({ id: uid(), t: 'W' as const, w: x.w, r: x.r })), ...i.sets.filter(s => s.t !== 'W' || s.done)] }))
      } },
      mItem.ss === undefined ? doc.items.length > 1 && { n: 'link', label: 'Poveži v superset', on: () => setSsFor(mItem.id) }
        : { n: 'link', label: 'Odstrani iz superseta', on: () => set(d => { const g = mItem.ss, left = d.items.filter(i => i.ss === g && i.id !== mItem.id); return { ...d, items: d.items.map(i => (i.id === mItem.id || (left.length < 2 && i.ss === g) ? { ...i, ss: undefined } : i)) } }) },
      { n: 'swap', label: 'Zamenjaj vajo', on: () => setPick({ replace: mItem.id }) },
      doc.items.length > 1 && { n: 'up', label: 'Spremeni vrstni red', on: () => setOrder(true) },
      { n: 'trash', label: 'Odstrani vajo', red: true, on: () => { const at = doc.items.indexOf(mItem); set(d => ({ ...d, items: tidySS(d.items.filter(i => i.id !== mItem.id)) })); toast('Vaja je odstranjena.', () => set(d => ({ ...d, items: d.items.some(i => i.id === mItem.id) ? d.items : d.items.toSpliced(at, 0, { ...mItem, ss: undefined }) }))) } },
    ]} />}
    {sm && ss && <Sheet title="Vrsta serije" onClose={() => setSetMenu(undefined)}><div className="list">
      {SETS.map(([k, n, d]) => <button key={k} className="row" onClick={() => { setOf(sm.id, ss.id, { t: k }); setSetMenu(undefined) }}><span className="g"><span className={'t1' + (ss.t === k ? ' b' : '')}>{n}</span><span className="t2">{d}</span></span>{ss.t === k && <Icon n="check" />}</button>)}
      <button className="row neg" onClick={() => { setSetMenu(undefined); item(sm.id, i => ({ ...i, sets: i.sets.filter(s => s.id !== ss.id) })) }}><Icon n="trash" /><span className="g">Izbriši serijo</span></button></div></Sheet>}
    {rItem && <RestSheet v={restDef(rItem)} onClose={() => setRestFor(undefined)} onOk={async v => { item(rItem.id, i => ({ ...i, rest: v })); await db.exprefs.put({ ...(prefs[rItem.ex] ?? { id: rItem.ex }), rest: v }) }} />}
    {sItem && <Sheet title="Superset z vajo" onClose={() => setSsFor(undefined)}><div className="list">{doc.items.filter(i => i.id !== sItem.id).map(i => <button key={i.id} className="row" onClick={() => {
      setSsFor(undefined)
      set(d => { const g = i.ss ?? Math.max(0, ...d.items.map(x => x.ss ?? 0)) + 1, me = d.items.find(x => x.id === sItem.id)!, others = d.items.filter(x => x.id !== me.id).map(x => (x.id === i.id ? { ...x, ss: g } : x))
        const at = others.findLastIndex(x => x.ss === g); const before_ = d.items.indexOf(me) < d.items.findIndex(x => x.id === i.id) && i.ss === undefined
        others.splice(before_ ? at : at + 1, 0, { ...me, ss: g }); return { ...d, items: others } })
    }}><span className="g">{lib.get(i.ex)?.n}</span>{i.ss !== undefined && <span className="mute small">Superset {groups.indexOf(i.ss) + 1}</span>}</button>)}</div></Sheet>}
    {order && <Sheet title="Vrstni red" onClose={() => setOrder(false)}><div className="list">{doc.items.map((i, k) => { const mv = (n: number) => set(d => { const a = [...d.items], [m] = a.splice(k, 1); a.splice(k + n, 0, m); return { ...d, items: a } }); return (
      <div key={i.id} className="row" style={{ paddingBlock: 4 }}><span className="g">{lib.get(i.ex)?.n}</span><button className="icb" disabled={!k} aria-label="Višje" onClick={() => mv(-1)}><Icon n="up" /></button><button className="icb" disabled={k === doc.items.length - 1} aria-label="Nižje" onClick={() => mv(1)}><Icon n="dn" /></button></div>) })}</div></Sheet>}
    {plates && fItem && fSet && <Sheet title={`${num(plateW, 2)} kg`} onClose={() => setPlates(undefined)}><PlateView total={plateW} bar={settings?.bar ?? 20} /></Sheet>}
    {rpe && focus && fSet && <Sheet title="RPE, občutek napora" onClose={() => setRpe(false)}><div className="wrap">{[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(v => <button key={v} className="chip" aria-pressed={fSet.rpe === v} onClick={() => { setOf(focus.i, focus.s, { rpe: fSet.rpe === v ? undefined : v }); setRpe(false) }}>{num(v)}</button>)}</div>
      <p className="small mute" style={{ marginTop: 12 }}>10 pomeni, da ne bi zmogel niti ene ponovitve več, 8 pomeni še dve v rezervi.</p></Sheet>}
  </>
}
export function RestSheet({ v, onOk, onClose }: { v: number; onOk: (v: number) => void; onClose: () => void }) {
  const [s, set] = useState(v)
  return <Sheet title="Čas počitka" onClose={onClose}><p className="big" style={{ textAlign: 'center', margin: '8px 0 16px' }}>{s ? mmss(s) : 'Brez'}</p>
    <Seg label="Prilagodi" v="" set={k => set(x => Math.max(0, Math.min(600, x + +k)))} opts={[['-30', '−30 s'], ['-15', '−15 s'], ['15', '+15 s'], ['30', '+30 s']]} />
    <div className="wrap" style={{ marginTop: 14, justifyContent: 'center' }}>{[0, 60, 90, 120, 180, 240].map(x => <button key={x} className="chip" aria-pressed={s === x} onClick={() => set(x)}>{x ? mmss(x) : 'Brez'}</button>)}</div>
    <div className="acts"><button className="btn" onClick={() => { onClose(); onOk(s) }}>Shrani</button></div></Sheet>
}
export const skipRest = () => rest.set(null)
export const addRest = (d: number) => rest.set(r => (r ? { end: Math.max(Date.now(), r.end + d * 1000), total: Math.max(1, r.total + d) } : r))
