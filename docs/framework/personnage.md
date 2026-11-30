# Créateur de personnage

Sur GTA 5, un nouveau joueur crée son personnage dans un **créateur freemode** : modèles `mp_f_freemode_01` et `mp_m_freemode_01`, réglés entièrement par les menus de `vc_ui`, appliqués en direct. Le code est dans `character/creator/` (module `Creator`) et dans `game/appearance.lua` et `game/studio.lua`. Sur GTA 6, le personnage reste Lucia ou Jason.

## Quand il s'ouvre {#ouverture}

Le créateur est actif quand `Config.Character.creator` vaut `true` et que le jeu est GTA 5. Au premier spawn, `Creator.Needed(player)` est vrai tant que le personnage n'a pas d'apparence (`character:Get('appearance')`) : le spawn automatique est remplacé par l'ouverture du créateur (`Spawn.Defer`).

Rien n'est écrit en base avant la validation. Un joueur qui quitte pendant la création ne laisse aucune ligne, et revient au créateur à sa prochaine connexion. Voir [Comptes et ID unique](/framework/core/comptes#enregistrement).

Le staff (`character.edit`, administrateur par défaut) rouvre le créateur sur son propre personnage depuis **Staff › Personnage › Modifier mon personnage** : prénom, nom, sexe et apparence actuels sont repris. À la validation, il revient à sa position.

## Le studio {#studio}

Le joueur est placé, figé et invincible, dans la salle de création de GTA Online, éclairée, HUD masqué. La caméra suit la rubrique ouverte : corps entier, visage, torse, jambes ou pieds.

| Touche | Effet |
| --- | --- |
| Q / D (A / D en QWERTY) | Tourne la caméra autour du personnage. |
| Z / S (W / S en QWERTY) | Monte ou descend la caméra. |
| Molette | Zoom, dans une plage limitée. |

Ces touches sont ignorées pendant la saisie du prénom ou du nom (`Menu.IsEditing()`). Le menu est ouvert avec `canMove = false` : le joueur ne bouge pas, et tous les contrôles du jeu sont coupés sauf la touche de parole. Échap ou Retour arrière sur la première page ne ferment pas le créateur : le menu revient à sa racine.

## Rubriques {#rubriques}

| Rubrique | Réglages |
| --- | --- |
| Racine | Prénom, Nom, Sexe (modèle freemode), puis les rubriques et **Enregistrer et continuer**. Chaque sexe garde ses réglages si on revient dessus ; un nouveau sexe reprend l'hérédité, les traits, les calques et les yeux. |
| Hérédité | Père et mère (24 et 22 visages), ressemblance et couleur de peau, de 0 (père) à 100 (mère). |
| Traits du visage | Les 20 traits, de −100 à 100 par pas de 5 : nez, sourcils, pommettes, joues, yeux, lèvres, mâchoire, menton, cou. |
| Cheveux et yeux | Coupe, variation, couleur et mèches (nuancier du jeu), couleur des yeux. |
| Apparence | Les 13 calques, un sous-menu chacun : style (−1 : aucun), intensité et, pour la barbe, les sourcils, la pilosité du torse, le maquillage, le fard à joues et le rouge à lèvres, une couleur. |
| Vêtements et accessoires | 15 pièces, un sous-menu chacune avec sa vue : modèle et couleur / texture, bornés par le jeu. Chapeaux, boucles d'oreilles, sous-vêtements, hauts, bras et gants, pantalons, chaussures, motifs, masques, lunettes, gilets, sacs, montres, colliers, bracelets. |

Chaque réglage s'applique en direct. Dans un nuancier, la teinte survolée s'affiche (`onFocus`) et n'est retenue qu'à la validation (Entrée) ; quitter la page remet la teinte validée.

## Validation {#validation}

**Enregistrer et continuer** appelle `vc:creator:finish` avec le prénom, le nom, le sexe et l'apparence. Le serveur :

1. refuse s'il n'y a pas de création en cours pour ce joueur ;
2. nettoie le prénom et le nom : 2 à 24 caractères, lettres (accents compris), espaces, apostrophes et tirets ; sinon « Prénom et nom : 2 à 24 lettres. » ;
3. valide l'apparence par son schéma ;
4. enregistre le nom, le modèle freemode du sexe et l'apparence dans les métadonnées du personnage ; un nouveau joueur est enregistré en base à ce moment (`player:Persist()`), un personnage existant est sauvegardé ;
5. republie `vc:character`, puis fait apparaître le joueur à un point d'apparition du blueprint s'il en existe, sinon au point par défaut de `config/spawn.lua` ; quand le staff a rouvert le créateur, à sa position.

L'apparence est réappliquée à chaque spawn sur un modèle freemode (voir [Spawn](/framework/core/spawn#spawn-run)).

### Apparence enregistrée {#apparence}

`character.metadata.appearance` :

| Champ | Contenu |
| --- | --- |
| `heritage` | `{ father, mother, shape, skin }` : visages 0 à 45, ressemblance et peau de 0 à 1. |
| `features` | 20 nombres de −1 à 1. |
| `overlays` | 13 `{ style, opacity, color }` : style −1 à 254, opacité 0 à 1, couleur 0 à 63. |
| `hair` | `{ style, texture, color, highlight }`. |
| `eyes` | 0 à 31. |
| `components` | Jusqu'à 10 `{ id, drawable, texture }`, `id` parmi 1, 3, 4, 5, 6, 7, 8, 9, 10, 11. |
| `props` | Jusqu'à 5 `{ id, drawable, texture }`, `id` parmi 0, 1, 2, 6, 7 ; `drawable` −1 retire l'accessoire. |

## API {#api}

| Fonction | Côté | Rôle |
| --- | --- | --- |
| `Creator.Needed(player)` | serveur | Le créateur est actif et le personnage n'a pas d'apparence. |
| `Creator.Begin(player)` | serveur | Ouvre le créateur d'un nouveau personnage (`vc:creator:open`). |
| `Creator.Edit(player)` | serveur | Rouvre le créateur sur le personnage actuel. `false, message` si le créateur est indisponible sur ce jeu, déjà ouvert, ou si le joueur n'est pas encore apparu. |

| Échange | Sens | Rôle |
| --- | --- | --- |
| `vc:creator:open` | serveur → client | Ouvre le studio avec `{ sex, firstName?, lastName?, appearance? }`. |
| `vc:creator:finish` | callback client → serveur | `prénom, nom, 'male' \| 'female', apparence`, 2 par seconde. |
| `vc:staff:creator` | callback client → serveur | Staff › Personnage › Modifier mon personnage (`character.edit`). |

Côté client, le créateur exige `Game.Can('appearance')`, confirmé sur GTA 5 seulement.
