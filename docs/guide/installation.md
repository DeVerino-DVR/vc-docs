# Installation

Le runtime GTA 6 PC n'existe pas encore. Cette page décrit l'installation sur un serveur de type Cfx, celle que le framework suppose.

## Prérequis

- Un serveur de type Cfx (FXServer).
- MySQL ou MariaDB, et la ressource [oxmysql](https://github.com/overextended/oxmysql).
- [Node.js](https://nodejs.org/) 20.19 ou plus récent (ou 22.12+), pour compiler `vc_ui` et lancer les outils.
- Pour les tests du core : Python 3 et `pip install lupa`.

## 1. Copier les ressources

```text
resources/
  [vice-country]/
    vc_core/
    vc_ui/
    vc_data/
```

`vc_data` n'est pas démarrée par le serveur : ce sont les sources des données générées dans `vc_core/data/`.

## 2. Compiler l'interface

`vc_ui` charge le dossier `build/`, à générer avant le démarrage :

```sh
cd "resources/[vice-country]/vc_ui"
npm ci
npm run build
```

Le détail est dans [Développement de l'interface](/framework/ui/developpement).

## 3. Configurer le serveur

```cfg
set mysql_connection_string "mysql://utilisateur:mot_de_passe@localhost/vicecountry"

ensure oxmysql
ensure vc_core
ensure vc_ui
```

| Convar | Rôle |
| --- | --- |
| `setr vc_debug true` | Journaux de debug et commandes `/vc_coords`, `/vc_tp`, `/vc_menu`. `setr` réplique la valeur aux clients. |
| `setr vc_debug_tags "Net,Spawn"` | Limite le debug à ces catégories. |

Les réglages du framework sont dans `vc_core/config/` : `core.lua`, `net.lua`, `permissions.lua`, `player.lua`, `character.lua`, `spawn.lua`, `world.lua`, `inventory.lua`, `blueprint.lua`. Ce sont de simples tables.

## 4. Premier démarrage

Au premier démarrage, `vc_core` applique ses migrations et crée les tables `vc_migrations`, `vc_users`, `vc_characters`, `vc_inventories`, `vc_item_actions`, `vc_blueprint_actions`, `vc_blueprint_conditions` et `vc_blueprint_points`. Le journal affiche `n migration(s) appliquée(s)` puis `n module(s) démarré(s) côté serveur`.

Connecte-toi : un compte et un personnage Lucia sont créés, et le joueur apparaît. Donne-toi ensuite le rang fondateur depuis la console :

```text
vc_group 1 owner
```

Les rangs sont `user`, `helper`, `moderator`, `admin` et `owner`. Les permissions par rang sont dans `config/permissions.lua` ; une permission peut aussi venir d'un ACE, par exemple `add_ace group.admin vc.blueprint.edit allow`. Voir [Joueurs et permissions](/framework/core/joueur).

## 5. En jeu

| Touche ou commande | Effet |
| --- | --- |
| `E` | Interagir avec le point le plus proche. |
| `F2` · `/inventaire` | Inventaire : utiliser ou jeter un objet. |
| `F10` · `/staff` | Menu staff, selon le rang. |
| `vc_group <id> <rang>` | Console : change le rang d'un joueur connecté. |
| `vc_time <h> [min]` · `vc_timefreeze` | Console : heure du serveur, gel de l'horloge. |

Les touches se changent dans les réglages du jeu (key mapping).

## Vérifier l'installation

1. Le journal du serveur se termine par `n module(s) démarré(s) côté serveur en n ms`, celui du client par la même ligne côté client.
2. Le joueur apparaît avec le modèle de Lucia. Sans point d'apparition ni dernière position, il reste là où le jeu l'a placé : crée un point d'apparition depuis Staff › Blueprint. Voir [Spawn](/framework/core/spawn).
3. `F10` ouvre le menu staff une fois le rang donné.

Après toute modification du core, depuis `vc_core/tools` :

```sh
npm ci
npm run lint
npm test
```

`npm run lint` refuse toute variable globale inconnue. `npm test` rejoue un scénario complet sur un vrai Lua 5.4 et valide chaque menu avec les schémas de `vc_ui`. Voir [Outils](/framework/outils).
