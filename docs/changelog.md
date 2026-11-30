---
outline: [2, 3]
---

# Changelog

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
| `vc_core` | 0.3.1 | Framework monolithique : noyau, couche GTA 6, blueprint, objets, crochetage, staff. |
| `vc_ui` | 0.2.0 | Pont NUI React : menus, notifications, prompt, crochetage et mock de développement. |
| `vc_data` | — | Données du jeu en TSV, converties dans `vc_core/data/`. |
