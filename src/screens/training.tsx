import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, uid } from '../db'
import { MONTHS, DOW, addDays, clock, dayDiff, dayKey, dur, fromKey, relDay, shortDay } from '../lib/date'
import { typeOf, useLib } from '../lib/exercises'
import { int, pl, plEx, plSets } from '../lib/fmt'
import { counts, volume } from '../lib/calc'
import { PROGRAMS, toItems } from '../lib/programs'
import { active, back, go, toast, useStore, workoutOpen } from '../lib/store'
import { cloneItems, saveAsTemplate, startTemplate, startWorkout } from '../lib/workout'
import type { Doc, Template, Workout } from '../types'
import { Editor } from '../ui/editor'
import { ExerciseList, setText } from '../ui/ex'
import { Confirm, Icon, IconBtn, Menu, Seg, Sheet, TextSheet } from '../ui/kit'
import { ExerciseSheet } from './exercise'
import { Totals } from './active'

export function TrainingPage({ tab = 'zacni' }: { tab?: string }) {
  const [info, setInfo] = useState<string>()
  return <div className="page" key={tab}><div className="head"><h1>Trening</h1></div>
    <Seg label="Del" v={tab} set={t => go('trening/' + t, true)} opts={[['zacni', 'Začni'], ['zgodovina', 'Zgodovina'], ['vaje', 'Vaje']]} />
    {tab === 'zacni' && <Start />}
    {tab === 'zgodovina' && <History />}
    {tab === 'vaje' && <ExerciseList onPick={x => setInfo(x.id)} />}
    {info && <ExerciseSheet id={info} onClose={() => setInfo(undefined)} />}
  </div>
}

function Start() {
  const lib = useLib(), a = useStore(active)
  const tpls = useLiveQuery(() => db.templates.orderBy('order').toArray(), []), folders = useLiveQuery(() => db.folders.orderBy('order').toArray(), [])
  const [sel, setSel] = useState<Template>(), [menu, setMenu] = useState<Template>(), [move, setMove] = useState<Template>(), [del, setDel] = useState<Template>(), [prog, setProg] = useState(false), [nf, setNf] = useState(false), [fm, setFm] = useState<string>(), [ren, setRen] = useState<string>(), [closed, setClosed] = useState<string[]>([])
  if (!tpls || !folders) return null
  const card = (t: Template) => <div className="tpl" key={t.id}><button className="go1" onClick={() => setSel(t)}><span className="b">{t.name}</span><span className="t2">{t.items.map(i => lib.get(i.ex)?.n.replace(/ \(.*/, '')).join(', ') || 'Brez vaj'}</span><span className="t2">{t.used ? relDay(dayKey(t.used)) : plEx(t.items.length)}</span></button><IconBtn n="more" label={`Možnosti: ${t.name}`} onClick={() => setMenu(t)} /></div>
  const loose = tpls.filter(t => !t.folder || !folders.some(f => f.id === t.folder)), F = folders.find(f => f.id === fm)
  return <>
    <button className="btn" onClick={() => (a ? workoutOpen.set(true) : startWorkout())}>{a ? 'Nadaljuj trening' : 'Začni prazen trening'}</button>
    <div className="sec"><h2>Predloge</h2><span style={{ display: 'flex' }}><IconBtn n="folder" label="Nova mapa" onClick={() => setNf(true)} /><IconBtn n="plus" label="Nova predloga" onClick={() => go('predloga/nova')} /></span></div>
    {loose.length > 0 && <div className="tplg">{loose.map(card)}</div>}
    {!tpls.length && <div className="card empty">Predlog imaš lahko, kolikor hočeš. Sestavi svojo ali začni s pripravljenim programom.<button className="btn sec2" onClick={() => go('predloga/nova')}>Sestavi predlogo</button></div>}
    {folders.map(f => { const l = tpls.filter(t => t.folder === f.id), shut = closed.includes(f.id); return <section key={f.id}>
      <div className="sec"><button style={{ display: 'flex', gap: 6, alignItems: 'center', minHeight: 40 }} aria-expanded={!shut} onClick={() => setClosed(c => (shut ? c.filter(x => x !== f.id) : [...c, f.id]))}><Icon n={shut ? 'next' : 'down'} s /><h2>{f.name}</h2><span className="mute small">{l.length}</span></button><IconBtn n="more" label={`Možnosti mape ${f.name}`} onClick={() => setFm(f.id)} /></div>
      {!shut && (l.length ? <div className="tplg">{l.map(card)}</div> : <p className="small mute">Mapa je prazna.</p>)}</section> })}
    <button className="btn on-bg" style={{ marginTop: 20 }} onClick={() => setProg(true)}>Pripravljeni programi</button>

    {sel && <Sheet title={sel.name} onClose={() => setSel(undefined)}>{sel.note && <p className="mute" style={{ marginBottom: 10 }}>{sel.note}</p>}<DocLines d={sel} plan /><div className="acts"><button className="btn" onClick={() => { setSel(undefined); startTemplate(sel, lib.workouts) }}>Začni trening</button><button className="btn sec2" onClick={() => { setSel(undefined); go('predloga/' + sel.id) }}>Uredi</button></div></Sheet>}
    {menu && <Menu title={menu.name} onClose={() => setMenu(undefined)} items={[
      { n: 'edit', label: 'Uredi', on: () => go('predloga/' + menu.id) },
      { n: 'copy', label: 'Podvoji', on: () => void db.templates.put({ ...menu, id: uid(), name: menu.name + ' (kopija)', items: cloneItems(menu.items), order: menu.order + 0.5, used: undefined }) },
      { n: 'folder', label: 'Premakni v mapo', on: () => setMove(menu) },
      { n: 'trash', label: 'Izbriši', red: true, on: () => setDel(menu) }]} />}
    {move && <Menu title="Premakni v mapo" onClose={() => setMove(undefined)} items={[{ n: 'x', label: 'Brez mape', on: () => void db.templates.update(move.id, { folder: undefined }) }, ...folders.map(f => ({ n: 'folder', label: f.name, on: () => void db.templates.update(move.id, { folder: f.id }) })), { n: 'plus', label: 'Nova mapa', on: () => setNf(true) }]} />}
    {del && <Confirm title={`Izbrišem predlogo ${del.name}?`} text="Opravljeni treningi ostanejo v zgodovini." yes="Izbriši" onClose={() => setDel(undefined)} onYes={() => void db.templates.delete(del.id)} />}
    {nf && <TextSheet title="Nova mapa" ph="Ime mape" onClose={() => setNf(false)} onOk={n => void db.folders.put({ id: uid(), name: n, order: Date.now() })} />}
    {F && <Menu title={F.name} onClose={() => setFm(undefined)} items={[{ n: 'edit', label: 'Preimenuj', on: () => setRen(F.id) }, { n: 'trash', label: 'Izbriši mapo', sub: 'Predloge ostanejo', red: true, on: () => void db.transaction('rw', db.folders, db.templates, async () => { await db.folders.delete(F.id); await db.templates.where('folder').equals(F.id).modify({ folder: undefined }) }) }]} />}
    {ren && <TextSheet title="Preimenuj mapo" init={folders.find(f => f.id === ren)?.name} ph="Ime mape" onClose={() => setRen(undefined)} onOk={n => void db.folders.update(ren, { name: n })} />}
    {prog && <Sheet title="Pripravljeni programi" onClose={() => setProg(false)}><p className="mute small" style={{ marginBottom: 10 }}>Program se doda kot mapa s predlogami, ki jih lahko poljubno spremeniš.</p><div className="list">{PROGRAMS.map(p => <button key={p.n} className="row" onClick={async () => {
      setProg(false); const id = uid(), now = Date.now()
      await db.transaction('rw', db.folders, db.templates, async () => { await db.folders.put({ id, name: p.n.split(',')[0], order: now }); await db.templates.bulkPut(p.days.map((d, i) => ({ id: uid(), name: d.n, folder: id, order: now + i, items: toItems(d.ex) }))) })
      toast('Program je dodan med predloge.')
    }}><span className="g"><span className="t1 b">{p.n}</span><span className="t2">{p.d}: {p.days.map(d => d.n).join(', ')}</span></span><Icon n="plus" /></button>)}</div></Sheet>}
  </>
}
function DocLines({ d, plan }: { d: Doc; plan?: boolean }) {
  const lib = useLib(), [info, setInfo] = useState<string>()
  return <><div className="stack">{d.items.map(i => { const t = lib.get(i.ex)?.t ?? 'W'; return <div key={i.id}><button className="b" onClick={() => setInfo(i.ex)}>{lib.get(i.ex)?.n ?? 'Neznana vaja'}</button>
    {plan ? <p className="t2">{plSets(i.sets.length)}{i.sets.some(s => s.r) ? ` × ${[...new Set(i.sets.map(s => s.r).filter(Boolean))].join('/')}` : ''}{i.ss !== undefined ? ` · superset ${i.ss}` : ''}</p>
      : i.sets.map((s, k) => <p key={s.id} style={{ display: 'flex', gap: 10 }}><span className="mute n" style={{ width: 20 }}>{s.t === 'N' ? k + 1 : s.t === 'W' ? 'O' : s.t === 'D' ? 'D' : 'X'}</span>{setText(t, s)}{s.rpe ? <span className="mute">@{String(s.rpe).replace('.', ',')}</span> : null}</p>)}
    {i.note && <p className="t2">{i.note}</p>}</div> })}</div>{info && <ExerciseSheet id={info} onClose={() => setInfo(undefined)} />}</>
}

function History() {
  const lib = useLib(), today = dayKey(), [m, setM] = useState(today.slice(0, 7)), [n, setN] = useState(20)
  const ws = [...lib.workouts].sort((a, b) => b.start - a.start), by = new Map<string, Workout[]>()
  for (const w of ws) by.set(w.day, [...(by.get(w.day) ?? []), w])
  const first = m + '-01', pad = (fromKey(first).getDay() + 6) % 7, len = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()
  const shift = (k: number) => { const d = fromKey(first); d.setMonth(d.getMonth() + k); setM(dayKey(d).slice(0, 7)) }
  const cnt = ws.filter(w => w.day.startsWith(m)).length
  return <>
    <div className="card"><div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}><IconBtn n="back" label="Prejšnji mesec" onClick={() => shift(-1)} /><h2 className="g" style={{ textAlign: 'center' }}>{MONTHS[+m.slice(5) - 1]} {m.slice(0, 4)}<span className="t2" style={{ fontWeight: 400 }}>{pl(cnt, 'trening', 'treninga', 'treningi', 'treningov')}</span></h2><IconBtn n="next" label="Naslednji mesec" onClick={() => shift(1)} /></div>
      <div className="cal">{DOW.map(d => <span key={d}>{d}</span>)}{Array.from({ length: pad }, (_, i) => <i key={'p' + i} />)}{Array.from({ length: len }, (_, i) => { const k = addDays(first, i), w = by.get(k); return <button key={k} className={(w ? 'w' : '') + (k === today ? ' today' : '')} disabled={!w} style={w ? undefined : { opacity: k > today ? 0.4 : 1 }} aria-label={w ? `${shortDay(k)}, ${w[0].name}` : shortDay(k)} onClick={() => w && go('zapis/' + w[0].id)}>{i + 1}</button> })}</div></div>
    <div style={{ height: 14 }} />
    {ws.length ? <div className="stack">{ws.slice(0, n).map(w => <button key={w.id} className="card" style={{ marginTop: 0 }} onClick={() => go('zapis/' + w.id)}><span style={{ display: 'flex', gap: 8 }}><span className="b g">{w.name}</span><span className="t2">{relDay(w.day)}</span></span>
      <span className="t2" style={{ margin: '2px 0 6px' }}>{dur(w.end - w.start)} · {plSets(w.items.reduce((s, i) => s + i.sets.filter(counts).length, 0))} · {int(volume(w.items, typeOf(lib)))} kg</span><span className="t2">{w.items.map(i => lib.get(i.ex)?.n.replace(/ \(.*/, '')).join(', ')}</span></button>)}
      {ws.length > n && <button className="btn on-bg" onClick={() => setN(n + 40)}>Pokaži starejše</button>}</div>
      : <div className="card empty">Tu bodo tvoji opravljeni treningi. Zgodovino iz Stronga lahko uvoziš v nastavitvah.<button className="btn sec2" onClick={() => go('nastavitve')}>Odpri nastavitve</button></div>}
  </>
}
export function WorkoutPage({ id }: { id: string }) {
  const lib = useLib(), w = lib.workouts.find(x => x.id === id), [menu, setMenu] = useState(false), [del, setDel] = useState(false)
  if (!w) return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back('trening/zgodovina')} /></div><p className="empty">Tega treninga ni več.</p></div>
  const ago = dayDiff(dayKey(), w.day)
  return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back('trening/zgodovina')} /><h1 className="sm">{w.name}</h1><IconBtn n="more" label="Možnosti" onClick={() => setMenu(true)} /></div>
    <p className="mute" style={{ margin: '0 0 12px' }}>{shortDay(w.day)} ob {clock(w.start)}{ago > 0 ? `, pred ${pl(ago, 'dnevom', 'dnevoma', 'dnevi', 'dnevi')}` : ''}</p>
    <div className="card"><Totals w={w} /></div>{w.note && <div className="card">{w.note}</div>}<div className="card"><DocLines d={w} /></div>
    <button className="btn on-bg" style={{ marginTop: 14 }} onClick={() => startWorkout({ name: w.name, items: w.items, tpl: w.tpl })}>Ponovi ta trening</button>
    {menu && <Menu title={w.name} onClose={() => setMenu(false)} items={[{ n: 'edit', label: 'Uredi', on: () => go('uredi/' + w.id) }, { n: 'copy', label: 'Shrani kot predlogo', on: () => void saveAsTemplate(w).then(() => toast('Shranjeno med predloge.')) }, { n: 'trash', label: 'Izbriši', red: true, on: () => setDel(true) }]} />}
    {del && <Confirm title="Izbrišem trening?" text="Izbrisani bodo tudi rekordi iz tega treninga." yes="Izbriši" onClose={() => setDel(false)} onYes={() => { void db.workouts.delete(w.id); back('trening/zgodovina'); toast('Trening je izbrisan.', () => void db.workouts.put(w)) }} />}
  </div>
}

/** Urejanje predloge ali že opravljenega treninga. */
export function DocPage({ kind, id }: { kind: 'template' | 'workout'; id: string }) {
  const src = useLiveQuery(async () => (id === 'nova' ? { id: uid(), name: 'Nova predloga', items: [], order: Date.now() } as Template : (kind === 'template' ? await db.templates.get(id) : await db.workouts.get(id)) ?? null), [id, kind])
  return src ? <DocEdit key={id} kind={kind} src={src} /> : null
}
function DocEdit({ kind, src }: { kind: 'template' | 'workout'; src: Template | Workout }) {
  const [init] = useState(src), [d, setD] = useState(src), [ask, setAsk] = useState(false), w = d as Workout
  const save = async () => {
    const items = d.items.map(i => ({ ...i, sets: kind === 'workout' ? i.sets.map(s => ({ ...s, done: true })) : i.sets })).filter(i => i.sets.length)
    if (!items.length) { toast('Dodaj vsaj eno vajo.'); return }
    if (kind === 'template') await db.templates.put({ ...(d as Template), name: d.name.trim() || 'Predloga', items }); else await db.workouts.put({ ...w, name: d.name.trim() || 'Trening', day: dayKey(w.start), items })
    back('trening')
  }
  const mins = Math.round((w.end - w.start) / 6e4), local = kind === 'workout' ? `${dayKey(w.start)}T${clock(w.start).padStart(5, '0')}` : ''
  return <div className="wo"><div className="wohead"><IconBtn n="x" label="Zapri" onClick={() => (d === init ? back('trening') : setAsk(true))} /><span className="mid">{kind === 'template' ? 'Predloga' : 'Uredi trening'}</span><button className="btn fit lo" onClick={() => void save()}>Shrani</button></div>
    <Editor mode={kind === 'template' ? 'template' : 'edit'} doc={d} set={fn => setD(o => ({ ...o, ...fn(o) }) as typeof o)} before={kind === 'workout' ? w.start : undefined}
      footer={kind === 'workout' && <div className="cols"><label className="fld"><span>Začetek</span><input className="inp" style={{ background: 'var(--card)' }} type="datetime-local" value={local} onChange={e => { const t = new Date(e.target.value).getTime(); if (t) setD(o => ({ ...o, start: t, end: t + mins * 6e4 }) as typeof o) }} /></label>
        <label className="fld" style={{ flex: '0 0 96px' }}><span>Minute</span><input className="inp" style={{ background: 'var(--card)' }} inputMode="numeric" value={mins} onChange={e => { const m = Math.min(1440, +e.target.value.replace(/\D/g, '') || 0); setD(o => ({ ...o, end: (o as Workout).start + m * 6e4 }) as typeof o) }} /></label></div>} />
    {ask && <Confirm title="Zavržem spremembe?" yes="Zavrzi" onClose={() => setAsk(false)} onYes={() => back('trening')} />}
  </div>
}
