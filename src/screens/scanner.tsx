import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { lookupCode, validEan } from '../lib/foods'
import { unlockAudio } from '../lib/sound'
import type { Food } from '../types'
import { Icon } from '../ui/kit'

let ready = false
const prep = () => { if (!ready) { ready = true; prepareZXingModule({ overrides: { locateFile: (p: string, pre: string) => (p.endsWith('.wasm') ? wasmUrl : pre + p) } }) } }
export async function decode(img: ImageData) {
  prep()
  const r = await readBarcodes(img, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 })
  return r.find(x => validEan(x.text))?.text
}
type State = { s: 'scan' } | { s: 'look'; code: string } | { s: 'none'; code: string; why: 'missing' | 'offline' } | { s: 'nocam'; msg: string }
export function Scanner({ onFood, onManual, onClose }: { onFood: (f: Food) => void; onManual: (code?: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), [st, setSt] = useState<State>({ s: 'scan' }), [typed, setTyped] = useState(''), track = useRef<MediaStreamTrack>(undefined), [torch, setTorch] = useState<boolean>()
  const busy = useRef(false), nocam = useRef<State>(undefined)
  const look = async (code: string) => {
    busy.current = true; setSt({ s: 'look', code })
    const r = await lookupCode(code)
    if (r.food) { navigator.vibrate?.(60); onFood(r.food) } else setSt({ s: 'none', code, why: r.reason })
  }
  useEffect(() => {
    let stop = false, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>
    unlockAudio()
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true })!
    const loop = async () => {
      if (stop) return
      const v = video.current
      if (v && v.readyState >= 2 && !busy.current) {
        /* bere samo sredinski pas, da je hitro tudi na starejših telefonih */
        const w = Math.min(960, v.videoWidth), h = Math.round(w * 0.5), sh = (v.videoWidth * h) / w
        cv.width = w; cv.height = h
        cx.drawImage(v, 0, Math.max(0, (v.videoHeight - sh) / 2), v.videoWidth, Math.min(sh, v.videoHeight), 0, 0, w, h)
        try { const c = await decode(cx.getImageData(0, 0, w, h)); if (c && !stop && !busy.current) void look(c) } catch { /* naslednja sličica */ }
      }
      timer = setTimeout(loop, 120)
    }
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('nosupport')
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
        if (stop) { stream.getTracks().forEach(t => t.stop()); return }
        track.current = stream.getVideoTracks()[0]
        if ((track.current.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setTorch(false)
        video.current!.srcObject = stream; await video.current!.play(); void loop()
      } catch (e) { if (!stop) setSt(nocam.current = { s: 'nocam', msg: (e as Error).name === 'NotAllowedError' ? 'Dostop do kamere ni dovoljen. Omogoči ga v nastavitvah telefona ali vpiši kodo.' : 'Kamera ni na voljo. Vpiši kodo ročno.' }) }
    })()
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach(t => t.stop()) }
  }, [])
  const clean = typed.replace(/\D/g, '')
  return createPortal(<div className="scan" role="dialog" aria-label="Skener črtne kode">
    <video ref={video} playsInline muted />{st.s === 'scan' && <span className="frame" />}
    <div className="top"><button className="icb" aria-label="Zapri" onClick={onClose}><Icon n="x" /></button>{torch !== undefined && <button className="icb" aria-label="Svetilka" aria-pressed={torch} onClick={() => { void track.current?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }); setTorch(!torch) }}><Icon n="flash" /></button>}</div>
    <div className="bot">
      <p role="status" className="b">{st.s === 'scan' ? 'Črtno kodo postavi v okvir' : st.s === 'look' ? `Iščem ${st.code} …` : st.s === 'nocam' ? st.msg : st.why === 'missing' ? `Izdelka ${st.code} ni v bazi.` : 'Ni povezave, izdelka pa ni med shranjenimi.'}</p>
      {st.s === 'none' ? <><button className="btn" style={{ background: '#fff', color: '#111' }} onClick={() => onManual(st.code)}>Prepiši z embalaže</button>{st.why === 'offline' && <button className="btn" style={{ background: '#fff3', color: '#fff' }} onClick={() => void look(st.code)}>Poskusi znova</button>}<button className="btn" style={{ background: '#fff3', color: '#fff' }} onClick={() => { busy.current = false; setTyped(''); setSt(nocam.current ?? { s: 'scan' }) }}>{nocam.current ? 'Vpiši drugo kodo' : 'Skeniraj drugo kodo'}</button></>
        : st.s !== 'look' && <form style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); if (validEan(clean)) void look(clean) }}><input className="inp" style={{ background: '#fffffff0', color: '#111' }} inputMode="numeric" placeholder="ali vpiši številko" aria-label="Številka črtne kode" value={typed} onChange={e => setTyped(e.target.value)} /><button className="btn fit" style={{ background: '#fff', color: '#111' }} disabled={!validEan(clean)}>Išči</button></form>}
    </div></div>, document.body)
}
