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
    App.tsx                  compose PromptManager, ProgressManager, MenuManager, InventoryManager, ItemNotifications, LockpickManager et NotifyManager
    App.scss
    index.tsx
    assets/brand/            emblème du serveur
    assets/fonts/            Barlow et Barlow Condensed (OFL)
    components/common/
      inventory/             Inventory, InventoryIcon, InventoryManager, ItemImage, ItemNotifications, schema.ts, slots.ts, types.ts
      lockpick/              Lockpick, LockpickDial, LockpickManager, dial.ts, schema.ts, types.ts
      menu/                  Menu, MenuEntryRow, MenuIcon, MenuPrice, MenuManager, CheckMark, ChoiceArt, demo.ts, entries.ts, schema.ts, types.ts
      notify/                NotifyCard, NotifyIcon, NotifyManager, schema.ts, types.ts
      progress/              ProgressManager, schema.ts, types.ts
      prompt/                Keycap, PromptManager, schema.ts, types.ts
    dev/                     mock : MockDev.tsx, MockDev.scss, interfaces.ts, inventory.ts, assets/
    lib/
      nui.ts                 messages et callbacks NUI
      validate.ts            record, text, between
  public/assets/items/       une image par objet du catalogue
```

Chaque interface a son dossier avec son `schema.ts` : une fonction `parse<Nom>(value: unknown)` qui renvoie les données typées ou `null`. Pour une vue (menu, inventaire, crochetage), un `null` déclenche `ui:error` vers le core ; une superposition invalide est ignorée.

## Mock de développement

Dans un navigateur, hors du jeu, la page charge un mock pour tester chaque interface sans serveur :

- un petit bouton avec l'emblème du serveur, en bas à gauche, ouvre le **panneau de gestion** ;
- <kbd>F2</kbd> ouvre ou ferme aussi ce panneau ;
- le panneau permet de choisir une interface et un écran de test, de masquer le fond ou de réinitialiser l'écran. Masquer envoie `ui:close` et `prompt:hide`.

Les interfaces marquées `overlay` (barre de progression, objets reçus, notifications, prompt) s'ajoutent à l'écran courant sans le fermer ; les autres envoient d'abord `ui:close`. Un écran de test peut envoyer plusieurs messages. Hors du jeu, `postNui` n'envoie rien au core : en développement, il émet seulement l'événement `vc-ui:nui` sur `window`, que le mock peut écouter. Un crochetage terminé reste donc affiché jusqu'à Réinitialiser ou Masquer.

L'inventaire, lui, a un faux core dans `src/dev/inventory.ts` : il applique les déplacements avec les mêmes règles, refuse ce qui dépasse le poids d'un coffre et renvoie `inventory:update`, comme le fait `vc_core`. Le mock et ses images sont exclus du bundle de production.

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
| Inventaire | Sur moi et au sol | Trente cases sur toi, le sol en bas : glisser un objet vers le sol pour le poser. |
| Inventaire | Coffre ouvert | Réserve de vingt cases limitée à 12 kg : la trousse de secours ne passe pas. |
| Inventaire | Inventaire vide | Aucun objet, sur toi ni au sol. |
| Barre de progression | Manger (5 s), Fouiller (12 s) | `progress:start` de cinq et douze secondes. |
| Barre de progression | Annuler | `progress:stop` : masque la barre en cours. |
| Objets reçus | Objet reçu, Objet retiré | `inventory:notify` : deux bouteilles d'eau ajoutées, un crochet consommé. |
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

Les schémas de la page sont la référence des messages que le core peut envoyer. Le scénario `npm test` de `vc_core/tools` capture chaque message d'interface émis pendant le test, puis `tools/test/validate.cjs` transpile les schémas depuis les sources de `vc_ui` et les applique à chaque message :

| Message | Schéma |
| --- | --- |
| `menu:open` | `parseMenu` |
| `inventory:open` · `inventory:update` · `inventory:notify` | `parseInventory`, `parseInventoryUpdate`, `parseItemNotice` |
| `progress:start` · `progress:stop` | `parseProgress`, `parseProgressStop` |
| `notify:push` | `parseNotify` |
| `prompt:show` | `parsePrompt` |
| `lockpick:open` | `parseLockpick` |

Un menu invalide côté Lua fait échouer le test avant d'atteindre le jeu.
