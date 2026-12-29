import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { Exercise } from '../types'
import { useLib } from '../lib/exercises'
import { Icon } from '../ui/kit'
import { LIKE } from './like'
import { MOVES } from './moves'
import { cropFor, drawBody, drawMove } from './rig'

const BACK = ['hrbet', 'zadnja', 'meca', 'triceps', 'zadnjica'], SHOWN = [...BACK, 'prsi', 'ramena', 'biceps', 'podlakti', 'trebuh', 'noge', 'primik']
/** Animacija vaje; `like` je ime vaje, čigar gib je prikazan namesto njenega. */
export function useMove(x?: Exercise) {
  const lib = useLib()
  return useMemo(() => {
    if (!x || x.custom) return {}
    if (MOVES[x.id]) return { mv: MOVES[x.id] }
    const like = LIKE[x.n], id = like && lib.list.find(e => e.x && e.n === like)?.id
    return id ? { mv: MOVES[id], like } : {}
  }, [x, lib.list])
}
const lit = (x: Exercise) => [x.m, ...x.s].some(k => SHOWN.includes(k))

export const Thumb = memo(function Thumb({ x }: { x?: Exercise }) {
  const { mv } = useMove(x)
  const html = useMemo(() => (!x ? '' : mv ? drawMove(mv, mv.cyc ? 0 : mv.thumb ?? 0.48, x.m, x.s) : lit(x) ? drawBody(x.m, x.s, BACK.includes(x.m) ? 'b' : 'f') : ''), [x, mv])
  if (!html) return <span className="thumb">{(x?.n ?? '?').slice(0, 1).toUpperCase()}</span>
  return <svg className="thumb fig" viewBox={mv ? cropFor(html) : '62 6 136 182'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
})

export function Demo({ x }: { x: Exercise }) {
  const { mv, like } = useMove(x), g = useRef<SVGSVGElement>(null), ph = useRef(0)
  const [play, setPlay] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!mv || !g.current) return
    const el = g.current, ms = mv.ms ?? 2500, draw = () => { el.innerHTML = drawMove(mv, ph.current, x.m, x.s) }
    draw(); if (!play) return
    let id = 0, last = 0
    const step = (t: number) => { if (last) ph.current = (ph.current + Math.min(60, t - last) / ms) % 1; last = t; draw(); id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id)
  }, [mv, play, x])
  if (!mv) return lit(x) ? <figure className="hero"><svg className="fig" viewBox="0 -4 260 196" role="img" aria-label={`Mišice pri vaji ${x.n}`} dangerouslySetInnerHTML={{ __html: drawBody(x.m, x.s) }} /><figcaption>Delujoče mišice. Za to vajo še ni animacije.</figcaption></figure> : null
  return <figure className="hero"><svg ref={g} className="fig" viewBox="0 -28 260 214" role="img" aria-label={`Animiran prikaz vaje ${like ?? x.n}`} />
    <button className="icb playb" aria-label={play ? 'Ustavi prikaz' : 'Predvajaj prikaz'} onClick={() => setPlay(!play)}><Icon n={play ? 'pause' : 'play'} /></button>
    {like && <figcaption>Prikazan je soroden gib: {like}</figcaption>}</figure>
}
