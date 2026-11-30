# Interface NUI

`vc_ui` est la page d'interface de Vice Country : React 18, TypeScript, SCSS, compilée par Vite 8, avec les polices Barlow et Barlow Condensed. Elle **affiche et transmet** les choix du joueur. Toute la logique est dans `vc_core` : états, menus, callbacks NUI et validation des actions côté serveur.

`vc_ui` n'a **aucun export** et aucune logique Lua. Son seul script, `client/bridge.lua`, relaie ce que le core lui demande. Le manifeste déclare les deux jeux (`games { 'gta5', 'gta6' }`).

| Interface | Message | Type | Page |
| --- | --- | --- | --- |
| Menus | `menu:open` | vue `menu`, clavier sans curseur | [Menus](/framework/ui/menu) |
| Inventaire | `inventory:open` | vue `inventory`, avec curseur | [Inventaire](#inventaire) |
| Crochetage | `lockpick:open` | vue `lockpick`, clavier sans curseur | [Crochetage](#lockpick) |
| Objets reçus | `inventory:notify` | superposition | [Objets reçus](#objets-recus) |
| Barre de progression | `progress:start` | superposition | [Barre de progression](#progress) |
| Notifications | `notify:push` | superposition | [Notifications](#notify) |
| Prompt d'interaction | `prompt:show` | superposition | [Prompt](#prompt) |

## Pont entre le core et la page {#pont}

| Sens | Mécanisme |
| --- | --- |
| Core → page | `vc_core` déclenche les événements locaux `vc_ui:message`, `vc_ui:focus` et `vc_ui:focusKeepInput`. `vc_ui/client/bridge.lua` les reçoit et appelle `SendNUIMessage`, `SetNuiFocus` et `SetNuiFocusKeepInput`, que seule la ressource propriétaire de la page peut appeler. |
| Page → core | `postNui` envoie chaque callback à `https://vc_core/<nom>` : il arrive directement dans un `RegisterNUICallback` du core. |

- **Démarrage** : quand `vc_core` démarre ou redémarre, le pont envoie `ui:sync` à la page, qui répond par `ui:ready`. Le core sait que la page est prête, même après un redémarrage de l'une ou l'autre ressource.
- **Arrêt de `vc_core`** : le pont envoie `ui:close` à la page et relâche le focus, pour ne jamais laisser le joueur bloqué dans une interface.
- **Arrêt de `vc_ui`** : le pont relâche le focus.

## `ViceCountry.UI` {#ui}

Le module `UI` (`vc_core/ui/client/ui.lua`) gère l'interface active. Une seule vue est active à la fois : `menu`, `inventory`, `lockpick`… Les notifications, le prompt, la barre de progression et les objets reçus sont des superpositions qui ne passent pas par `UI.Open`.

| Fonction | Retour | Rôle |
| --- | --- | --- |
| `UI.Send(message)` | — | Envoie un message `{ action, data }` à la page. |
| `UI.Focus(hasFocus, hasCursor)` | — | Donne ou retire le focus clavier et le curseur. |
| `UI.KeepInput(keep)` | — | Laisse passer les touches du jeu pendant le focus : le joueur peut se déplacer menu ou inventaire ouvert. |
| `UI.IsReady()` | `boolean` | La page a signalé `ui:ready`. |
| `UI.IsOpen(view)` | `boolean` | `view` est la vue active ou en attente d'ouverture. |
| `UI.Active()` | `string` \| `nil` | Nom de la vue active. |
| `UI.Open(view, message, cursor?, onClose?)` | — | Affiche une vue. |
| `UI.Close(view?, reason?)` | — | Ferme la vue active. |
| `UI.HoldPause(ms?)` | — | Empêche le menu pause pendant `ms` (600 par défaut). |

### `UI.Open` {#ui-open}

```lua
local UI <const> = ViceCountry.UI

UI.Open('lockpick', { action = 'lockpick:open', data = options }, false, function()
    finish(false)
end)
```

| Paramètre | Type | Description |
| --- | --- | --- |
| `view` | `string` | Nom de la vue. |
| `message` | `table` | Message NUI `{ action, data }` envoyé à la page. |
| `cursor` | `boolean` \| `nil` | `false` pour un focus clavier sans curseur souris. Toute autre valeur affiche le curseur. |
| `onClose` | `function` \| `nil` | `onClose(reason)`, appelée quand cette vue se ferme, dans un `pcall`. |

1. La demande est enregistrée en attente. Si la page n'a pas encore signalé `ui:ready`, elle sera rejouée dès que la page sera prête.
2. Si une autre vue est active, le core envoie `ui:close`, appelle son `onClose`, puis prend sa place.
3. Le message est envoyé et le focus donné.

Rouvrir la **même vue** remplace son message et son `onClose` sans appeler l'ancien : c'est ainsi que les menus changent de page.

### `UI.Close` {#ui-close}

```lua
UI.Close(view?, reason?)
```

Si `view` est fourni et n'est ni active ni en attente, rien ne se passe. Sinon, la demande en attente est oubliée, `ui:close` est envoyé à la page, le focus est retiré, le menu pause est bloqué un instant (`UI.HoldPause`) pour qu'Échap ne l'ouvre pas, et le `onClose` de la vue active est appelé avec `reason`. Une fermeture demandée par la page (`ui:close`) passe `reason = 'user'`.

### Callbacks reçus de la page

| Callback | `data` | Effet |
| --- | --- | --- |
| `ui:ready` | — | La page est chargée. Une vue restée active après un rechargement de la page est fermée, avec son `onClose`, puis l'ouverture en attente est rejouée. |
| `ui:close` | `{ view }` | La page demande la fermeture, par exemple sur Échap. |
| `ui:error` | `{ view, reason }` | Données refusées par un schéma de la page : la vue est fermée et un avertissement `UI` est journalisé. |

## Inventaire {#inventaire}

`inventory:open` ouvre l'inventaire, ancré à gauche comme le menu. C'est une vue, ouverte avec le curseur, puisqu'elle se joue à la souris. Dans `vc_core`, `items/inventory/client/inventory.lua` l'ouvre (Tab, ou l'action « Ouvrir un coffre ») et relaie les callbacks au serveur, qui renvoie `inventory:update` après chaque action. Les règles du serveur sont dans [Objets, inventaires et coffres](/framework/items/#session).

```lua
view = {
    categories = { { id = 'food', label = 'Nourriture' } },
    mine = { label = 'Sur moi', slots = 30, maxWeight = 30.0, items = {
        { slot = 2, name = 'water', label = 'Bouteille d\'eau', category = 'food', weight = 0.5, count = 3 }
    } },
    other = { label = 'Au sol', kind = 'ground', slots = 15, maxWeight = nil, items = {} }
}
```

| Champ | Valeur |
| --- | --- |
| `categories` | 16 au plus, `id` en `snake_case` (sauf `all`, réservé au filtre « Tout ») et `label` de 1 à 40 caractères |
| `mine` | l'inventaire du joueur : `label`, `slots` de 1 à 200, `maxWeight` en kg, `items` |
| `other` | le second inventaire, en bas du panneau : `kind = 'ground'` (le sol, quand rien n'est ouvert) ou `'stash'` (un coffre), `maxWeight` facultatif |
| `items` | une entrée par case occupée : `slot` (à partir de 1), `name`, `label`, `category`, `weight` (poids d'une unité, en kg) et `count` |

Les cases vides ne sont pas envoyées. `inventory:update` reçoit `mine`, `other` ou les deux, dans le même format, et remplace ce qui est affiché. Une donnée invalide envoie `ui:error` avec `{ view = 'inventory', reason = 'invalid_inventory' }`.

La page applique tout de suite chaque déplacement, puis attend la réponse du core. Elle n'envoie que des cases, jamais d'identifiant d'inventaire :

| Callback | Données |
| --- | --- |
| `inventory:move` | `{ from = { inventory, slot }, to = { inventory, slot }, count }`, où `inventory` vaut `mine` ou `other` |
| `inventory:use` | `{ slot }`, une case de `mine` |
| `inventory:give` | `{ slot, count }`, une case de `mine` |
| `ui:close` | `{ view = 'inventory' }`, à la fermeture par Tab ou Échap |

Déposer, Prendre, Ramasser, Jeter et Séparer passent tous par `inventory:move` : la page choisit la case d'arrivée (la pile du même objet, sinon la première case libre). Quand il n'y a plus aucune case libre, la page affiche elle-même « Plus de place. » avec `notify:push`.

Le panneau occupe toute la hauteur : `mine` en haut, `other` en bas sur un peu plus de trois rangées, chaque grille défilant à la molette dans son cadre. Les tailles sont calculées pour 1920 × 1080 et suivent l'écran avec la variable `--u`.

| Geste | Effet |
| --- | --- |
| Survol | Léger zoom et bordure orange ; après un instant, une info-bulle avec le nom, la quantité, le poids et la case |
| Glisser | Seule l'image suit la souris ; la case visée prend la bordure. Lâcher sur un cadre ou son titre range l'objet tout seul |
| Maj + glisser | La moitié de la pile |
| Clic droit | Menu : Quantité, Utiliser, Déposer ou Prendre ou Ramasser, Donner, Séparer, Jeter (Jeter seulement quand `other` est le sol). Il se ferme au premier clic ailleurs |
| Ctrl + clic | Envoie la quantité choisie dans l'autre inventaire ; avec Maj, la moitié |
| Alt + clic | Utilise l'objet |
| Filtres | À la souris : n'affichent que la catégorie choisie, sans changer les numéros de case |
| 1 à 5 | Utilise la case du même numéro : la première rangée sert de raccourcis |
| Flèches, Entrée, Espace | Choisir une case, ouvrir son menu, prendre puis poser l'objet |
| Tab, Échap | Fermer l'inventaire, ou lâcher l'objet porté |

La quantité se règle dans le clic droit et vaut ensuite pour le glisser et les actions. Vide ou 0, c'est toute la pile ; elle ne dépasse jamais la pile de l'objet choisi.

Chaque objet a son image dans `public/assets/items/<name>.png`. Sans image, la case affiche l'icône de sa catégorie.

## Objets reçus {#objets-recus}

`inventory:notify` affiche une case en bas au centre de l'écran : quantité (`+2` ou `-1`), image et nom de l'objet. Elle reste cinq secondes puis disparaît, sans focus et par-dessus la vue en cours ; huit cases au plus restent affichées. Données : `{ item, label, category, count }`, `count` entier non nul. Le core l'envoie à chaque ajout, retrait, consommation ou don dans l'inventaire du personnage ; un glisser-déposer entre deux inventaires n'en envoie pas.

## Barre de progression {#progress}

`progress:start` affiche une barre de progression en bas au centre, dans le style de l'inventaire : `{ id, label, duration }`, `label` de 1 à 80 caractères, `duration` en millisecondes de 100 à 600 000. `progress:stop` la retire (`{ id }`, ou sans `id` pour la barre en cours).

```lua
local Progress <const> = ViceCountry.Progress

CreateThread(function()
    local done <const> = Progress.Run('Tu manges…', 5000, { canMove = true, cancelable = true })
    if not done then return end
end)
```

| Fonction | Rôle |
| --- | --- |
| `Progress.Run(texte, duréeMs, options?) -> boolean` | Affiche la barre, attend la fin et renvoie `false` si le joueur annule ou meurt. `false, 'busy'` si une barre est déjà en cours. À appeler dans un thread. |
| `Progress.IsActive()` | Une barre est en cours. |
| `Progress.Cancel()` | Annule la barre si elle est annulable. |

| Option | Défaut | Rôle |
| --- | --- | --- |
| `canMove` | `true` | `false` coupe les déplacements pendant la barre. |
| `cancelable` | `true` | `false` empêche l'annulation. |

`Progress.Run` ferme l'inventaire s'il est ouvert. L'annulation passe par la commande `vc_progress_cancel`, sur la touche `Config.Progress.cancelKey` (`X`). Une barre annulée arrête aussi l'animation en cours. Le [blueprint](/framework/blueprint/#reglages) l'utilise pour la barre de chaque action.

## Notifications {#notify}

```lua
local Notify <const> = ViceCountry.Notify

Notify.Show('Modèle appliqué.', 'success')
```

| Côté | Fonction | Rôle |
| --- | --- | --- |
| Client | `Notify.Show(text, kind?, duration?)` | Affiche une notification (`notify:push`). |
| Client | `Notify.Call(name, ...)` | Appelle un callback serveur et affiche son refus en français. Voir [Réseau et callbacks](/framework/core/reseau). |
| Serveur | `Notify.Send(target, text, kind?, duration?)` | Envoie `vc:notify` à un joueur. Renvoie `false` si le texte est vide. |
| Serveur | `Notify.All(text, kind?, duration?)` | Envoie à tous les joueurs. |

- `text` est nettoyé et tronqué à 300 caractères (UTF-8). Un texte vide n'envoie rien.
- `kind` vaut `info`, `success`, `warning` ou `error`. Toute autre valeur devient `info`.
- `duration` est bornée entre 1 000 et 15 000 ms. Sans durée, la page affiche 4,5 s.
- Les notifications s'empilent en haut à droite, cinq au plus, la plus récente en haut.
- Le client affiche aussi chaque refus du serveur (`vc:net:rejected`) : limite de débit, permission, données trop volumineuses ou invalides, erreur serveur, transfert refusé.

## Prompt d'interaction {#prompt}

```lua
local Prompt <const> = ViceCountry.Prompt

Prompt.Show('E', 'ouvrir le coffre')
Prompt.Hide()
```

`Prompt.Show(key, text)` affiche la touche et l'action en bas de l'écran (`prompt:show`). La touche est tronquée à 12 caractères, le texte à 120 ; un texte vide masque le prompt. Un appel identique au précédent n'envoie rien. `Prompt.Hide()` envoie `prompt:hide` seulement si un prompt est affiché. Les [points de blueprint](/framework/blueprint/#points) l'utilisent avec la touche de `Config.Blueprint.interact`.

## Crochetage {#lockpick}

Le mini-jeu est une vue `lockpick` ouverte par le module `Lockpick` (`vc_core/activities/lockpick`).

1. Le serveur exécute l'action blueprint `lockpick` et appelle `Callback.AwaitClient(src, 'vc:lockpick:play', 120000, { pins, tolerance, speed })`.
2. Le client vérifie les options (`pins` entier de 1 à 10, `tolerance` de 4 à 45 degrés, `speed` de 0,2 à 3 tours par seconde), ouvre la vue avec `lockpick:open` et attend une promesse. Un second appel pendant une partie renvoie `false, 'busy'`.
3. La page termine par le callback `lockpick:result` avec `{ success }`. Fermer la vue autrement, par Échap par exemple, vaut un échec.
4. Le serveur applique le résultat : action de réussite, ou casse de l'outil et action d'échec.

## Protocole NUI {#protocole}

### Lua → page

| `action` | `data` | Effet |
| --- | --- | --- |
| `ui:close` | — | Ferme la vue affichée. |
| `ui:sync` | — | Envoyé par le pont au démarrage de `vc_core` : la page répond par `ui:ready`. |
| `menu:open` | `MenuDefinition` | Ouvre un menu après validation. Voir [Menus](/framework/ui/menu). |
| `menu:preview` | `{ pageId? }` | Ouvre le menu de démonstration. |
| `menu:applied` | `{ pageId, itemId }` | Marque un choix de carrousel comme appliqué. |
| `menu:value` | `{ pageId, itemId, value }` | Met à jour la valeur d'une entrée. |
| `inventory:open` | vue d'inventaire | Ouvre l'inventaire. |
| `inventory:update` | `{ mine?, other? }` | Remplace un ou les deux inventaires affichés. |
| `inventory:notify` | `{ item, label, category, count }` | Case « objet reçu / retiré ». |
| `progress:start` | `{ id, label, duration }` | Affiche la barre de progression. |
| `progress:stop` | `{ id? }` | Retire la barre. |
| `notify:push` | `{ text, kind?, duration? }` | Empile une notification. Les cinq plus récentes restent affichées. |
| `prompt:show` | `{ key, text }` | Affiche le prompt d'interaction. |
| `prompt:hide` | — | Masque le prompt. |
| `lockpick:open` | `{ pins, tolerance, speed }` | Ouvre le mini-jeu de crochetage. |

### Page → Lua

| Callback | `data` | Effet dans le core |
| --- | --- | --- |
| `ui:ready` | — | Page chargée, voir ci-dessus. |
| `ui:close` | `{ view }` | `UI.Close(view, 'user')`. |
| `ui:error` | `{ view, reason }` | `UI.Close(view)` et avertissement. |
| `menu:select` | `{ pageId, itemId, value?, entryType? }` | `onSelect` du menu ouvert. |
| `menu:change` | `{ pageId, itemId, value, entryType }` | `onChange` du menu ouvert. |
| `menu:page` | `{ pageId }` | `onPage` du menu ouvert. |
| `menu:focus` | `{ pageId, itemId }` | `onFocus` du menu ouvert. |
| `menu:editing` | `{ editing }` | Saisie en cours, lue par `Menu.IsEditing()`. |
| `inventory:move` · `inventory:use` · `inventory:give` | voir [Inventaire](#inventaire) | Relayés au serveur. |
| `lockpick:result` | `{ success }` | Résout la partie en cours et ferme la vue. |

Chaque message reçu par la page passe par un schéma (`parseMenu`, `parseInventory`, `parseInventoryUpdate`, `parseItemNotice`, `parseProgress`, `parseNotify`, `parsePrompt`, `parseLockpick`). Un message de vue refusé déclenche `ui:error` ; une superposition invalide est ignorée.

## Côté React {#react}

`src/lib/nui.ts` :

| Export | Rôle |
| --- | --- |
| `inGame` | `true` dans le jeu, `false` dans un navigateur avec le mock. |
| `subscribeNui(handlers)` | Associe chaque `action` reçue à une fonction et renvoie la fonction de désabonnement. |
| `postNui(event, data?)` | Envoie un callback à `https://vc_core/<event>`. Hors du jeu, n'émet que l'événement `vc-ui:nui` sur `window` en développement. Abandonne après 5 s. |
| `emitNui(action, data?)` | Poste un message à la page elle-même, comme le ferait le core. |

```ts
useEffect(() => subscribeNui({
  'prompt:show': data => setPrompt(parsePrompt(data)),
  'prompt:hide': () => setPrompt(null)
}), []);
```

`src/lib/validate.ts` fournit les contrôles communs des schémas : `record` (objet), `text(value, max)` (chaîne non vide bornée) et `between(value, min, max)` (nombre fini borné).

## Ajouter une interface {#ajouter}

1. **Lua, dans `vc_core`** : un module client appelle `UI.Open('<vue>', { action = '<vue>:open', data = … }, cursor, onClose)` et déclare ses retours avec `RegisterNUICallback('<vue>:<action>', …)`. Rien n'est ajouté dans `vc_ui/client`.
2. **React** : un composant dans `src/components/common/<vue>/` avec son `schema.ts`, abonné à ses messages par `subscribeNui`. Un message invalide envoie `ui:error`.
3. **Composition** : ajouter le composant dans `src/App.tsx`.
4. **Mock** : déclarer l'interface et ses scénarios dans `src/dev/interfaces.ts`. Voir [Développement](/framework/ui/developpement).
5. **Test** : ajouter le schéma à `tools/test/validate.cjs` de `vc_core`, pour que `npm test` valide chaque message émis.
