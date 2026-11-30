# Valeurs connues

Les valeurs ci-dessous viennent de deux sources : les signatures et notes de recherche du dump PS5 01.002.001 de l'[explorateur](/natives/), et la NativeDB de ScriptHook VI (Xbox 1.0.2.1) utilisée par le framework. Quand une valeur vient de l'explorateur, le niveau de confiance est celui de la native d'origine : une valeur issue d'une native <ConfidenceBadge level="confirmed" /> a été observée en jeu.

## Modèles

| Valeur | Signification | Source |
| --- | --- | --- |
| Clé 64 bits | Moitié basse de MurmurHash3_x64_128, graine 0, nom en minuscules. `ViceCountry.Hash.Model` la calcule ; vérifiée sur 610 peds et 197 véhicules relevés en jeu. | ScriptHook VI |
| `0x6B13B6B43F959856` | `player_story000_00` : Lucia. | ScriptHook VI |
| `0xFBF1DAE41545B75D` | `player_story000_01` : très probablement Jason, à confirmer en jeu. | Table des modèles |
| `SET_PLAYER_MODEL(index, clé, false)` | Prend l'index du joueur (`GET_PLAYER_INDEX`), pas un ped, et la clé 64 bits complète. | ScriptHook VI |

## Joueur

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| `0` ou `255` | Joueur local, pour `GET_PLAYER_PED`. | [`GET_PLAYER_PED`](/natives/#0x2DFE46C8D8A0DAA1) | <ConfidenceBadge level="confirmed" /> |
| `0` | Valeur renvoyée par `PLAYER_ID` en solo : index du joueur local. | [`PLAYER_ID`](/natives/#0x26A8372BB81C7A4F) | <ConfidenceBadge level="guess" /> |

## Véhicules

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| Siège `-1` | Conducteur. | [`SET_PED_INTO_VEHICLE`](/natives/#0xEE3A097B6582F6EB), [`GET_PED_IN_VEHICLE_SEAT`](/natives/#0x011502588BA7C4E6) | <ConfidenceBadge level="confirmed" /> |
| Siège `-2` | Première place libre. | [`SET_PED_INTO_VEHICLE`](/natives/#0xEE3A097B6582F6EB) | <ConfidenceBadge level="confirmed" /> |

`SET_PED_INTO_VEHICLE` place le ped immédiatement, mais le siège doit être libre.

## Entités

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| `1` | Type d'entité : ped. | [`GET_ENTITY_TYPE`](/natives/#0x5B994B1F68096953) | <ConfidenceBadge level="likely" /> |
| `2` | Type d'entité : véhicule. | [`GET_ENTITY_TYPE`](/natives/#0x5B994B1F68096953) | <ConfidenceBadge level="likely" /> |
| Ordre `2` | Ordre de rotation utilisé pour lire et écrire les rotations. | [`SET_ENTITY_ROTATION`](/natives/#0x0121BBE16337CEB2), [`GET_ENTITY_ROTATION`](/natives/#0x3CD34B701F635079) | <ConfidenceBadge level="confirmed" /> |
| `1.0` / `< 0` | Entité debout / à l'envers. | [`GET_ENTITY_UPRIGHT_VALUE`](/natives/#0xAE9F3C41A9C67419) | <ConfidenceBadge level="likely" /> |
| `SET_ENTITY_COORDS(entity, vec3, false, false, false, false, -1.0)` | Téléportation : une référence de deux cellules, un `Vector3` de deux cellules, quatre booléens et un flottant. | [`SET_ENTITY_COORDS`](/natives/#0xF9F5FD94F97BC258) | ScriptHook VI, confirmée en jeu |

### Drapeaux d'entité

Les « raisons d'invincibilité » relevées dans l'ancien dump sont les numéros d'un même jeu de drapeaux par entité :

| Drapeau | Signification | Native du framework |
| --- | --- | --- |
| `0` | Figé | `FREEZE_ENTITY_POSITION` |
| `1` | Invincible | `SET_ENTITY_INVINCIBLE` |
| `2` | Collisions | `SET_ENTITY_COLLISION(entity, state, false, false)` |
| `3` | Visible | `SET_ENTITY_VISIBLE` |
| `6` | Ignoré par la police | — |
| `7` | Ignoré par tous | — |

## Ped

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| Flag `1049` | Le ped ne subit aucun dégât. Les identifiants de flag vont jusqu'à `0x45B`. | [`SET_PED_CONFIG_FLAG`](/natives/#0x40BE3B9CE6EC01B3) | <ConfidenceBadge level="likely" /> |
| `1.0` | Recharge l'endurance de sprint (pas la santé). | [`SET_PED_STAMINA_FULL_FRACTION`](/natives/#0x76405DE098A97F2F) | <ConfidenceBadge level="confirmed" /> |
| Tâche `50` | Type de tâche de `TASK_ENTER_VEHICLE`. | [`TASK_ENTER_VEHICLE`](/natives/#0x3020D780C1CFFDD7) | <ConfidenceBadge level="likely" /> |

## Niveau de recherche

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| `0` | Niveau maximum à 0 : police désactivée. | [`SET_MAX_WANTED_LEVEL`](/natives/#0x11DC91E6D75B42D3) | <ConfidenceBadge level="confirmed" /> |
| `n > 0` | `0x88C97E5E37D82C5F` monte le niveau à `n` et ne le baisse jamais. L'explorateur le nomme encore `SET_PLAYER_WANTED_LEVEL` ; l'analyse de ScriptHook VI le nomme `VI_RAISE_PLAYER_WANTED_LEVEL`. | [`0x88C97E5E37D82C5F`](/natives/#0x88C97E5E37D82C5F) | <ConfidenceBadge level="confirmed" /> |
| `0` | Les étoiles s'effacent avec `CLEAR_PLAYER_WANTED_LEVEL(ped)`. C'est ce que fait `Game.Player.SetWantedLevel(0)`. | `CLEAR_PLAYER_WANTED_LEVEL` | ScriptHook VI |

## Horloge

| Valeur | Signification | Native | Confiance |
| --- | --- | --- | --- |
| `12, 0, 0, 0` | Midi. Le quatrième argument est `fireEvent`. | [`SET_CLOCK_TIME`](/natives/#0x04D21127C5AD3A60) | <ConfidenceBadge level="confirmed" /> |
| `0x7FFFFFFF` | Durée d'une minute de jeu en millisecondes : l'horloge est quasiment en pause. `Game.World.FROZEN_CLOCK`. | [`SET_MILLISECONDS_PER_GAME_MINUTE`](/natives/#0xB7253097FB1124C7) | <ConfidenceBadge level="confirmed" /> |

## Météo

`SET_WEATHER_TYPE(hash, true, true, false, 0.0, false, true)`, forme utilisée par le trainer de ScriptHook VI et par `Game.World.SetWeather`. Types nommés :

| Type | Hash |
| --- | --- |
| `SUNNY` | `0x614A1F91` |
| `FOG` | `0xD61BDE01` |
| `OVERCAST` | `0xBB898D2D` |
| `HURRICANE` | `0x320D0951` |
| `THUNDERSTORM` | `0x7C1C4A13` |

Neuf autres hashes apparaissent dans les scripts du jeu sans nom connu ; ils sont listés dans `vc_core/data/weather.lua`.
