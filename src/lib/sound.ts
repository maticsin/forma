let ctx: AudioContext | undefined
/** Pokliči ob dotiku: iOS zvok odklene samo znotraj uporabnikove geste. */
export function unlockAudio() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'ambient' // glasba naj igra naprej
    ctx ??= new AudioContext()
    if (ctx.state !== 'running') void ctx.resume()
  } catch { /* brez zvoka */ }
}
export function beep(n = 3) {
  if (!ctx) return
  if (ctx.state !== 'running') void ctx.resume() // iOS ga ustavi ob klicu ali preklopu aplikacije
  for (let i = 0; i < n; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.22
    o.frequency.value = i === n - 1 ? 1175 : 880
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.2)
  }
  navigator.vibrate?.([120, 80, 120])
}
let lock: { release(): Promise<void> } | null = null
export async function keepAwake(on: boolean) {
  try {
    if (on && !lock && document.visibilityState === 'visible') {
      const l = await navigator.wakeLock?.request('screen')
      if (l) { lock = l; l.addEventListener('release', () => { lock = null }) }
    } else if (!on && lock) { await lock.release(); lock = null }
  } catch { /* ni podprto */ }
}
