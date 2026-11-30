<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import ConfidenceBadge from './ConfidenceBadge.vue'
import { data } from '../../data/natives.data.mts'

defineProps<{ runtime?: boolean }>()

const rows = data.framework
const runtimeRows = data.runtime

const summary = computed(() => ({
  total: rows.length,
  confirmed: rows.filter(row => row.status === 'confirmed').length,
  lead: rows.filter(row => row.status === 'lead').length,
  inDump: rows.filter(row => row.inDump).length
}))

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirmée en jeu',
  lead: 'Piste',
  blocked: 'Bloquée',
  missing: 'Manquante',
  base: 'Lecture'
}

const STATUS_CLASSES: Record<string, string> = {
  confirmed: 'found',
  lead: 'lead',
  blocked: 'missing',
  missing: 'missing',
  base: 'base'
}
</script>

<template>
  <div v-if="runtime" class="vc-porting__scroll">
    <table>
      <thead><tr><th>Fonctions du runtime</th><th>Ressource</th><th>Usage</th></tr></thead>
      <tbody>
        <tr v-for="row in runtimeRows" :key="row.name">
          <td><code>{{ row.name }}</code></td>
          <td>{{ row.resource }}</td>
          <td>{{ row.role }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div v-else class="vc-porting">
    <ul class="vc-porting__summary">
      <li><strong>{{ summary.total }}</strong> natives GTA 6 appelées par le framework</li>
      <li><strong>{{ summary.confirmed }}</strong> portent une fonctionnalité confirmée en jeu, <strong>{{ summary.lead }}</strong> une piste</li>
      <li><strong>{{ summary.inDump }}</strong> figurent aussi dans l'explorateur</li>
    </ul>

    <div class="vc-porting__scroll">
      <table>
        <thead>
          <tr>
            <th>Fonction du framework</th>
            <th>Native GTA 6</th>
            <th>État</th>
            <th>Rôle</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="`${row.lua}:${row.native}`">
            <td><code>{{ row.lua }}</code><div class="vc-porting__sub"><code>{{ row.file }}</code></div></td>
            <td>
              <a v-if="row.inDump" :href="withBase(`/natives/#${row.hash}`)"><code>{{ row.native }}</code></a>
              <code v-else>{{ row.native }}</code>
              <div class="vc-porting__sub">
                <code>{{ row.hash }}</code>
                <ConfidenceBadge v-if="row.confidence" :level="row.confidence" />
                <span v-if="row.dumpName && row.dumpName !== row.native">nommée <code>{{ row.dumpName }}</code> dans l'explorateur</span>
              </div>
            </td>
            <td>
              <span class="vc-status" :class="`vc-status--${STATUS_CLASSES[row.status]}`">{{ STATUS_LABELS[row.status] }}</span>
              <div v-if="row.support" class="vc-porting__sub"><code>Game.Supports.{{ row.support }}</code></div>
            </td>
            <td>
              <span>{{ row.role }}</span>
              <div v-if="row.researchNote" class="vc-porting__sub">Note de recherche : {{ row.researchNote }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
