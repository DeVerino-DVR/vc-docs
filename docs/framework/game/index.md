# Couche GTA 6

`vc_core/game/` est le seul dossier du framework qui appelle des natives du jeu. Tout le reste passe par `ViceCountry.Game` et par les fonctions du runtime (événements, state bags, NUI, commandes, key mapping). Le jour où la version PC change une signature ou un hash, seul ce dossier bouge.

| Fichier | Rôle |
| --- | --- |
| `game/natives.lua` | Table `ViceCountry.Natives` : 2053 natives nommées et leur hash, générée. |
| `game/game.lua` | Outils d'appel, état des fonctionnalités, conversions. |
| `game/entity.lua` | `Game.Entity` : position, cap, état d'une entité. |
| `game/player.lua` | `Game.Player` : ped local, modèle, niveau de recherche. |
| `game/streaming.lua` | `Game.Streaming` : chargement et libération des modèles. |
| `game/world.lua` | `Game.World` : horloge, météo, sol. |

Côté client uniquement : le serveur n'appelle aucune native du jeu, hormis `GetPlayerPed` et `GetEntityCoords` du runtime pour lire la position d'un joueur.

## Natives {#natives}

`game/natives.lua` vient de la NativeDB de [ScriptHook VI](https://github.com/modpapi/scripthook-vi) (Xbox 1.0.2.1, dont les hashes sont identiques à la PS5 01.002.001), publiée sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `npm run natives <natives.json>` dans `tools/` la régénère : quand plusieurs hashes portent le même nom, le générateur garde celui dont la confiance est la plus haute (`verified-*`, puis `corroborated`, `inferred-*`, `guide`). La mise à jour 1.0.2.2 du 23 novembre 2026 n'est pas encore cartographiée. L'explorateur de natives de cette documentation suit la recherche sur le build PS5 : voir [Natives du framework](/gta6/natives).

Chaque fichier de `game/` déclare les natives qu'il utilise en tête, par leur nom :

```lua
local PLAYER_PED_ID <const>,
    GET_PLAYER_INDEX <const>,
    SET_PLAYER_MODEL <const> = Game.Natives('PLAYER_PED_ID', 'GET_PLAYER_INDEX', 'SET_PLAYER_MODEL')
```

### `Game.Natives` {#game-natives}

```lua
Game.Natives(...) -> hash, ...
```

Renvoie les hashes dans l'ordre des noms. Un nom absent de la table lève une erreur au chargement, avec la liste des noms manquants : une native renommée ou retirée se voit au démarrage, pas en jeu.

### Appeler une native {#appeler}

| Élément | Valeur |
| --- | --- |
| `Game.Invoke` | `Citizen.InvokeNative`. |
| `Game.Result.Integer`, `.Float`, `.Vector`, `.Raw` | Marqueurs de type de retour (`ResultAsInteger`, `ResultAsFloat`, `ResultAsVector`, `ReturnResultAnyway`). |
| `Game.Pointer.Float`, `.Integer`, `.Vector` | Pointeurs de sortie (`PointerValueFloat`, `PointerValueInt`, `PointerValueVector`). |
| `Game.Vector3(x, y, z)` | `vector3` du runtime, ou une table `{ x, y, z }` s'il n'existe pas. |
| `Game.Build` | `'Xbox 1.0.2.1 / PS5 01.002.001'`. |

```lua
local invoke <const> = Game.Invoke
local asVector <const> = Game.Result.Vector

local coords <const> = invoke(GET_ENTITY_COORDS, entity, false, asVector)
```

`Game.Truthy(value)` lit un booléen renvoyé en entier (`true` ou nombre non nul). `Game.ToRadians` et `Game.ToDegrees` convertissent les caps. `Game.IsReady()` indique que le ped du joueur local existe.

## État des fonctionnalités {#supports}

`Game.Supports` dit ce que le framework sait faire sur le build actuel. `Game.Can(feature)` renvoie `true` pour `confirmed` et `lead` : un module saute une étape impossible au lieu d'échouer. Le spawn, par exemple, applique le modèle seulement si `Game.Can('playerModel')`.

| Fonctionnalité | État | Natives |
| --- | --- | --- |
| `invincible` | confirmed | `SET_ENTITY_INVINCIBLE` |
| `wanted` | confirmed | `CLEAR_PLAYER_WANTED_LEVEL`, `VI_RAISE_PLAYER_WANTED_LEVEL`, `GET_PLAYER_WANTED_LEVEL`, `SET_MAX_WANTED_LEVEL` |
| `clock` | confirmed | `SET_CLOCK_TIME`, `SET_CLOCK_DATE`, `_SET_MILLISECONDS_PER_GAME_MINUTE` |
| `teleport` | confirmed | `SET_ENTITY_COORDS` |
| `visibility` | confirmed | `SET_ENTITY_VISIBLE` |
| `collision` | confirmed | `SET_ENTITY_COLLISION` |
| `heading` | lead | `SET_ENTITY_HEADING`, `GET_ENTITY_HEADING` |
| `modelLoading` | lead | `IS_MODEL_VALID`, `REQUEST_MODEL`, `HAS_MODEL_LOADED`, `SET_MODEL_AS_NO_LONGER_NEEDED` |
| `playerModel` | lead | `SET_PLAYER_MODEL` |
| `freeze` | lead | `FREEZE_ENTITY_POSITION` |
| `weather` | lead | `SET_WEATHER_TYPE` |
| `ground` | lead | `REQUEST_COLLISION_AT_COORD`, `GET_GROUND_Z_AND_NORMAL_FOR_3D_COORD` |
| `entityCreation` | blocked | La création de peds et de véhicules est asynchrone (`Task<T>`) et liée au script appelant. |
| `fade` | missing | Aucun `DO_SCREEN_FADE_*` identifié. |
| `revive` | missing | Réanimation non testée. |
| `session` | missing | Jeu console solo : pas de session réseau. |

`confirmed` : comportement observé en jeu par ScriptHook VI. `lead` : native identifiée, signature plausible, effet non vérifié. `blocked` : possible seulement dans un contexte que le framework n'a pas. `missing` : aucune piste.

## `Game.Entity` {#game-entity}

Les entités sont des références de 16 octets (deux cellules de script). Les positions reviennent en `x, y, z` séparés ; `nil` quand le jeu ne répond pas.

| Fonction | Description |
| --- | --- |
| `Entity.IsValid(entity)` | Référence non nulle. |
| `Entity.Exists(entity)` | `DOES_ENTITY_EXIST`. |
| `Entity.GetCoords(entity) -> x, y, z` | Position, ou `nil`. |
| `Entity.GetHeading(entity) -> degrés` | Cap converti des radians, ramené entre 0 et 360. |
| `Entity.SetCoords(entity, x, y, z)` | `SET_ENTITY_COORDS(entity, vec3, false, false, false, false, -1.0)`. |
| `Entity.SetHeading(entity, degrés)` | Converti en radians avant l'appel. |
| `Entity.SetRotation(entity, pitch, roll, yaw)` | Ordre de rotation `2`. |
| `Entity.SetInvincible(entity, state)` | |
| `Entity.Freeze(entity, state)` | `FREEZE_ENTITY_POSITION`. |
| `Entity.SetVisible(entity, state)` | |
| `Entity.SetCollision(entity, state)` | `SET_ENTITY_COLLISION(entity, state, false, false)`. |
| `Entity.GetHealth(entity)`, `Entity.IsDead(entity)`, `Entity.GetSpeed(entity)` | Lectures. |
| `Entity.IsPed(entity)`, `Entity.IsVehicle(entity)` | Type d'entité. |

## `Game.Player` {#game-player}

Dans GTA 6, la plupart des natives « joueur » prennent le **ped**. `SET_PLAYER_MODEL` est l'exception : elle prend l'index du joueur et la clé 64 bits complète.

| Fonction | Description |
| --- | --- |
| `Player.Ped()` | `PLAYER_PED_ID`. |
| `Player.Index()` | `GET_PLAYER_INDEX`, `0` par défaut. |
| `Player.SetInvincible(state)` | Sur le ped, via `Entity.SetInvincible`. |
| `Player.GetWantedLevel()` | Étoiles actuelles. |
| `Player.SetWantedLevel(level)` | `0` ou moins : `CLEAR_PLAYER_WANTED_LEVEL`. Sinon `VI_RAISE_PLAYER_WANTED_LEVEL`, qui ne fait que monter. |
| `Player.SetMaxWantedLevel(level)` | `0` désactive la police. |
| `Player.SetModel(model, timeout) -> boolean, reason?` | Charge le modèle, l'applique, le libère. |

`SetModel` tient le modèle avec une variable `<close>` : le `__close` de `Streaming.Hold` libère le modèle à la sortie de la fonction, succès ou échec.

```lua
function Player.SetModel(model, timeout)
    local held <close>, reason <const> = Streaming.Hold(model, timeout)
    if not held.loaded then return false, reason end

    invoke(SET_PLAYER_MODEL, Player.Index(), held.hash, false)
    return true
end
```

## `Game.Streaming` {#game-streaming}

Les modèles s'identifient par une clé 64 bits : les 64 bits bas de MurmurHash3_x64_128 (graine 0) du nom en minuscules. `ViceCountry.Hash.Model(value)` la calcule et la met en cache ; elle accepte aussi un entier ou une chaîne numérique. Le calcul redonne les clés relevées en jeu pour 610 peds et 197 véhicules. Lucia, `player_story000_00`, vaut `0x6B13B6B43F959856`.

| Fonction | Description |
| --- | --- |
| `Streaming.IsModelValid(model)` | `IS_MODEL_VALID`. |
| `Streaming.HasModelLoaded(model)` | `HAS_MODEL_LOADED`. |
| `Streaming.RequestModel(model)` | `REQUEST_MODEL(hash, false)`. |
| `Streaming.ReleaseModel(model)` | `SET_MODEL_AS_NO_LONGER_NEEDED`. |
| `Streaming.LoadModel(model, timeout?) -> boolean` | Demande puis attend le chargement, 8 s par défaut. |
| `Streaming.Hold(model, timeout?) -> held, reason?` | Comme `LoadModel`, mais renvoie un objet à fermer. |

`Hold` renvoie `held` avec `hash`, `loaded` et `requested`, plus la raison d'un échec : `invalid_model`, `unknown_model` ou `model_timeout`. Déclaré en `<close>`, `held` libère le modèle dès que la variable sort de portée, même si le modèle n'a pas fini de charger.

## `Game.World` {#game-world}

| Fonction | Description |
| --- | --- |
| `World.SetClock(hour, minute, second?)` | `SET_CLOCK_TIME(h, m, s, false)`. |
| `World.GetClock() -> h, m, s` | |
| `World.SetDate(day, month, year)` | Le mois est passé en base 0 (`month - 1`). |
| `World.SetMsPerGameMinute(ms)` | Durée d'une minute de jeu. |
| `World.GetMsPerGameMinute()` | |
| `World.FROZEN_CLOCK` | `0x7FFFFFFF` : avec cette durée, l'horloge est figée. |
| `World.SetWeather(hash)` | `SET_WEATHER_TYPE(hash, true, true, false, 0.0, false, true)`, la forme utilisée par le trainer de ScriptHook VI. |
| `World.GroundZ(x, y, timeout?) -> z?` | Demande la collision à 1000 m d'altitude puis lit le sol jusqu'à 4 s. |

Les types de météo sont des hashes (`data/weather.lua`) : cinq sont nommés (`SUNNY`, `FOG`, `OVERCAST`, `HURRICANE`, `THUNDERSTORM`), les neuf autres connus seulement par leur valeur.

## Conventions du jeu {#conventions}

- Les entités sont des références de 16 octets, soit deux cellules ; un `Vector3` occupe aussi deux cellules.
- Les caps sont en **radians**. `Game.Entity` convertit : l'API du framework reste en degrés.
- Les modèles sont des clés 64 bits (`Hash.Model`), les contrôles des hashes des noms `INPUT_*` (`data/controls.lua`), comme dans RDR2.
- `SET_PLAYER_MODEL(index, clé, false)` et `SET_ENTITY_COORDS(entity, vec3, false, false, false, false, -1.0)` sont les signatures retenues.
- La création d'entités (`CREATE_PED`, `CREATE_VEHICLE`…) est asynchrone et liée au script appelant : impossible depuis le framework pour l'instant.
- Aucun fondu d'écran n'est identifié : le spawn protège le joueur par invincibilité au lieu de masquer l'écran.

## Données du jeu {#donnees}

`data/` contient les tables générées par `npm run data` depuis les TSV de `vc_data` (voir [Outils](/framework/outils)) :

| Table | Contenu |
| --- | --- |
| `ViceCountry.Data.Peds` | 2521 modèles en 9 catégories (Personnages, Ambiants, Métiers et services, Gangs, Cinématiques, Missions, Événements, Animaux, Autres). |
| `ViceCountry.Data.Vehicles` | 327 modèles en 13 catégories. |
| `ViceCountry.Data.Weapons` | 112 armes et causes de dégâts, hash joaat. |
| `ViceCountry.Data.Weather` | 14 types de météo, `{ name, hash, known }`. |
| `ViceCountry.Data.Controls` | 64 contrôles `INPUT_*` nommés. |
| `ViceCountry.Data.Areas` | 199 zones de Leonida avec leur centre `x, y`. |

Les peds, véhicules, armes et contrôles ne sont chargés que côté client ; la météo et les zones sont partagées.
