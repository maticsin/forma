import { useEffect, useRef, useState } from 'react'
import { db, patchKV, useKV } from '../db'
import { backupNow, restoreBackup, saveFile } from '../lib/backup'
import { exportCSV, importStrong } from '../lib/csv'
import { dayKey, mmss, relDay } from '../lib/date'
import { useLib } from '../lib/exercises'
import { num, plWorkouts } from '../lib/fmt'
import { active, back, rest, toast } from '../lib/store'
import { RestSheet } from '../ui/editor'
import { Confirm, Icon, IconBtn, Seg, Sheet, Switch } from '../ui/kit'

export function SettingsPage() {
  const s = useKV('settings'), lib = useLib(), [sh, setSh] = useState<'rest' | 'warm' | 'plates' | 'wipe' | 'src'>(), [imp, setImp] = useState<string>(), [res, setRes] = useState<string>()
  const f1 = useRef<HTMLInputElement>(null), f2 = useRef<HTMLInputElement>(null), [space, setSpace] = useState<string>()
  useEffect(() => { void navigator.storage?.persisted?.().then(p => setSpace(p ? 'Podatki so zaščiteni pred samodejnim brisanjem.' : 'Aplikacijo dodaj na začetni zaslon, da iOS podatkov ne počisti.')) }, [])
  if (!s) return <div className="page" />
  const set = (p: Partial<typeof s>) => void patchKV('settings', p)
  const row = (n: string, v: string, on: () => void) => <button className="row" onClick={on}><span className="g">{n}</span><span className="mute">{v}</span><Icon n="next" s /></button>
  const sw = (n: string, k: 'autoRest' | 'sound' | 'awake' | 'checkin' | 'water', d?: string) => <div className="row"><span className="g"><span className="t1">{n}</span>{d && <span className="t2">{d}</span>}</span><Switch label={n} on={s[k]} set={v => set({ [k]: v })} /></div>
  const read = (el: HTMLInputElement, f: (t: string) => void) => { const x = el.files?.[0]; el.value = ''; if (x) void x.text().then(f) }
  return <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back()} /><h1 className="sm">Nastavitve</h1></div>
    <div className="sec" style={{ marginTop: 4 }}><h2>Trening</h2></div><div className="list">{row('Počitek med serijami', s.rest ? mmss(s.rest) : 'Brez', () => setSh('rest'))}{row('Počitek po ogrevalni', s.warmRest ? mmss(s.warmRest) : 'Brez', () => setSh('warm'))}{row('Drog in plošče', `${num(s.bar)} kg`, () => setSh('plates'))}{sw('Samodejni počitek', 'autoRest', 'Zažene se, ko označiš serijo')}{sw('Zvok ob koncu počitka', 'sound', 'Slišiš ga, če telefon ni v tihem načinu')}{sw('Zaslon ostane prižgan', 'awake', 'Med treningom, da odštevalnik zapiska')}</div>
    <div className="sec"><h2>Prikaz</h2></div><div className="stack"><Seg label="Tema" v={s.theme} set={theme => set({ theme })} opts={[['auto', 'Kot telefon'], ['light', 'Svetla'], ['dark', 'Temna']]} /><div className="list">{sw('Voda', 'water')}{sw('Počutje in navade', 'checkin', 'Spanec, razpoloženje, energija')}</div></div>
    <div className="sec"><h2>Podatki</h2></div><div className="list">
      {row('Shrani varnostno kopijo', s.lastBackup ? relDay(dayKey(s.lastBackup)) : 'Še nikoli', () => void backupNow(dayKey()))}{row('Obnovi iz kopije', '', () => f1.current!.click())}{row('Uvozi zgodovino iz Stronga', '', () => f2.current!.click())}{row('Izvozi treninge v CSV', '', () => void saveFile(`forma-treningi-${dayKey()}.csv`, exportCSV(lib.workouts, id => lib.get(id)?.n ?? id), 'text/csv'))}
      <button className="row neg" onClick={() => setSh('wipe')}><span className="g">Izbriši vse podatke</span></button></div>
    <p className="small mute" style={{ margin: '10px 2px' }}>Vse, kar vpišeš, je shranjeno samo v tem telefonu. {space}</p>
    <div className="list">{row('Viri podatkov in licence', '', () => setSh('src'))}</div>
    <input ref={f1} type="file" accept=".json,application/json" hidden onChange={e => read(e.target, setRes)} /><input ref={f2} type="file" accept=".csv,text/csv,text/plain" hidden onChange={e => read(e.target, setImp)} />
    {sh === 'rest' && <RestSheet v={s.rest} onClose={() => setSh(undefined)} onOk={rest => set({ rest })} />}{sh === 'warm' && <RestSheet v={s.warmRest} onClose={() => setSh(undefined)} onOk={warmRest => set({ warmRest })} />}
    {sh === 'plates' && <Sheet title="Drog in plošče" onClose={() => setSh(undefined)}><div className="stack"><Seg label="Teža droga" v={s.bar} set={bar => set({ bar })} opts={[[20, '20 kg'], [15, '15 kg'], [10, '10 kg'], [7.5, '7,5 kg']]} /><p className="small mute">Plošče v tvojem fitnesu, uporabljajo se pri izračunu na stran.</p><div className="wrap">{[25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5].map(p => { const on = s.plates.includes(p); return <button key={p} className="chip" aria-pressed={on} onClick={() => set({ plates: on ? s.plates.filter(x => x !== p) : [...s.plates, p] })}>{num(p, 2)}</button> })}</div></div></Sheet>}
    {sh === 'src' && <Sheet title="Viri podatkov" onClose={() => setSh(undefined)}><div className="stack small"><p><b>Izdelki in črtne kode:</b> Open Food Facts (openfoodfacts.org), licenca Open Database License (ODbL). Podatke vnašajo uporabniki, zato so lahko napačni.</p><p><b>Osnovna živila:</b> USDA FoodData Central, SR Legacy, javna last. Ogljikovi hidrati so prikazani brez vlaknin, kot na evropskih embalažah.</p><p><b>Seznam vaj:</b> Free Exercise DB, Unlicense. Slovenska navodila in animacije so narejeni za to aplikacijo.</p><p><b>Pisava:</b> Archivo, SIL Open Font License.</p><p className="mute">Izračuni kalorij so ocene in ne nadomeščajo nasveta zdravnika ali dietetika.</p></div></Sheet>}
    {sh === 'wipe' && <Confirm title="Izbrišem vse podatke?" text="Izbrisani bodo treningi, predloge, dnevnik prehrane in meritve. Tega ni mogoče razveljaviti. Prej shrani varnostno kopijo." yes="Izbriši vse" onClose={() => setSh(undefined)} onYes={async () => { active.set(null); rest.set(null); await db.delete(); location.hash = ''; location.reload() }} />}
    {res && <Confirm title="Obnovim iz kopije?" text="Trenutni podatki v aplikaciji bodo zamenjani s tistimi iz kopije." yes="Zamenjaj podatke" onClose={() => setRes(undefined)} onYes={() => void restoreBackup(res).then(() => toast('Podatki so obnovljeni.'), e => toast(e instanceof SyntaxError ? 'Datoteke ni mogoče prebrati.' : e.message))} />}
    {imp && <StrongImport text={imp} onClose={() => setImp(undefined)} />}
  </div>
}
function StrongImport({ text, onClose }: { text: string; onClose: () => void }) {
  const lib = useLib(), [u, setU] = useState<'kg' | 'lb'>('kg'), [init] = useState(lib.list)
  let r: ReturnType<typeof importStrong> | undefined, err = ''
  try { r = importStrong(text, init, u) } catch (e) { err = (e as Error).message }
  return <Sheet title="Uvoz iz Stronga" onClose={onClose}>{r?.workouts.length ? <div className="stack"><p>Našel sem <b>{plWorkouts(r.workouts.length)}</b> od {r.workouts.map(w => w.day).sort()[0].split('-').reverse().map(Number).join('. ')} naprej.{r.custom.length > 0 && ` Vaje, ki jih še ni v knjižnici (${r.custom.length}), se dodajo kot tvoje.`}</p><Seg label="Enota v Strongu" v={u} set={setU} opts={[['kg', 'Strong v kg'], ['lb', 'Strong v lb']]} />
    <button className="btn" onClick={async () => { await db.transaction('rw', db.workouts, db.exercises, async () => { await db.exercises.bulkPut(r!.custom); await db.workouts.bulkPut(r!.workouts) }); onClose(); toast(`Uvoženo: ${plWorkouts(r!.workouts.length)}.`) }}>Uvozi</button><p className="small mute">Ponoven uvoz iste datoteke treningov ne podvoji.</p></div> : <p>{err || 'V datoteki ni treningov.'} V Strongu izberi Settings, nato Export Strong Data.</p>}</Sheet>
}
