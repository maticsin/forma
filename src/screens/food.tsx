import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchDay, uid, useKV } from '../db'
import { sumM, scaleM, addM, ZERO } from '../lib/calc'
import { addDays, dayKey, relDay, shortDay } from '../lib/date'
import { int, num, pl } from '../lib/fmt'
import { MEALS, entryOf, loadFoods, mealNow, recipeFood, saveFood, searchFoods, suspicious, validEan } from '../lib/foods'
import { back, go, toast } from '../lib/store'
import type { Entry, Food, Macros, MealId, Portion, Recipe, SavedFood, SavedMeal } from '../types'
import { Barbell, MacroCols } from '../ui/barbell'
import { Confirm, Find, Gone, Icon, IconBtn, Menu, NumIn, Seg, Sheet, TextSheet } from '../ui/kit'
import { Scanner } from './scanner'

const amountText = (e: Pick<Entry, 'g' | 'u' | 'label'>) => (e.label ? e.label + (e.g ? ` (${num(e.g)} ${e.u ?? 'g'})` : '') : e.g ? `${num(e.g)} ${e.u ?? 'g'}` : '')
const MK = Object.keys(MEALS) as MealId[]

export function FoodPage({ day = dayKey() }: { day?: string }) {
  const goals = useKV('goals'), es = useLiveQuery(() => db.entries.where('day').equals(day).toArray(), [day])
  const [edit, setEdit] = useState<Entry>(), [menu, setMenu] = useState<MealId>(), [save, setSave] = useState<MealId>(), [copy, setCopy] = useState<MealId>(), [det, setDet] = useState(false)
  if (!goals || !es) return <div className="page" />
  const tot = sumM(es), left = goals.kcal - tot[0], today = dayKey()
  const nav = (n: number) => go('prehrana/' + addDays(day, n), true)
  const at = (m: MealId) => es.filter(e => e.meal === m).sort((a, b) => a.at - b.at)
  return <div className="page"><div className="head"><h1>{relDay(day)}</h1>
    <IconBtn n="back" label="Prejšnji dan" onClick={() => nav(-1)} /><label className="icb" style={{ position: 'relative' }} title="Izberi datum"><Icon n="today" /><input type="date" aria-label="Izberi datum" value={day} onChange={e => e.target.value && go('prehrana/' + e.target.value, true)} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%' }} onClick={e => { try { e.currentTarget.showPicker() } catch { /* iOS odpre sam */ } }} /></label><IconBtn n="next" label="Naslednji dan" onClick={() => nav(1)} /></div>
    <button className="card" style={{ width: '100%' }} onClick={() => setDet(true)} aria-label="Podrobnosti hranil"><span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="big">{int(Math.abs(left))}</span><span className="g">{left >= 0 ? 'kcal ostane' : <span className="neg b">kcal čez cilj</span>}</span></span>
      <span className="t2 n" style={{ fontWeight: 450, marginTop: 4 }}>{int(goals.kcal)} cilj − {int(tot[0])} hrana</span><Barbell m={tot} g={goals} /><MacroCols m={tot} g={goals} /></button>
    {MK.map(m => { const l = at(m), s = sumM(l); return <section key={m}>
      <div className="sec"><h2>{MEALS[m]}</h2><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{l.length > 0 && <span className="n">{int(s[0])} kcal</span>}<IconBtn n="more" label={`Možnosti: ${MEALS[m]}`} onClick={() => setMenu(m)} /></span></div>
      <div className="list">{l.map(e => <button className="row" key={e.id} onClick={() => setEdit(e)}><span className="g"><span className="t1">{e.n}</span><span className="t2">{[e.br, amountText(e)].filter(Boolean).join(' · ')}</span></span><span className="n">{int(e.m[0])}</span></button>)}
        <button className="row" onClick={() => go(`dodaj/${day}/${m}`)}><Icon n="plus" /><span className="g b">Dodaj</span></button></div></section> })}
    <Water day={day} goal={goals.water} />
    {menu && <Menu title={MEALS[menu]} onClose={() => setMenu(undefined)} items={[
      { n: 'copy', label: 'Kopiraj iz drugega dne', on: () => setCopy(menu) },
      at(menu).length > 0 && { n: 'star', label: 'Shrani kot obrok', sub: 'Naslednjič ga dodaš z enim dotikom', on: () => setSave(menu) },
      at(menu).length > 0 && day !== today && { n: 'next', label: 'Kopiraj na danes', on: () => void copyTo(at(menu), today, menu) },
      at(menu).length > 0 && { n: 'trash', label: 'Izprazni', red: true, on: () => { const l = at(menu); void db.entries.bulkDelete(l.map(e => e.id)); toast('Obrok je izpraznjen.', () => void db.entries.bulkPut(l)) } }]} />}
    {save && <TextSheet title="Shrani kot obrok" ph="Ime obroka, npr. Ovseni zajtrk" onClose={() => setSave(undefined)} onOk={n => void db.meals.put({ id: uid(), n, items: at(save).map(({ id: _, day: __, meal: ___, at: ____, ...r }) => r) }).then(() => toast('Obrok je shranjen.'))} />}
    {copy && <CopySheet day={day} meal={copy} onClose={() => setCopy(undefined)} />}
    {edit && <EntrySheet e={edit} onClose={() => setEdit(undefined)} />}
    {det && <Details m={tot} day={day} onClose={() => setDet(false)} />}
  </div>
}
async function copyTo(l: Entry[], day: string, meal: MealId) { await db.entries.bulkPut(l.map((e, i) => ({ ...e, id: uid(), day, meal, at: Date.now() + i }))); toast(`Kopirano: ${pl(l.length, 'živilo', 'živili', 'živila', 'živil')}.`) }
function CopySheet({ day, meal, onClose }: { day: string; meal: MealId; onClose: () => void }) {
  const l = useLiveQuery(() => db.entries.where('day').between(addDays(day, -21), addDays(day, 7), true, true).toArray(), [day])
  const groups = new Map<string, Entry[]>(); for (const e of l ?? []) if (!(e.day === day && e.meal === meal)) { const k = e.day + '|' + e.meal; groups.set(k, [...(groups.get(k) ?? []), e]) }
  const keys = [...groups.keys()].sort((a, b) => b.slice(0, 10).localeCompare(a.slice(0, 10)) || +(b.endsWith(meal)) - +(a.endsWith(meal)))
  return <Sheet title={`Kopiraj v: ${MEALS[meal]}`} onClose={onClose}>{l && !keys.length ? <p className="empty">V zadnjih treh tednih ni vnosov.</p> : <div className="list">{keys.map(k => { const g = groups.get(k)!; return <button className="row" key={k} onClick={() => { onClose(); void copyTo(g, day, meal) }}><span className="g"><span className="t1">{MEALS[k.slice(11) as MealId]}, {relDay(k.slice(0, 10)).toLowerCase()}</span><span className="t2">{g.map(e => e.n).join(', ')}</span></span><span className="n">{int(sumM(g)[0])}</span></button> })}</div>}</Sheet>
}
function Details({ m, day, onClose }: { m: Macros; day: string; onClose: () => void }) {
  const e = [m[1] * 4, m[2] * 4, m[3] * 9], s = e[0] + e[1] + e[2] || 1
  const rows: [string, number, string][] = [['Vlaknine', m[4], 'vsaj 30 g'], ['Sladkorji', m[5], 'čim manj dodanih'], ['Nasičene maščobe', m[6], `do ${int((m[0] * 0.1) / 9)} g (10 % energije)`], ['Sol', m[7], 'do 5 g']]
  return <Sheet title={`Hranila, ${relDay(day).toLowerCase()}`} onClose={onClose}><div className="stack">
    <div>{(['Beljakovine', 'Ogljikovi hidrati', 'Maščobe'] as const).map((n, i) => <p key={n} style={{ display: 'flex', padding: '5px 0', alignItems: 'center' }}><i className={'dot ' + ['r1', 'b1', 'y1'][i]} /><span className="g">{n}</span><b className="n">{num(m[i + 1])} g</b><span className="mute r" style={{ width: 56 }}>{int((e[i] / s) * 100)} %</span></p>)}</div>
    <div className="list">{rows.map(([n, v, t]) => <div className="row" key={n}><span className="g"><span className="t1">{n}</span><span className="t2">Priporočilo: {t}</span></span><b className="n">{num(v)} g</b></div>)}</div>
    <p className="small mute">Pri nekaterih izdelkih vlaknine in sol niso navedene, zato je lahko dejanska vrednost višja.</p></div></Sheet>
}
export function Water({ day, goal }: { day: string; goal: number }) {
  const s = useKV('settings'), d = useLiveQuery(() => db.days.get(day), [day]), [ed, setEd] = useState(false), v = d?.water ?? 0
  if (!s?.water) return null
  const add = (n: number) => void patchDay(day, o => ({ water: Math.max(0, (o.water ?? 0) + n) }))
  return <section><div className="sec"><h2>Voda</h2></div><div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}><button className="g" onClick={() => setEd(true)} aria-label="Uredi količino vode"><b className="n" style={{ fontSize: 20 }}>{num(v / 1000, 2)}<span className="mute" style={{ fontWeight: 480, fontSize: 15 }}> / {num(goal / 1000, 2)} l</span></b><div className="meter"><i className="b1" style={{ width: Math.min(100, (v / goal) * 100) + '%' }} /></div></button>
    <button className="btn sec2 fit lo" aria-label="Odstrani kozarec" disabled={!v} onClick={() => add(-s.cup)}>−</button><button className="btn sec2 fit lo" onClick={() => add(s.cup)}><Icon n="drop" s />+{num(s.cup / 100, 1)} dl</button></div>
    {ed && <WaterSheet v={v} onClose={() => setEd(false)} onOk={n => void patchDay(day, { water: n })} />}</section>
}
function WaterSheet({ v, onOk, onClose }: { v: number; onOk: (n: number) => void; onClose: () => void }) {
  const [n, set] = useState<number | undefined>(v || undefined)
  return <Sheet title="Voda" onClose={onClose}><NumIn v={n} set={set} label="Skupaj" unit="ml" auto /><div className="acts"><button className="btn" onClick={() => { onOk(n ?? 0); onClose() }}>Shrani</button></div></Sheet>
}

/* ---------- vnos količine ---------- */
export function Amount({ f, amt, pi, set }: { f: Pick<Food, 's' | 'u'>; amt?: number; pi: number; set: (amt: number | undefined, pi: number) => void }) {
  const u = f.u ?? 'g', opts: Portion[] = [[u, 1], ...f.s]
  return <div className="stack" style={{ gap: 10 }}><NumIn v={amt} set={v => set(v, pi)} label={pi ? 'Število' : 'Količina'} unit={pi ? '×' : u} />
    {opts.length > 1 && <div className="wrap" role="group" aria-label="Enota">{opts.map(([n, g], i) => <button key={i} className="chip" aria-pressed={pi === i} onClick={() => { if (i === pi) return; set(i ? 1 : f.s[pi - 1] ? Math.round((amt ?? 1) * f.s[pi - 1][1]) : 100, i) }}>{i ? `${n} (${num(g)} ${u})` : u === 'g' ? 'grami' : 'mililitri'}</button>)}</div>}</div>
}
const grams = (f: Pick<Food, 's'>, amt: number | undefined, pi: number) => (amt ?? 0) * (pi ? (f.s[pi - 1]?.[1] ?? 1) : 1)
const label = (f: Pick<Food, 's'>, amt: number | undefined, pi: number) => (pi ? `${num(amt, 2)} × ${f.s[pi - 1]?.[0]}` : undefined)
const Preview = ({ m }: { m: Macros }) => <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr 1fr', gap: 8, padding: '4px 0' }}><div><b className="n" style={{ fontSize: 27, lineHeight: 1.1 }}>{int(m[0])}</b><span className="t2">kcal</span></div>{(['Beljak.', 'OH', 'Mašč.'] as const).map((n, i) => <div key={n}><b className="n" style={{ fontSize: 18, lineHeight: '30px' }}>{num(m[i + 1])} g</b><span className="t2"><i className={'dot ' + ['r1', 'b1', 'y1'][i]} />{n}</span></div>)}</div>

export function FoodSheet({ f, meal, ok, onAdd, onClose, onEdit }: { f: Food | SavedFood; meal?: MealId; ok?: string; onAdd: (x: { f: Food; g: number; label?: string; meal: MealId; amt: number; pi: number }) => void; onClose: () => void; onEdit?: () => void }) {
  const sv = useLiveQuery(() => db.foods.get(f.id).then(x => x ?? null), [f.id])
  const [st, setSt] = useState<{ amt?: number; pi: number }>(), [ml, setMl] = useState<MealId>(meal ?? mealNow())
  const d0 = f.s.length ? { amt: 1, pi: 1 } : { amt: 100, pi: 0 }
  const last = sv?.amt && (sv.pi ?? 0) <= f.s.length ? { amt: sv.amt, pi: sv.pi ?? 0 } : undefined
  const { amt, pi } = st ?? last ?? d0, g = grams(f, amt, pi)
  if (sv === undefined) return null
  return <Sheet title={f.n} onClose={onClose} action={<button className="icb" aria-label={sv?.fav ? 'Odstrani iz priljubljenih' : 'Med priljubljene'} aria-pressed={!!sv?.fav} style={sv?.fav ? { color: 'var(--yellow)' } : undefined} onClick={async () => { await saveFood(f); await db.foods.update(f.id, { fav: sv?.fav ? 0 : 1 }) }}><Icon n="star" /></button>}><div className="stack" style={{ gap: 16 }}>
    <p className="t2" style={{ marginTop: -8 }}>{[f.br, `${int(f.m[0])} kcal na 100 ${f.u ?? 'g'}`].filter(Boolean).join(' · ')}</p>
    <Preview m={scaleM(f.m, g / 100)} />
    {suspicious(f.m) && f.src === 'off' && <p className="small" style={{ background: 'var(--yellow-t)', padding: '9px 12px', borderRadius: 10 }}>Kalorije se ne ujemajo povsem s hranili. Preveri vrednosti na embalaži.</p>}
    <Amount f={f} amt={amt} pi={pi} set={(a, p) => setSt({ amt: a, pi: p })} />
    {!ok && <Seg label="Obrok" v={ml} set={setMl} opts={MK.map(k => [k, MEALS[k]])} />}
    <button className="btn" disabled={!(g > 0)} onClick={() => onAdd({ f, g, label: label(f, amt, pi), meal: ml, amt: amt!, pi })}>{ok ?? 'Dodaj'}</button>
    <details><summary className="small mute">Vsa hranila in podatki</summary><div className="small" style={{ paddingTop: 8 }}>{['Vlaknine', 'Sladkorji', 'Nasičene maščobe', 'Sol'].map((n, i) => <p key={n} style={{ display: 'flex' }}><span className="g">{n}</span>{num((f.m[i + 4] * g) / 100, 2)} g</p>)}
      <p className="mute" style={{ marginTop: 6 }}>Vir: {f.src === 'off' ? 'Open Food Facts' : f.src === 'base' ? 'USDA FoodData Central' : f.src === 'rec' ? 'tvoj recept' : 'tvoj vnos'}{f.code ? `, koda ${f.code}` : ''}</p>{f.src !== 'rec' && onEdit && <button className="link" style={{ margin: '4px 0 0' }} onClick={onEdit}>Popravi vrednosti</button>}</div></details>
  </div></Sheet>
}
function EntrySheet({ e, onClose }: { e: Entry; onClose: () => void }) {
  const per = e.g ? scaleM(e.m, 100 / e.g) : null, food = useLiveQuery(() => (e.food ? db.foods.get(e.food) : undefined), [e.food])
  const [g, setG] = useState(e.g), [ml, setMl] = useState(e.meal), [kc, setKc] = useState<number | undefined>(Math.round(e.m[0]))
  const m = per ? scaleM(per, (g ?? 0) / 100) : e.m.map((v, i) => (i ? v : (kc ?? 0)))
  return <Sheet title={e.n} onClose={onClose}><div className="stack" style={{ gap: 16 }}><Preview m={m} />
    {per ? <><NumIn v={g} set={setG} label="Količina" unit={e.u ?? 'g'} />{food && food.s.length > 0 && <div className="wrap">{food.s.map(([n, x]) => <button key={n} className="chip" onClick={() => setG(x)}>{n} ({num(x)} {e.u ?? 'g'})</button>)}</div>}</> : <NumIn v={kc} set={setKc} label="Kalorije" unit="kcal" />}
    <Seg label="Obrok" v={ml} set={setMl} opts={MK.map(k => [k, MEALS[k]])} />
    <div className="cols"><button className="btn warn" onClick={() => { void db.entries.delete(e.id); onClose(); toast('Vnos je izbrisan.', () => void db.entries.put(e)) }}>Izbriši</button>
      <button className="btn" disabled={per ? !g : !kc} onClick={() => { void db.entries.put({ ...e, g, m, meal: ml, label: g === e.g ? e.label : undefined }); onClose() }}>Shrani</button></div></div></Sheet>
}

/* ---------- dodajanje ---------- */
/** Tudi še neuporabljeni recepti se najdejo v iskanju. */
const withRecipes = (mine: SavedFood[] = [], rs: Recipe[] = []) => [...mine, ...rs.filter(r => !mine.some(f => f.id === 'r' + r.id)).map(r => ({ ...recipeFood(r), uses: 0, last: 0 }))]
type Tab = 'n' | 'f' | 'o' | 'r'
export function AddFoodPage({ day, meal, scan }: { day: string; meal: MealId; scan?: boolean }) {
  const [q, setQ] = useState(''), [tab, setTab] = useState<Tab>('n'), [ready, setReady] = useState<boolean | null>(null), [sel, setSel] = useState<Food>(), [form, setForm] = useState<Partial<Food>>(), [sc, setSc] = useState(!!scan), [quick, setQuick] = useState(false), [added, setAdded] = useState(0), [ml, setMl] = useState(meal), [mm, setMm] = useState<SavedMeal>(), [rm, setRm] = useState<Recipe>()
  const mine = useLiveQuery(() => db.foods.orderBy('last').reverse().toArray(), []), meals = useLiveQuery(() => db.meals.toArray(), []), recipes = useLiveQuery(() => db.recipes.toArray(), [])
  useEffect(() => { loadFoods().then(() => setReady(true), () => setReady(false)) }, [])
  const res = useMemo(() => (ready !== null ? searchFoods(q, withRecipes(mine, recipes)) : []), [q, ready, mine, recipes])
  const add = async (x: { f: Food; g: number; label?: string; meal: MealId; amt: number; pi: number }) => {
    await db.entries.put({ ...entryOf(x.f, x.g, x.label), id: uid(), day, meal: x.meal, at: Date.now() }); await saveFood(x.f, { amt: x.amt, pi: x.pi })
    setSel(undefined); setAdded(a => a + 1); setQ(''); toast(`${x.f.n}: dodano, ${int((x.f.m[0] * x.g) / 100)} kcal.`)
  }
  const again = async (f: SavedFood) => { const g = grams(f, f.amt ?? 100, f.pi ?? 0); await add({ f, g, label: label(f, f.amt, f.pi ?? 0), meal: ml, amt: f.amt ?? 100, pi: f.pi ?? 0 }) }
  const row = (f: Food | SavedFood) => { const s = f as SavedFood, ok = s.amt && (s.pi ?? 0) <= f.s.length, g = ok ? grams(f, s.amt, s.pi ?? 0) : f.s[0]?.[1] ?? 100
    return <div className="row" key={f.id} style={{ padding: 0 }}><button className="g" style={{ padding: '10px 0 10px 14px' }} onClick={() => setSel(f)}><span className="t1">{f.n}</span><span className="t2">{[f.br, ok ? (s.pi ? label(f, s.amt, s.pi) : `${num(s.amt)} ${f.u ?? 'g'}`) : f.s[0] ? `${f.s[0][0]} (${num(g)} ${f.u ?? 'g'})` : `100 ${f.u ?? 'g'}`].filter(Boolean).join(' · ')}</span></button><span className="n">{int((f.m[0] * g) / 100)}</span>
      {ok ? <button className="icb" style={{ margin: '0 6px 0 0' }} aria-label={`Dodaj ${f.n}, enako kot zadnjič`} onClick={() => void again(s)}><Icon n="plus" /></button> : <button className="icb" style={{ margin: '0 6px 0 0', color: 'var(--faint)' }} aria-label={`Izberi količino: ${f.n}`} onClick={() => setSel(f)}><Icon n="next" s /></button>}</div> }
  const recent = (mine ?? []).filter(f => f.uses > 0).slice(0, 40), favs = (mine ?? []).filter(f => f.fav), own = (mine ?? []).filter(f => f.src === 'me')
  return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back('prehrana/' + day)} /><h1 className="sm">{MEALS[ml]}{day !== dayKey() ? `, ${shortDay(day)}` : ''}</h1>{added > 0 && <button className="btn fit lo" onClick={() => back('prehrana/' + day)}>Končano</button>}</div>
    <div className="cols" style={{ alignItems: 'center', marginBottom: 10 }}><Find v={q} set={setQ} ph="Išči živilo ali izdelek" /><button className="btn fit" style={{ flex: 'none', minHeight: 46, padding: '0 14px' }} aria-label="Skeniraj črtno kodo" onClick={() => setSc(true)}><Icon n="scan" /></button></div>
    {q ? <>{ready === null ? <p className="empty">Nalagam živila …</p> : <div className="list">{res.map(row)}{!res.length && <p className="empty">Ni zadetkov za »{q}«. Preveri zapis, skeniraj kodo ali vnesi živilo ročno.</p>}
      <button className="row" onClick={() => setForm({ n: q })}><Icon n="plus" /><span className="g">Dodaj novo živilo »{q}«</span></button></div>}{ready === false && <p className="small mute" style={{ marginTop: 8 }}>Zbirka živil se ni naložila. Iščem samo po tvojih živilih.</p>}</>
      : <>
        <div className="cols" style={{ marginBottom: 12 }}><button className="btn on-bg lo" onClick={() => setQuick(true)}><Icon n="flash" s />Hiter vnos</button><button className="btn on-bg lo" onClick={() => setForm({})}><Icon n="plus" s />Novo živilo</button></div>
        <Seg label="Seznam" v={tab} set={setTab} opts={[['n', 'Nedavno'], ['f', 'Priljub.'], ['o', 'Obroki'], ['r', 'Recepti']]} />
        {tab === 'n' && (recent.length ? <div className="list">{recent.map(row)}</div> : <p className="card empty">Živila, ki jih dodaš, bodo tu. Naslednjič zadošča en dotik na plus.</p>)}
        {tab === 'f' && (favs.length + own.length ? <div className="list">{[...favs, ...own.filter(o => !o.fav)].map(row)}</div> : <p className="card empty">Z zvezdico pri živilu si ustvariš seznam priljubljenih.</p>)}
        {tab === 'o' && (meals?.length ? <div className="list">{meals.map(m => <div className="row" key={m.id} style={{ paddingRight: 6 }}><button className="g" onClick={async () => { await db.entries.bulkPut(m.items.map((i, k) => ({ ...i, id: uid(), day, meal: ml, at: Date.now() + k }))); setAdded(a => a + 1); toast(`${m.n}: dodano.`) }}><span className="t1">{m.n}</span><span className="t2">{m.items.map(i => i.n).join(', ')}</span></button><span className="n">{int(sumM(m.items)[0])}</span><IconBtn n="trash" label={`Izbriši obrok ${m.n}`} onClick={() => setMm(m)} /></div>)}</div> : <p className="card empty">V dnevniku pri obroku izberi »Shrani kot obrok« in ga tu dodaj z enim dotikom.</p>)}
        {tab === 'r' && <div className="list">{recipes?.map(r => { const f = recipeFood(r); return <div className="row" key={r.id} style={{ paddingRight: 6 }}><button className="g" onClick={() => setSel(f)}><span className="t1">{r.n}</span><span className="t2">porcija {num(f.s[0][1])} g</span></button><span className="n">{int((f.m[0] * f.s[0][1]) / 100)}</span><IconBtn n="more" label={`Možnosti: ${r.n}`} onClick={() => setRm(r)} /></div> })}<button className="row" onClick={() => go('recept/nov')}><Icon n="plus" /><span className="g b">Nov recept</span></button></div>}
      </>}
    {sel && <FoodSheet f={sel} meal={ml} onClose={() => setSel(undefined)} onAdd={x => { setMl(x.meal); void add(x) }} onEdit={() => { setForm(sel); setSel(undefined) }} />}
    {form && <FoodForm init={form} onClose={() => setForm(undefined)} onDone={f => { setForm(undefined); setSel(f) }} />}
    {quick && <Quick onClose={() => setQuick(false)} onOk={async (n, m) => { await db.entries.put({ id: uid(), day, meal: ml, at: Date.now(), n, m }); setAdded(a => a + 1); toast('Dodano.') }} />}
    {sc && <Scanner onClose={() => setSc(false)} onFood={f => { setSc(false); setSel(f) }} onManual={code => { setSc(false); setForm({ code }) }} />}
    {mm && <Confirm title={`Izbrišem obrok ${mm.n}?`} text="Vnosi v dnevniku ostanejo." yes="Izbriši" onClose={() => setMm(undefined)} onYes={() => void db.meals.delete(mm.id)} />}
    {rm && <Menu title={rm.n} onClose={() => setRm(undefined)} items={[{ n: 'edit', label: 'Uredi', on: () => go('recept/' + rm.id) }, { n: 'trash', label: 'Izbriši', red: true, on: () => { void db.recipes.delete(rm.id); void db.foods.delete('r' + rm.id); toast('Recept je izbrisan.', () => void db.recipes.put(rm)) } }]} />}
  </div>
}
function Quick({ onOk, onClose }: { onOk: (n: string, m: Macros) => void; onClose: () => void }) {
  const [n, setN] = useState(''), [v, setV] = useState<(number | undefined)[]>([]), put = (i: number) => (x?: number) => setV(o => { const c = [...o]; c[i] = x; return c })
  const est = (v[1] ?? 0) * 4 + (v[2] ?? 0) * 4 + (v[3] ?? 0) * 9, k = v[0] ?? est
  return <Sheet title="Hiter vnos" onClose={onClose}><div className="stack"><NumIn v={v[0]} set={put(0)} label="Kalorije" unit="kcal" auto ph={est ? int(est) : ''} /><div className="cols"><NumIn v={v[1]} set={put(1)} label="Beljakovine" unit="g" /><NumIn v={v[2]} set={put(2)} label="OH" unit="g" /><NumIn v={v[3]} set={put(3)} label="Maščobe" unit="g" /></div>
    <label className="fld"><span>Ime (neobvezno)</span><input className="inp" value={n} onChange={e => setN(e.target.value)} placeholder="npr. kosilo zunaj" /></label><button className="btn" disabled={!k} onClick={() => { onClose(); onOk(n.trim() || 'Hiter vnos', [k, v[1] ?? 0, v[2] ?? 0, v[3] ?? 0, 0, 0, 0, 0]) }}>Dodaj</button></div></Sheet>
}
export function FoodForm({ init, onDone, onClose }: { init: Partial<Food>; onDone: (f: Food) => void; onClose: () => void }) {
  const [n, setN] = useState(init.n ?? ''), [br, setBr] = useState(init.br ?? ''), [code, setCode] = useState(init.code ?? ''), [u, setU] = useState(init.u ?? 'g'), [v, setV] = useState<(number | undefined)[]>(init.m ?? []), [por, setPor] = useState<number | undefined>(init.s?.[0]?.[1])
  const put = (i: number) => (x?: number) => setV(o => { const c = [...o]; c[i] = x; return c }), m = ZERO.map((_, i) => v[i] ?? 0), bad = v[0] !== undefined && suspicious(m), codeBad = !!code && !validEan(code)
  return <Sheet full title={init.id ? 'Popravi živilo' : 'Novo živilo'} onClose={onClose}><div className="stack">
    <label className="fld"><span>Ime</span><input className="inp" value={n} onChange={e => setN(e.target.value)} autoFocus={!init.n} /></label>
    <div className="cols"><label className="fld"><span>Znamka</span><input className="inp" value={br} onChange={e => setBr(e.target.value)} /></label><label className="fld"><span>Črtna koda</span><input className="inp" inputMode="numeric" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /></label></div>
    {codeBad && <p className="small neg">Koda ni veljavna, preveri številke.</p>}
    <Seg label="Enota" v={u} set={setU} opts={[['g', 'Vrednosti na 100 g'], ['ml', 'na 100 ml']]} />
    <NumIn v={v[0]} set={put(0)} label="Energija" unit="kcal" />
    <div className="cols"><NumIn v={v[3]} set={put(3)} label="Maščobe" unit="g" /><NumIn v={v[6]} set={put(6)} label="od tega nasičene" unit="g" /></div>
    <div className="cols"><NumIn v={v[2]} set={put(2)} label="Ogljikovi hidrati" unit="g" /><NumIn v={v[5]} set={put(5)} label="od tega sladkorji" unit="g" /></div>
    <div className="cols"><NumIn v={v[4]} set={put(4)} label="Vlaknine" unit="g" /><NumIn v={v[1]} set={put(1)} label="Beljakovine" unit="g" /></div>
    <div className="cols"><NumIn v={v[7]} set={put(7)} label="Sol" unit="g" /><NumIn v={por} set={setPor} label="Porcija (neobvezno)" unit={u} /></div>
    {bad && <p className="small" style={{ background: 'var(--yellow-t)', padding: '9px 12px', borderRadius: 10 }}>Kalorije se ne ujemajo s hranili. Preveri, ali so vrednosti na 100 {u} in v kcal, ne kJ.</p>}
    <button className="btn" disabled={!n.trim() || v[0] === undefined || codeBad} onClick={async () => {
      const f: Food = { ...init, id: init.id ?? (code ? 'o' + code : 'm' + uid()), n: n.trim(), br: br.trim() || undefined, code: code || undefined, u, m, s: por ? [['porcija', por], ...(init.s ?? []).slice(1)] : [], src: init.src && init.src !== 'base' ? init.src : 'me' }
      await saveFood(f); onDone(f)
    }}>Shrani živilo</button></div></Sheet>
}

/* ---------- recept ---------- */
export function RecipePage({ id }: { id: string }) {
  const src = useLiveQuery(async () => (id === 'nov' ? { id: uid(), n: '', servings: 2, items: [] } as Recipe : (await db.recipes.get(id)) ?? null), [id])
  if (src === null) return <Gone text="Tega recepta ni več." to="prehrana" />
  return src ? <RecipeEdit key={id} src={src} /> : null
}
function RecipeEdit({ src }: { src: Recipe }) {
  const [init] = useState(src), [r, setR] = useState<Omit<Recipe, 'servings'> & { servings?: number }>(src), [ask, setAsk] = useState(false), n = Math.max(1, r.servings ?? 1), [q, setQ] = useState(''), [sel, setSel] = useState<Food>(), [ready, setReady] = useState(false), [sc, setSc] = useState(false), [form, setForm] = useState<Partial<Food>>()
  const mine = useLiveQuery(() => db.foods.toArray(), [])
  useEffect(() => { loadFoods().finally(() => setReady(true)).catch(() => {}) }, [])
  const res = useMemo(() => (ready ? searchFoods(q, (mine ?? []).filter(f => f.id !== 'r' + r.id), 25) : []), [q, ready, mine])
  const tot = r.items.reduce((s, i) => addM(s, i.m), ZERO), per = scaleM(tot, 1 / n)
  return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => (r === init ? back('prehrana') : setAsk(true))} /><h1 className="sm">Recept</h1><button className="btn fit lo" disabled={!r.n.trim() || !r.items.length} onClick={async () => { const x = { ...r, servings: n, n: r.n.trim() }; await db.recipes.put(x); if (await db.foods.get('r' + r.id)) await saveFood(recipeFood(x)); back('prehrana'); toast('Recept je shranjen.') }}>Shrani</button></div>
    <div className="card stack"><label className="fld"><span>Ime</span><input className="inp" value={r.n} onChange={e => setR({ ...r, n: e.target.value })} placeholder="npr. Bolonjska omaka" /></label><NumIn v={r.servings} set={v => setR({ ...r, servings: v })} label="Število porcij" /><div><p className="t2">Ena porcija</p><Preview m={per} /></div></div>
    <div className="sec"><h2>Sestavine</h2></div>
    {r.items.length > 0 && <div className="list" style={{ marginBottom: 12 }}>{r.items.map((i, k) => <div className="row" key={k} style={{ paddingRight: 6 }}><span className="g"><span className="t1">{i.n}</span><span className="t2">{num(i.g)} {i.u ?? 'g'}</span></span><span className="n">{int(i.m[0])}</span><IconBtn n="x" label={`Odstrani ${i.n}`} onClick={() => setR({ ...r, items: r.items.filter((_, j) => j !== k) })} /></div>)}</div>}
    <div className="cols" style={{ alignItems: 'center' }}><Find v={q} set={setQ} ph="Dodaj sestavino" /><button className="btn fit" style={{ flex: 'none', minHeight: 46, padding: '0 14px' }} aria-label="Skeniraj črtno kodo" onClick={() => setSc(true)}><Icon n="scan" /></button></div>
    {q && <div className="list" style={{ marginTop: 10 }}>{res.map(f => <button key={f.id} className="row" onClick={() => setSel(f)}><span className="g"><span className="t1">{f.n}</span><span className="t2">{f.br}</span></span><span className="mute small">{int(f.m[0])} kcal/100 {f.u ?? 'g'}</span></button>)}{ready && !res.length && <p className="empty">Ni zadetkov.</p>}</div>}
    {ask && <Confirm title="Zavržem spremembe?" yes="Zavrzi" onClose={() => setAsk(false)} onYes={() => back('prehrana')} />}
    {sel && <FoodSheet f={sel} ok="Dodaj v recept" onClose={() => setSel(undefined)} onAdd={x => { setR(o => ({ ...o, items: [...o.items, { n: x.f.n, g: x.g, u: x.f.u, m: scaleM(x.f.m, x.g / 100) }] })); setSel(undefined); setQ('') }} />}
    {sc && <Scanner onClose={() => setSc(false)} onFood={f => { setSc(false); setSel(f) }} onManual={code => { setSc(false); setForm({ code }) }} />}
    {form && <FoodForm init={form} onClose={() => setForm(undefined)} onDone={f => { setForm(undefined); setSel(f) }} />}
  </div>
}
