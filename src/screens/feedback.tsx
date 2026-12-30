import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchKV, useKV } from '../db'
import { dayKey } from '../lib/date'
import { useLib } from '../lib/exercises'
import { askStage, feedbackText, usage, usageText, type Answers } from '../lib/feedback'
import { toast } from '../lib/store'
import { Seg, Sheet, Switch } from '../ui/kit'

const done = (since?: number) => patchKV('settings', { asked: askStage(since) })
export function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const s = useKV('settings'), lib = useLib(), [a, setA] = useState<Answers>({}), [share, setShare] = useState(true), put = (x: Answers) => setA(o => ({ ...o, ...x }))
  const days = useLiveQuery(async () => [...(await db.entries.orderBy('day').uniqueKeys()), ...(await db.days.toCollection().primaryKeys()), ...(await db.measures.orderBy('day').uniqueKeys())] as string[], [])
  if (!s || !days) return null
  const u = usage(s.since ?? Date.now(), dayKey(), days, lib.workouts.map(w => w.day))
  const ua = navigator.userAgent, own = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone
  const meta = `Različica ${__BUILD__}, ${/iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'drugo'}, ${own ? 'nameščena' : 'v brskalniku'}`
  const send = async () => {
    const text = feedbackText(a, meta, share ? u : undefined)
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); toast('Mnenje je kopirano. Prilepi ga v sporočilo.') }
      void done(s.since); onClose()
    } catch (e) { if ((e as Error).name !== 'AbortError') toast('Mnenja ni bilo mogoče deliti. Poskusi znova.') }
  }
  return <Sheet full title="Tvoje mnenje" onClose={onClose}><div className="stack" style={{ gap: 16 }}>
    <label className="fld"><span>Kaj ti je všeč?</span><textarea className="inp" value={a.good ?? ''} onChange={e => put({ good: e.target.value })} /></label>
    <label className="fld"><span>Kaj te moti ali ne deluje?</span><textarea className="inp" value={a.bad ?? ''} onChange={e => put({ bad: e.target.value })} /></label>
    <div className="fld"><span>Bi jo uporabljal(a) naprej?</span><Seg label="Bi jo uporabljal(a) naprej?" v={a.keep ?? ''} set={keep => put({ keep })} opts={[['da', 'Da'], ['mogoče', 'Mogoče'], ['ne', 'Ne']]} /></div>
    <div className="fld"><span>Koliko bi zanjo plačal(a), enkratno?</span><div className="wrap">{['nič', '5 €', '10 €', '20 €', 'več'].map(x => <button key={x} className="chip" aria-pressed={a.pay === x} onClick={() => put({ pay: a.pay === x ? undefined : x })}>{x[0].toUpperCase() + x.slice(1)}</button>)}</div></div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span className="g"><span className="t1">Dodaj povzetek uporabe</span><span className="t2">{usageText(u)}</span></span><Switch label="Dodaj povzetek uporabe" on={share} set={setShare} /></div>
    <button className="btn" disabled={!a.good?.trim() && !a.bad?.trim() && !a.keep && !a.pay} onClick={() => void send()}>Pošlji</button>
    <p className="small mute">Izberi pogovor z osebo, ki te je povabila. Pred pošiljanjem vidiš celotno besedilo. Tvojih tež, obrokov in počutja v njem ni.</p></div></Sheet>
}
/** Vabilo k mnenju na zaslonu Danes. */
export function FeedbackCard({ since }: { since?: number }) {
  const [open, setOpen] = useState(false)
  return <><div className="card"><p className="b">Kako ti gre s Formo?</p><p className="t2" style={{ marginBottom: 12 }}>Tvoje mnenje pove, kaj popraviti najprej. Vzame ti minuto.</p><div className="cols"><button className="btn" onClick={() => setOpen(true)}>Povej mnenje</button><button className="btn sec2" onClick={() => void done(since)}>Ne zdaj</button></div></div>
    {open && <FeedbackSheet onClose={() => setOpen(false)} />}</>
}
