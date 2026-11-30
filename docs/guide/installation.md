# Installation

Le runtime GTA 6 PC n'existe pas encore. Le framework tourne donc aussi sur FiveM avec GTA 5, pour tout essayer dès maintenant. Cette page décrit l'installation sur un serveur de type Cfx, celle que le framework suppose.

::: tip Le plus simple : le serveur local
Le dépôt contient un serveur FiveM de test, configuré pour GTA 5 Legacy. `serveur/LancerServeur.exe` télécharge l'artefact, crée la base, compile `vc_ui` et ouvre le jeu. Voir [Serveur local](/guide/serveur-local).
:::

## Prérequis

- Un serveur de type Cfx (FXServer). Sur FiveM, OneSync : les conditions blueprint « véhicule », « arme en main » et « santé minimale » lisent le ped côté serveur.
- MySQL ou MariaDB, et la ressource [oxmysql](https://github.com/overextended/oxmysql).
- [Node.js](https://nodejs.org/) 20.19 ou plus récent (ou 22.12+), pour compiler `vc_ui` et lancer les outils.
- Un compte Discord relié à FiveM pour chaque joueur (voir [Comptes et ID unique](/framework/core/comptes)).
- Pour les tests du core : Python 3 et `pip install lupa`.

## 1. Copier les ressources

```text
resources/
  [dependances]/
    oxmysql/
  [vice-country]/
    vc_core/
    vc_ui/
    vc_emotes/
    vc_data/
```

`vc_data` n'est pas démarrée par le serveur : ce sont les sources des données générées dans `vc_core/data/`. `vc_emotes` est facultative : elle fournit les fichiers streamés des animations personnalisées, que le menu masque sans elle (voir [Animations](/framework/animations)).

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
setr vc_game gta5

ensure oxmysql
ensure vc_core
ensure vc_ui
ensure vc_emotes

add_ace group.admin vc.group.owner allow
add_principal identifier.discord:<ton id> group.admin
```

| Convar | Rôle |
| --- | --- |
| `vc_game` | Le jeu : `gta5` (défaut) ou `gta6`. Remplace `Config.Core.game` sans toucher au fichier. Voir [Couche du jeu](/framework/game/). |
| `setr vc_debug true` | Journaux de debug et commandes `/vc_coords`, `/vc_tp`, `/vc_menu`. `setr` réplique la valeur aux clients. |
| `setr vc_debug_tags "Net,Spawn"` | Limite le debug à ces catégories. |

`config/core.lua` est un script partagé : ses convars sont lues côté serveur et côté client. Les positions enregistrées sur une carte n'ont pas de sens sur l'autre : utilise une base de données par jeu.

Les réglages du framework sont dans `vc_core/config/` : `core.lua`, `net.lua`, `permissions.lua`, `player.lua`, `character.lua`, `spawn.lua`, `world.lua`, `inventory.lua`, `blueprint.lua`, `emotes.lua`, `progress.lua`. Ce sont de simples tables.

## 4. Premier démarrage

Au premier démarrage, `vc_core` applique ses migrations et crée les tables `vc_migrations`, `vc_users`, `vc_characters`, `vc_inventories`, `vc_item_actions`, `vc_blueprint_actions`, `vc_blueprint_conditions` et `vc_blueprint_points`. Le journal affiche `n migration(s) appliquée(s)` puis `n module(s) démarré(s) côté serveur`. Le détail est dans [Base de données](/framework/core/database).

Connecte-toi avec Discord ouvert. Rien n'est écrit en base à la connexion :

- **GTA 5** : le [créateur de personnage](/framework/personnage) s'ouvre ; le compte et le personnage sont enregistrés quand tu le valides, puis tu apparais au point par défaut de `config/spawn.lua`.
- **GTA 6** : le compte et un personnage Lucia sont enregistrés à ton premier spawn.

Donne-toi ensuite le rang fondateur. Ton ID unique s'affiche avec `/id` ; depuis la console :

```text
vc_group <ID unique> owner
```

Ou, sans passer par la base, par ACE dans la configuration : `add_ace group.admin vc.group.owner allow` et `add_principal identifier.discord:<id> group.admin`. Les rangs sont `user`, `helper`, `moderator`, `admin` et `owner`. Les permissions par rang sont dans `config/permissions.lua` ; une permission peut aussi venir d'un ACE, par exemple `add_ace group.admin vc.blueprint.edit allow`. Voir [Comptes et ID unique](/framework/core/comptes#rangs).

## 5. En jeu {#en-jeu}

| Touche ou commande | Effet |
| --- | --- |
| `E` | Interagir avec le point le plus proche. |
| `Tab` · `/inventaire` | Inventaire : glisser les objets d'une case à l'autre, clic droit pour utiliser, donner, séparer ou jeter. On peut marcher (sans courir) inventaire ouvert, sauf quand le sol à côté contient des objets. Tab ou Échap le referme. |
| `1` à `5` · `/raccourci1` à `/raccourci5` | Utilise l'objet de la case du même numéro, inventaire fermé. |
| `F5` · `/em` · `/emotes` | Menu des animations. |
| `/e <commande>` · `/e` · `X` | Joue une animation ; `/e` seul, `/e c` ou `X` l'arrête. |
| `X` | Annule aussi la barre de progression en cours, si elle est annulable. |
| `F10` · `/staff` | Menu staff, selon le rang. |
| `/id` | Affiche ton ID unique. |
| `/revive` · `/heal [ID]` | Staff (helper) : réanime ou soigne, toi-même sans ID. |
| `/goto` · `/bring <ID>` | Staff (modérateur) : va au joueur ou l'amène à toi. |
| `/car <modèle>` · `/dv` | Staff (modérateur) : fait apparaître un véhicule et te met au volant, supprime le véhicule où tu es ou le plus proche. |
| `/giveitem <ID\|me> <objet> [quantité]` | Staff (admin) : donne un objet. |
| `vc_group <ID> <rang>` | Console : change le rang. |
| `vc_time <h> [min]` · `vc_timefreeze` | Console : heure du serveur, gel de l'horloge. |

Les touches se changent dans les réglages du jeu (key mapping). Les commandes staff sont détaillées dans [Staff et administration](/framework/admin#commandes).

## Vérifier l'installation

1. Le journal du serveur se termine par `n module(s) démarré(s) côté serveur en n ms`, celui du client par la même ligne côté client.
2. Sur GTA 5, le créateur s'ouvre à la première connexion ; sur GTA 6, le joueur apparaît avec le modèle de Lucia. Sans point d'apparition ni dernière position sur GTA 6, il reste là où le jeu l'a placé : crée un point d'apparition depuis Staff › Blueprint. Voir [Spawn](/framework/core/spawn).
3. `/id` affiche ton ID unique, et `F10` ouvre le menu staff une fois le rang donné.

Après toute modification du core, depuis `vc_core/tools` :

```sh
npm ci
npm run lint
npm test
```

`npm run lint` refuse toute variable globale inconnue. `npm test` rejoue un scénario complet sur un vrai Lua 5.4, en GTA 6 puis en GTA 5, et valide chaque message d'interface avec les schémas de `vc_ui`. Voir [Outils](/framework/outils).
