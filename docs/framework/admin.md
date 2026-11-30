# Staff et administration

Le domaine `admin/` contient le menu staff, les commandes staff et le menu des peds. Chaque entrée de menu n'apparaît que si le joueur a la permission correspondante, et le serveur revérifie chaque permission à l'appel. Les commandes visent toujours l'**ID unique** d'un joueur, jamais son ID de session (voir [Comptes et ID unique](/framework/core/comptes#id-unique)).

## Rangs et permissions {#permissions}

`config/permissions.lua` définit cinq rangs et les règles qui leur sont réservées. Le rang d'un compte est stocké dans `vc_users`, peut venir d'un ACE `vc.group.<rang>`, et est répliqué au client par le state bag `vc:group`.

| Rang | Niveau | Libellé |
| --- | --- | --- |
| `user` | 0 | Joueur |
| `helper` | 1 | Helper |
| `moderator` | 2 | Modérateur |
| `admin` | 3 | Administrateur |
| `owner` | 4 | Fondateur |

| Permission | Rang minimum | Donne accès à |
| --- | --- | --- |
| `staff.menu` | helper | Le menu staff. |
| `staff.revive` | helper | `/revive`. |
| `staff.heal` | helper | `/heal`. |
| `staff.teleport` | moderator | Se téléporter, `/goto`, `/bring`, « Aller au point » du blueprint. |
| `staff.vehicle` | moderator | `/car`, `/dv`. |
| `peds.use` | moderator | Le menu des peds, jouer Lucia ou Jason. |
| `world.edit` | moderator | Heure, horloge et météo. |
| `items.give` | admin | Se donner un objet, `/giveitem`. |
| `items.bind` | admin | Lier un objet à une action. |
| `character.job` | admin | Changer le job du personnage. |
| `character.edit` | admin | Rouvrir le créateur sur son personnage. |
| `blueprint.edit` | admin | L'éditeur blueprint. |
| `blueprint.test` | admin | « Tester sur moi ». |
| `staff.groups` | owner | La commande `vc_group` depuis le jeu. |

Une permission peut aussi venir d'un ACE du serveur, préfixé par `vc.` : `add_ace group.admin vc.blueprint.edit allow`. Le serveur l'accepte ; le client, qui ne connaît que le rang, n'affiche alors pas l'entrée de menu correspondante. Un rang entier se donne par ACE : `add_ace group.admin vc.group.owner allow` (voir [Comptes et ID unique](/framework/core/comptes#rangs)). La console (`src` 0) a toutes les permissions.

| Fonction | Côté | Description |
| --- | --- | --- |
| `Permissions.Has(src, permission)` | serveur | Rang ou ACE. |
| `Permissions.Guard(permission)` | serveur | Renvoie `function(src)` pour l'option `allow` des callbacks et événements. |
| `Permissions.GroupOf(src)`, `Permissions.SetGroup(src, group)`, `Permissions.AceGroup(src)` | serveur | Lecture et écriture du state bag, rang donné par ACE. |
| `Permissions.Has(permission)`, `Permissions.Group()` | client | Depuis le state bag local. |
| `Permissions.IsGroup`, `Permissions.Level`, `Permissions.Allows(group, permission)`, `Permissions.Groups()` | partagé | Calcul pur sur la configuration. |

## Menu staff {#menu}

`F10` ou `/staff` ouvre le menu (`staff.menu`). `Staff.Open()` l'ouvre depuis le code. Aucune entrée « Retour » : Retour arrière revient à la page précédente, et ramène au menu staff depuis le Blueprint et les Peds.

| Entrée | Permission | Effet |
| --- | --- | --- |
| Blueprint | `blueprint.edit` | Ouvre l'[éditeur blueprint](/framework/blueprint/). |
| Se donner un objet | `items.give` | Liste du catalogue par pages, puis quantité (1 à 100) et **Recevoir** ; Entrée sur la quantité donne aussi l'objet. |
| Peds | `peds.use` | Ouvre le [menu des peds](#peds). |
| Personnage | `peds.use`, `character.job` ou `character.edit` | **Modifier mon personnage** (`character.edit`, GTA 5) ; **Jouer Lucia** / **Jouer Jason** (`peds.use`) ; sélecteur de job, curseur de grade, **Appliquer le job** (`character.job`). |
| Monde | `world.edit` | **Heure** (`HH:MM`), **Geler l'horloge**, **Relancer l'horloge**, sélecteur **Météo** (« Laisser le jeu décider » ou un type, les inconnus par leur hash). |
| Se téléporter | `staff.teleport` | Saisie `x y [z]` ; sans `z`, le sol est cherché. |
| Ma position | — | Position et cap affichés ; la sélection les écrit dans la console (F8) au format Lua. |

### Callbacks {#callbacks}

| Callback | Arguments | Permission | Limite | Effet |
| --- | --- | --- | --- | --- |
| `vc:staff:give` | `item`, `count` (1 à `maxStack`) | `items.give` | 4/s | `Inventory.Add` sur le personnage. |
| `vc:staff:time` | `hour` (0–23), `minute` (0–59) | `world.edit` | 2/s | `World.SetClock`. |
| `vc:staff:freeze` | `frozen` | `world.edit` | 2/s | `World.SetFrozen`. |
| `vc:staff:weather` | `name?` | `world.edit` | 2/s | `World.SetWeather` ; `nil` rend la main au jeu. |
| `vc:staff:job` | `job`, `grade` (1–20) | `character.job` | 2/s | `character:SetJob`, republie le personnage, renvoie le libellé. |
| `vc:staff:character` | `template` (`lucia`, `jason`) | `peds.use` | 1/s | `Spawn.SetModel`, enregistré sur le personnage. |
| `vc:staff:creator` | — | `character.edit` | 1/s | `Creator.Edit` : rouvre le [créateur](/framework/personnage) sur son personnage. |
| `vc:staff:teleport` | `x`, `y` (±20000), `z?` (−1000 à 5000) | `staff.teleport` | 2/s | `Spawn.Teleport`. |

Le callback client `vc:staff:effect` exécute les effets des commandes sur le jeu du joueur visé : `revive`, `heal`, `car` et `dv`. Chacun demande sa capacité de `Game.Supports` (`revive`, `vitals`, `vehicles`) : sur GTA 6, ils répondent `unsupported`.

Les refus de permission, de limite ou d'arguments arrivent au joueur par `vc:net:rejected` et s'affichent en notification (« Tu n'as pas la permission de faire ça. », « Tu vas trop vite… »).

## Commandes {#commandes}

Les commandes staff se tapent en jeu. Sans la permission, elles ne font rien. `ID` est l'ID unique du joueur visé ; `me` ou l'absence d'ID visent soi-même quand c'est permis.

| Commande | Permission | Effet |
| --- | --- | --- |
| `/id` | — | Affiche ton ID unique, ou indique qu'il sera attribué à la fin de la création du personnage. |
| `/revive [ID]` | `staff.revive` | Réanime le joueur, ou toi-même sans ID ; il est notifié. |
| `/heal [ID]` | `staff.heal` | Soigne à 100 %, ou toi-même sans ID. |
| `/goto <ID>` | `staff.teleport` | Te téléporte au joueur. |
| `/bring <ID>` | `staff.teleport` | Amène le joueur à toi. |
| `/car <modèle>` | `staff.vehicle` | Fait apparaître le véhicule et te met au volant. « Modèle inconnu : *modèle*. » sinon. |
| `/dv` | `staff.vehicle` | Supprime le véhicule où tu es, ou le plus proche (5 m). |
| `/giveitem <ID\|me> <objet> [quantité]` | `items.give` | Donne un objet, 1 par défaut. |

Depuis la console du serveur, `/revive`, `/heal` et `/giveitem` demandent un ID ; `/goto`, `/bring`, `/car` et `/dv` répondent « Commande à lancer en jeu. ». Les réponses vont dans la console pour `src` 0, en notification sinon.

### Commandes console {#console}

Ces commandes sont déclarées restreintes : elles s'utilisent depuis la console du serveur, ou depuis le jeu avec l'ACE `command.<nom>`.

| Commande | Effet |
| --- | --- |
| `vc_group <ID unique> <user\|helper\|moderator\|admin\|owner>` | Change le rang d'un joueur connecté, en mémoire, en base et dans son state bag ; le joueur est notifié. Depuis le jeu, exige aussi `staff.groups`. |
| `vc_time <heure> [minute]` | Règle l'horloge du serveur. |
| `vc_timefreeze` | Gèle ou relance l'horloge. |

Le premier fondateur se nomme ainsi : `vc_group <ID unique> owner`, l'ID étant affiché par `/id`. Ou par ACE, sans toucher à la base.

## Menu des peds {#peds}

`Peds.Open(back?)` (`peds.use`) liste les modèles du jeu choisi : les 2521 modèles de `data/peds.lua` en 9 catégories sur GTA 6, les 36 modèles de `data/gta5.lua` en 4 catégories sur GTA 5. La page racine propose Lucia et Jason (avec le modèle du jeu), une **Recherche**, puis les catégories avec leur nombre de modèles. Une catégorie ou une recherche s'affiche par pages de 99 ; la recherche ignore les espaces et s'arrête à 495 résultats. Retour arrière sur la page racine appelle `back`.

Choisir un modèle appelle `Game.Player.SetModel(model, Config.Spawn.timeouts.model)` : le modèle est appliqué **temporairement**, sans toucher au personnage enregistré. Seuls les modèles connus de la table sont acceptés ; si `Game.Can('playerModel')` est faux, le menu répond « Changement de modèle indisponible. ». Pour changer durablement de personnage, passer par Staff › Personnage.

## Ajouter une entrée au menu staff {#ajouter}

1. Déclarer la permission dans `config/permissions.lua`.
2. Côté serveur, enregistrer le callback avec `allow = Permissions.Guard('ma.permission')`, des schémas pour chaque argument et une limite `maxPerSecond`.
3. Côté client, ajouter l'entrée dans `rootPage()` sous `if Permissions.Has('ma.permission')`, puis son traitement dans `selectors` ou `handlers.onChange`.
4. Ajouter l'étape au scénario `tools/test/e2e.py` (voir [Outils](/framework/outils)).
