# Objets, inventaires et coffres

Le domaine `items/` regroupe le catalogue des objets, les inventaires persistants, l'utilisation d'un objet et les coffres. Tout se décide côté serveur ; le client n'affiche que des instantanés.

| Dossier | Module | Rôle |
| --- | --- | --- |
| `items/catalog/shared/` | `Items` | Catalogue validé au chargement. |
| `items/inventory/server/` | `Inventory` | Inventaires en mémoire, sauvegarde différée. |
| `items/inventory/client/` | `Inventory` | Menu de l'inventaire (F2). |
| `items/usage/server/` | `Items` | Objets liés à une action, utilisation et abandon. |
| `items/storage/` | `Storage` | Coffres : type d'action `storage.open` et menu. |

## Catalogue {#catalogue}

`data/items.lua` déclare `ViceCountry.Data.ItemCategories` (6 catégories : argent, nourriture, soins, outils, clés et badges, documents) et `ViceCountry.Data.Items` (16 objets). Un objet a un `id` (`^[a-z0-9_]+$`, 48 caractères au plus), un `label`, une `category` et un `weight` en kilogrammes. Le catalogue refuse de charger un id en double, une catégorie inconnue ou un poids négatif.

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

Un inventaire est identifié par une clé texte, son `owner` : `character:<id>` pour un personnage, `storage:<actionId>` pour un coffre, `storage:<actionId>:<characterId>` pour un coffre au contenu propre à chaque personnage. La table `vc_inventories` (`owner`, `items` en JSON, `updated_at`) stocke `{ [item] = quantité }`.

Un inventaire chargé a des limites : `slots` (nombre d'objets différents) et `weight` (poids total). Celui d'un personnage prend `Config.Inventory.character` ; celui d'un coffre, les réglages de son action.

### Accès {#inventory-acces}

| Fonction | Description |
| --- | --- |
| `Inventory.CharacterKey(characterId)` | `'character:' .. id`. |
| `Inventory.Of(player)` | La clé de l'inventaire du personnage joué. |
| `Inventory.Load(owner, limits) -> inventory` | Charge depuis la base si besoin, applique `limits.slots` et `limits.weight`, note l'heure d'usage. |
| `Inventory.Count(owner, item)` | Quantité, `0` si absent ou non chargé. |
| `Inventory.Has(owner, item, count?)` | Au moins `count` (1 par défaut). |
| `Inventory.Explain(reason)` | Traduit une raison d'échec en phrase pour le joueur. |

### Mutations {#inventory-mutations}

Toutes renvoient `true`, ou `false, reason`.

| Fonction | Raisons possibles |
| --- | --- |
| `Inventory.CanAdd(owner, item, count)` | `inventory_unavailable`, `unknown_item`, `invalid_count`, `inventory_full`, `stack_full`, `too_heavy` |
| `Inventory.Add(owner, item, count)` | Celles de `CanAdd`. |
| `Inventory.Remove(owner, item, count)` | `inventory_unavailable`, `invalid_count`, `not_enough` |
| `Inventory.Move(from, to, item, count)` | `same_inventory`, `not_enough`, celles de `CanAdd`. |

`count` doit être un entier entre 1 et `Config.Inventory.maxStack`. `Explain` connaît aussi `inventory_unavailable` (« Inventaire indisponible. »), `too_heavy` (« Trop lourd. »), `not_enough` (« Quantité insuffisante. »).

```lua
local Inventory <const> = ViceCountry.Inventory

local ok <const>, reason <const> = Inventory.Add(Inventory.Of(player), 'water', 2)
if not ok then player:Notify(Inventory.Explain(reason), 'error') end
```

### Vues et observation {#inventory-vues}

| Fonction | Description |
| --- | --- |
| `Inventory.Snapshot(owner)` | `{ items = { { id, label, category, count, weight } … }, weight, maxWeight, slots, maxSlots }`, trié par libellé, ou `nil`. |
| `Inventory.Watch(owner, src)` | Le joueur `src` reçoit `vc:inventory:changed` à chaque changement de cet inventaire. Plusieurs joueurs peuvent observer le même. |
| `Inventory.Unwatch(owner, src)` | |
| `Inventory.Flush(owner)` | Sauvegarde immédiate si l'inventaire a changé. |

Le personnage observe son propre inventaire de sa connexion à sa déconnexion. Un coffre est observé par chaque joueur qui l'a ouvert.

### Sauvegarde et déchargement {#inventory-sauvegarde}

Un changement marque l'inventaire comme modifié. La tâche `inventory:save` écrit au plus `savesPerTick` inventaires toutes les `saveIntervalMs`, puis s'arrête quand il n'y a plus rien à écrire. À la déconnexion, l'inventaire du personnage est écrit tout de suite ; à l'arrêt de la ressource, tous les inventaires modifiés le sont. Un inventaire ni observé ni modifié depuis `idleUnloadMs` est retiré de la mémoire.

```lua
ViceCountry.Config.Inventory = {
    character = { slots = 30, weight = 30.0 },
    maxStack = 10000,
    saveIntervalMs = 5000,
    savesPerTick = 25,
    idleUnloadMs = 600000,
    openKey = 'F2'
}
```

Callback `vc:inventory:mine` (4 par seconde) : renvoie l'instantané de l'inventaire du joueur.

## Inventaire (client) {#inventaire-client}

`F2` ou `/inventaire` ouvre le menu : poids, emplacements, puis un objet par ligne avec sa quantité. Choisir un objet ouvre sa page : **Utiliser**, un curseur de quantité (`Menu.Quantity`, remplacé par une valeur fixe quand il n'y a qu'un exemplaire) et **Jeter**. Le menu se rafraîchit seul à chaque `vc:inventory:changed`.

| Fonction | Description |
| --- | --- |
| `Inventory.Open()` | Ouvre le menu si le joueur est dans le monde. |
| `Inventory.OnChanged(fn)` | `fn(owner)` à chaque `vc:inventory:changed` reçu, quel que soit l'inventaire. |

## Objets liés à une action {#usage}

Le staff relie un objet du catalogue à une action blueprint (Staff › Blueprint › Objets liés). Utiliser l'objet exécute l'action, puis consomme la quantité réglée. La table `vc_item_actions` (`item`, `action_id`, `consume`) persiste les liaisons, chargées au démarrage.

| Fonction | Description |
| --- | --- |
| `Items.Bindings()` | `{ [item] = { action, consume } }`. |
| `Items.Bind(item, actionId, consume)` | Crée ou remplace la liaison ; `actionId = nil` la supprime. `false, 'unknown_item'` si l'objet n'existe pas. |
| `Items.Use(player, item) -> boolean, message?` | Vérifie la possession, exécute `Blueprint.Run` avec `{ item, origin = 'item' }`, puis retire `consume` exemplaires au plus. |

| Callback | Arguments | Permission | Limite |
| --- | --- | --- | --- |
| `vc:items:use` | `item` | — | 3/s |
| `vc:items:drop` | `item`, `count` (1 à `maxStack`) | — | 3/s |
| `vc:items:bindings` | — | `items.bind` | — |
| `vc:items:bind` | `item`, `actionId?`, `consume` (0 à 1000) | `items.bind` | 4/s |

Un objet sans liaison répond « Cet objet ne s'utilise pas. ». L'échec de l'action est renvoyé tel quel (`Blueprint.Explain`), et rien n'est consommé.

## Coffres {#coffres}

Un coffre est une action blueprint de type **Ouvrir un coffre** (`storage.open`), déclenchée par un point ou par un objet lié. Son inventaire est créé à la première ouverture.

| Réglage | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `slots` | entier 1–200 | 20 | Objets différents. |
| `weight` | nombre 1–5000 | 50 | Poids maximum en kg. |
| `owner` | propriétaire | tout le monde | Personnage, job et grade minimum, ou tout le monde. |
| `key` | objet, facultatif | — | Objet à posséder. |
| `personal` | oui/non | non | Un contenu par personnage. |

Règle d'accès : si le propriétaire est « tout le monde », la clé est requise dès qu'elle est définie. Sinon, la clé **ou** la propriété suffit (`Blueprint.OwnerMatches`). Le refus affiche « Il te faut : *clé*. » ou « Ce coffre ne t'appartient pas. ».

### Serveur {#storage-serveur}

À l'ouverture, le serveur charge l'inventaire du coffre avec ses limites, ferme la session précédente du joueur, observe le coffre pour lui, mémorise la session (`owner`, `point`, `title` = nom de l'action) et envoie `vc:storage:open` avec la vue.

| Fonction | Description |
| --- | --- |
| `Storage.View(src)` | `{ title, mine, storage }`, deux instantanés, ou `nil` sans session. |
| `Storage.Close(src)` | Oublie la session et cesse d'observer le coffre. |

| Callback | Arguments | Limite | Effet |
| --- | --- | --- | --- |
| `vc:storage:move` | `'deposit'` ou `'withdraw'`, `item`, `count` | 6/s | `Inventory.Move` entre le personnage et le coffre, puis renvoie la vue. Si la session a un point et que le joueur s'en est éloigné (`Blueprint.IsNear`), la session est fermée : « Tu es trop loin du coffre. ». |
| `vc:storage:view` | — | 6/s | La vue courante. |
| `vc:storage:close` | — | 4/s | Ferme la session. |

La déconnexion ferme la session. Deux joueurs peuvent ouvrir le même coffre : chacun observe l'inventaire et reçoit les changements de l'autre.

### Client {#storage-client}

Le menu a trois pages : résumé (poids du coffre et du personnage), **Déposer** et **Retirer**. Choisir un objet ouvre la page de quantité puis **Confirmer**. Le menu se ferme seul à plus de 6 m du point d'ouverture et envoie `vc:storage:close`. À chaque `vc:inventory:changed` reçu pendant qu'il est ouvert, le client attend 100 ms, demande `vc:storage:view` et redessine la page courante : un dépôt d'un autre joueur apparaît sans rien faire.
