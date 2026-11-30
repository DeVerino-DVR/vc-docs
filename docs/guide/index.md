# Introduction

**vc** est le framework de **Vice Country**, écrit pour GTA 6. Il tient en une ressource, `vc_core`, qui contient tout : comptes, personnages, création de personnage, spawn, monde, inventaire, coffres, blueprint, animations, crochetage et outils du staff. `vc_ui` affiche les interfaces, `vc_emotes` fournit les animations streamées, `vc_data` garde les données de référence du jeu.

En attendant le runtime GTA 6 PC, le framework tourne aussi sur FiveM avec GTA 5 : le jeu se choisit dans la configuration (`vc_game`), et tout peut être essayé dès maintenant sur le [serveur local](/guide/serveur-local).

## Les ressources

| Ressource | Version | Rôle |
| --- | --- | --- |
| [`vc_core`](/framework/) | 0.7.0 | Le framework complet, serveur et client, sous la seule globale `ViceCountry`. Dépend de `oxmysql`. |
| [`vc_ui`](/framework/ui/) | 0.2.0 | Page NUI en React 18 : menus, inventaire, objets reçus, barre de progression, notifications, prompt d'interaction, crochetage. Un seul script Lua, le pont vers le core. |
| [`vc_emotes`](/framework/animations#vc-emotes) | 1.0.0 | Animations et objets streamés des animations personnalisées. Facultative. |
| `vc_data` | — | Tables TSV tirées des bases communautaires : peds, véhicules, armes, météos, contrôles, zones. Converties en Lua dans `vc_core/data/` par `npm run data`. |

## Principes

- **Tout vit dans le framework.** Aucun export entre ressources : `vc_ui` reçoit ses messages par des événements locaux et poste ses callbacks directement à `vc_core`. Voir [Architecture](/guide/architecture).
- **Le serveur décide.** Chaque donnée venant d'un client passe par un schéma, chaque permission est vérifiée côté serveur. Les menus ne font que proposer.
- **Le staff compose en jeu.** Le [blueprint](/framework/blueprint/) relie, uniquement par menus, des actions numérotées, des conditions, des points dans le monde et des objets : un coffre fermé à clé réservé à la police se monte sans écrire une ligne.
- **Le jeu est isolé dans `game/`.** Le reste du code ignore les natives, de GTA 5 comme de GTA 6. L'état de chaque fonctionnalité du jeu est déclaré dans `Game.Supports` et un module saute une étape impossible au lieu d'échouer. Voir [Couche du jeu](/framework/game/).
- **Tout le SQL au même endroit.** Les requêtes vivent dans `core/database/server/`, derrière un repository par entité. Voir [Base de données](/framework/core/database).

## GTA 5 ou GTA 6

| | GTA 5 (FiveM) | GTA 6 |
| --- | --- | --- |
| Natives | Natives nommées du runtime FiveM. | Table de hashes générée depuis la NativeDB de ScriptHook VI. |
| Modèles | Hash joaat, comme `GetHashKey`. | Clés 64 bits MurmurHash3. |
| Personnage | [Créateur](/framework/personnage) freemode au premier spawn. | Lucia ou Jason. |
| Animations | [4 006 animations](/framework/animations). | Indisponibles. |
| Apparition | Point par défaut de `config/spawn.lua`, puis dernière position. | Dernière position. |

::: warning Pas encore de version PC de GTA 6
GTA 6 n'existe que sur console. Aucun runtime de script n'est annoncé pour le PC. Le framework suppose un runtime de type Cfx (événements, state bags, NUI, key mapping) et du Lua 5.4 standard, sans extension propre à CfxLua. Les natives viennent des builds Xbox 1.0.2.1 et PS5 01.002.001, dont les hashes sont identiques ; la mise à jour 1.0.2.2 n'est pas encore cartographiée. Voir [Préparation GTA 6](/gta6/).
:::

## Contenu de la documentation

- **[Guide](/guide/installation)** : [installation](/guide/installation), [serveur local](/guide/serveur-local), puis [architecture et conventions](/guide/architecture).
- **[Framework](/framework/)** : la référence de l'API, page par page : [noyau](/framework/core/runtime), [réseau](/framework/core/reseau), [comptes](/framework/core/comptes), [joueurs](/framework/core/joueur), [base de données](/framework/core/database), [spawn](/framework/core/spawn), [monde](/framework/core/monde), [jeu](/framework/game/), [créateur](/framework/personnage), [objets](/framework/items/), [blueprint](/framework/blueprint/), [animations](/framework/animations), [interface](/framework/ui/), [admin](/framework/admin), [outils](/framework/outils).
- **[Natives](/natives/)** : l'explorateur des natives GTA 6 extraites du build console.
- **[Référence](/reference/)** : types, niveaux de confiance et valeurs connues.
- **[GTA 6](/gta6/)** : l'état de la préparation et les [natives utilisées par le framework](/gta6/natives).
- **[Changelog](/changelog)** : l'historique des versions.
