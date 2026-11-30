# Types et confiance

## Types des signatures

Les signatures des natives utilisent les types suivants :

| Type | Description | Valeur Lua |
| --- | --- | --- |
| `void` | Pas de valeur de retour. | — |
| `Any` | Type pas encore déterminé. | Selon l'usage |
| `BOOL` | Booléen. | `true` / `false` |
| `int` | Entier. | `number` |
| `float` | Nombre à virgule. | `number`, écrit avec un point : `1.0` |
| `Hash` | Identifiant numérique d'un nom : objet, météo, contrôle. Les modèles utilisent une clé 64 bits. | `number` |
| `Entity`, `Ped`, `Vehicle`, `Object` | Référence de 16 octets vers une entité : deux cellules. | `number` |
| `Vector3` | Coordonnées ou vecteur `x, y, z`, sur deux cellules. | `vector3` ou `Game.Vector3` |

::: info Différences avec GTA V
- Plusieurs natives qui prenaient un **identifiant de joueur** prennent un **ped** : `SET_PLAYER_INVINCIBLE`, `VI_RAISE_PLAYER_WANTED_LEVEL`, `CLEAR_PLAYER_WANTED_LEVEL`. `SET_PLAYER_MODEL` garde un index de joueur.
- Les **modèles** sont identifiés par une clé **64 bits** (MurmurHash3_x64_128, moitié basse), pas par un joaat. `ViceCountry.Hash.Model` la calcule.
- Les **caps** sont en radians, les **contrôles** sont des hashes `INPUT_*`, et la plupart des chaînes de GTA V sont devenues des hashes.
:::

## Niveaux de confiance {#niveaux-de-confiance}

Chaque native de l'explorateur a un niveau de confiance :

| Niveau | Signification | À utiliser |
| --- | --- | --- |
| <ConfidenceBadge level="confirmed" /> | Comportement vérifié en jeu. La note indique généralement « live » et la date du test. | Oui |
| <ConfidenceBadge level="likely" /> | Nom et paramètres déduits de l'analyse du code ou d'un test partiel. | Avec prudence, à tester |
| <ConfidenceBadge level="guess" /> | Piste fondée sur la structure du handler ou sur une ressemblance avec GTA V. Nom et paramètres incertains. | Non, à étudier |
| <ConfidenceBadge level="unnamed" /> | Hash et handler connus, rôle inconnu. | Non |

Un nom de la forme `_0x<hash>` signifie que la native n'a pas encore de nom. Sa note peut quand même proposer une piste, par exemple `SET_ENTITY_COORDS (move request)`.

La NativeDB de ScriptHook VI, qui alimente `vc_core/game/natives.lua`, a sa propre échelle : `verified-*` (vérifiée dans le binaire), `corroborated`, `inferred-*`, `guide` (nom repris d'un dump de scripts, non vérifié), `guide-order-conflict` (nom qui contredit le binaire) et `unnamed`. Le champ `confirmed_in_game` est séparé. `npm run natives` garde, pour chaque nom, le hash au niveau le plus élevé.

## Notes automatiques

Les natives non nommées ont souvent une note générée automatiquement par l'analyse du handler :

```text
arg slots (auto): s0:u64/ent s2:int; returns INT
```

| Élément | Signification |
| --- | --- |
| `sN` | Emplacement d'argument numéro `N` (à partir de 0). |
| `u64/ent` | Valeur 64 bits ou entité. |
| `ent` | Entité. |
| `int`, `float` | Entier, nombre à virgule. |
| `returns INT` | La native renvoie un entier. |

Ces informations aident à deviner la signature d'une native, mais ne remplacent pas une analyse ou un test.

## Notation des tests

Les notes de recherche décrivent les tests avec une notation de chaînage d'arguments :

```text
Arg(veh).Arg(Vec3{0,0,90}).Arg(2).Arg(true)
```

Elle se lit comme un appel avec les arguments dans l'ordre : ici `(veh, vector3(0, 0, 90), 2, true)`. D'après les signatures, `me` correspond au ped du joueur local.
