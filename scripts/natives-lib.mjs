// Lecture et normalisation du dump de natives (data/natives.json).
// Partagé par le script de génération, les pages par namespace et les data loaders VitePress.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const NATIVES_FILE = join(ROOT, 'data', 'natives.json')
export const FRAMEWORK_NATIVES_FILE = join(ROOT, 'data', 'framework-natives.json')

export const CONFIDENCE = ['confirmed', 'likely', 'guess', 'unnamed']

export const CONFIDENCE_LABELS = {
  confirmed: 'Confirmée',
  likely: 'Probable',
  guess: 'Hypothèse',
  unnamed: 'Non nommée'
}

// Namespace sans page dédiée : trop volumineux, consultable uniquement dans l'explorateur.
export const EXPLORER_ONLY_NAMESPACES = ['UNKNOWN']

const normalizeHash = hash => '0x' + String(hash).replace(/^0x/i, '').toUpperCase()

export function loadNatives() {
  const raw = JSON.parse(readFileSync(NATIVES_FILE, 'utf8'))
  const natives = []

  for (const [namespace, entries] of Object.entries(raw)) {
    for (const [key, entry] of Object.entries(entries)) {
      const hash = normalizeHash(key)
      natives.push({
        namespace,
        hash,
        name: entry.name || `_${hash}`,
        confidence: CONFIDENCE.includes(entry.confidence) ? entry.confidence : 'unnamed',
        returnType: entry.return_type || 'Any',
        params: (entry.params || []).map((param, index) => ({
          type: param.type || 'Any',
          name: param.name || `p${index}`,
          comment: param.comment || ''
        })),
        handler: entry.ps5_handler || '',
        build: entry.build || '',
        comment: entry.comment || ''
      })
    }
  }

  return natives.sort(compareNatives)
}

export function compareNatives(a, b) {
  const rank = CONFIDENCE.indexOf(a.confidence) - CONFIDENCE.indexOf(b.confidence)
  if (rank !== 0) return rank
  const namedA = a.name.startsWith('_0x') ? 1 : 0
  const namedB = b.name.startsWith('_0x') ? 1 : 0
  if (namedA !== namedB) return namedA - namedB
  return a.name.localeCompare(b.name)
}

export function summarize(natives) {
  const confidence = Object.fromEntries(CONFIDENCE.map(level => [level, 0]))
  const namespaces = {}
  const builds = new Set()

  for (const native of natives) {
    confidence[native.confidence]++
    namespaces[native.namespace] ??= { total: 0, ...Object.fromEntries(CONFIDENCE.map(level => [level, 0])) }
    namespaces[native.namespace].total++
    namespaces[native.namespace][native.confidence]++
    if (native.build) builds.add(native.build)
  }

  return {
    total: natives.length,
    named: natives.filter(native => !native.name.startsWith('_0x')).length,
    studied: natives.length - confidence.unnamed,
    confidence,
    namespaces,
    builds: [...builds]
  }
}

export const namespaceSlug = namespace => namespace.toLowerCase()

export function signature(native) {
  const params = native.params.map(param => `${param.type} ${param.name}`).join(', ')
  return `${native.returnType} ${native.name}(${params})`
}

export function luaCall(native) {
  const args = [native.hash, ...native.params.map(param => toLuaIdentifier(param.name))]
  const call = `Citizen.InvokeNative(${args.join(', ')})`
  return native.returnType === 'void' ? call : `local result = ${call}`
}

function toLuaIdentifier(name) {
  const cleaned = name.replace(/[^A-Za-z0-9_]/g, '_')
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned
}
