---
outline: [2, 3]
---

# Changelog

## 30 novembre 2026

### Framework : vc_core 0.7.0

- **Comptes** : un compte est identifié par Discord, son Steam est relié à la connexion. Sans Discord, la connexion est refusée, sauf si discordstatus.com signale une panne (vérifié à la demande, réponse gardée une minute) ou en `sv_lan` : les comptes déjà reliés entrent alors par Steam. La migration `Account` 2 retire les anciens comptes qui n'étaient pas identifiés par Discord. Voir [Comptes et ID unique](/framework/core/comptes).
- **ID unique** : le numéro du compte, publié au client dans le state bag `vc:uid` et visé par toutes les commandes staff (`Player.GetByUid`).
- **Commandes** : `/id`, `/revive`, `/heal`, `/goto`, `/bring`, `/car`, `/dv`, `/giveitem` et `vc_group`, toutes par ID unique.
- **Personnage non enregistré** : tant que le créateur n'est pas validé, les actions et l'inventaire sont refusés avec un message clair.
- **Blueprint** : éditeur lisible (une description sur chaque ligne, « Créer un point ici » qui crée et relie une nouvelle action, « Régler cette action » et « Utilisé par » en sous-menus, curseurs). « Lancer aussi » joue d'autres actions en même temps. Chaque action a un sous-menu « Barre de progression ». Nouvelles actions : animation (avec sa propre barre de la même durée), barre de progression, confirmation Oui / Non, soigner, armure, point GPS, arrêter l'animation. Nouvelles conditions : véhicule, arme en main, santé minimale, heure réelle, recharge partagée. Le texte d'aide reste visible menu ouvert.
- **Checkpoints** : le marqueur d'un point est un checkpoint du jeu (`CreateCheckpoint`), créé à l'arrivée des points et supprimé avec eux, sans aucune boucle de dessin. Réglages : type, couleur, opacité, diamètre, hauteur, élévation ; un anneau est posé debout sur le sol. L'aperçu de la zone d'interaction pendant le réglage est aussi un checkpoint.
- **Animations** : 4 006 animations décrites dans `data/gta5_emotes.lua`, menu F5, `/e`, `X` pour arrêter, objets en main et animations de sortie. Celles qui demandent des fichiers streamés restent masquées sans la ressource `vc_emotes`. Voir [Animations](/framework/animations).
- **Inventaire** : case « objet reçu / retiré » en bas de l'écran, ouverture sur Tab, marche sans courir inventaire ouvert sauf si le sol contient des objets, roue des armes du jeu coupée. Pendant l'utilisation d'un objet, l'inventaire se ferme et le serveur refuse de l'ouvrir, de déplacer, de donner ou d'utiliser autre chose. Un sol vide suit le joueur qui marche. Les filtres se changent à la souris. Échap ne déclenche plus le menu pause en fermant une interface.
- **Base de données** : tout le SQL est dans `core/database/server/` (`schema.lua` et un repository par entité), plus aucune requête dans les modules. Voir [Base de données](/framework/core/database).
- **Interface** : barre de progression (`progress:start`, `progress:stop`, `ViceCountry.Progress.Run`), plus de barre de défilement dans les menus. Créateur : dézoom limité.

### Framework : vc_core 0.6.0

- **GTA 5** : les natives BOOL de FiveM renvoient `1` et non `true`, ce qui faisait refuser chaque modèle freemode. La couche du jeu lit ces valeurs avec `Game.Truthy`.
- **Créateur** : studio dans la salle de création de GTA Online, éclairé, caméra au clavier (Q / D, Z / S, molette), vue par rubrique, un sous-menu par calque et par pièce, réglages gardés par sexe. Les teintes s'affichent au survol et ne sont retenues qu'à la validation. Le staff rouvre le créateur depuis Staff › Personnage › Modifier mon personnage et revient à sa position.
- **Enregistrement différé** : plus rien n'est écrit à la connexion. Le compte et le personnage sont insérés à la validation du créateur, ou au premier spawn sans créateur.
- **Rangs** : l'ACE `vc.group.<rang>` donne un rang à la connexion.
- **Menus** : `canMove = false` fige le joueur ; sinon il se déplace et seules les touches du menu sont retirées au jeu. Plus aucune entrée « Retour » : Retour arrière revient en arrière et ramène au menu staff depuis Peds et Blueprint. `vc_ui` signale la ligne survolée (`menu:focus`) et la saisie en cours (`menu:editing`), et accepte 64 pages.

### Framework : vc_core 0.5.0

- **GTA 5 ou GTA 6 au choix** : `Config.Core.game` (convar `vc_game`), porté partout par `ViceCountry.Target`. Sur GTA 5, la couche `game/` passe par les natives FiveM, les modèles par joaat et les données par `data/gta5.lua` ; le spawn ferme l'écran de chargement.
- **Création de personnage** : au premier spawn sur GTA 5, un créateur freemode règle l'hérédité, les traits, les cheveux, les calques, les vêtements et les accessoires avec les menus, en direct ; l'apparence est enregistrée puis réappliquée à chaque spawn. Voir [Créateur de personnage](/framework/personnage).
- **Menus** : la page ouverte est signalée au core (`menu:page`).
- **Tests** : le scénario de bout en bout est joué sur les deux jeux.

### Framework : vc_core 0.4.0

- **Inventaire par cases** : chaque objet occupe une case et se déplace, s'empile ou s'échange ; l'ancien format est converti au chargement.
- **Vue inventaire** : grille ancrée à gauche, glisser-déposer, menu au clic droit avec la quantité, filtres par catégorie, sol ou coffre en bas du panneau. L'action « Ouvrir un coffre » affiche le coffre dans cette vue.
- **Donner** au joueur le plus proche, **raccourcis** 1 à 5, état exact renvoyé à la page après chaque action.
- **Mock** : trois écrans de test pour l'inventaire et un faux core qui applique les déplacements.

### Serveur local de test

- `serveur/LancerServeur.exe` télécharge l'artefact FiveM recommandé, demande au premier lancement la clé de licence et la connexion MySQL (`local.cfg`, non versionné), crée la base, compile `vc_ui` si besoin, démarre le serveur avec OneSync sur le port 30120, puis ouvre FiveM et s'y connecte. Voir [Serveur local](/guide/serveur-local).
- `server.cfg` impose la build 3258 (GTA 5 Legacy) et `vc_game gta5`, hors de la liste publique.
- `oxmysql` 2.14.4.

### Ressource vc_emotes 1.0.0

- Animations et objets streamés des 1 816 animations personnalisées de `vc_core` (`ensure vc_emotes`).

### Documentation 0.3.0

- Mise à jour pour `vc_core` 0.7.0 : GTA 5 ou GTA 6, comptes et ID unique, base de données, créateur de personnage, animations, inventaire par cases, barre de progression, nouveaux types du blueprint, commandes staff.
- Nouvelles pages : [Serveur local](/guide/serveur-local), [Comptes et ID unique](/framework/core/comptes), [Base de données](/framework/core/database), [Créateur de personnage](/framework/personnage), [Animations](/framework/animations).

## 29 novembre 2026

### Framework : vc_core 0.3.1, vc_ui 0.2.0

- Refonte complète en monolithe sans export : une seule globale `ViceCountry`, modules à cycle de vie, Lua 5.4 standard, aucun commentaire.
- Noyau : réseau avec limites et transferts découpés, callbacks, base de données avec migrations, comptes, personnages (Lucia, Jason), permissions par rang ou ACE, spawn, heure et météo.
- Couche GTA 6 : `game/natives.lua` généré depuis la NativeDB de ScriptHook VI (2 053 natives nommées), `Game.Supports`, entités, joueur, streaming, monde ; clés de modèles 64 bits.
- Blueprint : actions, conditions et points configurés en jeu par menus, objets liés à une action.
- Objets : catalogue, inventaires persistants, coffres avec clé et propriétaire, rafraîchis en direct.
- Activité : crochetage.
- Interface : notifications, prompt d'interaction, mini-jeu de crochetage, sélection initiale des menus.
- Outils : lint des globales, générateurs de natives et de données, scénario de bout en bout sur Lua 5.4 avec validation des menus par les schémas de `vc_ui`.
- Données : 2 521 peds, 327 véhicules, 112 armes, 14 météos, 64 contrôles, 199 zones.

### Documentation 0.2.0

- Réécriture des pages du framework : noyau, couche GTA 6, objets, blueprint, administration, interface, outils.
- Guide : introduction, installation et architecture mis à jour.
- GTA 6 : état des capacités, constats sur le jeu, checklist de portage, natives appelées par le framework.
- Référence : données du jeu disponibles, drapeaux d'entité, niveau de recherche, modèles, météo.

## 27 novembre 2026

### Documentation 0.1.0

- Première version publique de la documentation.
- Guide : introduction, installation, architecture et conventions.
- Référence de l'API de `vc_core` (spawn, adaptateurs) et de `vc_ui` (NUI, menus, développement).
- Explorateur de natives GTA 6, avec une page par namespace.
- Données de référence : types, niveaux de confiance et valeurs connues.
- Préparation GTA 6 : état, checklist de portage et correspondance GTA V → GTA 6.

### Natives : build PS5 01.002.001

- Premier dump publié : 6 649 natives réparties dans 15 namespaces.
- 163 natives étudiées, dont 18 confirmées en jeu.

## Versions du framework

| Ressource | Version | Contenu |
| --- | --- | --- |
| `vc_core` | 0.7.0 | Framework monolithique : noyau, couches GTA 5 et GTA 6, comptes, créateur de personnage, blueprint, inventaire, animations, crochetage, staff. |
| `vc_ui` | 0.2.0 | Pont NUI React : menus, inventaire, objets reçus, barre de progression, notifications, prompt, crochetage et mock de développement. |
| `vc_emotes` | 1.0.0 | Animations et objets streamés des animations personnalisées. |
| `vc_data` | — | Données du jeu en TSV, converties dans `vc_core/data/`. |
