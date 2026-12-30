/* Posnetki za predstavitveno stran: požene Chrome z ločenim začasnim profilom in izmišljenimi podatki.
   Uporaba: npm run dev (v drugem oknu), nato node scripts/posnetki.mjs <začasna mapa> */
import { spawn, execFileSync } from 'node:child_process'
import { writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
const tmp = process.argv[2], URL0 = 'http://localhost:5199/', out = join(import.meta.dirname, '../public/predstavitev')
if (!tmp) throw new Error('Manjka začasna mapa.')
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${join(tmp, 'chrome')}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const wait = ms => new Promise(r => setTimeout(r, ms))
let ws
try {
  let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); t = await fetch('http://127.0.0.1:9333/json').then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => {}) }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r))
  let id = 0; const pend = new Map()
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)(m); pend.delete(m.id) } }
  const cmd = (method, params = {}) => new Promise((r, j) => { pend.set(++id, m => (m.error ? j(new Error(method + ': ' + m.error.message)) : r(m.result))); ws.send(JSON.stringify({ id, method, params })) })
  const run = async f => { const r = await cmd('Runtime.evaluate', { expression: `(${f})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value }
  const open = async h => { await cmd('Page.navigate', { url: `${URL0}?${++id}#/${h}` }); await wait(1500) }
  const shot = async (n, w = 780) => { const p = join(tmp, n + '.png'); writeFileSync(p, Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64')); if (w) execFileSync('cwebp', ['-quiet', '-q', '84', p, '-o', join(out, n + '.webp')]); return p }
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 750, deviceScaleFactor: 2, mobile: true })
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  await open('danes')
  await run(async () => {
    const d = await new Promise(r => { const q = indexedDB.open('forma'); q.onsuccess = () => r(q.result) }), D = 864e5, p2 = n => String(n).padStart(2, '0')
    const key = t => { const x = new Date(t); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}` }, now = Date.now(), at = (n, h) => { const x = new Date(now - n * D); x.setHours(h, 0, 0, 0); return x.getTime() }
    const S = {}, put = (s, v) => (S[s] ??= []).push(v)
    const A = [['Barbell_Bench_Press_-_Medium_Grip', 70, 8], ['Bent_Over_Barbell_Row', 60, 9], ['Standing_Military_Press', 40, 8], ['Side_Lateral_Raise', 10, 12]], B = [['Barbell_Squat', 85, 7], ['Romanian_Deadlift', 80, 9], ['Leg_Press', 140, 11], ['Plank']]
    const items = (l, up, done) => l.map(([ex, w, r], i) => ({ id: 'i' + ex + up, ex, sets: [0, 1, 2].map(k => ({ id: `s${ex}${up}${k}`, t: 'N', ...(w ? { w: w + Math.round(up / 2) * 2.5, r: r - (k > 1 ? 1 : 0) } : { d: 60 }), ...(done ? { done: true } : {}) })) }))
    put('folders', { id: 'f', name: 'Moj program', order: 1 })
    ;[['a', 'Zgornji del', A], ['b', 'Spodnji del', B]].forEach(([id, name, l], i) => put('templates', { id, name, folder: 'f', order: i, items: items(l, 0) }))
    for (let i = 0; i < 24; i++) { const n = 81 - i * 3.4, a = i % 2, s = at(Math.max(2, Math.round(n)), 18); put('workouts', { id: 'w' + i, name: a ? 'Spodnji del' : 'Zgornji del', tpl: a ? 'b' : 'a', day: key(s), start: s, end: s + (58 + (i % 4) * 4) * 6e4, items: items(a ? B : A, i / 6, true) }) }
    for (let i = 84; i >= 0; i -= 2) put('measures', { id: 'weight_' + key(at(i, 8)), type: 'weight', day: key(at(i, 8)), v: Math.round((79.2 + i * 0.045 + Math.sin(i * 1.7) * 0.55) * 10) / 10 })
    const F = [['z', 'Ovseni kosmiči', [379, 13.2, 57.6, 6.5], 70], ['z', 'Grški jogurt, 0 %', [59, 10.2, 3.6, 0.4], 200], ['z', 'Banana', [89, 1.1, 20.2, 0.3], 120], ['k', 'Piščančje prsi, pečene', [165, 31, 0, 3.6], 180], ['k', 'Riž, beli, kuhan', [130, 2.7, 27.8, 0.3], 220], ['p', 'Orehi', [654, 15.2, 7, 65.2], 25]]
    for (let n = 0; n < 6; n++) F.forEach(([meal, name, m, g], i) => put('entries', { id: `e${n}_${i}`, day: key(at(n, 12)), meal, at: at(n, 8) + i, n: name, g, u: 'g', m: [...m, 0, 0, 0, 0].map(v => (v * g) / 100) }))
    put('days', { day: key(now), water: 1250, sleep: 7.5, mood: 4, energy: 4 })
    put('kv', { k: 'settings', v: { onboarded: true, since: now, lastBackup: now } }); put('kv', { k: 'goals', v: { kcal: 2350, p: 158, c: 260, f: 72, water: 2500, weight: 78 } }); put('kv', { k: 'profile', v: { name: 'Žiga', sex: 'm', born: '1996-06-15', height: 180, weight: 79.5, activity: 1.45, rate: -0.25 } })
    const tx = d.transaction(Object.keys(S), 'readwrite'); for (const s in S) for (const v of S[s]) tx.objectStore(s).put(v)
    await new Promise((r, j) => { tx.oncomplete = r; tx.onerror = () => j(tx.error) }); d.close()
  })
  await open('danes'); await shot('danes')
  await open('prehrana'); await shot('hrana')
  await open('napredek'); await shot('napredek')
  await open('danes')
  await run(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), B = t => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t)
    B('Začni').click(); await w(700)
    for (const i of [0, 1]) { document.querySelectorAll('.chk')[i].click(); await w(300) }
    const a = JSON.parse(localStorage['forma.active']); a.start -= 14 * 6e4; localStorage['forma.active'] = JSON.stringify(a)
    const r = JSON.parse(localStorage['forma.rest']); r.end -= 34e3; localStorage['forma.rest'] = JSON.stringify(r)
  })
  await open('danes'); await run(async () => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Nadaljuj').click(); await new Promise(r => setTimeout(r, 700)) }); await shot('trening')
  console.log('Posnetki so v public/predstavitev.')
} finally { ws?.close(); chrome.kill(); await wait(800); rmSync(join(tmp, 'chrome'), { recursive: true, force: true }) }
