# Comptes, personnages et joueurs

Un joueur connecté est un `PlayerObject` qui porte son compte (`vc_users`) et son personnage courant (`vc_characters`). Les deux sont chargés avant que le joueur n'entre, sauvegardés à intervalle régulier et à la déconnexion. Tout est côté serveur ; le client ne reçoit que des state bags.

## `Database` {#database}

`oxmysql` est la seule dépendance. Sans lui, `vc_core` refuse de charger.

| Fonction | Rôle |
| --- | --- |
| `Database.Query(sql, params)` | Lignes. |
| `Database.Single(sql, params)` | Première ligne ou `nil`. |
| `Database.Scalar(sql, params)` | Première valeur. |
| `Database.Insert(sql, params)` | Identifiant inséré. |
| `Database.Update(sql, params)` | Lignes touchées. |
| `Database.Prepare(sql, params)` | Requête préparée. |
| `Database.Transaction(requêtes)` | Transaction. |
| `Database.UpdateAsync(sql, params, callback?)` | Sans attendre le résultat. |
| `Database.PrepareAsync(sql, params, callback?)` | Sans attendre le résultat. |

Les fonctions sans `Async` suspendent le thread courant.

### `Database.Migration` {#database-migration}

```lua
Database.Migration('Garage', 1, [[
    CREATE TABLE IF NOT EXISTS `vc_garages` (
        `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
]])
```

Chaque module déclare ses migrations au chargement, par propriétaire et numéro de version croissant. L'étape est une requête ou une fonction qui reçoit `Database`. Au démarrage du module `Database`, les étapes non encore appliquées s'exécutent dans l'ordre des propriétaires puis des versions, et sont notées dans `vc_migrations (owner, version, applied_at)`. Les tables se nomment `vc_<nom>`.

## `Account` {#account}

Table `vc_users` : `id`, `identifier`, `name`, `identifiers` (JSON), `group`, `position`, `metadata` (JSON), `playtime` (secondes), `ban_reason`, `banned_until`, `created_at`, `last_seen`.

| Fonction | Rôle |
| --- | --- |
| `Account.Load(identifier, nom, identifiers)` | Charge ou crée le compte, met à jour le nom, les identifiants et `last_seen`. Renvoie la table du compte, ou `nil, 'account_insert_failed'`. |
| `Account.BanMessage(compte)` | Message de bannissement si `ban_reason` est renseigné et `banned_until` absent ou futur, sinon `nil`. |
| `Account.Save(compte, attendre?)` | Nom, groupe, métadonnées et temps de jeu. |
| `Account.SetGroup(idCompte, groupe)` | Groupe seul, sans attendre. |

Le compte en mémoire expose `id`, `identifier`, `name`, `group`, `metadata`, `playtime`, `banReason` et `bannedUntil`.

L'identifiant du compte est le premier trouvé dans l'ordre de `Config.Player.identifiers` : `license2`, `license`, `fivem`, `discord`, `steam`. Les autres sont conservés dans `identifiers`. Bannir se fait aujourd'hui en base, en remplissant `ban_reason` et éventuellement `banned_until` (timestamp Unix).

## `Character` {#character}

Table `vc_characters` : `id`, `user_id` (clé étrangère vers `vc_users`, suppression en cascade), `first_name`, `last_name`, `model`, `job`, `grade`, `position` (JSON), `metadata` (JSON), `created_at`, `last_played`.

`config/character.lua` :

```lua
ViceCountry.Config.Character = {
    templates = {
        lucia = { label = 'Lucia', firstName = 'Lucia', lastName = 'Caminos', model = 'player_story000_00' },
        jason = { label = 'Jason', firstName = 'Jason', lastName = 'Duval', model = 'player_story000_01' }
    },
    order = { 'lucia', 'jason' },
    default = 'lucia',
    defaultJob = 'unemployed'
}
```

| Fonction | Rôle |
| --- | --- |
| `Character.Template(clé?)` | Modèle de personnage, `default` si la clé est inconnue. |
| `Character.LoadFor(idCompte)` | Dernier personnage joué du compte, ou un nouveau personnage créé depuis `default`. |
| `Character.Save(personnage, attendre?)` | Modèle, job, grade, position, métadonnées et `last_played`. |

### `CharacterObject` {#characterobject}

| Membre | Rôle |
| --- | --- |
| `id`, `userId`, `firstName`, `lastName`, `model`, `job`, `grade`, `position`, `metadata` | Données chargées. Un job inconnu de `data/jobs.lua` retombe sur `defaultJob`. |
| `:FullName()` | `Lucia Caminos`. |
| `:Get(clé)`, `:Set(clé, valeur)` | Métadonnées libres, sauvegardées en JSON. |
| `:SetJob(job, grade)` | `true`, ou `false, 'unknown_job'` / `'invalid_grade'`. Le grade va de 1 au nombre de grades du job. |
| `:JobLabel()` | `Police de Vice City · Officier`. |
| `:Public()` | `{ id, name, job, grade, model }`, publié au client. |

La création de personnage viendra plus tard : pour l'instant chaque compte reçoit Lucia à sa première connexion, et le staff peut passer à Jason (voir [Spawn](/framework/core/spawn)).

## `Player` côté serveur {#player-serveur}

### Connexion

1. `playerConnecting` : le joueur patiente si le serveur démarre encore (`connectReadyTimeoutMs`), puis son compte est chargé. Refus si aucun identifiant n'est reconnu, si le compte est déjà connecté, s'il est banni ou si la base échoue.
2. `playerJoining` : le compte chargé est rattaché à la nouvelle source, le personnage est chargé ou créé, le groupe est publié dans le state bag `vc:group` et le personnage dans `vc:character`, puis les hooks `OnLoaded` s'exécutent.
3. Le client appelle le callback `vc:player:ready` avec `{ inWorld }` une fois ses modules démarrés et son ped présent : les hooks `OnClientReady` s'exécutent. C'est là que le [spawn](/framework/core/spawn) automatique, l'envoi des points d'interaction et l'état du [monde](/framework/core/monde) démarrent.

Si `vc_core` redémarre avec des joueurs en ligne, ils sont rechargés un par un au démarrage du module.

### `PlayerObject` {#playerobject}

| Membre | Rôle |
| --- | --- |
| `source`, `account`, `character`, `identifier`, `name` | Identité. |
| `inWorld`, `clientReady` | Le ped est en jeu ; le client a confirmé son démarrage. |
| `:Emit(nom, ...)` | `Net.Emit` vers ce joueur. |
| `:Kick(raison?)` | Déconnecte. |
| `:Can(permission)` | `Permissions.Has(source, permission)`. |
| `:Notify(texte, type?)` | Notification à l'écran. |
| `:Coords()` | `x, y, z` du ped, ou `nil`. |
| `:ReadPosition()` | Relit la position du ped dans `character.position` si le joueur est en jeu, puis la renvoie. |
| `:SetGroup(groupe)` | Change le groupe en mémoire, en base et dans le state bag. |
| `:PublishCharacter()` | Republie `vc:character` après un changement de job ou de modèle. |
| `:Save(attendre?)` | Temps de jeu, position, compte et personnage. |

### Fonctions du module {#player-fonctions}

| Fonction | Rôle |
| --- | --- |
| `Player.Get(src)` | Joueur chargé, ou `nil`. |
| `Player.GetByIdentifier(identifier)`, `Player.GetByCharacter(idPersonnage)` | Autres index. |
| `Player.Count()`, `Player.All()` | Nombre, et itérateur `for src, player in Player.All()`. |
| `Player.OnLoaded(fn)` | `fn(player)` quand compte et personnage sont chargés. |
| `Player.OnClientReady(fn)` | `fn(player, info)` quand le client est prêt ; `info.inWorld` vaut `true` après un redémarrage de `vc_core`. |
| `Player.OnDropped(fn)` | `fn(player, raison)` après la sauvegarde de déconnexion. |
| `Player.SaveAll(attendre?)` | Sauvegarde tout le monde ; appelé à l'arrêt de la ressource et à l'extinction txAdmin. |

`config/player.lua` :

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `identifiers` | `license2, license, fivem, discord, steam` | Ordre de préférence de l'identifiant du compte. |
| `connectReadyTimeoutMs` | `60000` | Attente maximale d'un joueur pendant le démarrage. |
| `saveIntervalMs` | `300000` | Intervalle entre deux sauvegardes d'un joueur, étalées entre les joueurs. |
| `savesPerSecond` | `10` | Sauvegardes maximales par seconde. |

## `Player` côté client {#player-client}

| Fonction | Rôle |
| --- | --- |
| `Player.IsInWorld()` | State bag local `vc:inWorld`, posé par le spawn. |
| `Player.SetInWorld(valeur)` | Réservé au spawn. |
| `Player.Character()` | State bag `vc:character` : `{ id, name, job, grade, model }`, ou `nil` avant le chargement. |

Au démarrage, le client attend son ped jusqu'à 60 s, puis appelle `vc:player:ready`. Si le serveur répond `not_ready`, il réessaie toutes les 2 s, trente fois au plus.

## `Permissions` {#permissions}

`config/permissions.lua` définit des groupes ordonnés et des règles : une permission est accordée à partir d'un groupe.

| Groupe | Niveau | Libellé |
| --- | --- | --- |
| `user` | 0 | Joueur |
| `helper` | 1 | Helper |
| `moderator` | 2 | Modérateur |
| `admin` | 3 | Administrateur |
| `owner` | 4 | Fondateur |

| Permission | Groupe minimal |
| --- | --- |
| `staff.menu` | helper |
| `staff.teleport`, `peds.use`, `world.edit` | moderator |
| `items.give`, `items.bind`, `character.job`, `blueprint.edit`, `blueprint.test` | admin |
| `staff.groups` | owner |

Une permission peut aussi venir d'un ACE Cfx : `add_ace group.admin vc.blueprint.edit allow`. Le préfixe `vc` est `Config.Permissions.ace`.

| Fonction | Côté | Rôle |
| --- | --- | --- |
| `Permissions.STATE` | partagé | `'vc:group'`, le state bag répliqué qui porte le groupe. |
| `Permissions.IsGroup(groupe)` | partagé | Le groupe existe. |
| `Permissions.Level(groupe)` | partagé | Niveau, 0 si inconnu. |
| `Permissions.Allows(groupe, permission)` | partagé | Règle du fichier de configuration seulement. |
| `Permissions.Groups()` | partagé | Liste `{ id, level, label }` triée par niveau. |
| `Permissions.GroupOf(src)` | serveur | Groupe courant, `user` par défaut. |
| `Permissions.SetGroup(src, groupe)` | serveur | Écrit le state bag ; `false, 'unknown_group'` sinon. |
| `Permissions.Has(src, permission)` | serveur | Console toujours autorisée ; sinon règle du groupe ou ACE `vc.<permission>`. |
| `Permissions.Guard(permission)` | serveur | `function(src)` à passer en option `allow`. |
| `Permissions.Group()`, `Permissions.Has(permission)` | client | Lecture du state bag, pour composer les menus. Le serveur revérifie toujours. |

`vc_group <id joueur> <groupe>` change le groupe d'un joueur connecté. Depuis la console, la commande est toujours acceptée ; en jeu, elle demande `staff.groups` et l'ACE `command.vc_group`.
