// Une page par namespace, générée depuis data/natives.json.
import {
  CONFIDENCE,
  CONFIDENCE_LABELS,
  EXPLORER_ONLY_NAMESPACES,
  loadNatives,
  namespaceSlug,
  signature
} from '../../scripts/natives-lib.mjs'

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/{/g, '&#123;')
  .replace(/}/g, '&#125;')

const plural = (count, singular, pluralForm = `${singular}s`) => `${count.toLocaleString('fr-FR')} ${count > 1 ? pluralForm : singular}`

const LEVEL_PLURALS = {
  confirmed: ['confirmée', 'confirmées'],
  likely: ['probable', 'probables'],
  guess: ['hypothèse', 'hypothèses'],
  unnamed: ['non nommée', 'non nommées']
}

function renderNative(native) {
  const meta = [
    `<span class="vc-conf vc-conf--${native.confidence}">${CONFIDENCE_LABELS[native.confidence]}</span>`,
    `<code>${native.hash}</code>`,
    native.handler ? `<span>Handler PS5 <code>${escapeHtml(native.handler)}</code></span>` : '',
    native.build ? `<span>${escapeHtml(native.build)}</span>` : ''
  ].join('')

  const params = native.params.length
    ? `<table v-pre><thead><tr><th>Paramètre</th><th>Type</th><th>Note</th></tr></thead><tbody>${native.params
      .map(param => `<tr><td><code>${escapeHtml(param.name)}</code></td><td><code>${escapeHtml(param.type)}</code></td><td>${param.comment ? escapeHtml(param.comment) : '—'}</td></tr>`)
      .join('')}</tbody></table>`
    : ''

  const note = native.comment
    ? `<p class="vc-native-card__note" v-pre><strong>Note de recherche :</strong> ${escapeHtml(native.comment)}</p>`
    : ''

  return [
    `### ${native.name} {#${native.hash}}`,
    '',
    `<div class="vc-native-card" v-pre><div class="vc-native-card__meta">${meta}</div></div>`,
    '',
    '```c',
    signature(native),
    '```',
    '',
    params,
    note,
    `<a class="vc-native-card__open" href="./#${native.hash}">Ouvrir dans l'explorateur →</a>`,
    ''
  ].filter((line, index, lines) => line !== '' || lines[index - 1] !== '').join('\n')
}

function renderNamespace(namespace, natives) {
  const counts = CONFIDENCE
    .map(level => [level, natives.filter(native => native.confidence === level).length])
    .filter(([, count]) => count > 0)
    .map(([level, count]) => `${count} ${count > 1 ? LEVEL_PLURALS[level][1] : LEVEL_PLURALS[level][0]}`)

  return [
    `# ${namespace}`,
    '',
    `${plural(natives.length, 'native')} : ${counts.join(', ')}. Les natives sont classées par niveau de confiance, puis par nom.`,
    '',
    `Pour filtrer, copier un appel ou partager un lien, utiliser l'[explorateur de natives](/natives/). Les niveaux de confiance sont décrits dans [Types et confiance](/reference/types#niveaux-de-confiance).`,
    '',
    ...natives.map(renderNative)
  ].join('\n')
}

export default {
  watch: ['../../data/natives.json'],
  paths() {
    const groups = new Map()

    for (const native of loadNatives()) {
      if (EXPLORER_ONLY_NAMESPACES.includes(native.namespace)) continue
      if (!groups.has(native.namespace)) groups.set(native.namespace, [])
      groups.get(native.namespace).push(native)
    }

    return [...groups.entries()].map(([namespace, natives]) => ({
      params: { namespace: namespaceSlug(namespace), title: namespace },
      content: renderNamespace(namespace, natives)
    }))
  }
}
