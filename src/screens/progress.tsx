import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, setKV, setMeasure, useKV } from '../db'
import { muscleSets, records, sumM, trend } from '../lib/calc'
import { addDays, dayDiff, dayKey, fromKey, range, relDay, shortDay, weekStart } from '../lib/date'
import { MUSCLES, useLib } from '../lib/exercises'
import { int, num, plDays } from '../lib/fmt'
import { toast } from '../lib/store'
import type { Measure } from '../types'
import { Chart } from '../ui/chart'
import { Icon, IconBtn, Menu, NumIn, Seg, Sheet } from '../ui/kit'
import { ExerciseSheet } from './exercise'
import { WeightSheet } from './today'

const MTYPES: [string, string, string][] = [['fat', 'Telesna maščoba', '%'], ['waist', 'Pas', 'cm'], ['chest', 'Prsi', 'cm'], ['hips', 'Boki', 'cm'], ['arm', 'Nadlaket', 'cm'], ['thigh', 'Stegno', 'cm'], ['calf', 'Meča', 'cm'], ['neck', 'Vrat', 'cm']]
const x = (k: string) => fromKey(k).getTime() / 864e5, short = (k: string) => { const d = fromKey(k); return `${d.getDate()}. ${d.getMonth() + 1}.` }
type Per = 30 | 90 | 365 | 9999
export function ProgressPage({ tab = 'telo' }: { tab?: string }) {
  return <div className="page" key={tab}><div className="head"><h1>Napredek</h1></div><ProgressTabs tab={tab} /></div>
}
function ProgressTabs({ tab }: { tab: string }) {
  const [t, setT] = useState(tab), [per, setPer] = useState<Per>(90)
  return <><Seg label="Področje" v={t} set={setT} opts={[['telo', 'Telo'], ['moc', 'Trening'], ['hrana', 'Prehrana'], ['pocutje', 'Počutje']]} />
    {t === 'telo' && <Body per={per} setPer={setPer} />}{t === 'moc' && <Strength />}{t === 'hrana' && <Nutri />}{t === 'pocutje' && <Mood />}</>
}
function Body({ per, setPer }: { per: Per; setPer: (p: Per) => void }) {
  const all = useLiveQuery(() => db.measures.orderBy('day').toArray(), []), goals = useKV('goals'), [add, setAdd] = useState(false), [ms, setMs] = useState<string>(), [list, setList] = useState(false)
  if (!all || !goals) return null
  const w = all.filter(m => m.type === 'weight'), from = addDays(dayKey(), -per), tr = trend(w.map(m => ({ x: x(m.day), y: m.v }))), idx = w.findIndex(m => m.day >= from), cut = idx < 0 ? w.length : idx
  const pts = w.slice(cut).map(m => ({ x: x(m.day), y: m.v, label: shortDay(m.day) })), t2 = tr.slice(cut), span = pts.length > 1 ? dayDiff(w.at(-1)!.day, w[cut].day) : 0
  const diff = t2.length > 1 ? t2.at(-1)!.y - t2[0].y : 0, perWeek = span >= 10 ? (diff / span) * 7 : undefined
  return <><div className="card"><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="g"><p className="t2">Trend telesne teže</p>{tr.length > 0 ? <p><span className="big" style={{ fontSize: 34 }}>{num(tr.at(-1)!.y)}</span> kg</p> : <p>Še ni meritev</p>}</div><button className="btn fit lo" onClick={() => setAdd(true)}><Icon n="plus" s />Teža</button></div>
    {pts.length > 1 && <><p className="small mute" style={{ margin: '2px 0 8px' }}>{diff > 0 ? '+' : ''}{num(diff)} kg v {span === 1 ? '1 dnevu' : `${span} dneh`}{perWeek !== undefined ? `, ${perWeek > 0 ? '+' : ''}${num(perWeek, 2)} kg na teden` : ''}</p><Chart title="Telesna teža" pts={pts} line2={t2} unit="kg" goal={goals.weight} /></>}
    {pts.length <= 1 && <p className="small mute" style={{ marginTop: 6 }}>Tehtaj se nekajkrat na teden zjutraj. Po dveh meritvah se izriše graf.</p>}
    <div style={{ marginTop: 12 }}><Seg label="Obdobje" v={per} set={setPer} opts={[[30, '1 M'], [90, '3 M'], [365, '1 L'], [9999, 'Vse']]} /></div>
    {w.length > 0 && <button className="link" style={{ margin: '8px 0 -6px' }} onClick={() => setList(true)}>Vse meritve</button>}</div>
    <div className="sec"><h2>Obsegi</h2></div><div className="list">{MTYPES.map(([k, n, u]) => { const l = all.filter(m => m.type === k), a = l.at(-1), f = l[0]; return <button className="row" key={k} onClick={() => setMs(k)}><span className="g"><span className="t1">{n}</span>{a && <span className="t2">{relDay(a.day)}{l.length > 1 ? `, ${a.v - f.v > 0 ? '+' : ''}${num(a.v - f.v)} ${u} od začetka` : ''}</span>}</span>{a ? <b className="n">{num(a.v)} {u}</b> : <Icon n="plus" s />}</button> })}</div>
    {add && <WeightSheet day={dayKey()} init={w.at(-1)?.v} onClose={() => setAdd(false)} />}
    {ms && <MeasureSheet t={MTYPES.find(m => m[0] === ms)!} l={all.filter(m => m.type === ms)} onClose={() => setMs(undefined)} />}
    {list && <Sheet title="Meritve teže" onClose={() => setList(false)}><MList l={w} u="kg" /></Sheet>}</>
}
const MList = ({ l, u }: { l: Measure[]; u: string }) => <div className="list">{[...l].reverse().slice(0, 120).map(m => <div className="row" key={m.id} style={{ paddingBlock: 2 }}><span className="g">{shortDay(m.day)}</span><b className="n">{num(m.v)} {u}</b><IconBtn n="trash" label={`Izbriši meritev ${shortDay(m.day)}`} onClick={() => { void db.measures.delete(m.id); toast('Meritev je izbrisana.', () => void db.measures.put(m)) }} /></div>)}</div>
function MeasureSheet({ t: [k, n, u], l, onClose }: { t: [string, string, string]; l: Measure[]; onClose: () => void }) {
  const [v, set] = useState<number>()
  return <Sheet title={n} onClose={onClose}><div className="stack">{l.length > 1 && <Chart title={n} pts={l.map(m => ({ x: x(m.day), y: m.v, label: shortDay(m.day) }))} unit={u} />}<NumIn v={v} set={set} label="Današnja meritev" unit={u} /><button className="btn" disabled={!v} onClick={() => { void setMeasure(k, dayKey(), v!); set(undefined); toast('Meritev je shranjena.') }}>Shrani</button><MList l={l} u={u} /></div></Sheet>
}
function Strength() {
  const lib = useLib(), [info, setInfo] = useState<string>(), ws = lib.workouts, today = dayKey(), w0 = weekStart(today), weeks = Array.from({ length: 12 }, (_, i) => addDays(w0, (i - 11) * 7)), [mw, setMw] = useState(0)
  const per = weeks.map(k => ws.filter(w => w.day >= k && w.day < addDays(k, 7)).length), wk = addDays(w0, -7 * mw)
  const ms = useMemo(() => muscleSets(ws.filter(w => w.day >= wk && w.day < addDays(wk, 7)), lib.get), [ws, wk, lib])
  const freq = new Map<string, number>(); for (const w of ws) for (const i of w.items) freq.set(i.ex, (freq.get(i.ex) ?? 0) + 1)
  const top = [...freq].filter(([id]) => lib.get(id)?.t === 'W').sort((a, b) => b[1] - a[1]).slice(0, 8)
  const wset = new Set(ws.map(w => weekStart(w.day))); let streak = 0; for (let k = per[11] ? w0 : addDays(w0, -7); wset.has(k); k = addDays(k, -7)) streak++
  if (!ws.length) return <p className="card empty">Po prvem treningu se tu pokažejo redna vadba, serije po mišicah in moč pri glavnih vajah.</p>
  return <><div className="card"><h2>Treningi na teden</h2><p className="small mute" style={{ marginBottom: 6 }}>{streak > 1 ? `Vsak teden vsaj en trening, zapored: ${streak}` : 'Zadnjih 12 tednov'}</p><Chart bars title="Treningi na teden" pts={weeks.map((k, i) => ({ x: i, y: per[i], label: short(k) }))} color="var(--ink)" dec={0} /></div>
    <div className="card"><div style={{ display: 'flex', alignItems: 'center' }}><h2 className="g">Serije po mišicah<span className="t2" style={{ fontWeight: 420 }}>{mw ? `teden od ${short(wk)}` : 'ta teden'}</span></h2><IconBtn n="back" label="Prejšnji teden" onClick={() => setMw(mw + 1)} />{mw > 0 && <IconBtn n="next" label="Naslednji teden" onClick={() => setMw(mw - 1)} />}</div>
      {Object.keys(MUSCLES).filter(k => !['kardio', 'raztezanje', 'drugo'].includes(k)).map(k => <div className="mbar" key={k}><span>{MUSCLES[k]}</span><div className="meter"><i style={{ width: Math.min(100, ((ms[k] ?? 0) / 20) * 100) + '%', background: (ms[k] ?? 0) >= 10 ? 'var(--green)' : 'var(--blue)' }} /></div><span className="n r">{num(ms[k] ?? 0)}</span></div>)}
      <p className="small mute" style={{ marginTop: 6 }}>Zelena pomeni vsaj 10 serij, kar je za večino dovolj za rast. Pomožne mišice štejejo polovično.</p></div>
    {top.length > 0 && <><div className="sec"><h2>Tvoje glavne vaje</h2></div><div className="list">{top.map(([id, n]) => { const r = records(ws, id, 'W').rm; return <button className="row" key={id} onClick={() => setInfo(id)}><span className="g"><span className="t1">{lib.get(id)?.n}</span><span className="t2">{n}× opravljena</span></span>{r && <span className="r"><b className="n">{num(r.v, 0)} kg</b><span className="t2">1RM</span></span>}</button> })}</div></>}
    {info && <ExerciseSheet id={info} onClose={() => setInfo(undefined)} />}</>
}
function Nutri() {
  const goals = useKV('goals'), [n, setN] = useState<14 | 30 | 84>(14), today = dayKey(), from = addDays(today, 1 - n), es = useLiveQuery(() => db.entries.where('day').between(from, today, true, true).toArray(), [from])
  if (!goals || !es) return null
  const days = range(from, n).map(k => ({ k, m: sumM(es.filter(e => e.day === k)) })), log = days.filter(d => d.m[0] > 0), past = log.filter(d => d.k !== today), base = past.length ? past : log, avg = (i: number) => base.reduce((s, d) => s + d.m[i], 0) / Math.max(1, base.length)
  const pts = n === 84 ? Array.from({ length: 12 }, (_, i) => { const l = days.slice(i * 7, i * 7 + 7).filter(d => d.m[0] > 0); return { x: i, y: l.length ? l.reduce((s, d) => s + d.m[0], 0) / l.length : 0, label: short(days[i * 7].k) } }) : days.map((d, i) => ({ x: i, y: d.m[0], label: short(d.k) }))
  return <><Seg label="Obdobje" v={n} set={setN} opts={[[14, '2 tedna'], [30, '30 dni'], [84, '12 tednov']]} /><div style={{ height: 12 }} />
    {log.length ? <><div className="card"><h2>Kalorije</h2><p className="small mute" style={{ marginBottom: 6 }}>Povprečje {int(avg(0))} kcal, cilj {int(goals.kcal)}</p><Chart bars title="Kalorije" pts={pts} goal={goals.kcal} unit="kcal" dec={0} color="var(--steel)" /></div>
      <div className="card"><h2>Povprečje na dan</h2>{([['Beljakovine', 1, goals.p, 'r1'], ['Oglj. hidrati', 2, goals.c, 'b1'], ['Maščobe', 3, goals.f, 'y1'], ['Vlaknine', 4, 30, 'g1']] as const).map(([t, i, g, c]) => <div key={t} style={{ marginTop: 10 }}><p style={{ display: 'flex' }}><span className="g">{t}</span><b className="n">{int(avg(i))}<span className="mute" style={{ fontWeight: 450 }}> / {int(g)} g</span></b></p><div className="meter"><i className={c} style={{ width: Math.min(100, (avg(i) / Math.max(1, g)) * 100) + '%' }} /></div></div>)}<p className="small mute" style={{ marginTop: 12 }}>Upoštevani so samo dnevi z vnosi, brez današnjega: {base.length}.</p></div></>
      : <p className="card empty">Ko zabeležiš prvi obrok, se tu pokažejo povprečja.</p>}</>
}
function Mood() {
  const from = addDays(dayKey(), -29), l = useLiveQuery(() => db.days.where('day').aboveOrEqual(from).toArray(), [from]), habits = useKV('habits'), [hm, setHm] = useState<string>()
  if (!l || !habits) return null
  const sleep = l.filter(d => d.sleep), avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), pts = (f: 'mood' | 'energy') => l.filter(d => d[f]).map(d => ({ x: x(d.day), y: d[f]!, label: shortDay(d.day) }))
  const good = l.filter(d => (d.sleep ?? 0) >= 7 && d.energy).map(d => d.energy!), bad = l.filter(d => d.sleep && d.sleep < 7 && d.energy).map(d => d.energy!)
  if (!sleep.length && !pts('mood').length && !pts('energy').length && !habits.length) return <p className="card empty">Spanec, razpoloženje, energijo in navade beležiš na zavihku Danes.</p>
  return <>{sleep.length > 0 && <div className="card"><h2>Spanec</h2><p className="small mute" style={{ marginBottom: 6 }}>Povprečje {num(avg(sleep.map(d => d.sleep!)))} h v zadnjih 30 dneh</p><Chart bars title="Spanec" goal={8} unit="h" pts={range(from, 30).map((k, i) => ({ x: i, y: l.find(d => d.day === k)?.sleep ?? 0, label: short(k) }))} /></div>}
    {(['mood', 'energy'] as const).map(f => pts(f).length > 1 && <div className="card" key={f}><h2>{f === 'mood' ? 'Razpoloženje' : 'Energija'}</h2><p className="small mute" style={{ marginBottom: 6 }}>Povprečje {num(avg(pts(f).map(p => p.y)))} od 5</p><Chart zero title={f} pts={pts(f)} color={f === 'mood' ? 'var(--green)' : 'var(--red)'} unit="od 5" /></div>)}
    {!sleep.length && !habits.length && pts('mood').length < 2 && pts('energy').length < 2 && <p className="card empty">Graf počutja se izriše po dveh dneh z vnosom.</p>}
    {good.length >= 5 && bad.length >= 5 && <div className="card"><h2>Spanec in energija</h2><p style={{ marginTop: 4 }}>Po vsaj 7 urah spanca ocenjuješ energijo z <b>{num(avg(good))}</b>, po krajšem spancu z <b>{num(avg(bad))}</b>.</p></div>}
    {habits.length > 0 && <><div className="sec"><h2>Navade, zadnjih 30 dni</h2></div><div className="list">{habits.map(h => { const c = l.filter(d => d.habits?.[h.id]).length; return <button className="row" key={h.id} onClick={() => setHm(h.id)}><span className="g"><span className="t1">{h.n}</span><span className="meter" style={{ display: 'block' }}><i className="g1" style={{ width: (c / 30) * 100 + '%' }} /></span></span><b className="n">{plDays(c)}</b></button> })}</div></>}
    {hm && <Menu title={habits.find(h => h.id === hm)?.n ?? ''} onClose={() => setHm(undefined)} items={[{ n: 'trash', label: 'Odstrani navado', red: true, on: () => { const old = habits; void setKV('habits', habits.filter(h => h.id !== hm)); toast('Navada je odstranjena.', () => void setKV('habits', old)) } }]} />}</>
}
