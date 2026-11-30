# Monde

Le serveur tient l'heure et la météo ; les clients les appliquent. L'horloge avance d'une minute de jeu toutes les `msPerGameMinute` millisecondes, et peut être gelée. Chaque changement est diffusé à tous, et chaque client prêt reçoit l'état courant.

## Côté serveur {#serveur}

L'état est une base en minutes, l'instant où elle a été posée, la vitesse, le gel et la météo. L'heure courante se calcule depuis ces valeurs : aucun tick n'est nécessaire.

| Fonction | Rôle |
| --- | --- |
| `World.State()` | `{ minutes, ms, frozen, date, weather }`, ce que reçoivent les clients. |
| `World.GetClock()` | `heure, minute` de jeu. |
| `World.IsFrozen()` | L'horloge est gelée. |
| `World.SetClock(heure, minute)` | `true`, ou `false, 'invalid_time'` hors de 0–23 et 0–59. |
| `World.SetFrozen(gelé)` | Gèle ou relance à l'heure courante. |
| `World.SetSpeed(msParMinute)` | `true`, ou `false, 'invalid_speed'` sous 1. |
| `World.GetWeather()` | Nom de la météo forcée, ou `nil`. |
| `World.SetWeather(nom?)` | `nil` laisse le jeu décider ; un nom inconnu de `data/weather.lua` donne `false, 'unknown_weather'`. |

Chaque `Set` diffuse `vc:world:state` à tous les joueurs. Le même état est envoyé à chaque client prêt (`Player.OnClientReady`) et répond au callback `vc:world:state`, limité à un appel par seconde.

```lua
local World <const> = ViceCountry.World

World.SetClock(22, 30)
World.SetWeather(ViceCountry.Target.Pick({ gta5 = 'THUNDER', gta6 = 'THUNDERSTORM' }))
```

La condition blueprint `time.between` lit `World.GetClock()` : une plage peut passer minuit (`22 → 6`).

## Côté client {#client}

| Fonction | Rôle |
| --- | --- |
| `World.Sync()` | Demande l'état au serveur et l'applique. Appelé au démarrage puis toutes les `resyncMs` ms. |

Le client applique un état reçu avec `Game.World` (voir [Couche du jeu](/framework/game/)) :

| Donnée | GTA 6 | GTA 5 | Condition |
| --- | --- | --- | --- |
| Vitesse ou gel | `_SET_MILLISECONDS_PER_GAME_MINUTE`, avec `FROZEN_CLOCK` (`0x7FFFFFFF`) quand l'horloge est gelée | `NetworkOverrideClockMillisecondsPerGameMinute`, même valeur de gel | `Game.Can('clock')` |
| Heure | `SET_CLOCK_TIME(heure, minute, seconde, false)` | `NetworkOverrideClockTime` | `Game.Can('clock')` |
| Date | `SET_CLOCK_DATE(jour, mois - 1, année)` | `SetClockDate` | `Game.Can('clock')` et `config.date` renseignée |
| Météo | `SET_WEATHER_TYPE(hash, true, true, false, 0.0, false, true)` | `SetWeatherTypeNowPersist(nom)` | `Game.Can('weather')`, seulement si elle change |

Entre deux synchronisations, l'horloge du jeu avance seule à la vitesse reçue. Sur GTA 6, `clock` est confirmé en jeu et `weather` est une piste non testée ; sur GTA 5, les deux sont confirmés.

## Configuration {#configuration}

`config/world.lua` :

```lua
ViceCountry.Config.World = {
    clock = {
        hour = 12,
        minute = 0,
        msPerGameMinute = 2000,
        frozen = false,
        resyncMs = 600000
    },
    date = nil,
    weather = nil
}
```

| Option | Rôle |
| --- | --- |
| `clock.hour`, `clock.minute` | Heure au démarrage du serveur. |
| `clock.msPerGameMinute` | `2000` : une journée de jeu dure 48 minutes réelles. |
| `clock.frozen` | Horloge gelée au démarrage. |
| `clock.resyncMs` | Intervalle de resynchronisation des clients. |
| `date` | `{ day, month, year }` à appliquer, ou `nil`. |
| `weather` | Nom de météo forcée au démarrage, ou `nil`. |

## Météos {#meteos}

La liste des météos dépend du jeu : `Target.Data('Weather')` lit `data/gta5.lua` sur GTA 5 et `data/weather.lua` sur GTA 6. Le serveur et le client utilisent la même liste ; un nom absent est refusé (`unknown_weather`).

**GTA 6** : `data/weather.lua` liste les quatorze types rencontrés dans les scripts du jeu. Cinq sont nommés ; les autres n'ont qu'un hash et apparaissent dans le menu Staff comme « Inconnue 0x… », à identifier en jeu.

| Nom | Hash |
| --- | --- |
| `SUNNY` | `0x614A1F91` |
| `FOG` | `0xD61BDE01` |
| `OVERCAST` | `0xBB898D2D` |
| `HURRICANE` | `0x320D0951` |
| `THUNDERSTORM` | `0x7C1C4A13` |

**GTA 5** : `data/gta5.lua` liste les quinze météos du jeu, appliquées par leur nom : `EXTRASUNNY`, `CLEAR`, `NEUTRAL`, `SMOG`, `FOGGY`, `OVERCAST`, `CLOUDS`, `CLEARING`, `RAIN`, `THUNDER`, `SNOW`, `BLIZZARD`, `SNOWLIGHT`, `XMAS`, `HALLOWEEN`.

## Commandes et menu {#commandes}

| Commande ou menu | Effet |
| --- | --- |
| `vc_time <heure> [minute]` | Console : règle l'heure. |
| `vc_timefreeze` | Console : gèle ou relance l'horloge. |
| Staff › Monde | Heure (`HH:MM`), geler ou relancer, météo. Permission `world.edit`, modérateur par défaut. |

Le menu passe par les callbacks `vc:staff:time`, `vc:staff:freeze` et `vc:staff:weather` (voir [Administration](/framework/admin)).
