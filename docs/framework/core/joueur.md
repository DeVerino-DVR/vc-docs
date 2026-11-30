# Comptes, personnages et joueurs

Un joueur connecté est un `PlayerObject` qui porte son compte (`vc_users`) et son personnage courant (`vc_characters`). Les deux sont chargés avant que le joueur n'entre, mais un nouveau joueur n'est écrit en base qu'à la validation du créateur ou à son premier spawn. Tout est côté serveur ; le client ne reçoit que des state bags. Le fonctionnement des comptes Discord, du relais Steam et de l'ID unique est décrit dans [Comptes et ID unique](/framework/core/comptes) ; les requêtes SQL dans [Base de données](/framework/core/database).

## `Account` {#account}

| Fonction | Rôle |
| --- | --- |
| `Account.Load(identité, nom, identifiants)` | `identité` vaut `{ discord, steam }`. Charge le compte par Discord (et y relie Steam s'il manque), ou par Steam seul en relais. Un compte inconnu est renvoyé **en mémoire**, sans `id`. Renvoie `nil, 'steam_unlinked'` si le relais Steam ne trouve aucun compte. |
| `Account.Create(compte, identifiants)` | Insère le compte s'il n'a pas d'`id` ; `false, 'account_insert_failed'` en cas d'échec. Le Steam n'est gardé que s'il n'appartient à aucun autre compte. |
| `Account.IsDiscordDown()` | `true` en `sv_lan`, ou si la page de statut de Discord signale une panne (réponse gardée une minute). |
| `Account.BanMessage(compte)` | Message de bannissement si `ban_reason` est renseigné et `banned_until` absent ou futur, sinon `nil`. |
| `Account.Save(compte, attendre?)` | Nom, rang, métadonnées et temps de jeu ; `false` si le compte n'est pas enregistré. |
| `Account.SetGroup(idCompte, rang)` | Rang seul, sans attendre ; ignoré sans `id`. |

Le compte en mémoire expose `id` (l'ID unique), `discord`, `steam`, `identifier` (Discord, ou Steam en relais), `name`, `group`, `metadata`, `playtime`, `banReason` et `bannedUntil`.

## `Character` {#character}

`config/character.lua` :

```lua
ViceCountry.Config.Character = {
    templates = {
        lucia = { label = 'Lucia', firstName = 'Lucia', lastName = 'Caminos', model = { gta5 = 'mp_f_freemode_01', gta6 = 'player_story000_00' } },
        jason = { label = 'Jason', firstName = 'Jason', lastName = 'Duval', model = { gta5 = 'mp_m_freemode_01', gta6 = 'player_story000_01' } }
    },
    order = { 'lucia', 'jason' },
    default = 'lucia',
    creator = true,
    defaultJob = 'unemployed'
}
```

Le modèle d'un template est choisi par `Target.Pick` selon le jeu. `creator` ouvre le [créateur de personnage](/framework/personnage) au premier spawn sur GTA 5.

| Fonction | Rôle |
| --- | --- |
| `Character.Template(clé?)` | Modèle de personnage, `default` si la clé est inconnue. |
| `Character.LoadFor(idCompte)` | Dernier personnage joué du compte, ou un nouveau personnage en mémoire créé depuis `default`. |
| `Character.Create(personnage, idCompte)` | Insère le personnage s'il n'a pas d'`id` ; `false, 'character_insert_failed'` en cas d'échec. |
| `Character.Save(personnage, attendre?)` | Nom, modèle, job, grade, position, métadonnées et `last_played` ; `false` si le personnage n'est pas enregistré. |

### `CharacterObject` {#characterobject}

| Membre | Rôle |
| --- | --- |
| `id`, `userId`, `firstName`, `lastName`, `model`, `job`, `grade`, `position`, `metadata` | Données chargées. Un job inconnu de `data/jobs.lua` retombe sur `defaultJob`. `id` est `nil` tant que le personnage n'est pas enregistré. |
| `:FullName()` | `Lucia Caminos`. |
| `:SetName(prénom, nom)` | Utilisé par le créateur. |
| `:Get(clé)`, `:Set(clé, valeur)` | Métadonnées libres, sauvegardées en JSON. Le créateur y range `appearance`. |
| `:SetJob(job, grade)` | `true`, ou `false, 'unknown_job'` / `'invalid_grade'`. Le grade va de 1 au nombre de grades du job. |
| `:JobLabel()` | `Police de Vice City · Officier`. |
| `:Public()` | `{ id, name, job, grade, model }`, publié au client. |

## `Player` côté serveur {#player-serveur}

### Connexion

1. `playerConnecting` : le joueur patiente si le serveur démarre encore (`connectReadyTimeoutMs`), puis son compte est chargé par Discord ou Steam. Refus sans Discord (hors relais Steam), si le compte est déjà connecté, s'il est banni ou si la base échoue. Voir [Comptes](/framework/core/comptes#connexion).
2. `playerJoining` : le compte chargé est rattaché à la nouvelle source et le personnage est chargé, ou préparé en mémoire. Le rang est publié dans `vc:group` (le plus haut entre le rang enregistré et l'ACE `vc.group.<rang>`), le personnage dans `vc:character`, l'ID unique dans `vc:uid` s'il existe. Les hooks `OnLoaded` s'exécutent seulement pour un personnage enregistré.
3. Le client appelle le callback `vc:player:ready` avec `{ inWorld }` une fois ses modules démarrés et son ped présent : les hooks `OnClientReady` s'exécutent. C'est là que le [spawn](/framework/core/spawn) automatique (ou le créateur), l'envoi des points d'interaction et l'état du [monde](/framework/core/monde) démarrent.

Si `vc_core` redémarre avec des joueurs en ligne, ils sont rechargés un par un au démarrage du module.

### `PlayerObject` {#playerobject}

| Membre | Rôle |
| --- | --- |
| `source`, `account`, `character`, `identifier`, `name` | Identité. L'ID unique est `account.id`. |
| `inWorld`, `clientReady` | Le ped est en jeu ; le client a confirmé son démarrage. |
| `:IsNew()` | Le personnage n'est pas encore enregistré. |
| `:Persist()` | Enregistre le compte puis le personnage s'ils sont nouveaux, publie `vc:uid`, puis lance les hooks `OnLoaded`. Renvoie `true`, ou `false, raison`. Appelé par le créateur et par `Spawn.Player`. |
| `:Emit(nom, ...)` | `Net.Emit` vers ce joueur. |
| `:Kick(raison?)` | Déconnecte. |
| `:Can(permission)` | `Permissions.Has(source, permission)`. |
| `:Notify(texte, type?)` | Notification à l'écran. |
| `:Coords()` | `x, y, z` du ped, ou `nil`. |
| `:ReadPosition()` | Relit la position du ped dans `character.position` si le joueur est en jeu, puis la renvoie. |
| `:SetGroup(rang)` | Change le rang en mémoire, en base et dans le state bag. |
| `:PublishCharacter()` | Republie `vc:character` après un changement de nom, de job ou de modèle. |
| `:Save(attendre?)` | Temps de jeu, position, compte et personnage ; ne fait rien pour un personnage non enregistré. |

### Fonctions du module {#player-fonctions}

| Fonction | Rôle |
| --- | --- |
| `Player.Get(src)` | Joueur chargé, ou `nil`. |
| `Player.GetByUid(uid)` | Joueur connecté par son ID unique. |
| `Player.GetByIdentifier(identifier)`, `Player.GetByCharacter(idPersonnage)` | Autres index. |
| `Player.Count()`, `Player.All()` | Nombre, et itérateur `for src, player in Player.All()`. |
| `Player.OnLoaded(fn)` | `fn(player)` quand compte et personnage sont chargés et enregistrés. |
| `Player.OnClientReady(fn)` | `fn(player, info)` quand le client est prêt ; `info.inWorld` vaut `true` après un redémarrage de `vc_core`. |
| `Player.OnDropped(fn)` | `fn(player, raison)` après la sauvegarde de déconnexion, pour un personnage enregistré. |
| `Player.SaveAll(attendre?)` | Sauvegarde tout le monde ; appelé à l'arrêt de la ressource et à l'extinction txAdmin. |

La sauvegarde périodique (tâche `player:save`) passe toutes les `saveIntervalMs`, `savesPerSecond` joueurs au plus. Les réglages de `config/player.lua` sont dans [Comptes et ID unique](/framework/core/comptes#configuration).

## `Player` côté client {#player-client}

| Fonction | Rôle |
| --- | --- |
| `Player.IsInWorld()` | State bag local `vc:inWorld`, posé par le spawn. |
| `Player.SetInWorld(valeur)` | Réservé au spawn. |
| `Player.Character()` | State bag `vc:character` : `{ id, name, job, grade, model }`, ou `nil` avant le chargement. |

Au démarrage, le client attend son ped jusqu'à 60 s, puis appelle `vc:player:ready`. Si le serveur répond `not_ready`, il réessaie toutes les 2 s, trente fois au plus.

## `Permissions` {#permissions}

`config/permissions.lua` définit des rangs ordonnés et des règles : une permission est accordée à partir d'un rang.

| Rang | Niveau | Libellé |
| --- | --- | --- |
| `user` | 0 | Joueur |
| `helper` | 1 | Helper |
| `moderator` | 2 | Modérateur |
| `admin` | 3 | Administrateur |
| `owner` | 4 | Fondateur |

| Permission | Rang minimal |
| --- | --- |
| `staff.menu`, `staff.revive`, `staff.heal` | helper |
| `staff.teleport`, `staff.vehicle`, `peds.use`, `world.edit` | moderator |
| `items.give`, `items.bind`, `character.job`, `character.edit`, `blueprint.edit`, `blueprint.test` | admin |
| `staff.groups` | owner |

Une permission peut aussi venir d'un ACE Cfx : `add_ace group.admin vc.blueprint.edit allow`. Un rang entier vient de l'ACE `vc.group.<rang>`. Le préfixe `vc` est `Config.Permissions.ace`.

| Fonction | Côté | Rôle |
| --- | --- | --- |
| `Permissions.STATE` | partagé | `'vc:group'`, le state bag répliqué qui porte le rang. |
| `Permissions.IsGroup(rang)` | partagé | Le rang existe. |
| `Permissions.Level(rang)` | partagé | Niveau, 0 si inconnu. |
| `Permissions.Allows(rang, permission)` | partagé | Règle du fichier de configuration seulement. |
| `Permissions.Groups()` | partagé | Liste `{ id, level, label }` triée par niveau. |
| `Permissions.GroupOf(src)` | serveur | Rang courant, `user` par défaut. |
| `Permissions.SetGroup(src, rang)` | serveur | Écrit le state bag ; `false, 'unknown_group'` sinon. |
| `Permissions.AceGroup(src)` | serveur | Le plus haut rang dont le joueur a l'ACE `vc.group.<rang>`, ou `nil`. |
| `Permissions.Has(src, permission)` | serveur | Console toujours autorisée ; sinon règle du rang ou ACE `vc.<permission>`. |
| `Permissions.Guard(permission)` | serveur | `function(src)` à passer en option `allow`. |
| `Permissions.Group()`, `Permissions.Has(permission)` | client | Lecture du state bag, pour composer les menus. Le serveur revérifie toujours. |

`vc_group <ID unique> <rang>` change le rang d'un joueur connecté. Depuis la console, la commande est toujours acceptée ; en jeu, elle demande `staff.groups` et l'ACE `command.vc_group`.
