// Génère docs/public/data/natives.json, la version compacte chargée par l'explorateur de natives.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CONFIDENCE, ROOT, loadNatives, summarize } from './natives-lib.mjs'

const natives = loadNatives()
const stats = summarize(natives)
const namespaces = Object.keys(stats.namespaces).sort((a, b) => stats.namespaces[b].total - stats.namespaces[a].total)
const builds = stats.builds

// Une native = un tableau ; les namespaces, niveaux de confiance et builds sont stockés par index.
const rows = natives.map(native => [
  namespaces.indexOf(native.namespace),
  native.hash,
  native.name,
  CONFIDENCE.indexOf(native.confidence),
  native.returnType,
  native.params.map(param => param.comment ? [param.type, param.name, param.comment] : [param.type, param.name]),
  native.handler,
  builds.indexOf(native.build),
  native.comment
])

const output = {
  meta: { namespaces, confidence: CONFIDENCE, builds, stats },
  natives: rows
}

const directory = join(ROOT, 'docs', 'public', 'data')
mkdirSync(directory, { recursive: true })
writeFileSync(join(directory, 'natives.json'), JSON.stringify(output))

console.log(`[natives] ${stats.total} natives (${stats.studied} étudiées, ${stats.confidence.confirmed} confirmées) → docs/public/data/natives.json`)
