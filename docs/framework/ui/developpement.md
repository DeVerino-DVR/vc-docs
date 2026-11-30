# Développement de l'interface

## Commandes

Depuis le dossier `vc_ui` :

| Commande | Effet |
| --- | --- |
| `npm ci` | Installe les dépendances. |
| `npm start` | Lance le serveur de développement avec le mock, sur `http://127.0.0.1:3000/`. |
| `npm run build` | Vérifie les types TypeScript puis génère `build/`, chargé par le manifeste. |
| `npm run watch` | Recompile `build/` à chaque modification. |
| `npm run typecheck` | Vérifie uniquement les types. |

Compiler avant `ensure vc_ui`. Les dossiers `node_modules/` et `build/` sont générés.

## Arborescence

```text
vc_ui/
  client/bridge.lua          relais des messages et du focus envoyés par vc_core
  src/
    App.tsx                  compose PromptManager, MenuManager, LockpickManager et NotifyManager
    App.scss
    index.tsx
    assets/brand/            emblème du serveur
    assets/fonts/            Barlow et Barlow Condensed (OFL)
    components/common/
      lockpick/              Lockpick, LockpickDial, LockpickManager, dial.ts, schema.ts, types.ts
      menu/                  Menu, MenuEntryRow, MenuIcon, MenuPrice, MenuManager, demo.ts, entries.ts, schema.ts, types.ts
      notify/                NotifyCard, NotifyIcon, NotifyManager, schema.ts, types.ts
      prompt/                Keycap, PromptManager, schema.ts, types.ts
    dev/                     mock : MockDev.tsx, MockDev.scss, interfaces.ts, assets/
    lib/
      nui.ts                 messages et callbacks NUI
      validate.ts            record, text, between
```

Chaque interface a son dossier avec son `schema.ts` : une fonction `parse<Nom>(value: unknown)` qui renvoie les données typées ou `null`. Un `null` déclenche `ui:error` vers le core.

## Mock de développement

Dans un navigateur, hors du jeu, la page charge un mock pour tester chaque interface sans serveur :

- un petit bouton avec l'emblème du serveur, en bas à gauche, ouvre le **panneau de gestion** ;
- <kbd>F2</kbd> ouvre ou ferme aussi ce panneau ;
- le panneau permet de choisir une interface et un écran de test, de masquer le fond ou de réinitialiser l'écran. Masquer envoie `ui:close` et `prompt:hide`.

Les interfaces marquées `overlay` (notifications, prompt) s'ajoutent à l'écran courant sans le fermer ; les autres envoient d'abord `ui:close`. Hors du jeu, `postNui` n'envoie rien : un crochetage terminé reste affiché jusqu'à Réinitialiser ou Masquer. Le mock et ses images sont exclus du bundle de production.

### Scénarios

| Interface | Scénario | Vérifie |
| --- | --- | --- |
| Menus | Liste principale | Trois entrées et sélection au clavier (`menu:preview`, page `salon`). |
| Menus | Coupes | Bande de choix avec une option appliquée. |
| Menus | Couleurs | Nuancier horizontal et état de sélection. |
| Menus | Styles créatifs | Un sous-menu avec deux options. |
| Menus | Valeurs et prix | Prix, prix nul et valeurs personnalisées. |
| Menus | Types d'entrées | Choix, saisie, valeur, case à cocher, curseur et sous-menu. |
| Menus | Icônes et couleurs | Texte et icônes à droite configurables depuis Lua. |
| Menus | Sélection initiale | `menu:open` avec `focus` sur la troisième entrée. |
| Notifications | Information, Succès, Avertissement, Erreur | Les quatre types ; l'erreur dure huit secondes. |
| Notifications | Texte long | 283 caractères avec un saut de ligne, quinze secondes. |
| Notifications | Pile complète | Six notifications : seules les cinq plus récentes restent, la dernière en haut. |
| Prompt | Interaction, Touche longue, Texte long | `E`, `Entrée`, texte de 116 caractères. |
| Prompt | Masquer le prompt | `prompt:hide`. |
| Crochetage | Facile | Trois goupilles, zone de 32°, 0,4 tour par seconde. |
| Crochetage | Difficile | Six goupilles, zone de 12°, 0,7 tour par seconde. |

### Ajouter une interface au mock

`src/dev/interfaces.ts` est le registre du mock. Chaque scénario envoie un message NUI, ou une liste de messages, comme le ferait le core :

```ts
export const mockInterfaces: MockInterface[] = [
  {
    id: 'prompt',
    label: 'Prompt',
    description: 'Touche d’interaction en bas au centre.',
    overlay: true,
    scenarios: [
      { id: 'prompt-interact', label: 'Interaction', description: 'Touche courte suivie de l’action.', message: { action: 'prompt:show', data: { key: 'E', text: 'Ouvrir le coffre' } } }
    ]
  }
];
```

## Configuration Vite

- Serveur de développement sur `127.0.0.1:3000` (`strictPort`), avec une surveillance des fichiers par polling, `build/` ignoré.
- `base: './'`, pour que les chemins fonctionnent dans `nui://`.
- Sortie dans `build/`, cible `es2020`.

## Vérification par les schémas

Les schémas de la page sont la référence des messages que le core peut envoyer. Le scénario `npm test` de `vc_core/tools` capture chaque message d'interface émis pendant le test, puis `tools/test/validate.cjs` transpile `parseMenu`, `parseNotify`, `parsePrompt` et `parseLockpick` depuis les sources de `vc_ui` et les applique à chaque message. Un menu invalide côté Lua fait échouer le test avant d'atteindre le jeu.
