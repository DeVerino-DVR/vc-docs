<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { data } from '../../data/natives.data.mts'

defineProps<{ compact?: boolean }>()

const { stats } = data
const format = (value: number) => value.toLocaleString('fr-FR')
const percent = (value: number) => `${((value / stats.total) * 100).toFixed(value / stats.total < 0.01 ? 2 : 1)} %`

const segments = computed(() => [
  { level: 'confirmed', label: 'Confirmées', value: stats.confidence.confirmed },
  { level: 'likely', label: 'Probables', value: stats.confidence.likely },
  { level: 'guess', label: 'Hypothèses', value: stats.confidence.guess },
  { level: 'unnamed', label: 'Non nommées', value: stats.confidence.unnamed }
])

// Les petits segments restent visibles malgré l'écart avec les natives non nommées.
const width = (value: number) => `max(${(value / stats.total) * 100}%, ${value > 0 ? 6 : 0}px)`
</script>

<template>
  <section class="vc-stats" :class="{ 'vc-stats--compact': compact }" aria-label="Avancement de la recherche sur les natives">
    <div class="vc-stats__tiles">
      <div class="vc-stats__tile">
        <span class="vc-stats__value">{{ format(stats.total) }}</span>
        <span class="vc-stats__label">natives extraites</span>
      </div>
      <div class="vc-stats__tile">
        <span class="vc-stats__value">{{ format(stats.studied) }}</span>
        <span class="vc-stats__label">étudiées ({{ percent(stats.studied) }})</span>
      </div>
      <div class="vc-stats__tile">
        <span class="vc-stats__value">{{ format(stats.confidence.confirmed) }}</span>
        <span class="vc-stats__label">confirmées en jeu</span>
      </div>
      <div class="vc-stats__tile">
        <span class="vc-stats__value">{{ format(Object.keys(stats.namespaces).length) }}</span>
        <span class="vc-stats__label">namespaces</span>
      </div>
    </div>

    <div class="vc-stats__bar" role="img" :aria-label="segments.map(s => `${s.label} : ${s.value}`).join(', ')">
      <span v-for="segment in segments" :key="segment.level" class="vc-stats__segment"
        :class="`vc-stats__segment--${segment.level}`" :style="{ flexBasis: width(segment.value) }" />
    </div>

    <ul class="vc-stats__legend">
      <li v-for="segment in segments" :key="segment.level">
        <span class="vc-stats__dot" :class="`vc-stats__segment--${segment.level}`" />
        {{ segment.label }} <strong>{{ format(segment.value) }}</strong>
      </li>
      <li class="vc-stats__build">Build {{ stats.builds.join(', ') }}</li>
    </ul>

    <p v-if="!compact" class="vc-stats__link">
      <a :href="withBase('/natives/')">Ouvrir l'explorateur de natives →</a>
    </p>
  </section>
</template>
