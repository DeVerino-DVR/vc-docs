# Couche du jeu

`vc_core/game/` est le seul dossier du framework qui appelle des natives du jeu. Tout le reste passe par `ViceCountry.Game` et par les fonctions du runtime (événements, state bags, NUI, commandes, key mapping). La couche existe en deux versions qui exposent la même API : **GTA 6**, avec les natives générées depuis la NativeDB de ScriptHook VI, et **GTA 5**, avec les natives nommées de FiveM. Le jour où la version PC de GTA 6 change une signature ou un hash, seul ce dossier bouge.

## Choisir le jeu {#jeu}

Le jeu se choisit dans `config/core.lua` (`game = 'gta5'` ou `'gta6'`), ou par convar sans toucher au fichier : `setr vc_game gta6` (`setr`, pour que les clients la lisent aussi). Le défaut est `gta5`. Le manifeste déclare les deux jeux : `games { 'gta5', 'gta6' }`.

| | GTA 5 (FiveM) | GTA 6 |
| --- | --- | --- |
| Natives | Natives nommées du runtime FiveM (`gta5.lua`, `appearance.lua`, `studio.lua`, `animation.lua`, `vehicle.lua`). | Table de hashes de `game/natives.lua` (`entity.lua`, `player.lua`, `streaming.lua`, `world.lua`). |
| Modèles | Hash joaat signé, comme `GetHashKey`. | Clés 64 bits MurmurHash3. |
| Caps | Degrés. | Radians, convertis par la couche. |
| Météos | Par nom (`data/gta5.lua`). | Par hash (`data/weather.lua`). |
| Personnage | Créateur freemode au premier spawn. | Lucia ou Jason. |
| Données | Météos, peds et animations de `data/gta5.lua` et `data/gta5_emotes.lua`. | Données générées depuis `vc_data`. |

`ViceCountry.Target` porte ce choix partout (voir [Démarrage et modules](/framework/core/runtime#target)). Les positions enregistrées sur une carte n'ont pas de sens sur l'autre : utilise une base de données par jeu.

## Fichiers {#fichiers}

| Fichier | Jeu | Rôle |
| --- | --- | --- |
| `game/natives.lua` | GTA 6 | Table `ViceCountry.Natives` : 2053 natives nommées et leur hash, générée. |
| `game/game.lua` | les deux | Outils d'appel, état des fonctionnalités, conversions, fonctions par défaut. |
| `game/entity.lua` | GTA 6 | `Game.Entity` : position, cap, état d'une entité. |
| `game/player.lua` | GTA 6 | `Game.Player` : ped local, modèle, niveau de recherche. |
| `game/streaming.lua` | GTA 6 | `Game.Streaming` : chargement et libération des modèles. |
| `game/world.lua` | GTA 6 | `Game.World` : horloge, météo, sol. |
| `game/gta5.lua` | GTA 5 | `Game.Entity`, `Game.Streaming`, `Game.Player`, `Game.World`, `Game.Controls`, `Game.Screen` et les checkpoints. |
| `game/appearance.lua` | GTA 5 | `Game.Appearance` : visage, calques, vêtements et cheveux d'un ped freemode. |
| `game/studio.lua` | GTA 5 | `Game.Studio` : salle, caméra et éclairage du créateur. |
| `game/animation.lua` | GTA 5 | `Game.Animation` : dictionnaires, clips, scénarios, objets attachés. |
| `game/vehicle.lua` | GTA 5 | `Game.Vehicle` : apparition et suppression d'un véhicule. |

Chaque fichier sort dès le début s'il ne concerne pas le jeu choisi. Côté client uniquement : le serveur n'appelle aucune native du jeu, hormis les fonctions du runtime qui lisent un ped (`GetPlayerPed`, `GetEntityCoords`, `GetEntityHeading`, `GetEntityHealth`, `GetVehiclePedIsIn`, `GetSelectedPedWeapon`), utilisées par la position des joueurs et les conditions du blueprint.

## Natives GTA 6 {#natives}

`game/natives.lua` vient de la NativeDB de [ScriptHook VI](https://github.com/modpapi/scripthook-vi) (Xbox 1.0.2.1, dont les hashes sont identiques à la PS5 01.002.001), publiée sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `npm run natives <natives.json>` dans `tools/` la régénère : quand plusieurs hashes portent le même nom, le générateur garde celui dont la confiance est la plus haute (`verified-*`, puis `corroborated`, `inferred-*`, `guide`). La mise à jour 1.0.2.2 du 23 novembre 2026 n'est pas encore cartographiée. L'explorateur de natives de cette documentation suit la recherche sur le build PS5 : voir [Natives du framework](/gta6/natives).

Chaque fichier GTA 6 de `game/` déclare les natives qu'il utilise en tête, par leur nom :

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
| `Game.Target` | `'gta5'` ou `'gta6'`. |
| `Game.Build` | `'Xbox 1.0.2.1 / PS5 01.002.001'` sur GTA 6, `'FiveM (GTA 5)'` sur GTA 5. |

```lua
local invoke <const> = Game.Invoke
local asVector <const> = Game.Result.Vector

local coords <const> = invoke(GET_ENTITY_COORDS, entity, false, asVector)
```

## Natives GTA 5 {#natives-gta5}

Les fichiers GTA 5 déclarent les natives nommées de FiveM avec `Game.FiveM` :

```lua
local PlayerPedId <const>, SetPedHairColor <const>, GetPedHairRgbColor <const> = Game.FiveM(
    'PlayerPedId',
    'SetPedHairColor',
    'GetPedHairRgbColor|GetHairRgbColor'
)
```

`Game.FiveM(...)` renvoie les fonctions du runtime dans l'ordre des noms. Un nom peut lister ses variantes séparées par `|` : la première qui existe est prise. Une native absente bloque le chargement avec son nom.

### `Game.Truthy` {#game-truthy}

```lua
Game.Truthy(valeur) -> boolean
```

Sur FiveM, une native BOOL renvoie `1` ou `false`, pas `true`. `Game.Truthy` vaut `true` pour `true` ou un nombre non nul. Toute lecture d'un booléen du jeu passe par elle, dans les deux couches.

`Game.ToRadians` et `Game.ToDegrees` convertissent les caps. `Game.IsReady()` indique que le ped du joueur local existe.

## État des fonctionnalités {#supports}

`Game.Supports` dit ce que le framework sait faire sur le jeu choisi. `Game.Can(feature)` renvoie `true` pour `confirmed` et `lead` : un module saute une étape impossible au lieu d'échouer. Le spawn, par exemple, applique le modèle seulement si `Game.Can('playerModel')`, et le menu des animations ne s'ouvre que si `Game.Can('animation')`.

| Fonctionnalité | GTA 6 | GTA 5 | Natives GTA 6 | Utilisée par |
| --- | --- | --- | --- | --- |
| `invincible` | confirmed | confirmed | `SET_ENTITY_INVINCIBLE` | Protection pendant le spawn. |
| `wanted` | confirmed | confirmed | `CLEAR_PLAYER_WANTED_LEVEL`, `VI_RAISE_PLAYER_WANTED_LEVEL`, `GET_PLAYER_WANTED_LEVEL`, `SET_MAX_WANTED_LEVEL` | Spawn, action « Niveau de recherche ». |
| `clock` | confirmed | confirmed | `SET_CLOCK_TIME`, `SET_CLOCK_DATE`, `_SET_MILLISECONDS_PER_GAME_MINUTE` | Horloge du [monde](/framework/core/monde). |
| `teleport` | confirmed | confirmed | `SET_ENTITY_COORDS` | Spawn et téléportations. |
| `visibility` | confirmed | confirmed | `SET_ENTITY_VISIBLE` | `Game.Entity`. |
| `collision` | confirmed | confirmed | `SET_ENTITY_COLLISION` | `Game.Entity`. |
| `heading` | lead | confirmed | `SET_ENTITY_HEADING`, `GET_ENTITY_HEADING` | Cap au spawn. |
| `modelLoading` | lead | confirmed | `IS_MODEL_VALID`, `REQUEST_MODEL`, `HAS_MODEL_LOADED`, `SET_MODEL_AS_NO_LONGER_NEEDED` | Streaming des modèles. |
| `playerModel` | lead | confirmed | `SET_PLAYER_MODEL` | Spawn, menu des peds, Staff › Personnage. |
| `freeze` | lead | confirmed | `FREEZE_ENTITY_POSITION` | `Game.Entity`. |
| `weather` | lead | confirmed | `SET_WEATHER_TYPE` | Météo du monde. |
| `ground` | lead | confirmed | `REQUEST_COLLISION_AT_COORD`, `GET_GROUND_Z_AND_NORMAL_FOR_3D_COORD` | Point sans `z`. |
| `appearance` | missing | confirmed | — | Créateur de personnage, apparence au spawn. |
| `animation` | missing | confirmed | — | Menu et actions d'animation. |
| `vitals` | missing | confirmed | — | Actions « Soigner » et « Armure », `/heal`. |
| `waypoint` | missing | confirmed | — | Action « Point GPS ». |
| `marker` | missing | confirmed | — | Checkpoints des points du blueprint. |
| `vehicles` | missing | confirmed | — | `/car`, `/dv`. |
| `revive` | missing | confirmed | — | `/revive`. |
| `fade` | missing | confirmed | — | Fondu d'écran. |
| `session` | missing | confirmed | — | Jeu console solo sur GTA 6 : pas de session réseau. |
| `entityCreation` | blocked | missing | — | Sur GTA 6, la création de peds et de véhicules est asynchrone (`Task<T>`) et liée au script appelant. |

`confirmed` : comportement observé en jeu. `lead` : native identifiée, signature plausible, effet non vérifié. `blocked` : possible seulement dans un contexte que le framework n'a pas. `missing` : aucune piste, ou non utilisé.

## `Game.Entity` {#game-entity}

Sur GTA 6, les entités sont des références de 16 octets (deux cellules de script). Les positions reviennent en `x, y, z` séparés ; `nil` quand le jeu ne répond pas.

| Fonction | Description |
| --- | --- |
| `Entity.IsValid(entity)` | Référence non nulle. |
| `Entity.Exists(entity)` | `DOES_ENTITY_EXIST`. |
| `Entity.GetCoords(entity) -> x, y, z` | Position, ou `nil`. |
| `Entity.GetHeading(entity) -> degrés` | Cap ramené entre 0 et 360 ; converti des radians sur GTA 6. |
| `Entity.SetCoords(entity, x, y, z)` | GTA 6 : `SET_ENTITY_COORDS(entity, vec3, false, false, false, false, -1.0)`. |
| `Entity.SetHeading(entity, degrés)` | Converti en radians avant l'appel sur GTA 6. |
| `Entity.SetRotation(entity, pitch, roll, yaw)` | Ordre de rotation `2`. |
| `Entity.SetInvincible(entity, state)` | |
| `Entity.Freeze(entity, state)` | `FREEZE_ENTITY_POSITION`. |
| `Entity.SetVisible(entity, state)` | |
| `Entity.SetCollision(entity, state)` | `SET_ENTITY_COLLISION(entity, state, false, false)`. |
| `Entity.GetHealth(entity)`, `Entity.IsDead(entity)`, `Entity.GetSpeed(entity)` | Lectures. |
| `Entity.IsPed(entity)`, `Entity.IsVehicle(entity)` | Type d'entité. |

## `Game.Player` {#game-player}

Dans GTA 6, la plupart des natives « joueur » prennent le **ped**. `SET_PLAYER_MODEL` est l'exception : elle prend l'index du joueur et la clé 64 bits complète.

| Fonction | Jeu | Description |
| --- | --- | --- |
| `Player.Ped()` | les deux | Ped du joueur local. |
| `Player.Index()` | les deux | Index du joueur local. |
| `Player.SetInvincible(state)` | les deux | Sur le ped, via `Entity.SetInvincible`. |
| `Player.GetWantedLevel()` | les deux | Étoiles actuelles. |
| `Player.SetWantedLevel(level)` | les deux | `0` ou moins efface les étoiles. Sur GTA 6, `VI_RAISE_PLAYER_WANTED_LEVEL` ne fait que monter. |
| `Player.SetMaxWantedLevel(level)` | les deux | `0` désactive la police. |
| `Player.SetModel(model, timeout) -> boolean, reason?` | les deux | Charge le modèle, l'applique, le libère. Sur GTA 5, vérifie le modèle appliqué (`model_not_applied`) et remet les vêtements par défaut. |
| `Player.Release()` | GTA 5 | Réanime le ped s'il est mort, rend les contrôles, la visibilité et les collisions, dégèle. Sans effet sur GTA 6. |
| `Player.Revive()` | GTA 5 | Réanime sur place, santé maximale. |
| `Player.SetHealthPercent(percent)` | GTA 5 | Santé entre 100 (0 %) et le maximum du ped (100 %). |
| `Player.SetArmorPercent(percent)` | GTA 5 | Armure de 0 à 100. |
| `Player.SetWaypoint(x, y)` | GTA 5 | Point GPS sur la carte. |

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

Sur GTA 6, les modèles s'identifient par une clé 64 bits : les 64 bits bas de MurmurHash3_x64_128 (graine 0) du nom en minuscules. Sur GTA 5, c'est le joaat signé. `ViceCountry.Hash.Model(value)` calcule la clé du jeu choisi et la met en cache ; elle accepte aussi un entier ou une chaîne numérique. Sur GTA 6, le calcul redonne les clés relevées en jeu pour 610 peds et 197 véhicules. Lucia, `player_story000_00`, vaut `0x6B13B6B43F959856`.

| Fonction | Description |
| --- | --- |
| `Streaming.IsModelValid(model)` | Modèle connu du jeu. |
| `Streaming.HasModelLoaded(model)` | |
| `Streaming.RequestModel(model)` | |
| `Streaming.ReleaseModel(model)` | |
| `Streaming.LoadModel(model, timeout?) -> boolean` | Demande puis attend le chargement, 8 s par défaut. |
| `Streaming.Hold(model, timeout?) -> held, reason?` | Comme `LoadModel`, mais renvoie un objet à fermer. |

`Hold` renvoie `held` avec `hash`, `loaded` et `requested`, plus la raison d'un échec : `invalid_model`, `unknown_model` ou `model_timeout`. Déclaré en `<close>`, `held` libère le modèle dès que la variable sort de portée, même si le modèle n'a pas fini de charger.

## `Game.World` {#game-world}

| Fonction | Description |
| --- | --- |
| `World.SetClock(hour, minute, second?)` | GTA 6 : `SET_CLOCK_TIME(h, m, s, false)`. GTA 5 : `NetworkOverrideClockTime`. |
| `World.GetClock() -> h, m, s` | |
| `World.SetDate(day, month, year)` | Le mois est passé en base 0 (`month - 1`). |
| `World.SetMsPerGameMinute(ms)` | Durée d'une minute de jeu. |
| `World.GetMsPerGameMinute()` | |
| `World.FROZEN_CLOCK` | `0x7FFFFFFF` : avec cette durée, l'horloge est figée. |
| `World.SetWeather(météo)` | Reçoit l'entrée de la liste des météos. GTA 6 : `SET_WEATHER_TYPE(hash, true, true, false, 0.0, false, true)`, la forme utilisée par le trainer de ScriptHook VI. GTA 5 : `SetWeatherTypeNowPersist(nom)`. |
| `World.GroundZ(x, y, timeout?) -> z?` | Demande la collision à 1000 m d'altitude puis lit le sol jusqu'à 4 s. |
| `World.CreateCheckpoint(marqueur, x, y, z, cap) -> handle` | GTA 5 : checkpoint du jeu posé au sol, voir [Blueprint](/framework/blueprint/#marqueur). Sur GTA 6, renvoie `nil`. |
| `World.DeleteCheckpoint(handle)` | Supprime le checkpoint. |

## Couche GTA 5 seulement {#gta5}

Ces tables existent aussi sur GTA 6, vides ou avec des fonctions sans effet ; un module vérifie `Game.Can` avant de s'en servir.

### `Game.Appearance` {#game-appearance}

| Membre | Description |
| --- | --- |
| `Appearance.FEATURES`, `Appearance.OVERLAYS` | 20 traits du visage, 13 calques. |
| `Appearance.OVERLAY_PALETTES` | Palette de chaque calque coloré : cheveux pour la barbe, les sourcils et la pilosité du torse ; maquillage pour le maquillage, le fard à joues et le rouge à lèvres. |
| `Appearance.Drawables`, `Textures`, `PropDrawables`, `PropTextures` | Nombre de modèles et de textures d'une pièce ou d'un accessoire, bornés par le jeu. |
| `Appearance.OverlayStyles(calque)`, `HairStyles(ped)`, `HairTextures(ped, coupe)` | Nombre de styles, de coupes, de variations. |
| `Appearance.HairColors()`, `MakeupColors()` | Nuanciers du jeu, en `#rrggbb`. |
| `Appearance.Apply(ped, apparence)` | Applique hérédité, traits, calques et couleurs, vêtements, accessoires, cheveux et yeux. Un modèle ou une texture hors des bornes du jeu est ramené à 0 ; un accessoire hors bornes est retiré. |

### `Game.Studio` {#game-studio}

| Fonction | Description |
| --- | --- |
| `Studio.Enter(pilotage)` | Fondu, place le ped figé et invincible dans la salle de création de GTA Online, charge l'intérieur, crée la caméra et l'éclairage. `pilotage()` dit si le clavier peut tourner la caméra. |
| `Studio.SetView(nom)` | Vue `full`, `face`, `torso`, `legs` ou `feet`, avec zoom, hauteur et rotation remis à zéro. |
| `Studio.Refresh()` | Replace le ped et la caméra, après un changement de modèle. |
| `Studio.Leave()` | Rend la caméra du jeu, dégèle le ped et libère l'intérieur. |

Pendant le studio, les contrôles du jeu sont coupés (sauf la touche de parole), le HUD est masqué, et Q / D, Z / S et la molette pilotent la caméra. Voir [Créateur de personnage](/framework/personnage#studio).

### `Game.Animation` {#game-animation}

| Fonction | Description |
| --- | --- |
| `Animation.HasDictionary(dict)`, `HasModel(modèle)` | Dictionnaire ou objet présent dans le jeu (ou streamé). |
| `Animation.LoadDictionary(dict)` | Charge un dictionnaire, 5 s au plus. |
| `Animation.PlayClip(dict, clip, durée, flag)` | Joue un clip sur le ped. |
| `Animation.PlayScenario(nom)` | Lance un scénario sur place. |
| `Animation.Clear()` | Arrête l'animation ou le scénario. |
| `Animation.AttachProp(objet)`, `DeleteProp(handle)` | Crée un objet et l'attache à un os, avec position, rotation et variante. |
| `Animation.IsHuman()`, `InVehicle()`, `Model()` | Lectures sur le ped local. |

### `Game.Vehicle` {#game-vehicle}

| Fonction | Description |
| --- | --- |
| `Vehicle.Spawn(modèle)` | Fait apparaître le véhicule sur le joueur et le met au volant ; `false, raison` (`unknown_model`, `spawn_failed`…) sinon. |
| `Vehicle.DeleteNearby()` | Supprime le véhicule du joueur, ou le plus proche à 5 m ; `false, 'no_vehicle'` sinon. |

### `Game.Controls` et `Game.Screen` {#game-controls}

| Fonction | Description |
| --- | --- |
| `Controls.DisableAll()` | Coupe tous les contrôles du jeu sauf la touche de parole, pour une frame. |
| `Controls.DisableMenuKeys()` | Coupe les touches du menu (flèches, Entrée, Espace, Retour arrière, Échap…). |
| `Controls.DisableMovement()` | Coupe les déplacements. |
| `Controls.WalkOnly()` | Ne garde que la marche, sans courir. |
| `Controls.BlockWeaponWheel()` | Coupe la roue des armes et la masque. |
| `Controls.DisablePause()` | Empêche le menu pause, après la fermeture d'une interface par Échap. |
| `Screen.Show()` | Ferme l'écran de chargement et fait un fondu d'entrée. |

## Conventions de GTA 6 {#conventions}

- Les entités sont des références de 16 octets, soit deux cellules ; un `Vector3` occupe aussi deux cellules.
- Les caps sont en **radians**. `Game.Entity` convertit : l'API du framework reste en degrés.
- Les modèles sont des clés 64 bits (`Hash.Model`), les contrôles des hashes des noms `INPUT_*` (`data/controls.lua`), comme dans RDR2.
- `SET_PLAYER_MODEL(index, clé, false)` et `SET_ENTITY_COORDS(entity, vec3, false, false, false, false, -1.0)` sont les signatures retenues.
- La création d'entités (`CREATE_PED`, `CREATE_VEHICLE`…) est asynchrone et liée au script appelant : impossible depuis le framework pour l'instant.
- Aucun fondu d'écran n'est identifié : le spawn protège le joueur par invincibilité au lieu de masquer l'écran.

## Données du jeu {#donnees}

`data/` contient les tables générées par `npm run data` depuis les TSV de `vc_data` (voir [Outils](/framework/outils)), utilisées sur GTA 6 :

| Table | Contenu |
| --- | --- |
| `ViceCountry.Data.Peds` | 2521 modèles en 9 catégories (Personnages, Ambiants, Métiers et services, Gangs, Cinématiques, Missions, Événements, Animaux, Autres). |
| `ViceCountry.Data.Vehicles` | 327 modèles en 13 catégories. |
| `ViceCountry.Data.Weapons` | 112 armes et causes de dégâts, hash joaat. |
| `ViceCountry.Data.Weather` | 14 types de météo, `{ name, hash, known }`. |
| `ViceCountry.Data.Controls` | 64 contrôles `INPUT_*` nommés. |
| `ViceCountry.Data.Areas` | 199 zones de Leonida avec leur centre `x, y`. |

Les peds, véhicules, armes et contrôles ne sont chargés que côté client ; la météo et les zones sont partagées.

Sur GTA 5, `Target.Data` lit d'abord `ViceCountry.Data.Gta5` : 15 météos par nom, 36 peds en 4 catégories (Personnages, Ambiants, Métiers, Gangs) pour le menu des peds, et les animations de `data/gta5_emotes.lua` (voir [Animations](/framework/animations)).
