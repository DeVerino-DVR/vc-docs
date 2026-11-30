# Interface NUI

`vc_ui` est la page d'interface de Vice Country : React 18, TypeScript, SCSS, compilée par Vite 8, avec les polices Barlow et Barlow Condensed. Elle **affiche et transmet** les choix du joueur. Toute la logique est dans `vc_core` : états, menus, callbacks NUI et validation des actions côté serveur.

`vc_ui` n'a **aucun export** et aucune logique Lua. Son seul script, `client/bridge.lua`, relaie ce que le core lui demande.

## Pont entre le core et la page {#pont}

| Sens | Mécanisme |
| --- | --- |
| Core → page | `vc_core` déclenche les événements locaux `vc_ui:message`, `vc_ui:focus` et `vc_ui:focusKeepInput`. `vc_ui/client/bridge.lua` les reçoit et appelle `SendNUIMessage`, `SetNuiFocus` et `SetNuiFocusKeepInput`, que seule la ressource propriétaire de la page peut appeler. |
| Page → core | `postNui` envoie chaque callback à `https://vc_core/<nom>` : il arrive directement dans un `RegisterNUICallback` du core. |

- **Démarrage** : quand `vc_core` démarre ou redémarre, le pont envoie `ui:sync` à la page, qui répond par `ui:ready`. Le core sait que la page est prête, même après un redémarrage de l'une ou l'autre ressource.
- **Arrêt de `vc_core`** : le pont envoie `ui:close` à la page et relâche le focus, pour ne jamais laisser le joueur bloqué dans une interface.
- **Arrêt de `vc_ui`** : le pont relâche le focus.

## `ViceCountry.UI` {#ui}

Le module `UI` (`vc_core/ui/client/ui.lua`) gère l'interface active. Une seule vue est active à la fois : `menu`, `lockpick`… Les notifications et le prompt sont des superpositions qui ne passent pas par `UI.Open`.

| Fonction | Retour | Rôle |
| --- | --- | --- |
| `UI.Send(message)` | — | Envoie un message `{ action, data }` à la page. |
| `UI.Focus(hasFocus, hasCursor)` | — | Donne ou retire le focus clavier et le curseur. |
| `UI.KeepInput(keep)` | — | Laisse passer les touches du jeu pendant le focus. |
| `UI.IsReady()` | `boolean` | La page a signalé `ui:ready`. |
| `UI.IsOpen(view)` | `boolean` | `view` est la vue active ou en attente d'ouverture. |
| `UI.Active()` | `string` \| `nil` | Nom de la vue active. |
| `UI.Open(view, message, cursor?, onClose?)` | — | Affiche une vue. |
| `UI.Close(view?)` | — | Ferme la vue active. |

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
| `onClose` | `function` \| `nil` | Appelée quand cette vue se ferme, dans un `pcall`. |

1. La demande est enregistrée en attente. Si la page n'a pas encore signalé `ui:ready`, elle sera rejouée dès que la page sera prête.
2. Si une autre vue est active, le core envoie `ui:close`, appelle son `onClose`, puis prend sa place.
3. Le message est envoyé et le focus donné.

Rouvrir la **même vue** remplace son message et son `onClose` sans appeler l'ancien : c'est ainsi que les menus changent de page.

### `UI.Close` {#ui-close}

```lua
UI.Close(view?)
```

Si `view` est fourni et n'est ni active ni en attente, rien ne se passe. Sinon, la demande en attente est oubliée, `ui:close` est envoyé à la page, le focus est retiré et le `onClose` de la vue active est appelé.

### Callbacks reçus de la page

| Callback | `data` | Effet |
| --- | --- | --- |
| `ui:ready` | — | La page est chargée. Une vue restée active après un rechargement de la page est fermée, avec son `onClose`, puis l'ouverture en attente est rejouée. |
| `ui:close` | `{ view }` | La page demande la fermeture, par exemple sur Échap. |
| `ui:error` | `{ view, reason }` | Données refusées par un schéma de la page : la vue est fermée et un avertissement `UI` est journalisé. |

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
- Le client affiche aussi chaque refus du serveur (`vc:net:rejected`) : limite de débit, permission, données trop volumineuses ou invalides, erreur serveur, transfert refusé.

## Prompt d'interaction {#prompt}

```lua
local Prompt <const> = ViceCountry.Prompt

Prompt.Show('E', 'ouvrir le coffre')
Prompt.Hide()
```

`Prompt.Show(key, text)` affiche la touche et l'action en bas de l'écran (`prompt:show`). La touche est tronquée à 12 caractères, le texte à 120 ; un texte vide masque le prompt. Un appel identique au précédent n'envoie rien. `Prompt.Hide()` envoie `prompt:hide` seulement si un prompt est affiché. Les [points de blueprint](/framework/blueprint/) l'utilisent avec la touche de `Config.Blueprint.interact`.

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
| `notify:push` | `{ text, kind?, duration? }` | Empile une notification. Les cinq plus récentes restent affichées. |
| `prompt:show` | `{ key, text }` | Affiche le prompt d'interaction. |
| `prompt:hide` | — | Masque le prompt. |
| `lockpick:open` | `{ pins, tolerance, speed }` | Ouvre le mini-jeu de crochetage. |

### Page → Lua

| Callback | `data` | Effet dans le core |
| --- | --- | --- |
| `ui:ready` | — | Page chargée, voir ci-dessus. |
| `ui:close` | `{ view }` | `UI.Close(view)`. |
| `ui:error` | `{ view, reason }` | `UI.Close(view)` et avertissement. |
| `menu:select` | `{ pageId, itemId, value?, entryType? }` | `onSelect` du menu ouvert. |
| `menu:change` | `{ pageId, itemId, value, entryType }` | `onChange` du menu ouvert. |
| `lockpick:result` | `{ success }` | Résout la partie en cours et ferme la vue. |

Chaque message reçu par la page passe par un schéma (`parseMenu`, `parseNotify`, `parsePrompt`, `parseLockpick`). Un message refusé déclenche `ui:error`.

## Côté React {#react}

`src/lib/nui.ts` :

| Export | Rôle |
| --- | --- |
| `inGame` | `true` dans le jeu, `false` dans un navigateur avec le mock. |
| `subscribeNui(handlers)` | Associe chaque `action` reçue à une fonction et renvoie la fonction de désabonnement. |
| `postNui(event, data?)` | Envoie un callback à `https://vc_core/<event>`. Ne fait rien hors du jeu. Abandonne après 5 s. |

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
