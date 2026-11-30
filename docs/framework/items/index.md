# Objets, inventaires et coffres

Le domaine `items/` regroupe le catalogue des objets, les inventaires par cases, le sol, l'utilisation d'un objet et les coffres. Tout se décide côté serveur ; la page `vc_ui` n'affiche que l'état que le serveur lui renvoie.

| Dossier | Module | Rôle |
| --- | --- | --- |
| `items/catalog/shared/` | `Items` | Catalogue validé au chargement. |
| `items/inventory/server/inventory.lua` | `Inventory` | Inventaires par cases en mémoire, sauvegarde différée, objets reçus. |
| `items/inventory/server/session.lua` | `InventorySession` | Inventaire ouvert par un joueur : le sien et le sol ou un coffre. Callbacks de la vue. |
| `items/inventory/client/` | `Inventory` | Vue `inventory` de `vc_ui`, raccourcis, marche inventaire ouvert. |
| `items/ground/server/` | `Ground` | Dépôts au sol, en mémoire. |
| `items/usage/server/` | `Items` | Objets liés à une action, utilisation. |
| `items/storage/server/` | `Storage` | Coffres : type d'action `storage.open`. |

## Catalogue {#catalogue}

`data/items.lua` déclare `ViceCountry.Data.ItemCategories` (6 catégories : argent, nourriture, soins, outils, clés et badges, documents) et `ViceCountry.Data.Items` (16 objets). Un objet a un `id` (`^[a-z0-9_]+$`, 48 caractères au plus), un `label`, une `category` et un `weight` en kilogrammes. Le catalogue refuse de charger un id en double, une catégorie inconnue ou un poids négatif. Chaque objet a son image dans `vc_ui/public/assets/items/<id>.png` ; sans image, la case affiche l'icône de sa catégorie.

| Fonction | Description |
| --- | --- |
| `Items.Get(id)` | La définition, ou `nil`. |
| `Items.Exists(id)` | |
| `Items.Label(id)` | Le libellé, ou l'id s'il est inconnu. |
| `Items.Weight(id)` | Le poids, ou `0.0`. |
| `Items.List()` | Tous les objets, triés par catégorie puis libellé. |
| `Items.Categories()` | Les catégories dans l'ordre du fichier. |
| `Items.CategoryLabel(id)` | |

## Inventaires (serveur) {#inventaire}

Un inventaire est identifié par une clé texte, son `owner` : `character:<id>` pour un personnage, `storage:<actionId>` pour un coffre, `storage:<actionId>:<characterId>` pour un coffre au contenu propre à chaque personnage, `drop:<n>` pour un dépôt au sol. Chaque objet occupe une **case** : un même objet peut remplir plusieurs cases, jusqu'à `maxStack` (10 000) par pile.

Un inventaire chargé a des limites : `slots` (nombre de cases) et `weight` (poids total). Celui d'un personnage prend `Config.Inventory.character` (30 cases, 30 kg) ; celui d'un coffre, les réglages de son action ; un dépôt au sol, `Config.Inventory.ground`.

La table `vc_inventories` (`owner`, `items`, `updated_at`) enregistre les cases : `[{ "slot": 2, "name": "water", "count": 3 }]`. L'ancien format, `{ "water": 3 }`, est converti au chargement : chaque objet prend une case dans l'ordre du catalogue. Les dépôts au sol ne sont jamais enregistrés.

### Accès {#inventory-acces}

| Fonction | Description |
| --- | --- |
| `Inventory.CharacterKey(characterId)` | `'character:' .. id`. |
| `Inventory.Of(player)` | La clé de l'inventaire du personnage joué. |
| `Inventory.Load(owner, limits)` | Charge depuis la base si besoin (sauf `limits.transient`), applique `limits.slots` et `limits.weight`, note l'heure d'usage. |
| `Inventory.Unload(owner)` | Retire l'inventaire de la mémoire, sans l'enregistrer. |
| `Inventory.At(owner, slot)` | `objet, quantité` de la case, ou `nil`. |
| `Inventory.Count(owner, item)` | Quantité, toutes cases confondues ; `0` si absent ou non chargé. |
| `Inventory.Has(owner, item, count?)` | Au moins `count` (1 par défaut). |
| `Inventory.IsEmpty(owner)` | Aucune case occupée. |
| `Inventory.Explain(reason)` | Traduit une raison d'échec en phrase pour le joueur. |

### Mutations {#inventory-mutations}

Toutes renvoient `true`, ou `false, reason`.

| Fonction | Effet | Raisons possibles |
| --- | --- | --- |
| `Inventory.CanAdd(owner, item, count)` | Vérifie la place et le poids. | `inventory_unavailable`, `unknown_item`, `invalid_count`, `inventory_full`, `too_heavy` |
| `Inventory.Add(owner, item, count)` | Complète les piles du même objet, puis prend les cases libres. | Celles de `CanAdd`. |
| `Inventory.Remove(owner, item, count)` | Puise dans les dernières cases qui contiennent l'objet. | `inventory_unavailable`, `invalid_count`, `not_enough` |
| `Inventory.Consume(owner, slot, item, count)` | Consomme d'abord la case utilisée, puis les autres piles. | — |
| `Inventory.MoveSlot(from, slot, to, slot, count)` | Case vide : l'objet s'y pose ; même objet : les piles s'additionnent ; autre objet : les deux cases s'échangent. | `inventory_unavailable`, `invalid_slot`, `invalid_count`, `not_enough`, `stack_full`, `too_heavy` |
| `Inventory.Transfer(from, slot, to, count)` | Envoie une case vers un autre inventaire, rangée automatiquement. Renvoie `true, item, quantité`. | `not_enough`, `invalid_count`, celles de `CanAdd` |

`count` doit être un entier entre 1 et `Config.Inventory.maxStack`. Le poids n'est vérifié qu'entre deux inventaires : un déplacement dans le même inventaire ne le change pas. `Explain` traduit aussi `invalid_slot` (« Case invalide. »), `inventory_full` (« Plus de place. »), `too_heavy` (« Trop lourd. »), `stack_full` (« Quantité maximale atteinte. »), `not_enough` (« Quantité insuffisante. »).

```lua
local Inventory <const> = ViceCountry.Inventory

local ok <const>, reason <const> = Inventory.Add(Inventory.Of(player), 'water', 2)
if not ok then player:Notify(Inventory.Explain(reason), 'error') end
```

### Objets reçus {#objets-recus}

Chaque `Add`, `Remove`, `Consume` et `Transfer` sur l'inventaire d'un personnage connecté envoie `vc:inventory:notify` à son joueur, avec l'objet et la quantité signée. Le client l'affiche en bas de l'écran (`inventory:notify` de `vc_ui`) : une case avec `+2` ou `-1`, l'image et le nom, pendant cinq secondes. Les objets reçus du blueprint, du staff, d'un autre joueur ou consommés s'affichent ainsi ; ranger ou prendre dans un coffre (`MoveSlot`) ne s'affiche pas.

### Vues et observation {#inventory-vues}

| Fonction | Description |
| --- | --- |
| `Inventory.Snapshot(owner)` | `{ slots, maxWeight, items = { { slot, name, label, category, weight, count } … } }`, trié par case, ou `nil`. |
| `Inventory.OnChanged(fn)` | `fn(owner)` à chaque modification. `InventorySession` s'en sert pour renvoyer l'état aux joueurs qui regardent cet inventaire. |
| `Inventory.Watch(owner, src)`, `Inventory.Unwatch(owner, src)`, `Inventory.IsWatched(owner)` | Joueurs qui regardent un inventaire. Un inventaire regardé n'est jamais déchargé. |
| `Inventory.Flush(owner)` | Sauvegarde immédiate si l'inventaire a changé. |

### Sauvegarde et déchargement {#inventory-sauvegarde}

Un changement marque l'inventaire comme modifié (sauf un dépôt au sol). La tâche `inventory:save` écrit au plus `savesPerTick` inventaires toutes les `saveIntervalMs`, puis s'arrête quand il n'y a plus rien à écrire. À la déconnexion, l'inventaire du personnage est écrit tout de suite ; à l'arrêt de la ressource, tous les inventaires modifiés le sont. Un inventaire ni regardé ni modifié depuis `idleUnloadMs` est retiré de la mémoire.

## L'inventaire ouvert {#session}

`InventorySession` tient, pour chaque joueur, ce qu'il a ouvert : son inventaire (`mine`) et un second (`other`), le sol ou un coffre.

| Fonction | Description |
| --- | --- |
| `InventorySession.Open(player, cible?)` | Ouvre la vue d'un joueur sur un coffre (`cible = { owner, label, point }`) ou, sans cible, sur le sol à ses pieds. Renvoie la vue `{ categories, mine, other }`. |
| `InventorySession.Close(src)` | Ferme la session et cesse de regarder le second inventaire. |
| `InventorySession.IsOpen(src)` | |

| Callback | Arguments | Limite | Effet |
| --- | --- | --- | --- |
| `vc:inventory:open` | — | 2/s | Ouvre sur le sol. |
| `vc:inventory:move` | `from`, `to` (`{ inventory = 'mine' \| 'other', slot }`), `count` | 10/s | `Inventory.MoveSlot` entre les deux inventaires de la session. En cas de refus, l'état exact est renvoyé. |
| `vc:inventory:use` | `slot` | 3/s | `Items.UseSlot`. |
| `vc:inventory:give` | `slot`, `count` | 3/s | `Inventory.Transfer` vers le joueur le plus proche, à `giveDistance` (3 m) au plus ; les deux joueurs sont notifiés. |
| `vc:inventory:close` | — | 4/s | Ferme la session. |

Le client ne choisit jamais un identifiant d'inventaire : il désigne une case de `mine` ou de `other`. Après chaque action, acceptée ou refusée, le serveur envoie `vc:inventory:update` avec l'état exact du ou des inventaires touchés. Si le joueur s'est éloigné du sol ou du point du coffre, la session est fermée (`vc:inventory:close`) : « Tu es trop loin. ».

### Verrou pendant l'utilisation {#verrou}

Pendant qu'un objet est utilisé (son action et son éventuelle barre de progression), `Items.IsBusy(player)` est vrai : le serveur refuse d'ouvrir l'inventaire, de déplacer, de donner ou d'utiliser un autre objet avec « Termine d'abord ce que tu fais. ». Côté client, une barre de progression ferme l'inventaire et empêche de le rouvrir.

Tant que le personnage n'est pas enregistré (créateur non validé), l'inventaire est refusé : « Termine d'abord la création de ton personnage. ».

## Le sol {#sol}

Poser un objet au sol le dépose dans le dépôt le plus proche, à `ground.radius` (2 m) au plus, ou en crée un à tes pieds. Les joueurs qui ouvrent leur inventaire près d'un dépôt le voient en bas du panneau.

| Fonction | Description |
| --- | --- |
| `Ground.Near(x, y, z)` | Le dépôt le plus proche dans le rayon, ou `nil`. |
| `Ground.At(x, y, z)` | Le dépôt le plus proche, ou un nouveau. |
| `Ground.Reaches(dépôt, x, y, z)` | À portée : rayon + `tolerance`. |

- Les dépôts vivent en mémoire (15 cases, 500 kg) : tous sont perdus au redémarrage.
- La tâche `ground:cleanup` retire toutes les 30 s les dépôts vides créés depuis plus de `emptyMs` (une minute) et que personne ne regarde.
- Un sol vide suit le joueur : s'il marche inventaire ouvert, la session passe au dépôt de sa nouvelle position au lieu de se fermer.

## Inventaire (client) {#inventaire-client}

`Tab` ou `/inventaire` ouvre la vue `inventory` de `vc_ui`, ancrée à gauche : tes cases en haut, et en bas le coffre ouvert ou, à défaut, le sol. Tab ou Échap la referme, sans ouvrir le menu pause. Le détail de la page (glisser-déposer, clic droit, filtres à la souris) est dans [Interface NUI](/framework/ui/#inventaire).

| Règle | Détail |
| --- | --- |
| Marche | Inventaire ouvert, le joueur peut marcher sans courir (`Game.Controls.WalkOnly`), sauf quand le sol en bas contient des objets : il reste alors sur place. |
| Distance | Sur un coffre, ou au sol sans marche, la vue se ferme à plus de `leaveDistance` (6 m) du point d'ouverture. |
| Raccourcis | `1` à `5` (`/raccourci1` à `/raccourci5`) utilisent la case du même numéro, inventaire fermé ; dans la vue, les mêmes touches aussi. |
| Roue des armes | Coupée en permanence tant que `weaponWheel` vaut `false`. |
| Objets reçus | Chaque `vc:inventory:notify` devient une case `inventory:notify` en bas de l'écran. |

| Fonction | Description |
| --- | --- |
| `Inventory.Open()` | Ouvre la vue sur le sol si le joueur est dans le monde, ou la ferme si elle est ouverte. |

`config/inventory.lua` :

```lua
ViceCountry.Config.Inventory = {
    character = { slots = 30, weight = 30.0 },
    ground = { slots = 15, weight = 500.0, radius = 2.0, tolerance = 1.0, emptyMs = 60000 },
    maxStack = 10000,
    hotkeys = 5,
    giveDistance = 3.0,
    leaveDistance = 6.0,
    saveIntervalMs = 5000,
    savesPerTick = 25,
    idleUnloadMs = 600000,
    openKey = 'TAB',
    weaponWheel = false
}
```

## Objets utilisables {#usage}

Le staff relie un objet du catalogue à une action blueprint (Staff › Blueprint › Objets utilisables). Utiliser l'objet exécute l'action, puis consomme la quantité réglée. La table `vc_item_actions` (`item`, `action_id`, `consume`) garde les liaisons, chargées au démarrage.

| Fonction | Description |
| --- | --- |
| `Items.Bindings()` | `{ [item] = { action, consume } }`. |
| `Items.Bind(item, actionId, consume)` | Crée ou remplace la liaison ; `actionId = nil` la supprime. `false, 'unknown_item'` si l'objet n'existe pas. |
| `Items.UseSlot(player, slot) -> boolean, message?` | Lit l'objet de la case, exécute `Blueprint.Run` avec `{ item, origin = 'item' }` sous le verrou, puis consomme `consume` exemplaires en commençant par cette case. |
| `Items.IsBusy(player)` | Un objet est en cours d'utilisation. |

| Callback | Arguments | Permission | Limite |
| --- | --- | --- | --- |
| `vc:items:bindings` | — | `items.bind` | — |
| `vc:items:bind` | `item`, `actionId?`, `consume` (0 à 1000) | `items.bind` | 4/s |

Un objet sans liaison répond « Cet objet ne s'utilise pas. ». L'échec de l'action est renvoyé tel quel (`Blueprint.Explain`), et rien n'est consommé : une barre de progression annulée garde l'objet.

## Coffres {#coffres}

Un coffre est une action blueprint de type **Ouvrir un coffre** (`storage.open`), déclenchée par un point ou par un objet lié. Son inventaire est créé à la première ouverture et s'affiche dans la vue inventaire, en bas du panneau, sous le nom de l'action.

| Réglage | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `slots` | entier 1–200 | 20 | Nombre de cases. |
| `weight` | nombre 1–5000 | 50 | Poids maximum en kg. |
| `owner` | propriétaire | tout le monde | Personnage, job et grade minimum, ou tout le monde. |
| `key` | objet, facultatif | — | Objet à posséder. |
| `personal` | oui/non | non | Un contenu par personnage. |

Règle d'accès : si le propriétaire est « tout le monde », la clé est requise dès qu'elle est définie. Sinon, la clé **ou** la propriété suffit (`Blueprint.OwnerMatches`). Le refus affiche « Il te faut : *clé*. » ou « Ce coffre ne t'appartient pas. ».

À l'ouverture, le serveur charge l'inventaire du coffre avec ses limites, ouvre la session du joueur sur ce coffre (en fermant la précédente) et envoie `vc:inventory:open` avec la vue. S'éloigner du point ferme le coffre. Deux joueurs peuvent ouvrir le même coffre : chacun reçoit l'état après les déplacements de l'autre.
