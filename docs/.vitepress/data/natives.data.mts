// Statistiques du dump et natives appelées par le framework, calculées au build.
import { readFileSync } from 'node:fs'
import { defineLoader } from 'vitepress'
import { FRAMEWORK_NATIVES_FILE, loadNatives, summarize } from '../../../scripts/natives-lib.mjs'

export type Confidence = 'confirmed' | 'likely' | 'guess' | 'unnamed'
export type Support = 'confirmed' | 'lead' | 'blocked' | 'missing'

export interface FrameworkNative {
  lua: string
  native: string
  hash: string
  file: string
  support: string | null
  role: string
  status: Support | 'base'
  inDump: boolean
  confidence?: Confidence
  dumpName?: string
  researchNote?: string
}

export interface RuntimeRow {
  name: string
  resource: string
  role: string
}

export interface NativesData {
  stats: {
    total: number
    named: number
    studied: number
    confidence: Record<Confidence, number>
    namespaces: Record<string, { total: number } & Record<Confidence, number>>
    builds: string[]
  }
  supports: Record<string, Support>
  framework: FrameworkNative[]
  runtime: RuntimeRow[]
}

declare const data: NativesData
export { data }

export default defineLoader({
  watch: ['../../../data/*.json'],
  load(): NativesData {
    const natives = loadNatives()
    const byHash = new Map(natives.map(native => [native.hash, native]))
    const file = JSON.parse(readFileSync(FRAMEWORK_NATIVES_FILE, 'utf8'))
    const supports: Record<string, Support> = file.supports

    const framework: FrameworkNative[] = file.natives.map((entry: Omit<FrameworkNative, 'status' | 'inDump'>) => {
      const match = byHash.get(entry.hash)

      return {
        ...entry,
        status: entry.support ? supports[entry.support] : 'base',
        inDump: match !== undefined,
        confidence: match?.confidence,
        dumpName: match?.name,
        researchNote: match?.comment || undefined
      }
    })

    return { stats: summarize(natives), supports, framework, runtime: file.runtime }
  }
})
