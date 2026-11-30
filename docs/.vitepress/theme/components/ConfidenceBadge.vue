<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ level: string }>()

const LABELS: Record<string, string> = {
  confirmed: 'Confirmée',
  likely: 'Probable',
  guess: 'Hypothèse',
  unnamed: 'Non nommée'
}

const label = computed(() => LABELS[props.level] ?? props.level)
</script>

<template>
  <span class="vc-conf" :class="`vc-conf--${level}`">{{ label }}</span>
</template>
