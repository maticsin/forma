import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { parseNum } from '../lib/fmt'
import { back } from '../lib/store'

const P: Record<string, string> = {
  del: 'M9 5.5h12v13H9L3 12zM12 9.5l5 5M17 9.5l-5 5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.6-6 7.5-6s6.7 2 7.5 6',
  today: 'M4 10.5 12 4l8 6.5V20H4zM9.5 20v-6h5v6', lift: 'M2.5 12h19M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5', food: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 12.5V21M17 3c-2 1.5-2.5 4-2.5 7H17zM17 10v11',
  chart: 'M4 19.5h16M6 15l4-5 3.5 3L19 6', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 10 17.5 19.5 7', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7',
  more: 'M5 12h.01M12 12h.01M19 12h.01', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.8v4.4M8 14.8v4.4', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  scan: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.5 9v6M16 9v6', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2.5h5', play: 'M8 5.5v13l10.5-6.5z', pause: 'M9 6v12M15 6v12', star: 'M12 4l2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z',
  trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13', copy: 'M8.5 8.5H20V20H8.5zM15.5 8.5V4H4v11.5h4.5', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', swap: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5', up: 'M12 19V5M6 11l6-6 6 6', dn: 'M12 5v14M6 13l6 6 6-6',
  link: 'M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8.5 12h7', note: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7', bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6z', drop: 'M12 3.5c3 4 5.5 6.8 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.3 9 7.5 12 3.5z', folder: 'M3.5 6h6l2 2.5h9V19h-17z', cup: 'M6 4h12l-1.5 16h-9zM6.7 10h10.6', trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4c0 3 1 4.5 3.3 4.8M17 5.5h3c0 3-1 4.5-3.3 4.8M12 14v4M8 20h8', flash: 'M8 3h8l-1 6h3l-8 12 2-9H7z',
}
export const Icon = ({ n, s }: { n: string; s?: boolean }) => <svg className={'i' + (s ? ' s' : '')} viewBox="0 0 24 24" aria-hidden style={n === 'more' ? { strokeWidth: 3.4 } : undefined}><path d={P[n]} /></svg>

export const IconBtn = ({ n, label, onClick, className }: { n: string; label: string; onClick: () => void; className?: string }) =>
  <button className={'icb ' + (className ?? '')} aria-label={label} title={label} onClick={onClick}><Icon n={n} /></button>

export function Sheet({ title, onClose, children, full, action }: { title: string; onClose: () => void; children: ReactNode; full?: boolean; action?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), id = useId(), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    /* polje z autoFocus fokus že ima; če mu ga vzamemo, se na iPhonu tipkovnica ne odpre */
    const own = ref.current?.contains(document.activeElement), prev = own ? null : document.activeElement as HTMLElement | null
    if (!own) ref.current?.focus({ preventScroll: true })
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); const all = document.querySelectorAll('.sheet'); if (all[all.length - 1] === ref.current) close.current() } }
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('keydown', k); prev?.focus?.({ preventScroll: true }) }
  }, [])
  return createPortal(
    <div className="back" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={'sheet' + (full ? ' full' : '')} role="dialog" aria-modal aria-labelledby={id} tabIndex={-1} ref={ref} style={{ outline: 'none' }}>
        <header><h2 id={id}>{title}</h2>{action}<IconBtn n="x" label="Zapri" onClick={onClose} /></header>
        <div className="body">{children}</div>
      </div>
    </div>, document.body)
}
export function Confirm({ title, text, yes, onYes, onClose, danger = true }: { title: string; text?: ReactNode; yes: string; onYes: () => void; onClose: () => void; danger?: boolean }) {
  return <Sheet title={title} onClose={onClose}>
    {text && <p className="mute">{text}</p>}
    <div className="acts"><button className={'btn' + (danger ? ' warn' : '')} onClick={() => { onClose(); onYes() }}>{yes}</button><button className="btn sec2" onClick={onClose}>Prekliči</button></div>
  </Sheet>
}
export interface Act { n: string; label: string; sub?: string; on: () => void; red?: boolean }
export const Menu = ({ title, items, onClose }: { title: string; items: (Act | false | undefined)[]; onClose: () => void }) =>
  <Sheet title={title} onClose={onClose}><div className="list">{items.filter(Boolean).map(a => { const i = a as Act; return (
    <button key={i.label} className={'row' + (i.red ? ' neg' : '')} onClick={() => { onClose(); i.on() }}><Icon n={i.n} /><span className="g"><span className="t1">{i.label}</span>{i.sub && <span className="t2">{i.sub}</span>}</span></button>) })}</div></Sheet>

export const Switch = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => <button role="switch" aria-checked={on} aria-label={label} className="sw" onClick={() => set(!on)} />
export function Seg<T extends string | number>({ v, set, opts, label }: { v: T; set: (v: T) => void; opts: [T, string][]; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{opts.map(([k, n]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{n}</button>)}</div>
}
export const Avatar = ({ name, big }: { name?: string; big?: boolean }) => <span className={'ava' + (big ? ' big' : '')} aria-hidden>{name ? [...name.trim()][0].toUpperCase() : <Icon n="user" s={!big} />}</span>
export const Gone = ({ text, to }: { text: string; to: string }) => <div className="page"><div className="head"><IconBtn n="back" label="Nazaj" onClick={() => back(to)} /></div><p className="empty">{text}</p></div>
const inText = (v?: number) => (v === undefined ? '' : String(Math.round(v * 100) / 100).replace('.', ','))
/** Vnos decimalnega števila z vejico; kliče set samo z veljavno vrednostjo ali undefined. */
export function NumIn({ v, set, label, unit, hide, auto, ph }: { v?: number; set: (v?: number) => void; label: string; unit?: string; hide?: boolean; auto?: boolean; ph?: string }) {
  const [s, setS] = useState(inText(v))
  const last = useRef(v)
  useEffect(() => { if (v !== last.current) { last.current = v; setS(inText(v)) } }, [v])
  const input = <span className="unit"><input className="inp" inputMode="decimal" value={s} placeholder={ph} aria-label={label} autoFocus={auto} autoComplete="off"
    onFocus={e => e.target.select()} onChange={e => { const t = e.target.value.replace(/[^\d.,]/g, ''); setS(t); const p = parseNum(t); last.current = p; set(p) }} />{unit && <i>{unit}</i>}</span>
  return hide ? input : <label className="fld"><span>{label}</span>{input}</label>
}
export const Find = ({ v, set, ph, auto }: { v: string; set: (s: string) => void; ph: string; auto?: boolean }) =>
  <div className="find"><Icon n="search" s /><input className="inp" type="search" enterKeyHint="search" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={v} onChange={e => set(e.target.value)} placeholder={ph} aria-label={ph} autoFocus={auto} /></div>
export function TextSheet({ title, init = '', ph, ok = 'Shrani', onOk, onClose }: { title: string; init?: string; ph: string; ok?: string; onOk: (s: string) => void; onClose: () => void }) {
  const [v, setV] = useState(init)
  return <Sheet title={title} onClose={onClose}><form onSubmit={e => { e.preventDefault(); if (v.trim()) { onClose(); onOk(v.trim()) } }}>
    <input className="inp" autoFocus value={v} onChange={e => setV(e.target.value)} placeholder={ph} aria-label={ph} /><div className="acts"><button className="btn" disabled={!v.trim()}>{ok}</button></div></form></Sheet>
}
export function useNow(ms: number, on = true) {
  const [t, set] = useState(Date.now())
  useEffect(() => { if (!on) return; set(Date.now()); const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i) }, [ms, on])
  return t
}
