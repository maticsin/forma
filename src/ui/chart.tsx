import { useMemo, useRef, useState } from 'react'
import { num } from '../lib/fmt'

export interface Pt { x: number; y: number; label: string }
function ticks(lo: number, hi: number, n = 3) {
  const raw = (hi - lo || 1) / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw)!
  const out: number[] = []
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.999; v += step) out.push(Math.round(v * 1e6) / 1e6)
  return out
}
const W = 340, H = 170, L = 38, R = 8, T = 22, B = 20
/** Črtni ali stolpčni graf z dotikom za odčitavanje. */
export function Chart({ pts, line2, bars, goal, color = 'var(--blue)', unit = '', dec = 1, zero, title }: { pts: Pt[]; line2?: { x: number; y: number }[]; bars?: boolean; goal?: number; color?: string; unit?: string; dec?: number; zero?: boolean; title: string }) {
  const [sel, setSel] = useState<number | null>(null), ref = useRef<SVGSVGElement>(null)
  const g = useMemo(() => {
    const ys = [...pts.map(p => p.y), ...(line2 ?? []).map(p => p.y), ...(goal ? [goal] : [])]
    let lo = bars || zero ? 0 : Math.min(...ys), hi = Math.max(...ys)
    if (hi === lo) { hi += 1; if (!(bars || zero)) lo -= 1 }
    const tk = ticks(lo, hi), y0 = tk[0], y1 = tk[tk.length - 1]
    const x0 = pts[0]?.x ?? 0, x1 = pts[pts.length - 1]?.x ?? 1
    const bw = (W - L - R) / Math.max(pts.length, 1)
    return { tk, bw, X: (x: number) => bars ? 0 : x1 === x0 ? (L + W - R) / 2 : L + 4 + ((x - x0) / (x1 - x0)) * (W - L - R - 8), Y: (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B) }
  }, [pts, line2, bars, goal, zero])
  if (!pts.length) return null
  const cx = (i: number) => (bars ? L + g.bw * (i + 0.5) : g.X(pts[i].x))
  const pick = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W
    let b = 0; pts.forEach((_, i) => { if (Math.abs(cx(i) - x) < Math.abs(cx(b) - x)) b = i }); setSel(b)
  }
  const i = sel !== null && sel < pts.length ? sel : null, cur = i === null ? null : pts[i]
  const path = (a: { x: number; y: number }[]) => a.map((p, k) => `${k ? 'L' : 'M'}${g.X(p.x).toFixed(1)} ${g.Y(p.y).toFixed(1)}`).join('')
  const last = pts.length - 1
  return <svg ref={ref} className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: zadnja vrednost ${num(pts[last].y, dec)} ${unit}`} onPointerDown={pick} onPointerMove={e => { if (e.buttons || e.pointerType === 'mouse') pick(e) }} onPointerLeave={() => setSel(null)}>
    {g.tk.map(t => <g key={t}><line x1={L} x2={W - R} y1={g.Y(t)} y2={g.Y(t)} stroke="var(--line)" /><text x={L - 6} y={g.Y(t) + 4} textAnchor="end">{num(t, 1)}</text></g>)}
    {bars ? pts.map((p, k) => p.y > 0 && <rect key={k} x={cx(k) - Math.min(g.bw * 0.36, 13)} width={Math.min(g.bw * 0.72, 26)} y={g.Y(p.y)} height={Math.max(0, g.Y(0) - g.Y(p.y))} rx={3} fill={color} opacity={i === null || i === k ? 1 : 0.45} />)
      : <>{line2 ? pts.map((p, k) => <circle key={k} cx={g.X(p.x)} cy={g.Y(p.y)} r={pts.length > 60 ? 1.6 : 2.6} fill="var(--faint)" />) : <path d={path(pts)} fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />}
        {line2 && <path d={path(line2)} fill="none" stroke={color} strokeWidth={2.8} strokeLinejoin="round" />}
        {!line2 && pts.length < 32 && pts.map((p, k) => <circle key={k} cx={g.X(p.x)} cy={g.Y(p.y)} r={3} fill={color} />)}</>}
    {goal ? <line x1={L} x2={W - R} y1={g.Y(goal)} y2={g.Y(goal)} stroke="var(--ink)" strokeWidth={1.4} strokeDasharray="4 4" /> : null}
    {cur && i !== null && !bars && <><line x1={cx(i)} x2={cx(i)} y1={T} y2={H - B} stroke="var(--ink)" strokeWidth={1} opacity={0.4} /><circle cx={cx(i)} cy={g.Y(cur.y)} r={4.5} fill={color} stroke="var(--card)" strokeWidth={2} /></>}
    {cur && <text x={L} y={12} style={{ fill: 'var(--ink)', fontWeight: 650, fontSize: 12.5 }}>{num(cur.y, dec)} {unit} · {cur.label}</text>}
    <text x={bars ? cx(0) : L} y={H - 5} textAnchor={bars ? 'middle' : 'start'}>{pts[0].label}</text>
    {last > 0 && <text x={bars ? cx(last) : W - R} y={H - 5} textAnchor={bars && g.bw > 30 ? 'middle' : 'end'}>{pts[last].label}</text>}
  </svg>
}
