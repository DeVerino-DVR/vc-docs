# Architecture et conventions

`vc_core` est le framework complet de Vice Country, écrit pour GTA 6 et jouable dès maintenant sur GTA 5. C'est un monolithe : toutes les fonctionnalités vivent dans cette ressource. `vc_ui` n'est que la page NUI et son pont ; `oxmysql` est la seule dépendance. Ces règles sont celles de `vc_core/ARCHITECTURE.md`, le document de référence du dépôt.

## Règles

- **Aucun export, aucun commentaire.** Le code se lit par ses noms. Les explications vont dans `ARCHITECTURE.md` et cette documentation. Seule l'annotation `---@diagnostic disable: undefined-global` ouvre chaque fichier, pour l'éditeur.
- **Une seule globale : `ViceCountry`.** Chaque service y est publié par son module et se capture en locale en tête de fichier (`local Log <const> = ViceCountry.Log`). Les fonctions du runtime (`CreateThread`, `source`, `json`…) s'utilisent directement.
- **Lua 5.4 standard.** `<const>` partout où une variable ne change pas, `<close>` pour les ressources à libérer (modèles en streaming), division entière, opérations binaires, `utf8`. Aucune extension propre à CfxLua (`+=`, `?.`) : le runtime GTA 6 PC n'est pas connu.
- **Aucune globale accidentelle.** `npm run lint` (dossier `tools/`) analyse chaque fichier et refuse toute variable globale qui n'est ni du Lua standard, ni du runtime, ni `ViceCountry`.
- **Le serveur décide.** Toute donnée venant d'un client est validée par un schéma. Les permissions sont vérifiées côté serveur, même quand le client les connaît.
- **Pas de boucle par frame inutile.** Le travail récurrent passe par `Scheduler`. Une tâche ne doit jamais attendre.
- **Le jeu passe par `game/`.** Aucun fichier hors de `game/` n'appelle une native du jeu, GTA 5 ou GTA 6. Les natives du runtime (événements, state bags, NUI, commandes, key mapping) sont autorisées partout.
- **Le SQL passe par `core/database/server/`.** Un module n'écrit aucune requête : il appelle le repository de son entité.
- **Les erreurs attendues renvoient `false, 'raison'`** en snake_case. `error` est réservé aux fautes de programmation.

## Dossiers de `vc_core`

```text
vc_core/
  fxmanifest.lua               ordre de chargement explicite
  ARCHITECTURE.md
  config/                      réglages destinés à l'exploitant
  data/                        catalogues : objets, jobs, animations, et données du jeu générées (peds, véhicules, armes, météo, contrôles, zones)
  core/                        fondations : runtime, log, bibliothèques, scheduler, réseau, callbacks, base, comptes, personnages, joueurs, permissions, spawn, monde
  game/                        couche du jeu : GTA 6 (natives générées) ou GTA 5 (natives FiveM), selon Config.Core.game
  ui/                          interfaces : focus NUI, menus, notifications, prompt, barre de progression
  character/                   création de personnage (créateur freemode sur GTA 5)
  items/                       catalogue, inventaires par cases, sol, utilisation des objets, coffres
  blueprint/                   actions, conditions et points configurés en jeu par le staff
  activities/                  activités jouables : crochetage, animations
  admin/                       menu staff, commandes staff et menu des peds
  tools/                       lint, générateurs (natives, données du jeu) et banc d'essai (tools/test)
```

Les fichiers de `config/` et de `data/` sont de simples tables, sans logique.

Une fonctionnalité suit `<domaine>/<fonctionnalité>/<côté>/<fichier>.lua`, avec `shared`, `server` et `client`. Seuls les dossiers utiles existent. Les futurs domaines s'ajoutent au même niveau : `economy/` pour l'argent et les commerces, `jobs/` pour les métiers.

### Ordre de chargement

`fxmanifest.lua` liste les fichiers dans l'ordre : un fichier peut utiliser au chargement tout ce qui est listé avant lui. Les scripts partagés commencent par `core/runtime/shared/runtime.lua`, puis `config/*.lua`, les données, les bibliothèques (`target.lua` porte le jeu choisi) et les modules partagés. Les repositories de la base sont chargés par `core/database/server/repositories/*.lua`. Les scripts serveur et client se terminent par `core/runtime/shared/start.lua`, qui démarre les modules. Le manifeste déclare les deux jeux : `games { 'gta5', 'gta6' }`.

## Base de données

Tout le SQL vit dans `core/database/server/`, et nulle part ailleurs :

| Fichier | Contenu |
| --- | --- |
| `database.lua` | Accès à oxmysql (`Database.Query`, `Single`, `Insert`, `Prepare`…) et moteur de migrations. |
| `schema.lua` | Toutes les tables, en `Database.Migration(propriétaire, version, requête)`. Une migration appliquée ne change plus : on ajoute une version. |
| `repositories/<entité>.lua` | Toutes les requêtes d'une entité, derrière des fonctions : `Database.Accounts.FindByDiscord(id)`, `Database.Inventories.Save(owner, items)`… |

Une nouvelle table ajoute sa migration dans `schema.lua` et ses requêtes dans un nouveau repository. Voir [Base de données](/framework/core/database).

## Modules

```lua
local Inventory <const>, module <const> = ViceCountry.Module('Inventory', { 'Database', 'Net', 'Player' })

module:OnStart(function() end)
module:OnStop(function() end)
```

- `ViceCountry.Module(nom, dépendances)` publie `ViceCountry.<Nom>` et renvoie la table de l'API et son cycle de vie. Plusieurs fichiers peuvent déclarer le même module ; leurs dépendances s'ajoutent.
- Au démarrage, `start.lua` trie les modules par dépendances. Un cycle ou une dépendance absente est signalé par son nom et bloque le module. Les `OnStart` s'exécutent dans cet ordre, dans un `pcall` ; un module dont une dépendance a échoué ne démarre pas.
- `ViceCountry.IsReady()` passe à `true` quand tout a démarré ; `ViceCountry.OnReady(fn)` reçoit le résultat, immédiatement si le démarrage est terminé.
- À l'arrêt de la ressource, les `OnStop` s'exécutent dans l'ordre inverse.

### Modules et dépendances

| Module | Serveur | Client |
| --- | --- | --- |
| `Permissions` | — | — |
| `Items` | `Callback`, `Database`, `Inventory` | — |
| `Net` | — | — |
| `Callback` | `Net` | `Net` |
| `Database` | — | absent |
| `Account` | `Database` | absent |
| `Character` | `Database` | absent |
| `Player` | `Account`, `Callback`, `Character`, `Net`, `Permissions` | `Callback` |
| `Notify` | `Net` | `Net`, `UI` |
| `UI` | absent | — |
| `Menu` · `Prompt` · `Progress` | absent | `UI` |
| `Spawn` | `Callback`, `Player` | `Callback`, `Player` |
| `Creator` | `Callback`, `Net`, `Player`, `Spawn` | `Menu`, `Net`, `Notify` |
| `World` | `Callback`, `Net`, `Player` | `Callback`, `Net` |
| `Inventory` | `Database`, `Net`, `Player` | `Callback`, `Net`, `Notify`, `Player`, `UI` |
| `Ground` | `Inventory` | absent |
| `InventorySession` | `Blueprint`, `Callback`, `Ground`, `Inventory`, `Net`, `Notify`, `Player` | absent |
| `Storage` | `Blueprint`, `Inventory`, `InventorySession`, `Net` | absent |
| `Blueprint` | `Callback`, `Database`, `Items`, `Net`, `Permissions`, `Player`, `Spawn` | `Callback`, `Menu`, `Progress` |
| `BlueprintEditor` | absent | `Blueprint`, `Menu`, `Notify`, `Player` |
| `Lockpick` | `Blueprint`, `Callback`, `Inventory` | `Callback`, `UI` |
| `Emotes` | `Blueprint`, `Callback` | `Blueprint`, `Menu`, `Notify`, `Progress` |
| `Peds` | absent | `Menu`, `Notify` |
| `Staff` | `Callback`, `Creator`, `Inventory`, `Permissions`, `Player`, `Spawn`, `World` | `BlueprintEditor`, `Callback`, `Menu`, `Notify`, `Peds`, `Permissions` |

`Permissions`, `Items` et `Blueprint` sont d'abord déclarés dans un fichier partagé. `Log`, `Utils`, `Target`, `Hash`, `Schema`, `Payload`, `Grid`, `Scheduler`, `Game` et `Natives` ne sont pas des modules : ce sont des tables disponibles dès leur chargement.

## `vc_ui`

```text
vc_ui/
  client/bridge.lua            relaie messages et focus du core vers la page NUI
  src/
    lib/nui.ts                 messages et callbacks NUI
    lib/validate.ts            contrôles communs des schémas
    components/common/         menu, inventory, progress, notify, prompt, lockpick
    dev/                       mock de développement, hors production
    App.tsx                    compose les interfaces
  build/                       généré par npm run build
```

Aucune logique Lua ni export : `client/bridge.lua` relaie seulement les messages et le focus envoyés par `vc_core`, et la page envoie ses callbacks directement au core (`https://vc_core/…`). Les menus et l'état de l'interface sont dans le core (`ViceCountry.UI`, `ViceCountry.Menu`). Le détail est dans [Interface NUI](/framework/ui/).

## Nommage

| Élément | Convention | Exemple |
| --- | --- | --- |
| Dossiers et fichiers | minuscules, `snake_case` | `items/inventory/server/session.lua` |
| Services et modules | `PascalCase` | `ViceCountry.Inventory` |
| Fonctions publiques | `PascalCase` | `Inventory.Add` |
| Locales, champs, méthodes privées | `camelCase` | `state.walk` |
| Constantes | `UPPER_SNAKE_CASE` | `PAGE_SIZE` |
| Événements réseau | `vc:<domaine>:<action>` | `vc:inventory:update` |
| Callbacks | `vc:<domaine>:<action>` | `vc:inventory:move` |
| Callbacks et messages NUI | `<vue>:<action>` | `menu:open`, `ui:ready` |
| Tables SQL | `vc_<nom>` | `vc_characters` |
| Codes d'erreur | `snake_case` | `spawn_in_progress` |

## Retours et erreurs

Une fonction qui peut refuser une demande renvoie `true` si elle l'accepte, ou `false, reason` sinon. `reason` est un code en snake_case côté API, ou un message déjà traduit quand il est destiné au joueur.

```lua
local ok <const>, reason <const> = Inventory.Add(Inventory.Of(player), 'water', 2)
if not ok then player:Notify(Inventory.Explain(reason), 'error') end
```

Les handlers d'événements, de callbacks, de menus et de tâches tournent dans un `pcall` : une erreur est journalisée sans interrompre le module.

## Sécurité

- Un événement ou un callback venant d'un client est validé par `Schema` (`args`), limité en débit (`maxPerSecond`), en taille (`maxBytes`) et, s'il le faut, filtré par une permission (`allow = Permissions.Guard('…')`). Voir [Réseau et callbacks](/framework/core/reseau).
- Les sélections de menu côté client ne prouvent rien. Les actions sensibles, comme un déplacement d'objet ou un changement de job, sont validées par le serveur.
- Les permissions se lisent par rang (`vc:group`, state bag répliqué) ou par ACE `vc.<permission>`. Le client ne s'en sert que pour afficher ou cacher des entrées de menu.
- Les commandes staff visent l'ID unique (`vc:uid`), jamais l'ID de session. Voir [Comptes et ID unique](/framework/core/comptes).

## GTA 6

- **Natives** : `game/natives.lua` est généré par `tools/natives.mjs` depuis la NativeDB de ScriptHook VI (Xbox 1.0.2.1, CC BY 4.0). Les hashes PS5 et Xbox sont identiques. Sur PC, on régénère ce fichier.
- **Natives utilisées** : chaque fichier GTA 6 de `game/` déclare les siennes avec `Game.Natives(...)`. Une native absente de la table bloque le chargement avec son nom.
- **Conventions du jeu** : entités en références de 16 octets, Vector3 sur deux cellules, caps en radians, modèles en clés 64 bits (MurmurHash3, `ViceCountry.Hash.Model`), contrôles en hashes.
- **État des fonctionnalités** : `Game.Supports` (`confirmed`, `lead`, `blocked`, `missing`) et `Game.Can(feature)`. Un module saute une étape impossible au lieu d'échouer. Voir [Couche du jeu](/framework/game/).

## GTA 5

Le framework tourne aussi sur FiveM avec GTA 5, choisi par `Config.Core.game` (convar `vc_game`). `ViceCountry.Target` porte ce choix partout : `Target.Is('gta5')`, `Target.Pick({ gta5 = …, gta6 = … })` pour une valeur par jeu, `Target.Data('Weather')` pour les données propres au jeu (`data/gta5.lua` remplace alors les tables générées).

- **Couche** : `game/gta5.lua`, `appearance.lua`, `studio.lua`, `animation.lua` et `vehicle.lua` implémentent la même API que les fichiers GTA 6 avec les natives nommées de FiveM, déclarées par `Game.FiveM(...)`. Un nom peut lister ses variantes (`'GetPedHairRgbColor|GetHairRgbColor'`) ; une native absente bloque le chargement avec son nom. Chaque fichier de `game/` sort dès le début s'il ne concerne pas le jeu choisi.
- **Conventions** : caps en degrés, modèles en joaat signé (`GetHashKey`), météos par nom, booléens lus avec `Game.Truthy`.
- **Tests** : `npm test` joue le scénario sur les deux jeux ; `tools/test/mocks_gta5.lua` simule le runtime FiveM.
