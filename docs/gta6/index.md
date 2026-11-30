# Préparation GTA 6

## État actuel

- **GTA 6 est sorti sur console.** Aucune version PC n'est annoncée, et aucun runtime de script communautaire n'existe pour le jeu.
- **Le framework est écrit pour GTA 6 dès maintenant.** Il suppose un runtime de type Cfx (événements, state bags, NUI, commandes, key mapping) et du Lua 5.4 standard. Les manifestes déclarent `games { 'gta5', 'gta6' }`, valeur à confirmer à la sortie PC.
- **En attendant, il tourne sur GTA 5.** Avec `vc_game gta6`, la couche GTA 6 de `game/` est chargée ; avec `vc_game gta5` (le défaut), la couche GTA 5 et les natives de FiveM. Tout le reste du framework est commun. Voir [Couche du jeu](/framework/game/) et [Serveur local](/guide/serveur-local).
- **Les natives viennent des builds console.** Xbox 1.0.2.1 et PS5 01.002.001 ont les mêmes hashes. La mise à jour 1.0.2.2 du 23 novembre 2026 n'est pas encore cartographiée.
- **Le cadre d'utilisation reste à préciser.** Les Mod Guidelines de Rockstar (septembre 2026) réservent le multijoueur moddé à leur Creator Platform. Les données reprises ici sont sous licence (CC BY 4.0, MIT) ; garder une copie locale des dépôts sources, ils peuvent disparaître.

## Ce que le framework sait faire

`Game.Supports`, dans `vc_core/game/game.lua`, déclare l'état de chaque capacité. Un module appelle `Game.Can(clé)` et saute l'étape au lieu d'échouer.

| Clé | État | Natives | Dans le framework |
| --- | --- | --- | --- |
| `invincible` | confirmed | `SET_ENTITY_INVINCIBLE` | Protège le joueur pendant le spawn. |
| `wanted` | confirmed | `CLEAR_PLAYER_WANTED_LEVEL`, `VI_RAISE_PLAYER_WANTED_LEVEL`, `GET_PLAYER_WANTED_LEVEL`, `SET_MAX_WANTED_LEVEL` | Efface les étoiles au spawn ; action blueprint « Niveau de recherche ». |
| `clock` | confirmed | `SET_CLOCK_TIME`, `SET_CLOCK_DATE`, `GET_CLOCK_*`, `_SET_MILLISECONDS_PER_GAME_MINUTE` | Horloge synchronisée depuis le serveur. |
| `teleport` | confirmed | `SET_ENTITY_COORDS` | Spawn et téléportations. |
| `visibility` | confirmed | `SET_ENTITY_VISIBLE` | Disponible dans `Game.Entity`. |
| `collision` | confirmed | `SET_ENTITY_COLLISION` | Disponible dans `Game.Entity`. |
| `heading` | lead | `SET_ENTITY_HEADING`, `GET_ENTITY_HEADING` | Cap au spawn, en radians. |
| `modelLoading` | lead | `REQUEST_MODEL`, `HAS_MODEL_LOADED`, `IS_MODEL_VALID`, `SET_MODEL_AS_NO_LONGER_NEEDED` | Chargement et libération des modèles. |
| `playerModel` | lead | `SET_PLAYER_MODEL`, `GET_PLAYER_INDEX` | Lucia ou Jason, menu des peds. |
| `freeze` | lead | `FREEZE_ENTITY_POSITION` | Disponible dans `Game.Entity`. |
| `weather` | lead | `SET_WEATHER_TYPE` | Météo choisie par le staff. |
| `ground` | lead | `REQUEST_COLLISION_AT_COORD`, `GET_GROUND_Z_AND_NORMAL_FOR_3D_COORD` | Hauteur du sol quand un point n'a pas de `z`. |
| `entityCreation` | blocked | — | La création de peds et de véhicules est asynchrone (`Task<T>`) et liée au script appelant. |
| `fade` | missing | — | Aucun `DO_SCREEN_FADE_*` identifié. |
| `revive` | missing | — | Réanimation non testée. |
| `session` | missing | — | Jeu console solo : pas de session réseau. |
| `appearance`, `animation`, `vitals`, `waypoint`, `marker`, `vehicles` | missing | — | Créateur, animations, santé et armure, point GPS, checkpoints, véhicules du staff : disponibles sur GTA 5 seulement. |

Sur GTA 6, le menu des animations ne s'ouvre pas, « Modifier mon personnage » et le sous-menu Marqueur n'apparaissent pas, et les actions du blueprint qui en dépendent échouent avec un message (« Soin impossible. », « Animation impossible. »…).

« Confirmée » signifie observée en jeu par ScriptHook VI ou par les tests de l'explorateur ; « piste » signifie signature établie par analyse du code, sans test en jeu. La liste native par native est dans [Natives du framework](/gta6/natives).

## Deux sources de natives

| Source | Rôle | Contenu |
| --- | --- | --- |
| NativeDB de [ScriptHook VI](https://github.com/modpapi/scripthook-vi) (CC BY 4.0) | Génère `vc_core/game/natives.lua` avec `npm run natives` | 2 053 natives nommées sur 6 829, paramètres typés, niveau de confiance par nom. |
| Dump de recherche PS5 (`data/natives.json` de cette documentation) | Alimente l'[explorateur](/natives/) | Handlers PS5, notes de recherche et tests en jeu. |

Les deux partagent les hashes. Quand un nom diffère, la page [Natives du framework](/gta6/natives) le signale.

<NativeStats />

## Constats sur le jeu

| Sujet | Constat | Conséquence dans le framework |
| --- | --- | --- |
| Entités | Références de 16 octets : une entité occupe deux cellules, un `Vector3` aussi. | `Game.Vector3` construit les vecteurs ; les signatures suivent ces cellules. |
| Modèles | Les clés de modèles sont des hashes 64 bits : moitié basse de MurmurHash3_x64_128, graine 0, nom en minuscules. Vérifié sur 610 peds et 197 véhicules. | `ViceCountry.Hash.Model`. Lucia : `0x6B13B6B43F959856`. Jason, à confirmer : `0xFBF1DAE41545B75D`. |
| Joueur | Les natives « joueur » prennent un ped, sauf `SET_PLAYER_MODEL(index, clé, false)`. | `Game.Player.Index()` alimente `SET_PLAYER_MODEL`. |
| Niveau de recherche | `0x88C97E5E37D82C5F` monte le niveau sans jamais le baisser. | 0 étoile passe par `CLEAR_PLAYER_WANTED_LEVEL`. |
| Drapeaux d'entité | Les « raisons d'invincibilité » 2, 3, 6 et 7 appartiennent à un même jeu de drapeaux par entité : 0 figé, 1 invincible, 2 collisions, 3 visible, 6 ignoré par la police, 7 ignoré par tous. | `Game.Entity` expose Freeze, SetInvincible, SetCollision et SetVisible. |
| Caps | En radians. | `Game.Entity.SetHeading` reçoit des degrés et convertit. |
| Contrôles | Les `INPUT_*` sont des hashes, comme dans RDR2 ; 64 sont nommés. | `data/controls.lua`. |
| Météo | 14 types vus dans les scripts, 5 nommés : `SUNNY`, `FOG`, `OVERCAST`, `HURRICANE`, `THUNDERSTORM`. | `data/weather.lua` ; le menu staff affiche les hashes inconnus tels quels. |
| Création d'entités | Asynchrone (`Task<T>`) et liée au script appelant ; un pointeur C ne fonctionne pas pour `CREATE_VEHICLE`. | Aucun ped ni véhicule n'est créé pour l'instant. |
| Fondu d'écran | Aucun `DO_SCREEN_FADE_*` identifié. | Le spawn se fait sans fondu. |
| Position de départ | Aucune coordonnée de Vice City n'est connue. | Sans point d'apparition, le joueur reste où le jeu le place. Le staff crée des points blueprint de type « Point d'apparition ». |

## Ce qui reste inconnu

- **Le runtime de script sur PC** : quel environnement exécutera des ressources Lua, et proposera-t-il threads, événements, state bags et NUI comme Cfx.
- **Les hashes de la version PC**, à comparer aux hashes console.
- **Les manifestes** : `fx_version` et la déclaration du jeu.
- **Le modèle de Jason**, `player_story000_01`, très probable mais non vu en jeu.
- **Les natives marquées « piste »**, à tester une par une.

## Checklist de portage {#checklist}

1. Identifier le runtime et ses fonctions de base : threads, événements, state bags, NUI, commandes.
2. Régénérer `vc_core/game/natives.lua` depuis la NativeDB du build PC (`npm run natives`). Une native absente bloque le chargement avec son nom : la liste des manques est connue immédiatement.
3. Remplacer `data/natives.json` de cette documentation par le dump PC : l'explorateur se met à jour seul.
4. Tester chaque clé de `Game.Supports` et passer les pistes en `confirmed`.
5. Adapter `fxmanifest.lua` de `vc_core` et de `vc_ui`, régler `vc_game gta6` et utiliser une base de données propre à GTA 6 : les positions enregistrées sur GTA 5 n'ont pas de sens sur l'autre carte.
6. Vérifier les modèles de Lucia et de Jason, puis relever des coordonnées de Vice City pour les premiers points d'apparition.
7. Tester le spawn de bout en bout, puis l'interface, les menus, le coffre et le crochetage.
