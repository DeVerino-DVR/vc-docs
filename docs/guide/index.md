# Introduction

**vc** est le framework de **Vice Country**, écrit pour GTA 6. Il tient en une ressource, `vc_core`, qui contient tout : comptes, personnages, spawn, monde, objets, coffres, blueprint, crochetage et outils du staff. `vc_ui` affiche les interfaces, `vc_data` garde les données de référence du jeu.

## Les ressources

| Ressource | Version | Rôle |
| --- | --- | --- |
| [`vc_core`](/framework/) | 0.3.1 | Le framework complet, serveur et client, sous la seule globale `ViceCountry`. Dépend de `oxmysql`. |
| [`vc_ui`](/framework/ui/) | 0.2.0 | Page NUI en React 18 : menus, notifications, prompt d'interaction, crochetage. Un seul script Lua, le pont vers le core. |
| `vc_data` | — | Tables TSV tirées des bases communautaires : peds, véhicules, armes, météos, contrôles, zones. Converties en Lua dans `vc_core/data/` par `npm run data`. |

## Principes

- **Tout vit dans le framework.** Aucun export entre ressources : `vc_ui` reçoit ses messages par des événements locaux et poste ses callbacks directement à `vc_core`. Voir [Architecture](/guide/architecture).
- **Le serveur décide.** Chaque donnée venant d'un client passe par un schéma, chaque permission est vérifiée côté serveur. Les menus ne font que proposer.
- **Le staff compose en jeu.** Le [blueprint](/framework/blueprint/) relie, uniquement par menus, des actions numérotées, des conditions, des points dans le monde et des objets : un coffre fermé à clé réservé à la police se monte sans écrire une ligne.
- **GTA 6 est isolé dans `game/`.** Le reste du code ignore les natives. L'état de chaque fonctionnalité du jeu est déclaré dans `Game.Supports` et un module saute une étape impossible au lieu d'échouer.

## État de GTA 6

::: warning Pas encore de version PC
GTA 6 n'existe que sur console. Aucun runtime de script n'est annoncé pour le PC. Le framework suppose un runtime de type Cfx (événements, state bags, NUI, key mapping) et du Lua 5.4 standard, sans extension propre à CfxLua. Les natives viennent des builds Xbox 1.0.2.1 et PS5 01.002.001, dont les hashes sont identiques ; la mise à jour 1.0.2.2 n'est pas encore cartographiée. Voir [Préparation GTA 6](/gta6/).
:::

Les personnages jouables sont Lucia et Jason, les deux modèles du jeu. La création de personnage sur les modèles libres viendra quand ils seront compris.

## Contenu de la documentation

- **[Guide](/guide/installation)** : [installation](/guide/installation), puis [architecture et conventions](/guide/architecture).
- **[Framework](/framework/)** : la référence de l'API, page par page : [noyau](/framework/core/runtime), [réseau](/framework/core/reseau), [joueurs](/framework/core/joueur), [spawn](/framework/core/spawn), [monde](/framework/core/monde), [jeu](/framework/game/), [objets](/framework/items/), [blueprint](/framework/blueprint/), [interface](/framework/ui/), [admin](/framework/admin), [outils](/framework/outils).
- **[Natives](/natives/)** : l'explorateur des natives GTA 6 extraites du build console.
- **[Référence](/reference/)** : types, niveaux de confiance et valeurs connues.
- **[GTA 6](/gta6/)** : l'état de la préparation et les [natives utilisées par le framework](/gta6/natives).
- **[Changelog](/changelog)** : l'historique des versions.
