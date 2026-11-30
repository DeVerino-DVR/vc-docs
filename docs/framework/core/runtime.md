# Démarrage et modules

`vc_core` est un monolithe : toutes les fonctionnalités vivent sous la seule globale `ViceCountry`. Chaque fichier capture en tête les services dont il a besoin, puis déclare son module. Il n'y a aucun export : une autre ressource ne peut rien appeler, et c'est voulu.

```lua
local Log <const> = ViceCountry.Log
local Database <const> = ViceCountry.Database
local Garage <const>, module <const> = ViceCountry.Module('Garage', { 'Database', 'Player' })

function Garage.Count()
    return 0
end

module:OnStart(function()
    Log.Info('Garage', 'prêt')
end)
```

Le runtime GTA 6 PC n'existe pas encore : le framework suppose un runtime de type Cfx (threads, événements, state bags, NUI) et du Lua 5.4 standard, sans extension CfxLua. En attendant, il tourne aussi sur FiveM avec GTA 5 (voir [`Target`](#target)).

## `ViceCountry` {#vicecountry}

| Champ | Contenu |
| --- | --- |
| `ViceCountry.Resource` | Nom de la ressource, lu au chargement. |
| `ViceCountry.IsServer` | `true` côté serveur. |
| `ViceCountry.Config` | Une table par domaine, remplie par `config/*.lua` : `Core`, `Net`, `Permissions`, `Player`, `Character`, `Spawn`, `World`, `Inventory`, `Blueprint`, `Emotes`, `Progress`. |
| `ViceCountry.Data` | Catalogues de `data/*.lua` : `Items`, `ItemCategories`, `Jobs`, `Weather`, `Areas`, `Gta5` (météos, peds et animations de GTA 5), et côté client `Peds`, `Vehicles`, `Weapons`, `Controls`. |
| `ViceCountry.Target` | Le jeu choisi, voir [`Target`](#target). |

Les fichiers de `config/` et de `data/` sont de simples tables, sans logique.

## `Target` {#target}

`core/lib/shared/target.lua` lit `Config.Core.game` dès le chargement et refuse toute valeur autre que `gta5` ou `gta6`. La valeur vient de la convar `vc_game`, `gta5` par défaut.

```lua
local Target <const> = ViceCountry.Target

if Target.Is('gta5') then end
local model <const> = Target.Pick({ gta5 = 'mp_f_freemode_01', gta6 = 'player_story000_00' })
local weathers <const> = Target.Data('Weather')
```

| Membre | Rôle |
| --- | --- |
| `Target.game` | `'gta5'` ou `'gta6'`. |
| `Target.Is(nom)` | Le jeu choisi est `nom`. |
| `Target.Pick(valeur)` | Une table `{ gta5 = …, gta6 = … }` donne la valeur du jeu choisi ; toute autre valeur est renvoyée telle quelle. Les modèles des personnages et le point d'apparition par défaut s'écrivent ainsi. |
| `Target.Data(nom)` | Sur GTA 5, `ViceCountry.Data.Gta5[nom]` s'il existe ; sinon `ViceCountry.Data[nom]`. |

## Modules {#modules}

### `ViceCountry.Module` {#vicecountry-module}

```lua
ViceCountry.Module(nom, dépendances?) -> api, lifecycle
```

- `nom` est en PascalCase et commence par une majuscule. La table `ViceCountry.<Nom>` est créée si elle n'existe pas, puis renvoyée : c'est l'API publique du module.
- `dépendances` est une liste de noms de modules. Plusieurs fichiers peuvent déclarer le même module : leurs dépendances se cumulent (`Blueprint` est déclaré par cinq fichiers, partagés, serveur et client).
- `lifecycle:OnStart(fn)` et `lifecycle:OnStop(fn)` enregistrent des étapes de démarrage et d'arrêt. Un module peut en avoir plusieurs.

### Ordre de démarrage

`core/runtime/shared/start.lua`, dernier fichier de chaque liste du manifeste, trie les modules par dépendances puis lance leurs `OnStart` dans un seul thread.

| Situation | Effet |
| --- | --- |
| Cycle (`A -> B -> A`) | Les modules du cycle ne démarrent pas ; l'erreur nomme la chaîne. |
| Dépendance absente du côté courant | Le module ne démarre pas ; l'erreur nomme le module manquant. |
| Un `OnStart` lève une erreur | Le module est `failed`, ceux qui en dépendent sont `skipped`. |
| Tout démarre | `N module(s) démarré(s) côté serveur en N ms`, puis l'état devient prêt. |

À l'arrêt de la ressource, les `OnStop` s'exécutent dans l'ordre inverse du démarrage.

### `ViceCountry.IsReady` et `ViceCountry.OnReady` {#vicecountry-onready}

```lua
ViceCountry.IsReady() -> boolean
ViceCountry.OnReady(function(succeeded) end)
```

`OnReady` appelle la fonction dans un nouveau thread une fois le démarrage terminé, ou immédiatement s'il l'est déjà. `succeeded` vaut `false` si un module a échoué. Côté serveur, les événements réseau reçus avant l'état prêt sont ignorés, et les joueurs qui se connectent patientent (voir [Réseau et callbacks](/framework/core/reseau)).

### Ordre du manifeste

`fxmanifest.lua` liste les fichiers dans l'ordre ; seuls `config/*.lua` et `core/database/server/repositories/*.lua` passent par un motif. Un fichier peut utiliser au chargement tout ce qui est listé avant lui : les `shared_scripts` (runtime, config, données, log, bibliothèques dont `target.lua`, scheduler, permissions, catalogue, champs blueprint) précèdent les scripts serveur et client, qui se terminent tous deux par `start.lua`.

## `ViceCountry.Class` {#vicecountry-class}

```lua
local Vehicle <const> = ViceCountry.Class()
function Vehicle:Init(plate) self.plate = plate end
local car <const> = Vehicle('VC 001')
```

Une classe s'appelle directement pour construire une instance ; `Init` reçoit les arguments. `ViceCountry.Class(parent)` hérite de `parent`, accessible par `Classe.Super`. Les joueurs, personnages et la grille sont des classes.

## `Log` {#log}

```lua
Log.Error(tag, message, ...)
Log.Warn(tag, message, ...)
Log.Success(tag, message, ...)
Log.Info(tag, message, ...)
Log.Debug(tag, message, ...)
Log.Throttled(clé, intervalleMs, tag, message, ...) -> boolean
```

Les messages sont formatés avec `string.format` quand des arguments suivent, et préfixés `[vc:sv:Tag]` ou `[vc:cl:Tag]`. `Throttled` n'écrit qu'une fois par intervalle pour une même clé et renvoie `true` quand il a écrit. `Debug` n'écrit que si le debug est actif pour le tag.

| Convar | Effet |
| --- | --- |
| `setr vc_debug true` | Active `Log.Debug` et les commandes `/vc_coords`, `/vc_tp`, `/vc_menu`. |
| `setr vc_debug_tags "Net,Spawn"` | Limite le debug à ces tags. Vide : tous les tags. |

Utiliser `setr`, pas `set` : les convars sont lues des deux côtés, et seule une convar répliquée atteint le client.
## `Utils` {#utils}

| Fonction | Rôle |
| --- | --- |
| `Utils.IsFinite(v)` | Nombre fini (ni NaN, ni infini). |
| `Utils.IsInteger(v)` | Nombre fini sans partie décimale. |
| `Utils.Clamp(v, min, max)` | Borne une valeur. |
| `Utils.Bounded(v, défaut, min, max)` | Convertit en nombre et borne ; renvoie `défaut` si la valeur n'est pas un nombre fini. |
| `Utils.Copy(t)` | Copie profonde, cycles et métatables compris. |
| `Utils.Coords(v)` | `x, y, z` en flottants depuis une table, un `vector3` ou un `vector4` ; `nil` sinon. |
| `Utils.Distance2(ax, ay, az, bx, by, bz)` | Distance au carré, à comparer à `rayon * rayon`. |
| `Utils.Trim(s)` | Sans espaces aux extrémités. |
| `Utils.Length(s)` | Longueur en caractères UTF-8. |
| `Utils.Truncate(s, max)` | Texte nettoyé et coupé à `max` caractères ; `nil` si vide. |
| `Utils.SortedKeys(t)` | Clés triées. |
| `Utils.Count(t)` | Nombre d'entrées d'une table quelconque. |

## `Schema` {#schema}

Les schémas valident tout ce qui vient d'un client : arguments d'événements et de callbacks, réponses des clients au serveur.

```lua
local Schema <const> = ViceCountry.Schema

local POINT <const> = Schema.Object({
    x = Schema.Number({ min = -20000, max = 20000 }),
    y = Schema.Number({ min = -20000, max = 20000 }),
    z = Schema.Optional(Schema.Number()),
    heading = Schema.Optional(Schema.Number())
})

local ok <const>, err <const> = Schema.Check(POINT, value)
```

| Schéma | Options | Refuse |
| --- | --- | --- |
| `Schema.Any()` | — | `nil`. |
| `Schema.String({ min, max, pattern })` | `min` 0, `max` 255 | Autre type, longueur hors bornes, motif non trouvé. |
| `Schema.Number({ min, max })` | — | Nombre non fini ou hors bornes. |
| `Schema.Integer({ min, max })` | — | Comme `Number`, plus les décimales. |
| `Schema.Boolean()` | — | Tout sauf `true` et `false`. |
| `Schema.Enum({ 'a', 'b' })` | — | Toute valeur absente de la liste. |
| `Schema.Vector3({ max })` | `max` 100000 | Coordonnées absentes ou hors bornes. |
| `Schema.Optional(schéma)` | — | Accepte `nil`, sinon délègue. |
| `Schema.Object({ champ = schéma }, { strict })` | `strict` vrai par défaut | Champ inconnu quand strict, champ invalide. |
| `Schema.Array(schéma, { min, max })` | `max` 100 | Liste discontinue ou trop longue. |
| `Schema.Map(cléSchéma, schéma, { max })` | `max` 100 | Clé ou valeur invalide. |

`Schema.Check(schéma, valeur)` renvoie `true` ou `false, message`. Le message est en français et nomme le chemin : `arg1.owner.id: entier attendu`. `Schema.CheckArgs(schémas, nombre, ...)` valide la liste d'arguments d'un événement et refuse les arguments surnuméraires.

## `Scheduler` {#scheduler}

Il n'y a pas de boucle par frame dans les modules : le travail récurrent est une tâche nommée.

```lua
local Scheduler <const> = ViceCountry.Scheduler

Scheduler.Register('garage:cleanup', 60000, function() end)
Scheduler.SetEnabled('garage:cleanup', false)
Scheduler.Unregister('garage:cleanup')
```

| Fonction | Rôle |
| --- | --- |
| `Scheduler.Register(nom, intervalleMs, fn)` | Enregistre ou remplace une tâche. Le premier passage est tiré au hasard dans l'intervalle pour étaler la charge. `0` exécute la tâche à chaque frame. |
| `Scheduler.Unregister(nom)` | Retire la tâche. |
| `Scheduler.SetEnabled(nom, actif)` | Suspend ou reprend ; la reprise attend un intervalle complet. |
| `Scheduler.WaitUntil(timeoutMs, intervalleMs, prédicat)` | Suspend le thread courant jusqu'à ce que le prédicat renvoie une valeur vraie, qui est renvoyée ; `false` après le délai ou si le prédicat lève une erreur. |

Une tâche ne doit jamais attendre : elle s'exécute dans le thread du scheduler, qui respecte un budget par passage (`config/core.lua`).

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `scheduler.serverBudgetMs` | `4` | Temps maximal par tick serveur avant de rendre la main. |
| `scheduler.serverTasksPerTick` | `16` | Tâches maximales par tick serveur. |
| `scheduler.clientBudgetMs` | `1` | Temps maximal par frame client. |
| `scheduler.clientTasksPerFrame` | `8` | Tâches maximales par frame client. |

Une erreur dans une tâche est journalisée (`tâche <nom> : …`) sans arrêter les autres.

## `Hash` {#hash}

| Fonction | Rôle |
| --- | --- |
| `Hash.Joaat(texte)` | Hash Jenkins 32 bits, en minuscules : armes, contrôles `INPUT_*`, météos. |
| `Hash.Model(valeur)` | Clé de modèle du jeu choisi : un entier est renvoyé tel quel, une chaîne numérique est convertie, un nom est haché en minuscules et mis en cache. Sur GTA 6, MurmurHash3 x64, moitié basse (64 bits) ; sur GTA 5, joaat signé, comme `GetHashKey`. |

`Hash.Model('player_story000_00')` vaut `0x6B13B6B43F959856` sur GTA 6, la clé de Lucia. La méthode est vérifiée sur 197 clés de véhicules relevées en jeu (voir [GTA 6](/gta6/)).

## `Grid` {#grid}

Grille spatiale en deux dimensions pour retrouver vite ce qui entoure le joueur. Les points d'interaction du [blueprint](/framework/blueprint/) l'utilisent avec des cellules de 32 m.

```lua
local grid <const> = ViceCountry.Grid(32.0)
grid:Insert(id, x, y, z)
grid:Remove(id)
grid:Clear()
local ids <const> = grid:Query(x, y, rayon, reusable)
```

`Insert` renvoie `true` quand l'élément entre dans une nouvelle cellule. `Query` renvoie les identifiants dont le centre est à moins de `rayon` en 2D, dans la table `reusable` vidée au passage. `grid.count` donne le nombre d'éléments.

## `Payload` {#payload}

| Fonction | Rôle |
| --- | --- |
| `Payload.Estimate(limite, ...)` | Taille approximative en octets, calcul arrêté dès que la limite est dépassée. |
| `Payload.Weigh(...)` | Taille exacte après sérialisation msgpack. |
| `Payload.Encode(...)` | Enveloppe qui conserve les `nil` intermédiaires (64 arguments au plus). |
| `Payload.Decode(blob)` | `true, nombre, ...` ou `false, 'decode_failed'`. |

Ces fonctions servent au [réseau](/framework/core/reseau) pour limiter la taille des événements et découper les gros transferts.
