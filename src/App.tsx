import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchKV, useKV } from './db'
import { LibCtx, type Lib } from './lib/exercises'
import { go, toastStore, useRoute, useStore, workoutOpen } from './lib/store'
import { dayKey } from './lib/date'
import type { Exercise, MealId } from './types'
import { Icon } from './ui/kit'
import { ActiveScreen, MiniBar, RestWatcher } from './screens/active'
import { AddFoodPage, FoodPage, RecipePage } from './screens/food'
import { ProgressPage } from './screens/progress'
import { Plan, ProfilePage } from './screens/profile'
import { SettingsPage } from './screens/settings'
import { TodayPage } from './screens/today'
import { DocPage, TrainingPage, WorkoutPage } from './screens/training'

const TABS: [string, string, string][] = [['danes', 'today', 'Danes'], ['trening', 'lift', 'Trening'], ['prehrana', 'food', 'Prehrana'], ['napredek', 'chart', 'Napredek']]
const PARENT: Record<string, string> = { zapis: 'trening', dodaj: 'prehrana', recept: 'prehrana', nastavitve: 'danes', profil: 'danes' }

function Toast() {
  const t = useStore(toastStore)
  useEffect(() => { if (!t) return; const i = setTimeout(() => toastStore.set(null), t.undo ? 6000 : 2800); return () => clearTimeout(i) }, [t])
  return t && <div className="toast" role="status" key={t.id}><span className="g">{t.text}</span>{t.undo && <button onClick={() => { t.undo!(); toastStore.set(null) }}>Razveljavi</button>}</div>
}
/** Ob polnoči se »Danes« prestavi na nov dan, tudi če aplikacija ostane odprta. */
function useToday() {
  const [d, set] = useState(dayKey())
  useEffect(() => { const f = () => set(dayKey()), i = setInterval(f, 30000); document.addEventListener('visibilitychange', f); return () => { clearInterval(i); document.removeEventListener('visibilitychange', f) } }, [])
  return d
}
export function App() {
  const [r0, r1, r2, r3] = useRoute(), today = useToday(), settings = useKV('settings'), [base, setBase] = useState<Exercise[]>(), [err, setErr] = useState(false), wo = useStore(workoutOpen)
  const workouts = useLiveQuery(() => db.workouts.toArray(), []), custom = useLiveQuery(() => db.exercises.toArray(), [])
  const load = () => { setErr(false); fetch(import.meta.env.BASE_URL + 'data/exercises.json').then(r => (r.ok ? r.json() : Promise.reject())).then(setBase, () => setErr(true)) }
  useEffect(load, [])
  useEffect(() => { void navigator.storage?.persist?.() }, [])
  const fresh = !!settings?.onboarded && !settings.since
  useEffect(() => { if (fresh) void patchKV('settings', { since: Date.now() }) }, [fresh])
  const theme = settings?.theme ?? 'auto'
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)'), f = () => { const d = theme === 'dark' || (theme === 'auto' && q.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#0e1012' : '#eceef0') }
    f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f)
  }, [theme])
  const lib = useMemo<Lib | null>(() => {
    if (!base || !workouts || !custom) return null
    const m = new Map([...base, ...custom].map(x => [x.id, x]))
    return { list: [...m.values()], get: id => m.get(id), workouts }
  }, [base, workouts, custom])
  if (err) return <div className="app"><div className="page empty" style={{ paddingTop: 120 }}><p>Podatkov ni bilo mogoče naložiti.</p><button className="btn" onClick={load}>Poskusi znova</button></div></div>
  if (!lib || !settings) return <div className="app" aria-busy />
  if (!settings.onboarded) return <Welcome />
  const tab = PARENT[r0] ?? r0
  const page = () => {
    switch (r0) {
      case 'trening': return <TrainingPage tab={r1} />
      case 'zapis': return <WorkoutPage id={r1} />
      case 'prehrana': return <FoodPage day={r1 || today} key={r1 || today} />
      case 'dodaj': return <AddFoodPage day={r1} meal={r2 as MealId} scan={r3 === 'skener'} />
      case 'recept': return <RecipePage id={r1} />
      case 'napredek': return <ProgressPage />
      case 'profil': return <ProfilePage />
      case 'nastavitve': return <SettingsPage />
      case 'predloga': return <DocPage kind="template" id={r1} />
      case 'uredi': return <DocPage kind="workout" id={r1} />
      default: return <TodayPage day={r1 || today} />
    }
  }
  const full = r0 === 'predloga' || r0 === 'uredi'
  return <LibCtx.Provider value={lib}><div className="app"><RestWatcher />
    {page()}
    {!full && <><MiniBar /><nav className="tabs" aria-label="Glavna navigacija" inert={wo}>{TABS.map(([k, i, n]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}><Icon n={i} /><span>{n}</span></button>)}</nav></>}
    <ActiveScreen /><Toast /></div></LibCtx.Provider>
}
function Welcome() {
  const [step, setStep] = useState(0), done = () => void patchKV('settings', { onboarded: true })
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone
  return <div className="app"><div className="page" style={{ paddingTop: 'calc(var(--top) + 36px)' }}>
    {step === 0 ? <div className="stack" style={{ gap: 18, minHeight: '100%', alignContent: 'space-between' }}><div className="stack" style={{ gap: 14 }}><img src={`${import.meta.env.BASE_URL}icon-192.png`} width={72} height={72} alt="" style={{ borderRadius: 17 }} /><h1 style={{ fontSize: 36 }}>Trening in prehrana na enem mestu</h1>
      <p className="mute" style={{ fontSize: 17 }}>Neomejeno predlog, štetje kalorij s črtno kodo in spremljanje počutja. Brez računa in brez naročnine, podatki ostanejo v telefonu.</p>
      {ios && <div className="card"><p className="b">Najprej jo dodaj na začetni zaslon</p><p className="t2" style={{ marginTop: 4 }}>V Safariju odpri meni ob naslovu strani, tapni Deli in izberi Dodaj na začetni zaslon (če ga ne vidiš, razširi seznam). Nato jo odpri z ikone. Podatki v Safariju in v nameščeni aplikaciji so ločeni.</p></div>}</div>
      <div className="stack"><button className="btn" onClick={() => setStep(1)}>Nastavi cilje</button><button className="btn on-bg" onClick={done}>Preskoči za zdaj</button></div></div>
      : <><div className="head"><h1 className="sm">Tvoji cilji</h1><button className="link" onClick={done}>Preskoči</button></div><div className="card"><Plan ok="Začni" onDone={done} /></div></>}
  </div></div>
}
