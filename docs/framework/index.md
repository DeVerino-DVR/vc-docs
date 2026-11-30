# Vue d'ensemble

Tout ce que le framework expose vit sous la globale `ViceCountry`. Il n'y a aucun export : un nouveau fichier du framework capture les services dont il a besoin en tête de fichier et les appelle directement.

```lua
local Inventory <const> = ViceCountry.Inventory
local Notify <const> = ViceCountry.Notify
```

## Services

| Domaine | Services | Page |
| --- | --- | --- |
| Noyau | `ViceCountry.Module`, `Class`, `IsReady`, `OnReady` · `Log` · `Utils` · `Schema` · `Scheduler` · `Hash` · `Grid` · `Payload` · `Config` · `Data` | [Démarrage et modules](/framework/core/runtime) |
| Réseau | `Net` · `Callback` · `Notify.Call` | [Réseau et callbacks](/framework/core/reseau) |
| Joueurs | `Database` · `Account` · `Character` · `Player` · `Permissions` | [Joueurs et permissions](/framework/core/joueur) |
| Spawn | `Spawn` | [Spawn](/framework/core/spawn) |
| Monde | `World` | [Monde](/framework/core/monde) |
| Jeu | `Game`, `Game.Entity`, `Game.Player`, `Game.Streaming`, `Game.World`, `Game.Supports` · `Natives` | [Couche GTA 6](/framework/game/) |
| Objets | `Items` · `Inventory` · `Storage` | [Objets, inventaires et coffres](/framework/items/) |
| Blueprint | `Blueprint` · `Blueprint.Fields` · `Blueprint.Form` · `BlueprintEditor` | [Blueprint](/framework/blueprint/) |
| Interface | `UI` · `Notify` · `Prompt` · `Lockpick` | [Interface NUI](/framework/ui/) |
| Menus | `Menu` | [Menus](/framework/ui/menu) |
| Admin | `Staff` · `Peds` | [Menu staff et peds](/framework/admin) |
| Outils | lint, scénario de test, générateurs | [Outils](/framework/outils) |

## Événements réseau

| Événement | Sens | Rôle |
| --- | --- | --- |
| `vc:net:rejected` | serveur → client | Refus d'un envoi : raison, référence, limites. Affiché par `Notify`. |
| `vc:net:transfer:start` · `vc:net:transfer:chunk` | serveur → client | Transfert découpé d'une charge trop volumineuse (`Net.EmitLarge`). |
| `vc:callback:request` · `vc:callback:response` | client → serveur → client | Callbacks du client vers le serveur. |
| `vc:callback:client:request` · `vc:callback:client:response` | serveur → client → serveur | Callbacks du serveur vers un client. |
| `vc:notify` | serveur → client | Notification. |
| `vc:world:state` | serveur → client | Horloge, vitesse, gel, date et météo. |
| `vc:inventory:changed` | serveur → client | Un inventaire observé a changé. |
| `vc:storage:open` | serveur → client | Ouvre le menu d'un coffre avec les deux inventaires. |
| `vc:blueprint:points` · `vc:blueprint:point` | serveur → client | Liste complète des points à la connexion, puis chaque point modifié. |
| `vc:blueprint:use` | client → serveur | Le joueur appuie sur la touche d'interaction près d'un point. |

## Callbacks

Le client appelle le serveur avec `Callback.Await` ou `Notify.Call` ; le serveur appelle un client avec `Callback.AwaitClient`.

| Callback | Permission | Rôle |
| --- | --- | --- |
| `vc:player:ready` | — | Le client est prêt ; déclenche `Player.OnClientReady`. |
| `vc:world:state` | — | État du monde. |
| `vc:inventory:mine` | — | Instantané de l'inventaire du personnage. |
| `vc:items:use` · `vc:items:drop` | — | Utiliser ou jeter un objet. |
| `vc:items:bindings` · `vc:items:bind` | `items.bind` | Lire et modifier les objets liés à une action. |
| `vc:storage:move` · `vc:storage:view` · `vc:storage:close` | — | Déposer ou retirer, relire, fermer un coffre ouvert. |
| `vc:blueprint:catalog` · `list` · `get` · `create` · `set` · `type` · `duplicate` · `delete` · `point:create` | `blueprint.edit` | Éditeur de blueprint. |
| `vc:blueprint:test` | `blueprint.test` | Exécuter une action sur soi. |
| `vc:staff:give` | `items.give` | Se donner un objet. |
| `vc:staff:time` · `vc:staff:freeze` · `vc:staff:weather` | `world.edit` | Heure, gel de l'horloge, météo. |
| `vc:staff:job` | `character.job` | Job et grade du personnage. |
| `vc:staff:character` | `peds.use` | Jouer Lucia ou Jason. |
| `vc:staff:teleport` | `staff.teleport` | Se téléporter. |

| Callback client | Appelé par | Rôle |
| --- | --- | --- |
| `vc:spawn:run` · `vc:spawn:teleport` · `vc:spawn:model` | `Spawn` | Apparition, téléportation, changement de modèle. |
| `vc:lockpick:play` | action `lockpick` | Mini-jeu de crochetage. |
| `vc:blueprint:effect` | action `wanted` | Effet côté client (`Blueprint.Effect`). |

## State bags

| Clé | Porté par | Contenu |
| --- | --- | --- |
| `vc:group` | joueur, répliqué | Rang : `user`, `helper`, `moderator`, `admin`, `owner`. |
| `vc:character` | joueur, répliqué | `{ id, name, job, grade, model }` du personnage. |
| `vc:inWorld` | joueur local, non répliqué | `true` après la première apparition. |

## Tables SQL

| Table | Contenu |
| --- | --- |
| `vc_migrations` | Migrations appliquées, par propriétaire et version. |
| `vc_users` | Comptes : identifiant, rang, métadonnées, temps de jeu, bannissement. |
| `vc_characters` | Personnages : nom, modèle, job, grade, position, métadonnées. |
| `vc_inventories` | Inventaires par propriétaire : `character:<id>`, `storage:<action>[:<personnage>]`. |
| `vc_item_actions` | Objets liés à une action et quantité consommée. |
| `vc_blueprint_actions` · `vc_blueprint_conditions` · `vc_blueprint_points` | Entités du blueprint : nom, type, réglages JSON, auteur. |

## Commandes et touches

| Commande | Touche | Côté | Effet |
| --- | --- | --- | --- |
| `+vc_interact` | `E` | client | Interagir avec le point le plus proche. |
| `/inventaire` | `F2` | client | Inventaire. |
| `/staff` | `F10` | client | Menu staff (`staff.menu`). |
| `vc_group <id> <rang>` | — | console | Changer le rang d'un joueur connecté. |
| `vc_time <h> [min]` · `vc_timefreeze` | — | console | Heure du serveur, gel de l'horloge. |
| `/vc_coords` · `/vc_tp x y [z] [cap]` · `/vc_menu` | — | client, debug | Position, téléportation, menu de démonstration. Avec `setr vc_debug true`. |
