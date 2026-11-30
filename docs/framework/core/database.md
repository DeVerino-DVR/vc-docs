# Base de données

Tout le SQL du framework vit dans `core/database/server/`, et nulle part ailleurs. Un module n'écrit aucune requête : il appelle le repository de son entité. `oxmysql` est la seule dépendance ; sans lui, `vc_core` refuse de charger (« oxmysql est introuvable : ajouter `ensure oxmysql` avant `ensure vc_core` »).

| Fichier | Contenu |
| --- | --- |
| `database.lua` | Module `Database` : accès à oxmysql et moteur de migrations. |
| `schema.lua` | Toutes les tables, en `Database.Migration(propriétaire, version, requête)`. |
| `repositories/<entité>.lua` | Toutes les requêtes d'une entité, derrière des fonctions publiées sous `Database.<Entité>`. |

## `Database` {#database}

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

Les fonctions sans `Async` suspendent le thread courant. Ces fonctions ne s'appellent que depuis un repository.

## Migrations {#migrations}

```lua
Database.Migration('Garage', 1, [[
    CREATE TABLE IF NOT EXISTS `vc_garages` (
        `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
]])
```

Une étape est une requête ou une fonction qui reçoit `Database`. Au démarrage du module `Database`, après `MySQL.ready`, la table `vc_migrations (owner, version, applied_at)` est créée si besoin, puis les étapes non encore appliquées s'exécutent dans l'ordre des propriétaires puis des versions. Une version déclarée deux fois lève une erreur au chargement. Une migration appliquée ne change plus : on ajoute une version.

| Propriétaire | Version | Effet |
| --- | --- | --- |
| `Account` | 1 | Crée `vc_users`. |
| `Account` | 2 | Retire les comptes non identifiés par Discord, renomme `identifier` en `discord`, ajoute `steam`. Voir [Comptes](/framework/core/comptes#migration). |
| `Blueprint` | 1, 2, 3 | Crée `vc_blueprint_actions`, `vc_blueprint_conditions`, `vc_blueprint_points`. |
| `Character` | 1 | Crée `vc_characters`. |
| `Inventory` | 1 | Crée `vc_inventories`. |
| `Items` | 1 | Crée `vc_item_actions`. |

## Tables {#tables}

| Table | Colonnes |
| --- | --- |
| `vc_users` | `id`, `discord` (unique), `steam` (unique), `name`, `identifiers` (JSON), `group`, `position`, `metadata` (JSON), `playtime` (secondes), `ban_reason`, `banned_until` (timestamp Unix), `created_at`, `last_seen`. |
| `vc_characters` | `id`, `user_id` (clé étrangère vers `vc_users`, suppression en cascade), `first_name`, `last_name`, `model`, `job`, `grade`, `position` (JSON), `metadata` (JSON), `created_at`, `last_played`. |
| `vc_inventories` | `owner` (clé), `items` (JSON, case par case), `updated_at`. |
| `vc_item_actions` | `item` (clé), `action_id`, `consume`. |
| `vc_blueprint_actions` · `vc_blueprint_conditions` · `vc_blueprint_points` | `id`, `name`, `type`, `data` (JSON des réglages), `updated_by`, `created_at`, `updated_at`. |

Bannir se fait aujourd'hui en base, en remplissant `ban_reason` et éventuellement `banned_until`.

## Repositories {#repositories}

| Repository | Fichier | Fonctions |
| --- | --- | --- |
| `Database.Accounts` | `accounts.lua` | `FindByDiscord(discord)`, `FindBySteam(steam)`, `Insert(discord, steam, nom, identifiants, rang)`, `Touch(id, nom, identifiants)`, `SetSteam(id, steam)`, `Save(paramètres, attendre?)`, `SetGroup(id, rang)`. |
| `Database.Characters` | `characters.lua` | `FindFor(idCompte)` (dernier personnage joué), `Insert(paramètres)`, `Save(paramètres, attendre?)`. |
| `Database.Inventories` | `inventories.lua` | `Find(owner)`, `Save(owner, items)` (insertion ou mise à jour). |
| `Database.ItemActions` | `item_actions.lua` | `All()`, `Save(item, actionId, consume)`, `Delete(item)`. |
| `Database.Blueprint` | `blueprint.lua` | `All(kind)`, `Insert(kind, nom, type, data, auteur)`, `Update(kind, id, nom, type, data, auteur)`, `Delete(kind, id)` ; `kind` vaut `action`, `condition` ou `point`. |

Les écritures fréquentes (`Touch`, `SetSteam`, `SetGroup`, `Inventories.Save`, `Blueprint.Update`…) partent sans attendre. `Save(paramètres, true)` attend et renvoie `true` si une ligne a été modifiée.

## Ajouter une table {#ajouter}

1. Ajouter la migration dans `schema.lua`, avec un nouveau propriétaire ou la version suivante d'un propriétaire existant.
2. Créer `repositories/<entité>.lua`, qui publie ses fonctions sous `Database.<Entité>` :

```lua
local Database <const> = ViceCountry.Database
local Garages <const> = {}
Database.Garages = Garages

local SELECT <const> = 'SELECT `id` FROM `vc_garages` WHERE `id` = ?'

function Garages.Find(id)
    return Database.Single(SELECT, { id })
end
```

3. Dans le module, capturer le repository en tête de fichier (`local Garages <const> = ViceCountry.Database.Garages`) et déclarer la dépendance `'Database'`.

Le manifeste charge tous les fichiers de `repositories/` après `schema.lua` et avant les modules serveur.
