# Données de référence

Cette section rassemble ce qui sert à scripter sur GTA 6 : les types des signatures, les niveaux de confiance, les valeurs déjà identifiées et les données du jeu reprises par le framework.

## Pages

| Page | Contenu |
| --- | --- |
| [Types et confiance](/reference/types) | Les types utilisés dans les signatures, les niveaux de confiance et la notation des notes automatiques. |
| [Valeurs connues](/reference/valeurs) | Les valeurs déjà identifiées : modèles, sièges, drapeaux d'entité, niveau de recherche, horloge, météo. |

## Données du jeu

Les tables ci-dessous sont dans `vc_data/` (fichiers TSV) et converties en Lua dans `vc_core/data/` par `npm run data`. Les hashes concernent les builds console Xbox 1.0.2.1 et PS5 01.002.001.

| Données | Fichier | Contenu |
| --- | --- | --- |
| Peds | `peds.tsv` → `data/peds.lua` | 2 521 modèles sur 2 714, en 9 catégories (personnages, ambiants, métiers, gangs, cinématiques, missions, événements, animaux, autres), avec la clé 64 bits et le joaat. |
| Véhicules | `vehicles.tsv` → `data/vehicles.lua` | 327 modèles, dont 197 clés relevées en jeu, classés par page du compendium. |
| Armes | `weapons.tsv` → `data/weapons.lua` | 112 armes et causes de dégâts, en joaat. |
| Munitions | `ammo.tsv` | 17 types passés par les scripts du jeu, 8 nommés. |
| Météo | `weather.tsv` → `data/weather.lua` | 14 types, 5 nommés. |
| Contrôles | `controls.tsv` → `data/controls.lua` | 83 `INPUT_*` en hashes, 64 nommés. |
| Zones | `areas.tsv` → `data/areas.lua` | 199 zones nommées de Leonida avec leur centre `x`, `y`. Pas de `z`. |
| Natives clés | `natives-cles.tsv` | 75 natives utiles au framework, avec la signature typée et le nombre de cellules. |

Il manque encore : les blips et icônes de carte, les coordonnées d'intérieurs et toute donnée propre à la version PC.
