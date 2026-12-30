import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchDay, patchKV, setMeasure, uid, useKV, setKV } from '../db'
import { backupDue, backupNow } from '../lib/backup'
import { counts, sumM, volume } from '../lib/calc'
import { DOW, dayKey, dowLong, dur, fromKey, range, relDay, weekStart, MONTHS } from '../lib/date'
import { typeOf, useLib } from '../lib/exercises'
import { int, num, plSets } from '../lib/fmt'
import { MEALS, mealNow } from '../lib/foods'
import { active, go, toast, useStore, workoutOpen } from '../lib/store'
import { startTemplate, startWorkout } from '../lib/workout'
import type { Day, Template, Workout } from '../types'
import { Barbell, MacroCols } from '../ui/barbell'
import { Avatar, Icon, NumIn, Sheet, TextSheet } from '../ui/kit'
import { askStage } from '../lib/feedback'
import { FeedbackCard } from './feedback'
import { Water } from './food'
import { useDrift } from './profile'

export function nextTemplate(ts: Template[], ws: Workout[]): Template | undefined {
  if (!ts.length) return undefined
  const last = [...ws].sort((a, b) => b.start - a.start).find(w => w.tpl && ts.some(t => t.id === w.tpl)), lt = last && ts.find(t => t.id === last.tpl)
  if (!lt) return ts[0]
  const grp = ts.filter(t => t.folder === lt.folder)
  return grp[(grp.indexOf(lt) + 1) % grp.length]
}
export function TodayPage({ day = dayKey() }: { day?: string }) {
  const lib = useLib(), a = useStore(active), goals = useKV('goals'), s = useKV('settings'), today = dayKey()
  const es = useLiveQuery(() => db.entries.where('day').equals(day).toArray(), [day]), ts = useLiveQuery(() => db.templates.orderBy('order').toArray(), []), week = range(weekStart(day), 7)
  const eaten = useLiveQuery(async () => new Set((await db.entries.where('day').between(week[0], week[6], true, true).toArray()).map(e => e.day)), [week[0]])
  const [kg, setKg] = useState(false), { p, drift } = useDrift()
  const w0 = useLiveQuery(() => db.measures.where('[type+day]').between(['weight', ''], ['weight', day], true, true).last().then(x => x ?? null), [day])
  if (!goals || !s || !es || !ts) return <div className="page" />
  const m = sumM(es), left = goals.kcal - m[0], done = lib.workouts.filter(w => w.day === day), nxt = nextTemplate(ts, lib.workouts), d = fromKey(day), ml = mealNow()
  return <div className="page"><div className="head"><h1>{relDay(day)}<span className="t2" style={{ font: '450 14.5px/1.3 -apple-system, system-ui, sans-serif', letterSpacing: 0 }}>{dowLong(day)}, {d.getDate()}. {MONTHS[d.getMonth()]}</span></h1><button className="icb" style={{ position: 'relative' }} aria-label={drift ? 'Profil, na voljo je nov izračun ciljev' : 'Profil'} onClick={() => go('profil')}><Avatar name={p?.name} />{drift && <i className="pip" />}</button></div>
    <div className="days">{week.map((k, i) => { const w = lib.workouts.some(x => x.day === k); return <button key={k} aria-pressed={k === day} disabled={k > today} onClick={() => go(k === today ? 'danes' : 'danes/' + k, true)} aria-label={`${relDay(k)}${w ? ', trening' : ''}${eaten?.has(k) ? ', prehrana zabeležena' : ''}`}><span>{DOW[i]}</span><b>{fromKey(k).getDate()}</b><span style={{ display: 'flex', gap: 3, height: 6 }}>{w && <i className="k1" />}{eaten?.has(k) && <i className="g1" />}</span></button> })}</div>

    <section className="card" aria-label="Prehrana"><button style={{ width: '100%' }} onClick={() => go(day === today ? 'prehrana' : 'prehrana/' + day)}><span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="big">{int(Math.abs(left))}</span><span className="g">{left >= 0 ? 'kcal ostane' : <span className="neg b">kcal čez cilj</span>}</span></span><Barbell m={m} g={goals} /><MacroCols m={m} g={goals} /></button>
      <div className="cols" style={{ marginTop: 16 }}><button className="btn sec2 lo" onClick={() => go(`dodaj/${day}/${ml}`)}><Icon n="plus" s />{MEALS[ml]}</button><button className="btn sec2 lo" onClick={() => go(`dodaj/${day}/${ml}/skener`)}><Icon n="scan" s />Skeniraj</button></div></section>

    <div className="sec"><h2>Trening</h2>{day === today && !a && <button className="link" onClick={() => startWorkout()}>Prazen trening</button>}</div>
    {done.map(w => <button key={w.id} className="card" style={{ width: '100%', margin: '0 0 12px' }} onClick={() => go('zapis/' + w.id)}><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="chk" style={{ background: 'var(--green)', color: '#fff', flex: 'none' }}><Icon n="check" /></span><span className="g"><span className="t1 b">{w.name}</span><span className="t2">{dur(w.end - w.start)} · {plSets(w.items.reduce((q, i) => q + i.sets.filter(counts).length, 0))} · {int(volume(w.items, typeOf(lib)))} kg</span></span><Icon n="next" s /></span></button>)}
    {a && day === today ? <div className="card" style={{ marginTop: 0 }}><p className="b">{a.name}</p><p className="t2" style={{ marginBottom: 12 }}>Trening poteka</p><button className="btn" onClick={() => workoutOpen.set(true)}>Nadaljuj</button></div>
      : !done.length && (day === today ? nxt ? <div className="card" style={{ marginTop: 0 }}><p className="b">{nxt.name}</p><p className="t2" style={{ marginBottom: 12 }}>{nxt.items.map(i => lib.get(i.ex)?.n.replace(/ \(.*/, '')).join(', ')}</p><div className="cols"><button className="btn" onClick={() => startTemplate(nxt, lib.workouts)}>Začni</button><button className="btn sec2" style={{ flex: '0 0 auto', width: 'auto' }} onClick={() => go('trening')}>Izberi drugega</button></div></div>
        : <div className="card empty" style={{ marginTop: 0 }}>Izberi pripravljen program ali sestavi svojo predlogo.<button className="btn" onClick={() => go('trening')}>Odpri treninge</button></div> : <p className="mute small" style={{ margin: '0 2px' }}>Ta dan ni treninga.</p>)}

    {day === today && !a && (backupDue(s, lib.workouts.length) ? <div className="card"><p className="b">Shrani varnostno kopijo</p><p className="t2" style={{ marginBottom: 12 }}>{s.lastBackup ? `Zadnja kopija: ${relDay(dayKey(s.lastBackup)).toLowerCase()}.` : 'Kopije še nimaš.'} Podatki so samo v tem telefonu.</p><div className="cols"><button className="btn" onClick={() => void backupNow(today)}>Shrani</button><button className="btn sec2" onClick={() => void patchKV('settings', { snooze: Date.now() + 7 * 864e5 })}>Pozneje</button></div></div> : askStage(s.since) > (s.asked ?? 0) && <FeedbackCard since={s.since} />)}

    <div className="sec"><h2>Telo</h2></div>
    <button className="card row" onClick={() => setKg(true)}><span className="g"><span className="t1">Telesna teža</span><span className="t2">{w0 ? relDay(w0.day) : 'Še ni meritve'}</span></span>{w0 && <b className="n" style={{ fontSize: 20 }}>{num(w0.v)} kg</b>}<Icon n="plus" s /></button>
    <Water day={day} goal={goals.water} />
    {s.checkin && <CheckIn day={day} />}
    {kg && <WeightSheet day={day} init={w0?.v} onClose={() => setKg(false)} />}
  </div>
}
export function WeightSheet({ day, init, onClose }: { day: string; init?: number; onClose: () => void }) {
  const [v, set] = useState(init)
  return <Sheet title={`Telesna teža, ${relDay(day).toLowerCase()}`} onClose={onClose}><form onSubmit={e => { e.preventDefault(); if (v && v > 20 && v < 400) { void setMeasure('weight', day, v); onClose(); toast('Teža je zabeležena.') } }}><NumIn v={v} set={set} label="Teža" unit="kg" auto hide /><p className="small mute" style={{ marginTop: 10 }}>Dnevna nihanja do 2 kg so običajna. V napredku spremljaj glajeno črto.</p><div className="acts"><button className="btn" disabled={!v || v <= 20 || v >= 400}>Shrani</button></div></form></Sheet>
}
const Scale = ({ n, v, set, lo, hi }: { n: string; v?: number; set: (v?: number) => void; lo: string; hi: string }) => <div><p style={{ display: 'flex', marginBottom: 6 }}><span className="g">{n}</span><span className="t2">1 {lo}, 5 {hi}</span></p><div className="faces" role="group" aria-label={n}>{[1, 2, 3, 4, 5].map(i => <button key={i} aria-pressed={v === i} aria-label={`${n}: ${i} od 5`} onClick={() => set(v === i ? undefined : i)}>{i}</button>)}</div></div>
function CheckIn({ day }: { day: string }) {
  const d = useLiveQuery(() => db.days.get(day).then(x => x ?? ({ day } as Day)), [day]), habits = useKV('habits'), [add, setAdd] = useState(false), [sl, setSl] = useState(false)
  if (!d || !habits) return null
  return <><div className="sec"><h2>Počutje</h2></div><div className="card stack" style={{ gap: 16 }}>
    <button style={{ display: 'flex', alignItems: 'center', minHeight: 30 }} onClick={() => setSl(true)}><span className="g">Spanec</span><b className="n" style={{ fontSize: 18 }}>{d.sleep ? `${num(d.sleep, 2)} h` : <span className="link" style={{ margin: 0, padding: 0 }}>Vpiši ure</span>}</b></button>
    <Scale n="Razpoloženje" lo="slabo" hi="odlično" v={d.mood} set={mood => void patchDay(day, { mood })} /><Scale n="Energija" lo="brez moči" hi="polno moči" v={d.energy} set={energy => void patchDay(day, { energy })} /></div>
    <div className="sec"><h2>Navade</h2></div><div className="list">{habits.map(h => { const on = !!d.habits?.[h.id]; return <button key={h.id} className="row" role="checkbox" aria-checked={on} onClick={() => void patchDay(day, o => ({ habits: { ...o.habits, [h.id]: !on } }))}><span className="g">{h.n}</span><span className="chk" style={on ? { background: 'var(--green)', color: '#fff' } : undefined}><Icon n="check" /></span></button> })}
      <button className="row" onClick={() => setAdd(true)}><Icon n="plus" /><span className="g">Dodaj navado</span></button></div>
    {sl && <SleepSheet v={d.sleep} onClose={() => setSl(false)} onOk={sleep => void patchDay(day, { sleep })} />}
    {add && <TextSheet title="Nova navada" ph="npr. 10.000 korakov, raztezanje" onClose={() => setAdd(false)} onOk={n => void setKV('habits', [...habits, { id: uid(), n }])} />}</>
}
function SleepSheet({ v, onOk, onClose }: { v?: number; onOk: (v?: number) => void; onClose: () => void }) {
  const [h, set] = useState<number | undefined>(v)
  return <Sheet title="Spanec" onClose={onClose}><NumIn v={h} set={set} label="Ure spanca" unit="h" auto /><div className="wrap" style={{ marginTop: 12 }}>{[6, 6.5, 7, 7.5, 8, 8.5, 9].map(x => <button key={x} className="chip" aria-pressed={h === x} onClick={() => set(x)}>{num(x)}</button>)}</div><div className="acts"><button className="btn" disabled={h !== undefined && h > 24} onClick={() => { onOk(h); onClose() }}>Shrani</button></div></Sheet>
}
