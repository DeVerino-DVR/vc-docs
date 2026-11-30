import { defineConfig } from 'vitepress'
import { EXPLORER_ONLY_NAMESPACES, loadNatives, namespaceSlug, summarize } from '../../scripts/natives-lib.mjs'

const BASE = '/vc-docs/'
const SITE_URL = 'https://deverino-dvr.github.io/vc-docs/'
const REPO_URL = 'https://github.com/DeVerino-DVR/vc-docs'

const stats = summarize(loadNatives())

const namespaceItems = Object.entries(stats.namespaces)
  .filter(([namespace]) => !EXPLORER_ONLY_NAMESPACES.includes(namespace))
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([namespace, info]) => ({
    text: `${namespace} <span class="vc-count">${info.total}</span>`,
    link: `/natives/${namespaceSlug(namespace)}`
  }))

export default defineConfig({
  lang: 'fr-FR',
  title: 'Vice Country',
  titleTemplate: ':title · Vice Country',
  description: 'Documentation du framework vc : guide, API, natives GTA 6 et données de référence.',
  base: BASE,
  cleanUrls: true,
  lastUpdated: true,
  appearance: 'dark',

  head: [
    ['link', { rel: 'icon', type: 'image/png', href: `${BASE}img/favicon.png` }],
    ['meta', { name: 'theme-color', content: '#050B1E' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Vice Country' }],
    ['meta', { property: 'og:title', content: 'Vice Country · Documentation du framework vc' }],
    ['meta', { property: 'og:description', content: 'Guide, API du framework, explorateur de natives GTA 6 et données de référence.' }],
    ['meta', { property: 'og:image', content: `${SITE_URL}img/og.jpg` }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&display=swap' }]
  ],

  themeConfig: {
    logo: { src: '/img/mark.png', alt: '' },
    siteTitle: 'Vice Country',

    nav: [
      { text: 'Guide', link: '/guide/', activeMatch: '^/guide/' },
      { text: 'Framework', link: '/framework/', activeMatch: '^/framework/' },
      { text: 'Natives', link: '/natives/', activeMatch: '^/natives/' },
      { text: 'Référence', link: '/reference/', activeMatch: '^/reference/' },
      { text: 'GTA 6', link: '/gta6/', activeMatch: '^/gta6/' },
      { text: 'Changelog', link: '/changelog' }
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/' },
            { text: 'Installation', link: '/guide/installation' },
            { text: 'Serveur local', link: '/guide/serveur-local' },
            { text: 'Architecture et conventions', link: '/guide/architecture' }
          ]
        }
      ],
      '/framework/': [
        { text: 'Framework', items: [{ text: "Vue d'ensemble", link: '/framework/' }] },
        {
          text: 'Noyau',
          items: [
            { text: 'Démarrage et modules', link: '/framework/core/runtime' },
            { text: 'Réseau et callbacks', link: '/framework/core/reseau' },
            { text: 'Comptes et ID unique', link: '/framework/core/comptes' },
            { text: 'Comptes, personnages et joueurs', link: '/framework/core/joueur' },
            { text: 'Base de données', link: '/framework/core/database' },
            { text: 'Spawn', link: '/framework/core/spawn' },
            { text: 'Monde', link: '/framework/core/monde' }
          ]
        },
        { text: 'Jeu', items: [{ text: 'Couche du jeu : GTA 5 et GTA 6', link: '/framework/game/' }] },
        {
          text: 'Fonctionnalités',
          items: [
            { text: 'Créateur de personnage', link: '/framework/personnage' },
            { text: 'Objets, inventaires et coffres', link: '/framework/items/' },
            { text: 'Blueprint', link: '/framework/blueprint/' },
            { text: 'Animations', link: '/framework/animations' },
            { text: 'Staff et administration', link: '/framework/admin' }
          ]
        },
        {
          text: 'Interface',
          items: [
            { text: 'Interface NUI', link: '/framework/ui/' },
            { text: 'Menus', link: '/framework/ui/menu' },
            { text: 'Développement', link: '/framework/ui/developpement' }
          ]
        },
        { text: 'Outils', items: [{ text: 'Outils et vérification', link: '/framework/outils' }] }
      ],
      '/natives/': [
        {
          text: 'Natives',
          items: [
            { text: 'Explorateur', link: '/natives/' },
            { text: 'Mettre à jour les natives', link: '/natives/contribuer' }
          ]
        },
        { text: 'Namespaces', collapsed: false, items: namespaceItems }
      ],
      '/reference/': [
        {
          text: 'Référence',
          items: [
            { text: "Vue d'ensemble", link: '/reference/' },
            { text: 'Types et confiance', link: '/reference/types' },
            { text: 'Valeurs connues', link: '/reference/valeurs' }
          ]
        }
      ],
      '/gta6/': [
        {
          text: 'GTA 6',
          items: [
            { text: 'Préparation', link: '/gta6/' },
            { text: 'Natives du framework', link: '/gta6/natives' }
          ]
        }
      ]
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Rechercher', buttonAriaLabel: 'Rechercher' },
          modal: {
            displayDetails: 'Afficher la liste détaillée',
            resetButtonTitle: 'Effacer la recherche',
            backButtonTitle: 'Fermer la recherche',
            noResultsText: 'Aucun résultat pour',
            footer: {
              selectText: 'pour sélectionner',
              selectKeyAriaLabel: 'Entrée',
              navigateText: 'pour naviguer',
              navigateUpKeyAriaLabel: 'Flèche haut',
              navigateDownKeyAriaLabel: 'Flèche bas',
              closeText: 'pour fermer',
              closeKeyAriaLabel: 'Échap'
            }
          }
        }
      }
    },

    socialLinks: [{ icon: 'github', link: REPO_URL }],
    editLink: { pattern: `${REPO_URL}/edit/main/docs/:path`, text: 'Modifier cette page sur GitHub' },
    lastUpdated: { text: 'Mis à jour le', formatOptions: { dateStyle: 'long' } },
    docFooter: { prev: 'Page précédente', next: 'Page suivante' },
    outline: { label: 'Sur cette page', level: [2, 3] },
    returnToTopLabel: 'Retour en haut',
    sidebarMenuLabel: 'Menu',
    darkModeSwitchLabel: 'Apparence',
    lightModeSwitchTitle: 'Passer au thème clair',
    darkModeSwitchTitle: 'Passer au thème sombre',
    externalLinkIcon: true,
    notFound: {
      title: 'Page introuvable',
      quote: "Cette page n'existe pas ou a été déplacée.",
      linkLabel: "Retour à l'accueil",
      linkText: "Retour à l'accueil"
    },
    footer: {
      message: 'Documentation du framework vc · Vice Country',
      copyright: 'Projet communautaire, non affilié à Rockstar Games ni à Take-Two Interactive.'
    }
  }
})
