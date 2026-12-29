import { useKV } from '../db'
import { platesFor } from '../lib/calc'
import { num } from '../lib/fmt'
const C: Record<number, [string, number]> = { 25: ['var(--red)', 124], 20: ['var(--blue)', 124], 15: ['var(--yellow)', 108], 10: ['var(--green)', 90], 5: ['#8a929a', 70], 2.5: ['#30363c', 56], 1.25: ['#737b83', 44] }
export function PlateView({ total, bar }: { total: number; bar: number }) {
  const s = useKV('settings'); if (!s) return null
  const { plates, rest } = platesFor(total, bar, s.plates)
  const steel = { background: 'var(--steel)' }
  return <div>
    <div className="plates" aria-hidden><i style={{ ...steel, width: 46, height: 11 }} /><i style={{ ...steel, width: 11, height: 34 }} />
      {plates.map((p, i) => <i key={i} style={{ background: C[p]?.[0] ?? '#59616a', height: C[p]?.[1] ?? 60, width: p < 5 ? 15 : 24 }}>{p >= 5 ? num(p, 2) : ''}</i>)}<i style={{ ...steel, width: 40, height: 15 }} /></div>
    <p style={{ textAlign: 'center' }}>{total < bar ? <>Sam drog tehta {num(bar)} kg.</> : plates.length ? <>Na vsako stran: <b>{plates.map(p => num(p, 2)).join(' + ')} kg</b></> : 'Samo drog, brez plošč.'}</p>
    {rest > 0 && total >= bar && <p className="small mute" style={{ textAlign: 'center' }}>Z izbranimi ploščami manjka {num(rest, 2)} kg.</p>}
  </div>
}
