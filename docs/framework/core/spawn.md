# Spawn

Le spawn est décidé par le serveur et exécuté par le client. Le serveur choisit le point et le modèle, enregistre le personnage s'il est nouveau, interroge le client par callback, vérifie la réponse et met à jour le personnage. Aucune autre ressource n'intervient dans le spawn.

## Déroulé {#deroule}

1. Le client signale qu'il est prêt (`vc:player:ready`). Si le joueur est déjà en jeu (redémarrage de `vc_core`) et enregistré, il est seulement marqué `inWorld`.
2. Sinon, si `Config.Spawn.auto` est vrai, chaque fonction déclarée par `Spawn.Defer` peut prendre la main : sur GTA 5, le [créateur de personnage](/framework/personnage) s'ouvre ainsi pour un personnage sans apparence, et c'est sa validation qui lancera le spawn. Sinon le serveur lance `Spawn.Player(src, Spawn.PointFor(player))`.
3. Le serveur normalise le point, résout le modèle du personnage, enregistre le compte et le personnage s'ils sont nouveaux (`player:Persist()`), puis appelle le callback client `vc:spawn:run` avec le point, le modèle et, pour un modèle freemode, l'apparence enregistrée.
4. Le client attend son ped, applique le modèle puis l'apparence, se rend invincible, se téléporte, efface son niveau de recherche et renvoie sa position.
5. Le serveur valide la réponse, note `inWorld`, la position et le modèle appliqué, puis appelle les hooks `OnSpawned`.

Sur GTA 5, le spawn rend aussi la main au joueur (`Game.Player.Release` : réanimation s'il est mort, contrôles, visibilité, collisions) et ferme l'écran de chargement avec un fondu. Sur GTA 6, aucun fondu n'est fait : aucune native `DO_SCREEN_FADE` n'est identifiée (voir [Couche du jeu](/framework/game/)). Sans point d'apparition connu sur GTA 6, le joueur reste où le jeu le place.

## Côté serveur {#serveur}

### `Spawn.Player` {#spawn-player}

```lua
local Spawn <const> = ViceCountry.Spawn

Spawn.Player(src, point?, modèle?) -> ok, résultat | raison
```

| Argument | Rôle |
| --- | --- |
| `point` | `{ x, y, z?, heading? }`. Sans `z`, le client sonde le sol. Absent : pas de téléportation. |
| `modèle` | Clé de template (`'lucia'`, `'jason'`), nom de modèle ou hash. Absent : le modèle du personnage. |

Le résultat est `{ x, y, z, heading, teleported, modelApplied }`. Si le jeu n'a pas appliqué la téléportation ou le modèle, le spawn réussit quand même et un avertissement est journalisé. Le modèle n'est enregistré sur le personnage que s'il a été appliqué.

| Raison | Cause |
| --- | --- |
| `player_not_loaded` | Le joueur n'est pas chargé. |
| `spawn_in_progress` | Un spawn de ce joueur est déjà en cours, côté serveur ou côté client. |
| `invalid_point`, `invalid_coordinates`, `invalid_heading` | Point refusé par `Spawn.Normalize`. |
| `invalid_model` | Modèle refusé par `Spawn.ResolveModel`. |
| Raison de `Persist` | Le compte ou le personnage n'a pas pu être enregistré. |
| `invalid_result` | La réponse du client ne respecte pas le schéma attendu. |
| Raison du client | Voir [Côté client](#client). |

### Autres fonctions {#serveur-fonctions}

| Fonction | Rôle |
| --- | --- |
| `Spawn.Normalize(point)` | `nil` pour `nil` ; sinon le point en flottants avec `heading` ramené entre 0 et 360, ou `nil, raison`. |
| `Spawn.ResolveModel(modèle)` | Un entier est renvoyé tel quel ; une clé de template ou un modèle de template donne le modèle du jeu choisi ; un nom est mis en minuscules et doit faire 64 caractères au plus en `[%w_]`. |
| `Spawn.SetSpawnPoints(points)` | Points d'apparition des nouveaux personnages. Le [blueprint](/framework/blueprint/) l'alimente avec les points reliés à une action de type `spawn.point`. |
| `Spawn.FirstPoint()` | Un point d'apparition au hasard, sinon `Config.Spawn.default` du jeu choisi. |
| `Spawn.PointFor(player)` | Dernière position du personnage si `useLastPosition`, sinon `Spawn.FirstPoint()`. |
| `Spawn.Defer(fn)` | `fn(player)` est appelée avant le spawn automatique ; si elle renvoie `true`, le spawn automatique n'a pas lieu. |
| `Spawn.OnSpawned(fn)` | `fn(player, résultat)` après chaque spawn réussi. |
| `Spawn.Teleport(src, point)` | Callback `vc:spawn:teleport` ; renvoie `ok, résultat | raison`. |
| `Spawn.SetModel(src, modèle)` | Callback `vc:spawn:model` ; enregistre le modèle sur le personnage en cas de succès. Utilisé par Staff › Personnage et par l'action blueprint `character.model`. |

## Côté client {#client}

### `Spawn.Run` {#spawn-run}

```lua
Spawn.Run(point?, modèle?, apparence?) -> ok, instantané | raison
```

| Étape | Condition | Détail |
| --- | --- | --- |
| Ped présent | — | Attente jusqu'à `timeouts.total`. |
| Modèle | `Game.Can('playerModel')` | `Game.Player.SetModel` avec `timeouts.model`, puis attente du nouveau ped. Un échec est journalisé sans arrêter le spawn. |
| Apparence | modèle appliqué, `apparence` fournie et `Game.Can('appearance')` | `Game.Appearance.Apply` : hérédité, traits, calques, vêtements, cheveux, yeux. |
| Protection | `Game.Can('invincible')` | Invincible pendant le déplacement, toujours levé à la fin. |
| Sol | `z` absent | `Game.World.GroundZ(x, y, timeouts.ground)`. |
| Téléportation | `Game.Can('teleport')` | Déplacement, puis attente jusqu'à `timeouts.teleport` que le ped soit à moins de `teleportTolerance` mètres. |
| Cap | `Game.Can('heading')` | En radians dans GTA 6, en degrés dans GTA 5 et dans le framework. |
| Recherche | `Game.Can('wanted')` | Niveau de recherche effacé. |
| Fin | — | State bag `vc:inWorld`, `Game.Player.Release()`, `Game.Screen.Show()` et fermeture de l'écran de chargement NUI. |

L'instantané renvoyé est `{ x, y, z, heading, teleported, modelApplied }`.

| Raison | Cause |
| --- | --- |
| `spawn_in_progress` | Un spawn ou une téléportation est déjà en cours. |
| `invalid_point`, `invalid_model` | Types inattendus. |
| `player_not_ready` | Pas de ped après `timeouts.total`. |
| `unsupported_teleport` | `Game.Supports.teleport` n'est ni `confirmed` ni `lead`. |
| `ground_not_found` | Pas de sol trouvé sous le point. |
| `coords_unavailable` | Position illisible après le déplacement. |
| `unsupported_player_model`, `unknown_model`, `model_timeout`, `model_not_applied` | Modèle non supporté, inconnu du jeu, non chargé à temps ou refusé par le jeu. Journalisés, sans faire échouer le spawn. |

### `Spawn.Teleport` {#spawn-teleport}

```lua
Spawn.Teleport(point) -> ok, instantané | raison
```

Téléportation seule, avec le sondage du sol et la vérification d'arrivée. `point.x` et `point.y` sont obligatoires.

### Callbacks {#callbacks}

| Callback | Réponse |
| --- | --- |
| `vc:spawn:run` | `Spawn.Run(point, modèle, apparence)`. |
| `vc:spawn:teleport` | `Spawn.Teleport(point)`. |
| `vc:spawn:model` | Applique un modèle sans déplacer le joueur. |

## Configuration {#configuration}

`config/spawn.lua` :

```lua
ViceCountry.Config.Spawn = {
    auto = true,
    useLastPosition = true,
    default = { gta5 = { x = -269.4, y = -955.3, z = 31.2, heading = 205.8 } },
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
| `default` | Point par jeu, `{ x, y, z?, heading? }`, quand ni position ni point d'apparition n'existe. Aucune coordonnée de Vice City n'est connue : pas de point par défaut sur GTA 6. |
| `timeouts` | En millisecondes : chargement du modèle, arrivée après téléportation, sondage du sol, attente du ped et durée totale. |
| `teleportTolerance` | Distance en mètres sous laquelle la téléportation est considérée faite. |

## Commandes de debug {#debug}

Avec `setr vc_debug true` :

| Commande | Effet |
| --- | --- |
| `/vc_coords` | Position et cap du ped dans la console. |
| `/vc_tp x y [z] [cap]` | Téléportation locale, sol sondé si `z` est absent. |

Le menu Staff propose aussi « Se téléporter », qui passe par le serveur avec la permission `staff.teleport`, et « Ma position ». Les commandes `/goto` et `/bring` téléportent d'un joueur à l'autre (voir [Administration](/framework/admin)).
