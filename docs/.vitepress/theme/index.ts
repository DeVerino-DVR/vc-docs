import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import ConfidenceBadge from './components/ConfidenceBadge.vue'
import NativeExplorer from './components/NativeExplorer.vue'
import NativeStats from './components/NativeStats.vue'
import PortingTable from './components/PortingTable.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ConfidenceBadge', ConfidenceBadge)
    app.component('NativeExplorer', NativeExplorer)
    app.component('NativeStats', NativeStats)
    app.component('PortingTable', PortingTable)
  }
} satisfies Theme
