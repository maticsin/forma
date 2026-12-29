import type { Goals, Macros } from '../types'
import { int } from '../lib/fmt'
/** Kalorije dneva kot naložen drog: vsaka plošča je makrohranilo, prazen rokav je tisto, kar še ostane. */
export function Barbell({ m, g }: { m: Macros; g: Goals }) {
  const e = [m[1] * 4, m[2] * 4, m[3] * 9], sum = e[0] + e[1] + e[2], tot = Math.max(m[0], 0), max = Math.max(g.kcal, tot, 1)
  const w = e.map(x => (sum ? (x / sum) * (tot / max) * 96 : 0)), over = tot > g.kcal
  return <div className="barbell" role="img" aria-label={`${int(tot)} od ${int(g.kcal)} kcal`}><span className="rod" /><span className="collar" />
    <span className="pl r1" style={{ width: w[0] + '%' }} /><span className="pl b b1" style={{ width: w[1] + '%' }} /><span className="pl y y1" style={{ width: w[2] + '%' }} />{over && <span className="goal" style={{ left: `${(g.kcal / max) * 96 + 3}%` }} title="Cilj" />}</div>
}
export function MacroCols({ m, g }: { m: Macros; g: Goals }) {
  const l: [string, number, number, string][] = [['Beljakovine', m[1], g.p, 'r1'], ['Oglj. hidrati', m[2], g.c, 'b1'], ['Maščobe', m[3], g.f, 'y1']]
  return <div className="stat3">{l.map(([n, v, t, c]) => <div key={n}><span className="t2" style={{ whiteSpace: 'nowrap' }}>{n}</span><b style={{ fontSize: 18 }}>{int(v)}<span className="mute" style={{ fontWeight: 480, fontSize: 14 }}> / {int(t)} g</span></b><div className="meter"><i className={c} style={{ width: Math.min(100, (v / Math.max(1, t)) * 100) + '%' }} /></div></div>)}</div>
}
