<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import ConfidenceBadge from './ConfidenceBadge.vue'

type Confidence = 'confirmed' | 'likely' | 'guess' | 'unnamed'

interface Param {
  type: string
  name: string
  comment: string
}

interface Native {
  namespace: string
  hash: string
  name: string
  confidence: Confidence
  returnType: string
  params: Param[]
  handler: string
  build: string
  comment: string
  order: number
  haystack: string
  compact: string
}

// Format compact produit par scripts/build-natives.mjs.
type RawNative = [number, string, string, number, string, string[][], string, number, string]

interface RawFile {
  meta: { namespaces: string[]; confidence: Confidence[]; builds: string[] }
  natives: RawNative[]
}

const LEVELS: { level: Confidence; label: string }[] = [
  { level: 'confirmed', label: 'Confirmées' },
  { level: 'likely', label: 'Probables' },
  { level: 'guess', label: 'Hypothèses' },
  { level: 'unnamed', label: 'Non nommées' }
]
const EXPLORER_ONLY = ['UNKNOWN']
const PAGE_SIZE = 50
const FULL_HASH = /^0x[0-9a-f]{16}$/i

const natives = ref<Native[]>([])
const namespaces = ref<string[]>([])
const state = ref<'loading' | 'ready' | 'error'>('loading')
const query = ref('')
const namespace = ref('')
const levels = ref<Confidence[]>(['confirmed', 'likely', 'guess'])
const sort = ref<'confidence' | 'name' | 'hash'>('confidence')
const limit = ref(PAGE_SIZE)
const opened = ref<string | null>(null)
const copied = ref('')
let copiedTimer: ReturnType<typeof setTimeout> | undefined

const normalizedQuery = computed(() => query.value.trim().toLowerCase())
const hashQuery = computed(() => FULL_HASH.test(normalizedQuery.value))

// Filtre texte et namespace, sans le filtre de confiance (utilisé pour les compteurs).
const matching = computed(() => {
  const q = normalizedQuery.value
  const compactQuery = q.replace(/[\s_]/g, '')

  return natives.value.filter(native => {
    if (hashQuery.value) return native.hash.toLowerCase() === q
    if (namespace.value && native.namespace !== namespace.value) return false
    if (!q) return true
    return native.haystack.includes(q) || (compactQuery.length > 2 && native.compact.includes(compactQuery))
  })
})

const levelCounts = computed(() => {
  const counts: Record<Confidence, number> = { confirmed: 0, likely: 0, guess: 0, unnamed: 0 }
  for (const native of matching.value) counts[native.confidence]++
  return counts
})

const results = computed(() => {
  const list = hashQuery.value ? matching.value : matching.value.filter(native => levels.value.includes(native.confidence))
  if (sort.value === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
  if (sort.value === 'hash') return [...list].sort((a, b) => a.hash.localeCompare(b.hash))
  return list
})

const visible = computed(() => results.value.slice(0, limit.value))

const namespaceCounts = computed(() => {
  const counts: Record<string, number> = {}
  for (const native of natives.value) counts[native.namespace] = (counts[native.namespace] ?? 0) + 1
  return counts
})

watch([normalizedQuery, namespace, levels, sort], () => {
  limit.value = PAGE_SIZE
})

function toggleLevel(level: Confidence) {
  levels.value = levels.value.includes(level)
    ? levels.value.filter(item => item !== level)
    : [...levels.value, level]
}

function resetFilters() {
  query.value = ''
  namespace.value = ''
  levels.value = ['confirmed', 'likely', 'guess']
  sort.value = 'confidence'
  setUrlHash('')
}

function toggle(native: Native) {
  opened.value = opened.value === native.hash ? null : native.hash
  setUrlHash(opened.value ?? '')
}

function setUrlHash(hash: string) {
  const url = new URL(window.location.href)
  url.hash = hash
  history.replaceState(history.state, '', url)
}

function signature(native: Native) {
  return `${native.returnType} ${native.name}(${native.params.map(param => `${param.type} ${param.name}`).join(', ')})`
}

function luaIdentifier(name: string) {
  const cleaned = name.replace(/[^A-Za-z0-9_]/g, '_')
  return /^[0-9]/.test(cleaned) ? `_${cleaned}` : cleaned
}

function luaCall(native: Native) {
  const call = `Citizen.InvokeNative(${[native.hash, ...native.params.map(param => luaIdentifier(param.name))].join(', ')})`
  return native.returnType === 'void' ? call : `local result = ${call}`
}

function permalink(native: Native) {
  return new URL(withBase(`/natives/#${native.hash}`), window.location.origin).toString()
}

function namespaceLink(native: Native) {
  return EXPLORER_ONLY.includes(native.namespace) ? null : withBase(`/natives/${native.namespace.toLowerCase()}#${native.hash}`)
}

async function copy(text: string, key: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = key
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = ''), 1600)
  } catch {
    copied.value = ''
  }
}

async function openFromUrl() {
  const hash = decodeURIComponent(window.location.hash.slice(1))
  if (!FULL_HASH.test(hash)) return
  const target = '0x' + hash.slice(2).toUpperCase()
  if (!natives.value.some(native => native.hash === target)) return

  query.value = target
  opened.value = target
  await nextTick()
  document.getElementById(`native-${target}`)?.scrollIntoView({ block: 'center' })
}

onMounted(async () => {
  try {
    const response = await fetch(withBase('/data/natives.json'))
    if (!response.ok) throw new Error(String(response.status))
    const file: RawFile = await response.json()

    namespaces.value = [...file.meta.namespaces].sort((a, b) => a.localeCompare(b))
    natives.value = file.natives.map((row, order) => {
      const [ns, hash, name, confidence, returnType, params, handler, build, comment] = row
      const native: Native = {
        namespace: file.meta.namespaces[ns],
        hash,
        name,
        confidence: file.meta.confidence[confidence],
        returnType,
        params: params.map(([type, paramName, paramComment]) => ({ type, name: paramName, comment: paramComment ?? '' })),
        handler,
        build: file.meta.builds[build] ?? '',
        comment,
        order,
        haystack: '',
        compact: name.toLowerCase().replace(/_/g, '')
      }
      native.haystack = [name, hash, handler, comment, native.namespace, ...native.params.map(param => `${param.type} ${param.name} ${param.comment}`)]
        .join(' ')
        .toLowerCase()
      return native
    })

    state.value = 'ready'
    await openFromUrl()
  } catch {
    state.value = 'error'
  }

  window.addEventListener('hashchange', openFromUrl)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', openFromUrl)
  clearTimeout(copiedTimer)
})
</script>

<template>
  <div class="vc-explorer">
    <div class="vc-explorer__controls">
      <label class="vc-explorer__search">
        <span class="visually-hidden">Rechercher une native</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.92 12.11l4.74 4.73-1.42 1.42-4.73-4.74A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z" fill="currentColor"/></svg>
        <input v-model="query" type="search" placeholder="Nom, hash, handler ou note (ex. GetEntityCoords, 0x6C66…)" autocomplete="off" spellcheck="false" />
      </label>

      <div class="vc-explorer__row">
        <label class="vc-explorer__select">
          <span>Namespace</span>
          <select v-model="namespace" :disabled="hashQuery">
            <option value="">Tous ({{ natives.length.toLocaleString('fr-FR') }})</option>
            <option v-for="ns in namespaces" :key="ns" :value="ns">{{ ns }} ({{ (namespaceCounts[ns] ?? 0).toLocaleString('fr-FR') }})</option>
          </select>
        </label>

        <label class="vc-explorer__select">
          <span>Trier par</span>
          <select v-model="sort">
            <option value="confidence">Confiance</option>
            <option value="name">Nom</option>
            <option value="hash">Hash</option>
          </select>
        </label>

        <button type="button" class="vc-explorer__reset" @click="resetFilters">Réinitialiser</button>
      </div>

      <div class="vc-explorer__chips" role="group" aria-label="Filtrer par niveau de confiance">
        <button v-for="item in LEVELS" :key="item.level" type="button" class="vc-chip" :class="[`vc-chip--${item.level}`, { 'is-active': levels.includes(item.level) }]"
          :aria-pressed="levels.includes(item.level)" :disabled="hashQuery" @click="toggleLevel(item.level)">
          {{ item.label }} <span>{{ levelCounts[item.level].toLocaleString('fr-FR') }}</span>
        </button>
      </div>
    </div>

    <p v-if="state === 'loading'" class="vc-explorer__status">Chargement des natives…</p>
    <p v-else-if="state === 'error'" class="vc-explorer__status vc-explorer__status--error">
      Impossible de charger les natives. Recharge la page ou consulte les pages par namespace.
    </p>

    <template v-else>
      <p class="vc-explorer__status" aria-live="polite">
        <template v-if="results.length">
          {{ results.length.toLocaleString('fr-FR') }} native{{ results.length > 1 ? 's' : '' }}
          <template v-if="!levels.includes('unnamed') && levelCounts.unnamed && !hashQuery">
            · {{ levelCounts.unnamed.toLocaleString('fr-FR') }} non nommée{{ levelCounts.unnamed > 1 ? 's' : '' }} masquée{{ levelCounts.unnamed > 1 ? 's' : '' }}
            <button type="button" class="vc-link-button" @click="toggleLevel('unnamed')">afficher</button>
          </template>
        </template>
        <template v-else>Aucune native ne correspond à ces filtres.</template>
      </p>

      <ol class="vc-explorer__list">
        <li v-for="native in visible" :id="`native-${native.hash}`" :key="native.hash" class="vc-native" :class="{ 'is-open': opened === native.hash }">
          <button type="button" class="vc-native__head" :aria-expanded="opened === native.hash" @click="toggle(native)">
            <span class="vc-native__name" :class="{ 'is-unnamed': native.name.startsWith('_0x') }">{{ native.name }}</span>
            <span class="vc-native__ns">{{ native.namespace }}</span>
            <ConfidenceBadge :level="native.confidence" />
            <code class="vc-native__hash">{{ native.hash }}</code>
          </button>

          <div v-if="opened === native.hash" class="vc-native__body">
            <pre class="vc-native__sig"><code>{{ signature(native) }}</code></pre>

            <table v-if="native.params.length" class="vc-native__params">
              <thead><tr><th>Paramètre</th><th>Type</th><th>Note</th></tr></thead>
              <tbody>
                <tr v-for="param in native.params" :key="param.name">
                  <td><code>{{ param.name }}</code></td>
                  <td><code>{{ param.type }}</code></td>
                  <td>{{ param.comment || '—' }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="vc-native__muted">Aucun paramètre documenté.</p>

            <p v-if="native.comment" class="vc-native__note"><strong>Note de recherche :</strong> {{ native.comment }}</p>

            <dl class="vc-native__meta">
              <div><dt>Retour</dt><dd><code>{{ native.returnType }}</code></dd></div>
              <div><dt>Handler PS5</dt><dd><code>{{ native.handler || '—' }}</code></dd></div>
              <div><dt>Build</dt><dd>{{ native.build || '—' }}</dd></div>
            </dl>

            <div class="vc-native__lua">
              <span>Appel Lua (forme Cfx actuelle, à valider sur le runtime PC)</span>
              <pre><code>{{ luaCall(native) }}</code></pre>
            </div>

            <div class="vc-native__actions">
              <button type="button" @click="copy(native.hash, `hash-${native.hash}`)">{{ copied === `hash-${native.hash}` ? 'Copié' : 'Copier le hash' }}</button>
              <button type="button" @click="copy(luaCall(native), `lua-${native.hash}`)">{{ copied === `lua-${native.hash}` ? 'Copié' : "Copier l'appel Lua" }}</button>
              <button type="button" @click="copy(permalink(native), `link-${native.hash}`)">{{ copied === `link-${native.hash}` ? 'Copié' : 'Copier le lien' }}</button>
              <a v-if="namespaceLink(native)" :href="namespaceLink(native)!">Page {{ native.namespace }} →</a>
            </div>
          </div>
        </li>
      </ol>

      <button v-if="results.length > visible.length" type="button" class="vc-explorer__more" @click="limit += PAGE_SIZE">
        Afficher {{ Math.min(PAGE_SIZE, results.length - visible.length) }} de plus
        <span>({{ visible.length.toLocaleString('fr-FR') }} / {{ results.length.toLocaleString('fr-FR') }})</span>
      </button>
    </template>
  </div>
</template>
