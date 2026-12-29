/** Kontrolni list vseh animacij: npx vite-node scripts/figure_sheet.ts <izhod> [od] [do] */
import { readFileSync, writeFileSync } from 'node:fs'
import { drawMove, drawBody } from '../src/figure/rig'
import { MOVES } from '../src/figure/moves'
const ex = JSON.parse(readFileSync('public/data/exercises.json', 'utf8')).filter((x: any) => x.x), [, , out, a = '0', b = '999'] = process.argv
console.log('manjka', ex.filter((x: any) => !MOVES[x.id]).map((x: any) => x.id), 'odveč', Object.keys(MOVES).filter(k => !ex.some((x: any) => x.id === k)))
const css = '.bn{fill:#b9c0c7;stroke:#fff;stroke-width:1}.bf{fill:#8f979f;stroke:#fff;stroke-width:1}.m1{fill:#cf3327}.m2{fill:#cf3327;opacity:.45}.pd{fill:#3b4249}.fr{fill:#59626b}.sl{stroke:#6d7780;fill:none;stroke-linecap:round}.wl{stroke:#1c2024;fill:none}.wt{fill:#1c2024}.st{fill:#6d7780}.cb{stroke:#1c2024;fill:none}.rg{fill:none;stroke:#1c2024;stroke-width:3}.pl{fill:#1c5fc4;fill-opacity:.82}.pl2{fill:none;stroke:#fff;stroke-opacity:.5}.gr{stroke:#c5cad0;stroke-width:2}'
let g = '', n = 0; const C = 5
for (const x of ex.slice(+a, +b)) { const X = (n % C) * 400, Y = Math.floor(n / C) * 190; n++; for (const [i, ph] of [[0, 0], [1, MOVES[x.id]?.cyc ? 0.4 : 0.48]]) g += `<svg x="${X + i * 196}" y="${Y + 14}" width="196" height="160" viewBox="0 -26 260 210">${MOVES[x.id] ? drawMove(MOVES[x.id], ph, x.m, x.s) : ''}</svg>`; g += `<text x="${X + 6}" y="${Y + 12}" font-size="12" font-family="Helvetica">${x.n}</text>` }
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="${Math.ceil(n / C) * 190}"><style>${css}</style><rect width="100%" height="100%" fill="#fff"/>${g}</svg>`)
