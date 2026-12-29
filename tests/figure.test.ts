import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { drawMove } from '../src/figure/rig'
import { LIKE } from '../src/figure/like'
import { MOVES } from '../src/figure/moves'
import type { Exercise } from '../src/types'

const all: Exercise[] = JSON.parse(readFileSync('public/data/exercises.json', 'utf8')), cur = all.filter(x => x.x)
test('vsaka izbrana vaja ima animacijo in vsaka animacija vajo', () => expect(Object.keys(MOVES).sort()).toEqual(cur.map(x => x.id).sort()))
test('sorodni gibi kažejo na obstoječe vaje', () => {
  const names = new Set(all.filter(x => !x.x).map(x => x.n)), base = new Set(cur.map(x => x.n))
  expect(Object.entries(LIKE).filter(([n, b]) => !names.has(n) || !base.has(b))).toEqual([])
})
test('risba je veljavna v vseh fazah, sklepi ne skačejo in nič ne pade pod tla', () => {
  const bad: string[] = []
  for (const x of cur) {
    let prev: number[] | undefined
    for (let i = 0; i <= 120; i++) {
      const s = drawMove(MOVES[x.id], (i % 120) / 120, x.m, x.s)
      if (/NaN|undefined|Infinity/.test(s)) { bad.push(x.n + ' neveljavno'); break }
      const b = [...s.matchAll(/class="b[nf]" d="M(-?[\d.]+) (-?[\d.]+)/g)].flatMap(m => [+m[1], +m[2]])
      if (prev && prev.length === b.length) { const j = Math.max(...b.map((v, k) => Math.abs(v - prev![k]))); if (j > 13) { bad.push(`${x.n} skok ${j.toFixed(0)} pri ${i}`); break } }
      if (!MOVES[x.id].rot && b.some((v, k) => k % 2 && v > 183)) { bad.push(`${x.n} pod tlemi ${Math.max(...b.filter((_, k) => k % 2))} pri ${i}`); break }
      prev = b
    }
  }
  expect(bad).toEqual([])
})
