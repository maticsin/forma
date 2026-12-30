import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getKV, patchKV, patchProfile, setKV, setMeasure, useKV } from '../db'
import { backupNow } from '../lib/backup'
import { ACTIVITY, ageOf, calcGoals, complete, goalDrift, records, topLifts, weekStreak } from '../lib/calc'
import { addDays, bornKey, dayKey, fromKey, relDay } from '../lib/date'
import { useLib } from '../lib/exercises'
import { int, num, pl } from '../lib/fmt'
import { back, go, toast } from '../lib/store'
import type { Goals, Profile } from '../types'
import { Avatar, Icon, IconBtn, NumIn, Seg, Sheet } from '../ui/kit'
import { ExerciseSheet } from './exercise'
import { FeedbackSheet } from './feedback'
import { WeightSheet } from './today'

/** Meritve teže po dnevih in predlog novega izračuna, če se je teža opazno spremenila. */
export function useDrift() {
  const p = useKV('profile'), goals = useKV('goals'), w = useLiveQuery(() => db.measures.where('type').equals('weight').sortBy('day'), [])
  const drift = p && goals && w ? goalDrift(p, goals.kcal, w.map(m => ({ x: fromKey(m.day).getTime() / 864e5, y: m.v }))) : null
  return { p, goals, w, drift }
}
export function ProfilePage() {
  const { p, goals, w, drift } = useDrift(), s = useKV('settings'), lib = useLib(), today = dayKey()
  const [sh, setSh] = useState<'me' | 'fb' | 'plan' | 'goals' | 'kg' | 'target'>(), [ex, setEx] = useState<string>(), close = () => setSh(undefined)
  if (p === undefined || !goals || !w || !s) return <div className="page" />
  const ws = lib.workouts, last = w.at(-1), age = ageOf(p ?? {}), gap = last && goals.weight ? last.v - goals.weight : undefined
  const facts = [age !== undefined && pl(age, 'leto', 'leti', 'leta', 'let'), p?.height && `${num(p.height)} cm`].filter(Boolean).join(' · ')
  const row = (n: string, v: string, on: () => void, d?: string) => <button className="row" onClick={on}><span className="g"><span className="t1">{n}</span>{d && <span className="t2">{d}</span>}</span><span className="n mute">{v}</span><Icon n="next" s /></button>
  const lifts = topLifts(ws, id => lib.get(id)?.t, 3).map(([id]) => ({ id, r: records(ws, id, 'W').rm })).filter(l => l.r)
  return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back()} /><h1 className="sm">Profil</h1><IconBtn n="gear" label="Nastavitve" onClick={() => go('nastavitve')} /></div>
    <button className="card" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14 }} onClick={() => setSh('me')}><Avatar name={p?.name} big /><span className="g"><span className="t1 b" style={{ fontSize: 19 }}>{p?.name ?? 'Osebni podatki'}</span><span className="t2">{facts || 'Dodaj ime, datum rojstva in višino'}</span></span><Icon n="edit" s /></button>

    <div className="sec"><h2>Cilj</h2></div>
    {drift && <div className="card" style={{ margin: '0 0 12px' }}><p className="b">Čas za nov izračun</p><p className="t2" style={{ marginBottom: 12 }}>Teža se je od zadnjega izračuna spremenila za {drift.diff > 0 ? '+' : ''}{num(drift.diff)} kg. Nov predlog je {int(drift.next)} kcal, zdaj imaš {int(goals.kcal)} kcal.</p>
      <div className="cols"><button className="btn" onClick={() => setSh('plan')}>Poglej izračun</button><button className="btn sec2" onClick={() => void patchProfile({ weight: last!.v })}>Pusti, kot je</button></div></div>}
    <div className="list">{row('Telesna teža', last ? `${num(last.v)} kg` : 'Vpiši', () => setSh('kg'), last && relDay(last.day))}
      {row('Ciljna teža', goals.weight ? `${num(goals.weight)} kg` : 'Ni nastavljena', () => setSh('target'), gap === undefined ? undefined : Math.abs(gap) < 0.05 ? 'Cilj je dosežen' : `${num(Math.abs(gap))} kg ${gap > 0 ? 'nad' : 'pod'} ciljem`)}
      {row('Kalorije in hranila', `${int(goals.kcal)} kcal`, () => setSh('goals'), `B ${int(goals.p)} g · OH ${int(goals.c)} g · M ${int(goals.f)} g`)}
      {row('Izračunaj cilje', '', () => setSh('plan'))}</div>

    <div className="sec"><h2>Trening</h2></div>
    {ws.length ? <><div className="card stat3" style={{ marginTop: 0 }}><div><b>{int(ws.length)}</b><span className="t2">vseh treningov</span></div><div><b>{ws.filter(x => x.day > addDays(today, -30)).length}</b><span className="t2">v 30 dneh</span></div><div><b>{weekStreak(ws, today)}</b><span className="t2">tednov zapored</span></div></div>
      {lifts.length > 0 && <div className="list" style={{ marginTop: 12 }}>{lifts.map(l => <button key={l.id} className="row" onClick={() => setEx(l.id)}><Icon n="trophy" s /><span className="g"><span className="t1">{lib.get(l.id)?.n}</span><span className="t2">{num(l.r!.w, 2)} kg × {l.r!.r}, {relDay(l.r!.day).toLowerCase()}</span></span><span className="r"><b className="n">{num(l.r!.v, 0)} kg</b><span className="t2">ocenjen 1RM</span></span></button>)}</div>}</>
      : <p className="card empty" style={{ marginTop: 0 }}>Po prvem treningu se tu pokažejo povzetek in najboljši rekordi.</p>}

    <div className="sec"><h2>Podatki</h2></div><div className="list">{row('Shrani varnostno kopijo', s.lastBackup ? relDay(dayKey(s.lastBackup)) : 'Še nikoli', () => void backupNow(today))}{row('Povej mnenje o aplikaciji', '', () => setSh('fb'))}{row('Nastavitve', '', () => go('nastavitve'))}</div>
    <p className="small mute" style={{ margin: '10px 2px' }}>Profil je shranjen samo v tem telefonu in je del varnostne kopije.</p>

    {sh === 'me' && <MeSheet p={p ?? {}} onClose={close} />}
    {sh === 'fb' && <FeedbackSheet onClose={close} />}
    {sh === 'kg' && <WeightSheet day={today} init={last?.v} onClose={close} />}
    {sh === 'target' && <TargetSheet v={goals.weight} onClose={close} />}
    {sh === 'goals' && <GoalsSheet g={goals} cup={s.cup} onClose={close} />}
    {sh === 'plan' && <Sheet full title="Izračunaj cilje" onClose={close}><Plan onDone={() => { close(); toast('Cilji so posodobljeni.') }} /></Sheet>}
    {ex && <ExerciseSheet id={ex} onClose={() => setEx(undefined)} />}
  </div>
}
const parts = (v?: string) => (v ? v.split('-').reverse().map((x, i) => (i < 2 ? String(+x) : x)) : ['', '', ''])
/** Datum rojstva s številkami; iOS koledar bi bilo treba vrteti desetletja nazaj. Brez samodejnega skoka med polji, ker iOS takrat izgubi tipkane številke. */
function BornIn({ v, set, age }: { v?: string; set: (v: string | undefined, bad: boolean) => void; age?: number }) {
  const [f, setF] = useState(parts(v)), last = useRef(v)
  useEffect(() => { if (v !== last.current) { last.current = v; setF(parts(v)) } }, [v])
  const full = f[0] && f[1] && f[2].length === 4, wrong = full && !bornKey(f[0], f[1], f[2])
  const put = (i: number, t: string) => {
    const n = f.map((x, k) => (k === i ? t.replace(/\D/g, '').slice(0, i < 2 ? 2 : 4) : x)), k = bornKey(n[0], n[1], n[2])
    setF(n); last.current = k; set(k, !k && n.some(Boolean))
  }
  return <div className="fld" role="group" aria-label="Datum rojstva"><span>Datum rojstva</span><span className="cols">{['Dan', 'Mesec', 'Leto'].map((n, i) => <input key={n} className="inp" style={i === 2 ? { flex: 1.5 } : undefined} inputMode="numeric" autoComplete="off" aria-label={`${n} rojstva`} placeholder={n} value={f[i]} onFocus={e => e.target.select()} onChange={e => put(i, e.target.value)} />)}</span>
    {wrong ? <span className="small neg">Preveri datum rojstva.</span> : !v && age !== undefined && <span className="small mute">Zdaj je vpisana starost {age}. Z datumom rojstva se bo posodabljala sama.</span>}</div>
}
function MeSheet({ p, onClose }: { p: Partial<Profile>; onClose: () => void }) {
  const [v, setV] = useState(p), [badB, setBadB] = useState(false), put = (x: Partial<Profile>) => setV(o => ({ ...o, ...x }))
  const badH = v.height !== undefined && (v.height < 120 || v.height >= 230)
  return <Sheet title="Osebni podatki" onClose={onClose}><form className="stack" onSubmit={e => { e.preventDefault(); void patchProfile({ name: v.name?.trim() || undefined, born: v.born, age: v.born ? undefined : v.age, height: v.height, sex: v.sex }); onClose(); toast('Profil je shranjen.') }}>
    <label className="fld"><span>Ime (neobvezno)</span><input className="inp" value={v.name ?? ''} maxLength={40} autoComplete="given-name" onChange={e => put({ name: e.target.value })} /></label>
    <BornIn v={v.born} set={(born, bad) => { put({ born }); setBadB(bad) }} age={v.age} />
    <NumIn v={v.height} set={height => put({ height })} label="Višina" unit="cm" />
    <Seg label="Spol za izračun" v={v.sex ?? ''} set={x => x && put({ sex: x })} opts={[['m', 'Moški'], ['z', 'Ženska']]} />
    {badH && <p className="small neg">Preveri višino, vpiši jo v centimetrih.</p>}
    <button className="btn" disabled={badH || badB}>Shrani</button><p className="small mute">Podatki so potrebni samo za izračun kalorij. Ciljev sprememba ne popravi sama, zato po njej odpri Izračunaj cilje.</p></form></Sheet>
}
function TargetSheet({ v, onClose }: { v?: number; onClose: () => void }) {
  const [x, set] = useState(v), bad = x !== undefined && (x < 35 || x >= 300)
  return <Sheet title="Ciljna teža" onClose={onClose}><form onSubmit={e => { e.preventDefault(); if (bad) return; void patchKV('goals', { weight: x }); onClose() }}><NumIn v={x} set={set} label="Ciljna teža" unit="kg" auto hide /><p className="small mute" style={{ marginTop: 10 }}>V napredku je narisana kot črtkana črta. Če je ne želiš, polje izprazni.</p><div className="acts"><button className="btn" disabled={bad}>Shrani</button></div></form></Sheet>
}
function GoalsSheet({ g, cup, onClose }: { g: Goals; cup: number; onClose: () => void }) {
  const [v, setV] = useState<Partial<Goals>>(g), [c, setC] = useState<number | undefined>(cup), e = (v.p ?? 0) * 4 + (v.c ?? 0) * 4 + (v.f ?? 0) * 9, off = Math.abs(e - (v.kcal ?? 0)) > 60
  const p = (k: keyof Goals) => (x?: number) => setV(o => ({ ...o, [k]: x }))
  return <Sheet title="Kalorije in hranila" onClose={onClose}><div className="stack"><NumIn v={v.kcal} set={p('kcal')} label="Kalorije" unit="kcal" /><div className="cols"><NumIn v={v.p} set={p('p')} label="Beljakovine" unit="g" /><NumIn v={v.c} set={p('c')} label="Ogljikovi h." unit="g" /><NumIn v={v.f} set={p('f')} label="Maščobe" unit="g" /></div>
    {off && <p className="small mute">Hranila skupaj znašajo {int(e)} kcal. <button className="link" onClick={() => setV(o => ({ ...o, c: Math.max(0, Math.round(((o.kcal ?? 0) - (o.p ?? 0) * 4 - (o.f ?? 0) * 9) / 4)) }))}>Prilagodi ogljikove hidrate</button></p>}
    <div className="cols"><NumIn v={v.water} set={p('water')} label="Voda na dan" unit="ml" /><NumIn v={c} set={setC} label="Kozarec" unit="ml" /></div><NumIn v={v.weight} set={p('weight')} label="Ciljna teža (neobvezno)" unit="kg" />
    <button className="btn" disabled={!v.kcal || v.kcal < 800 || !v.water} onClick={() => { void setKV('goals', { ...g, ...v, p: v.p ?? 0, c: v.c ?? 0, f: v.f ?? 0 } as Goals); if (c) void patchKV('settings', { cup: c }); onClose() }}>Shrani</button></div></Sheet>
}
export function Plan({ onDone, ok = 'Uporabi te cilje' }: { onDone: () => void; ok?: string }) {
  const [p, setP] = useState<Partial<Profile>>({ sex: 'm', activity: 1.45, rate: 0 }), [badB, setBadB] = useState(false), age = ageOf(p), s = <K extends keyof Profile>(k: K) => (v?: Profile[K]) => setP(o => ({ ...o, [k]: v }))
  useEffect(() => { void (async () => { const x = await getKV('profile'), w = (await db.measures.where('type').equals('weight').sortBy('day')).at(-1); if (x || w) setP(o => ({ ...o, ...x, ...(w ? { weight: w.v } : {}) })) })() }, [])
  const g = !badB && complete(p) ? calcGoals(p) : null, minor = age !== undefined && age >= 14 && age < 18
  useEffect(() => { if (minor && (p.rate ?? 0) < 0) s('rate')(0) }, [minor])
  return <div className="stack" style={{ gap: 16 }}><Seg label="Spol za izračun" v={p.sex!} set={s('sex')} opts={[['m', 'Moški'], ['z', 'Ženska']]} />
    <BornIn v={p.born} set={(born, bad) => { s('born')(born); setBadB(bad) }} age={p.age} />
    <div className="cols"><NumIn v={p.height} set={s('height')} label="Višina" unit="cm" /><NumIn v={p.weight} set={s('weight')} label="Teža" unit="kg" /></div>
    <div className="stack" style={{ gap: 6 }}><span className="small mute">Aktivnost</span><div className="list">{ACTIVITY.map(a => <button key={a.v} className="row" aria-pressed={p.activity === a.v} onClick={() => s('activity')(a.v)}><span className="g"><span className={'t1' + (p.activity === a.v ? ' b' : '')}>{a.n}</span><span className="t2">{a.d}</span></span>{p.activity === a.v && <Icon n="check" />}</button>)}</div></div>
    <div className="stack" style={{ gap: 6 }}><span className="small mute">Cilj</span><div className="wrap">{([[-0.5, 'Izguba 0,5 kg/teden'], [-0.25, 'Izguba 0,25 kg/teden'], [0, 'Vzdrževanje'], [0.25, 'Pridobivanje 0,25 kg/teden']] as const).filter(x => !minor || x[0] >= 0).map(([r, n]) => <button key={r} className="chip" aria-pressed={p.rate === r} onClick={() => s('rate')(r)}>{n}</button>)}</div></div>
    {g ? <div className="card card2bg"><p><span className="big" style={{ fontSize: 34 }}>{int(g.kcal)}</span> kcal na dan</p><p className="t2">Beljakovine {g.p} g, ogljikovi hidrati {g.c} g, maščobe {g.f} g. Ocenjena poraba je {int(g.tdee)} kcal.</p>{g.floored && <p className="small" style={{ marginTop: 6 }}>Cilj sem dvignil na varno spodnjo mejo, zato bo sprememba počasnejša.</p>}</div> : <p className="small mute">{age !== undefined && age < 14 ? 'Izračun je primeren od 14. leta naprej.' : 'Vpiši datum rojstva, višino in težo.'}</p>}
    <button className="btn" disabled={!g} onClick={async () => { const { tdee: _, floored: __, ...x } = g!; await patchProfile(p.born ? { ...p, age: undefined } : p); await setKV('goals', { ...(await getKV('goals')), ...x }); if (!(await db.measures.where('type').equals('weight').count())) await setMeasure('weight', dayKey(), p.weight!); onDone() }}>{ok}</button>
    <p className="small mute">Izračun je ocena. Po dveh do treh tednih ga prilagodi glede na trend teže.</p></div>
}
