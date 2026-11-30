# Comptes et ID unique

Un compte Vice Country est identifié par **Discord**. Son Steam y est relié automatiquement, et sert de relais quand Discord est en panne. Le numéro du compte est l'**ID unique** du joueur : il ne change jamais et toutes les commandes staff le visent. Le code est dans `core/account/server/account.lua` et `core/player/server/player.lua`.

## Connexion {#connexion}

À `playerConnecting`, le serveur lit les identifiants du joueur et ne garde que `discord` et `steam`.

| Situation | Effet |
| --- | --- |
| Discord présent | Le compte est cherché par Discord. S'il existe et n'a pas encore de Steam, le Steam du joueur y est relié, sauf s'il appartient déjà à un autre compte. |
| Discord absent, Steam présent, Discord en panne | Le compte est cherché par Steam. Seuls les comptes déjà reliés entrent ; sinon la connexion est refusée. |
| Discord absent dans tous les autres cas | Connexion refusée, avec la marche à suivre. |
| Compte déjà connecté | Connexion refusée : « Ce compte est déjà connecté au serveur. » |
| Compte banni | Connexion refusée avec la durée et la raison (`ban_reason`, `banned_until`). |

| Message affiché | Cause |
| --- | --- |
| « Lie ton compte Discord à FiveM (Paramètres › Comptes), garde Discord ouvert, puis reconnecte-toi. » | Aucun identifiant Discord, et pas de relais Steam possible. |
| « Discord est en panne et ton Steam n'est relié à aucun compte. Réessaie quand Discord sera rétabli. » | Relais Steam demandé pour un Steam inconnu. |

### Relais Steam {#relais-steam}

`Account.IsDiscordDown()` décide si le relais Steam est ouvert :

1. Un serveur en `sv_lan` est toujours considéré comme sans Discord : Steam est accepté.
2. Sinon, le serveur interroge `discordstatus.com` (`Config.Player.discordStatusUrl`), avec un délai de `discordStatusTimeoutMs` (5 s). Discord est en panne si l'indicateur de la page de statut existe et ne vaut pas `none`.
3. La réponse est gardée `discordStatusCacheMs` (une minute).

Aucune boucle : la vérification n'a lieu que quand un joueur arrive sans Discord. Une panne détectée est journalisée.

## Enregistrement différé {#enregistrement}

Rien n'est écrit en base à la connexion. Un nouveau joueur reçoit un compte et un personnage **en mémoire** (`PlayerObject:IsNew()` vaut `true`) ; ils sont insérés par `PlayerObject:Persist()` :

- à la validation du [créateur de personnage](/framework/personnage), sur GTA 5 ;
- au premier spawn (`Spawn.Player`), quand il n'y a pas de créateur.

Un joueur qui quitte avant ne laisse aucune ligne. Tant que le personnage n'est pas enregistré :

| Fonctionnalité | Réponse |
| --- | --- |
| Actions du blueprint (`Blueprint.Run`) | « Termine d'abord la création de ton personnage. » |
| Ouvrir l'inventaire, utiliser ou donner un objet | Même message. |
| Sauvegarde périodique et de déconnexion | Rien n'est écrit. |
| `/id` | « Ton ID unique sera attribué à la fin de la création du personnage. » |

## ID unique {#id-unique}

L'ID unique est `account.id`, le numéro de la ligne `vc_users`. Il est attribué à l'enregistrement du compte, puis :

- publié au client dans le state bag répliqué `vc:uid` ;
- indexé par `Player.GetByUid(uid)` côté serveur ;
- affiché au joueur par `/id`.

Les commandes staff (`/revive`, `/heal`, `/goto`, `/bring`, `/giveitem`, `vc_group`) visent cet ID, jamais l'ID de session (`source`). Voir [Staff et administration](/framework/admin#commandes).

```lua
local Player <const> = ViceCountry.Player

local target <const> = Player.GetByUid(42)
if target then target:Notify('Bonjour.', 'info') end
```

## Rangs {#rangs}

Le rang d'un compte est la colonne `group` de `vc_users`, publié dans le state bag `vc:group`. Il peut aussi venir d'un ACE, sans toucher à la base :

```cfg
add_ace group.admin vc.group.owner allow
add_principal identifier.discord:<id> group.admin
```

À la connexion, `Permissions.AceGroup(src)` cherche le plus haut rang dont le joueur a l'ACE `vc.group.<rang>`. Le joueur prend le plus haut entre ce rang et celui enregistré ; la base n'est pas modifiée. `vc_group <ID unique> <rang>` change le rang enregistré.

Une permission isolée peut aussi être donnée par ACE : `add_ace group.admin vc.blueprint.edit allow`. Voir [Permissions](/framework/core/joueur#permissions).

## Migration des anciens comptes {#migration}

La migration `Account` 2 passe la table `vc_users` à Discord et Steam :

1. Supprime les comptes dont l'identifiant n'est pas un Discord (et leurs personnages, par la clé étrangère en cascade).
2. Renomme `identifier` en `discord`, ajoute la colonne `steam`, avec un index unique sur chacune.

::: warning
Sur une base créée avant `vc_core` 0.7.0, les comptes identifiés par licence sont donc perdus au premier démarrage.
:::

## Configuration {#configuration}

`config/player.lua` :

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `discordStatusUrl` | `https://discordstatus.com/api/v2/summary.json` | Page de statut interrogée pour le relais Steam. |
| `discordStatusTimeoutMs` | `5000` | Délai maximal de la requête. |
| `discordStatusCacheMs` | `60000` | Durée pendant laquelle la réponse est gardée. |
| `connectReadyTimeoutMs` | `60000` | Attente maximale d'un joueur pendant le démarrage du serveur. |
| `saveIntervalMs` | `300000` | Intervalle entre deux sauvegardes d'un joueur, étalées entre les joueurs. |
| `savesPerSecond` | `10` | Sauvegardes maximales par seconde. |
