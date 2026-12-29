import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Po gradnji v sw.js vpiše seznam datotek in različico iz njihove vsebine. */
function offline(): Plugin {
  let out = 'dist'
  return {
    name: 'forma-offline', apply: 'build',
    configResolved(c) { out = join(c.root, c.build.outDir) },
    closeBundle() {
      const files: string[] = [], walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(relative(out, p)) } }
      walk(out)
      const list = files.filter(f => f !== 'sw.js' && !f.startsWith('.')).sort(), h = createHash('sha256')
      for (const f of list) h.update(f).update(readFileSync(join(out, f)))
      const core = ['./', ...list.filter(f => f !== 'index.html')]
      const sw = readFileSync(join(import.meta.dirname, 'src/sw.js'), 'utf8')
      writeFileSync(join(out, 'sw.js'), sw.replace('__VERSION__', h.digest('hex').slice(0, 12)).replace("'__CORE__'", JSON.stringify(core)))
    },
  }
}
export default defineConfig({ base: './', plugins: [react(), offline()], server: { port: 5199 }, preview: { port: 5198 }, build: { target: 'es2022', assetsInlineLimit: 0 } })
