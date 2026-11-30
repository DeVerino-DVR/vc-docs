# Vue d'ensemble

Tout ce que le framework expose vit sous la globale `ViceCountry`. Il n'y a aucun export : un nouveau fichier du framework capture les services dont il a besoin en tête de fichier et les appelle directement.

```lua
local Inventory <const> = ViceCountry.Inventory
local Notify <const> = ViceCountry.Notify
```

## Services

| Domaine | Services | Page |
| --- | --- | --- |
| Noyau | `ViceCountry.Module`, `Class`, `IsReady`, `OnReady` · `Log` · `Utils` · `Schema` · `Scheduler` · `Hash` · `Grid` · `Payload` · `Target` · `Config` · `Data` | [Démarrage et modules](/framework/core/runtime) |
| Réseau | `Net` · `Callback` · `Notify.Call` | [Réseau et callbacks](/framework/core/reseau) |
| Comptes | `Account` · ID unique · relais Steam | [Comptes et ID unique](/framework/core/comptes) |
| Joueurs | `Account` · `Character` · `Player` · `Permissions` | [Comptes, personnages et joueurs](/framework/core/joueur) |
| Base de données | `Database` · `Database.Accounts`, `Characters`, `Inventories`, `ItemActions`, `Blueprint` | [Base de données](/framework/core/database) |
| Spawn | `Spawn` | [Spawn](/framework/core/spawn) |
| Monde | `World` | [Monde](/framework/core/monde) |
| Jeu | `Game`, `Game.Entity`, `Game.Player`, `Game.Streaming`, `Game.World`, `Game.Appearance`, `Game.Studio`, `Game.Animation`, `Game.Vehicle`, `Game.Controls`, `Game.Screen`, `Game.Supports` · `Natives` | [Couche du jeu](/framework/game/) |
| Personnage | `Creator` | [Créateur de personnage](/framework/personnage) |
| Objets | `Items` · `Inventory` · `InventorySession` · `Ground` · `Storage` | [Objets, inventaires et coffres](/framework/items/) |
| Blueprint | `Blueprint` · `Blueprint.Fields` · `Blueprint.Form` · `BlueprintEditor` | [Blueprint](/framework/blueprint/) |
| Animations | `Emotes` | [Animations](/framework/animations) |
| Interface | `UI` · `Notify` · `Prompt` · `Progress` · `Lockpick` | [Interface NUI](/framework/ui/) |
| Menus | `Menu` | [Menus](/framework/ui/menu) |
| Admin | `Staff` · `Peds` | [Staff et administration](/framework/admin) |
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
| `vc:creator:open` | serveur → client | Ouvre le créateur de personnage (GTA 5). |
| `vc:inventory:open` | serveur → client | Ouvre la vue inventaire sur un coffre (action « Ouvrir un coffre »). |
| `vc:inventory:update` | serveur → client | Nouvel état d'un ou des deux inventaires affichés. |
| `vc:inventory:close` | serveur → client | Ferme la vue inventaire (joueur trop loin). |
| `vc:inventory:notify` | serveur → client | Objet reçu ou retiré : `item`, quantité signée. |
| `vc:blueprint:points` · `vc:blueprint:point` | serveur → client | Liste complète des points à la connexion, puis chaque point modifié. |
| `vc:blueprint:use` | client → serveur | Le joueur appuie sur la touche d'interaction près d'un point. |

## Callbacks

Le client appelle le serveur avec `Callback.Await` ou `Notify.Call` ; le serveur appelle un client avec `Callback.AwaitClient`.

| Callback | Permission | Rôle |
| --- | --- | --- |
| `vc:player:ready` | — | Le client est prêt ; déclenche `Player.OnClientReady`. |
| `vc:world:state` | — | État du monde. |
| `vc:creator:finish` | — | Valide le créateur : prénom, nom, sexe, apparence. |
| `vc:inventory:open` · `move` · `use` · `give` · `close` | — | Inventaire : ouvrir sur le sol, déplacer une case, utiliser, donner, fermer. |
| `vc:items:bindings` · `vc:items:bind` | `items.bind` | Lire et modifier les objets liés à une action. |
| `vc:blueprint:catalog` · `list` · `get` · `create` · `set` · `type` · `duplicate` · `delete` · `point:create` | `blueprint.edit` | Éditeur de blueprint. |
| `vc:blueprint:test` | `blueprint.test` | Exécuter une action sur soi. |
| `vc:staff:give` | `items.give` | Se donner un objet. |
| `vc:staff:time` · `vc:staff:freeze` · `vc:staff:weather` | `world.edit` | Heure, gel de l'horloge, météo. |
| `vc:staff:job` | `character.job` | Job et grade du personnage. |
| `vc:staff:character` | `peds.use` | Jouer Lucia ou Jason. |
| `vc:staff:creator` | `character.edit` | Rouvrir le créateur sur son personnage. |
| `vc:staff:teleport` | `staff.teleport` | Se téléporter. |

| Callback client | Appelé par | Rôle |
| --- | --- | --- |
| `vc:spawn:run` · `vc:spawn:teleport` · `vc:spawn:model` | `Spawn` | Apparition, téléportation, changement de modèle. |
| `vc:lockpick:play` | action `lockpick` | Mini-jeu de crochetage. |
| `vc:blueprint:effect` | actions du blueprint | Effet côté client (`Blueprint.Effect`) : niveau de recherche, barre de progression, confirmation, santé, armure, point GPS, animation. |
| `vc:staff:effect` | commandes staff | `revive`, `heal`, `car`, `dv`. |

## State bags

| Clé | Porté par | Contenu |
| --- | --- | --- |
| `vc:group` | joueur, répliqué | Rang : `user`, `helper`, `moderator`, `admin`, `owner`. |
| `vc:uid` | joueur, répliqué | ID unique : le numéro du compte, une fois le compte enregistré. |
| `vc:character` | joueur, répliqué | `{ id, name, job, grade, model }` du personnage. |
| `vc:inWorld` | joueur local, non répliqué | `true` après la première apparition. |

## Tables SQL

| Table | Contenu |
| --- | --- |
| `vc_migrations` | Migrations appliquées, par propriétaire et version. |
| `vc_users` | Comptes : Discord, Steam, nom, rang, métadonnées, temps de jeu, bannissement. |
| `vc_characters` | Personnages : nom, modèle, job, grade, position, métadonnées (dont l'apparence). |
| `vc_inventories` | Inventaires par propriétaire, case par case : `character:<id>`, `storage:<action>[:<personnage>]`. |
| `vc_item_actions` | Objets liés à une action et quantité consommée. |
| `vc_blueprint_actions` · `vc_blueprint_conditions` · `vc_blueprint_points` | Entités du blueprint : nom, type, réglages JSON, auteur. |

Le détail des colonnes est dans [Base de données](/framework/core/database).

## Commandes et touches

| Commande | Touche | Côté | Effet |
| --- | --- | --- | --- |
| `+vc_interact` | `E` | client | Interagir avec le point le plus proche. |
| `/inventaire` | `Tab` | client | Inventaire. |
| `/raccourci1` à `/raccourci5` | `1` à `5` | client | Utiliser l'objet de la case du même numéro. |
| `/em` · `/emotes` | `F5` | client | Menu des animations. |
| `/e <commande>` · `/emote <commande>` | — | client | Jouer une animation ; sans nom ou avec `c`, l'arrêter. |
| `vc_emote_cancel` | `X` | client | Arrêter l'animation. |
| `vc_progress_cancel` | `X` | client | Annuler la barre de progression. |
| `/staff` | `F10` | client | Menu staff (`staff.menu`). |
| `/id` | — | serveur | Afficher son ID unique. |
| `/revive` · `/heal` · `/goto` · `/bring` · `/car` · `/dv` · `/giveitem` | — | serveur | Commandes staff, par ID unique. Voir [Staff](/framework/admin#commandes). |
| `vc_group <ID> <rang>` | — | console | Changer le rang d'un joueur connecté. |
| `vc_time <h> [min]` · `vc_timefreeze` | — | console | Heure du serveur, gel de l'horloge. |
| `/vc_coords` · `/vc_tp x y [z] [cap]` · `/vc_menu` | — | client, debug | Position, téléportation, menu de démonstration. Avec `setr vc_debug true`. |
