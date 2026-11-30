# Spawn

Le spawn est décidé par le serveur et exécuté par le client. Le serveur choisit le point et le modèle, interroge le client par callback, vérifie la réponse et met à jour le personnage. Aucun `spawnmanager` n'est utilisé.

## Déroulé {#deroule}

1. Le client signale qu'il est prêt (`vc:player:ready`). Si `Config.Spawn.auto` est vrai et que le joueur n'est pas déjà en jeu, le serveur lance `Spawn.Player(src, Spawn.PointFor(player))`.
2. Le serveur normalise le point, résout le modèle du personnage et appelle le callback client `vc:spawn:run`.
3. Le client attend son ped, applique le modèle, se rend invincible, se téléporte, efface son niveau de recherche et renvoie sa position.
4. Le serveur valide la réponse, note `inWorld`, la position et le modèle appliqué, puis appelle les hooks `OnSpawned`.

Sans point d'apparition connu, le joueur reste où le jeu le place. Aucun fondu d'écran n'est fait : aucune native `DO_SCREEN_FADE` n'est identifiée dans GTA 6 (voir [Couche GTA 6](/framework/game/)).

## Côté serveur {#serveur}

### `Spawn.Player` {#spawn-player}

```lua
local Spawn <const> = ViceCountry.Spawn

Spawn.Player(src, point?, modèle?) -> ok, résultat | raison
```

| Argument | Rôle |
| --- | --- |
| `point` | `{ x, y, z?, heading? }`. Sans `z`, le client sonde le sol. Absent : pas de téléportation. |
| `modèle` | Clé de template (`'lucia'`, `'jason'`), nom de modèle ou clé 64 bits. Absent : le modèle du personnage. |

Le résultat est `{ x, y, z, heading, teleported, modelApplied }`. Si le jeu n'a pas appliqué la téléportation ou le modèle, le spawn réussit quand même et un avertissement est journalisé. Le modèle n'est enregistré sur le personnage que s'il a été appliqué.

| Raison | Cause |
| --- | --- |
| `player_not_loaded` | Le joueur n'est pas chargé. |
| `spawn_in_progress` | Un spawn de ce joueur est déjà en cours, côté serveur ou côté client. |
| `invalid_point`, `invalid_coordinates`, `invalid_heading` | Point refusé par `Spawn.Normalize`. |
| `invalid_model` | Modèle refusé par `Spawn.ResolveModel`. |
| `invalid_result` | La réponse du client ne respecte pas le schéma attendu. |
| Raison du client | Voir [Côté client](#client). |

### Autres fonctions {#serveur-fonctions}

| Fonction | Rôle |
| --- | --- |
| `Spawn.Normalize(point)` | `nil` pour `nil` ; sinon le point en flottants avec `heading` ramené entre 0 et 360, ou `nil, raison`. |
| `Spawn.ResolveModel(modèle)` | Un entier est renvoyé tel quel ; une clé de template donne son modèle ; un nom est mis en minuscules et doit faire 64 caractères au plus en `[%w_]`. |
| `Spawn.SetSpawnPoints(points)` | Points d'apparition des nouveaux personnages. Le [blueprint](/framework/blueprint/) l'alimente avec les points reliés à une action de type `spawn.point`. |
| `Spawn.PointFor(player)` | Dernière position du personnage si `useLastPosition` ; sinon un point d'apparition au hasard ; sinon `Config.Spawn.default`. |
| `Spawn.OnSpawned(fn)` | `fn(player, résultat)` après chaque spawn réussi. |
| `Spawn.Teleport(src, point)` | Callback `vc:spawn:teleport` ; renvoie `ok, résultat | raison`. |
| `Spawn.SetModel(src, modèle)` | Callback `vc:spawn:model` ; enregistre le modèle sur le personnage en cas de succès. Utilisé par Staff › Personnage et par l'action blueprint `character.model`. |

## Côté client {#client}

### `Spawn.Run` {#spawn-run}

```lua
Spawn.Run(point?, modèle?) -> ok, instantané | raison
```

| Étape | Condition | Détail |
| --- | --- | --- |
| Ped présent | — | Attente jusqu'à `timeouts.total`. |
| Modèle | `Game.Can('playerModel')` | `Game.Player.SetModel` avec `timeouts.model`, puis attente du nouveau ped. Un échec est journalisé sans arrêter le spawn. |
| Protection | `Game.Can('invincible')` | Invincible pendant le déplacement, toujours levé à la fin. |
| Sol | `z` absent | `Game.World.GroundZ(x, y, timeouts.ground)`. |
| Téléportation | `Game.Can('teleport')` | `SET_ENTITY_COORDS`, puis attente jusqu'à `timeouts.teleport` que le ped soit à moins de `teleportTolerance` mètres. |
| Cap | `Game.Can('heading')` | `SET_ENTITY_HEADING`, en radians dans le jeu, en degrés dans le framework. |
| Recherche | `Game.Can('wanted')` | Niveau de recherche effacé. |

L'instantané renvoyé est `{ x, y, z, heading, teleported, modelApplied }`. En cas de succès, le client pose le state bag `vc:inWorld` et ferme l'écran de chargement NUI si le runtime le propose.

| Raison | Cause |
| --- | --- |
| `spawn_in_progress` | Un spawn ou une téléportation est déjà en cours. |
| `invalid_point`, `invalid_model` | Types inattendus. |
| `player_not_ready` | Pas de ped après `timeouts.total`. |
| `unsupported_teleport` | `Game.Supports.teleport` n'est ni `confirmed` ni `lead`. |
| `ground_not_found` | Pas de sol trouvé sous le point. |
| `coords_unavailable` | Position illisible après le déplacement. |
| `unsupported_player_model`, `unknown_model`, `model_timeout`, `invalid_model` | Modèle non supporté, inconnu du jeu, non chargé à temps, ou clé invalide. Journalisés, sans faire échouer le spawn. |

### `Spawn.Teleport` {#spawn-teleport}

```lua
Spawn.Teleport(point) -> ok, instantané | raison
```

Téléportation seule, avec le sondage du sol et la vérification d'arrivée. `point.x` et `point.y` sont obligatoires.

### Callbacks {#callbacks}

| Callback | Réponse |
| --- | --- |
| `vc:spawn:run` | `Spawn.Run(point, modèle)`. |
| `vc:spawn:teleport` | `Spawn.Teleport(point)`. |
| `vc:spawn:model` | Applique un modèle sans déplacer le joueur. |

## Configuration {#configuration}

`config/spawn.lua` :

```lua
ViceCountry.Config.Spawn = {
    auto = true,
    useLastPosition = true,
    default = nil,
    timeouts = {
        model = 8000,
        teleport = 3000,
        ground = 4000,
        total = 15000
    },
    teleportTolerance = 3.0
}
```

| Option | Rôle |
| --- | --- |
| `auto` | Spawn dès que le client est prêt. `false` si une sélection de personnage doit le déclencher. |
| `useLastPosition` | Réapparaître à la dernière position sauvegardée. |
| `default` | `{ x, y, z?, heading? }` quand ni position ni point d'apparition n'existe. Aucune coordonnée de Vice City n'est connue : à remplir en jeu. |
| `timeouts` | En millisecondes : chargement du modèle, arrivée après téléportation, sondage du sol, attente du ped et durée totale. |
| `teleportTolerance` | Distance en mètres sous laquelle la téléportation est considérée faite. |

## Commandes de debug {#debug}

Avec `setr vc_debug true` :

| Commande | Effet |
| --- | --- |
| `/vc_coords` | Position et cap du ped dans la console. |
| `/vc_tp x y [z] [cap]` | Téléportation locale, sol sondé si `z` est absent. |

Le menu Staff propose aussi « Se téléporter » et « Ma position », qui passent par le serveur avec la permission `staff.teleport` (voir [Administration](/framework/admin)).
