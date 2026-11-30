# Animations

Sur GTA 5, le framework propose **4 006 animations**, décrites comme données dans `data/gta5_emotes.lua`. Le menu est un menu `vc_ui` : on continue de marcher pendant qu'on choisit. Le code est dans `activities/emotes/` (module `Emotes`) et `game/animation.lua`. Sur GTA 6, `Game.Can('animation')` est faux : le menu ne s'ouvre pas.

## En jeu {#en-jeu}

| Touche ou commande | Effet |
| --- | --- |
| `F5` · `/em` · `/emotes` | Menu des animations : **Arrêter l'animation**, **Rechercher**, puis les catégories jouables avec leur nombre. |
| `/e <commande>` · `/emote <commande>` | Joue l'animation de cette commande. |
| `/e` · `/e c` · `X` | Arrête l'animation en cours et range les objets. |

La recherche porte sur le nom et sur la commande, dans toutes les catégories, et s'arrête à 495 résultats. Deux animations sont séparées d'au moins 500 ms. Les touches se changent dans les réglages du jeu (key mapping).

## Catégories {#categories}

| Catégorie | Contenu |
| --- | --- |
| Général | Gestes, postures, réactions. |
| Danses · Nouvelles danses | Danses. |
| Avec un objet | Animations qui mettent un objet en main. |
| Manger et boire | Nourriture et boissons, avec leur objet. |
| Nouvelles animations | Animations supplémentaires. |
| Animaux | Réservées à certains modèles d'animaux. |
| Scénarios | Scénarios du jeu, joués sur place ; impossibles dans un véhicule. |
| À deux · Nouvelles animations à deux | 302 animations dans les données, pas encore jouables (il faut la demande à l'autre joueur). |

Le menu n'affiche que ce que le personnage peut jouer : un humain ne voit pas les animations d'animaux, un animal ne voit que celles de son type.

## Données {#donnees}

Chaque animation suit ses données :

| Champ | Effet |
| --- | --- |
| `id`, `label` | La commande (`/e <id>`) et le nom affiché. |
| `dict`, `clip` | Dictionnaire et clip ; une liste en propose plusieurs, tirés au hasard. |
| `scenario` | Un scénario du jeu à la place d'un clip. |
| `stuck`, `move`, `loop` | Flags : Stuck (50), Move (51), Loop (1). Sans flag, l'animation se joue une fois, ou en Move dans un véhicule. |
| `duration`, `delay` | Durée du clip, délai avant de le jouer. |
| `props` | Objets attachés aux os, avec position, rotation et variante. |
| `exit` | Animation de sortie jouée à l'arrêt. |
| `peds` | Types d'animaux autorisés ; sans ce champ, réservée aux humains. |
| `custom` | Demande des animations ou des objets streamés. |
| `partner` | Animation à deux, ignorée pour l'instant. |

## `vc_emotes` {#vc-emotes}

1 816 animations utilisent des animations et des objets streamés. Ils sont fournis par la ressource `vc_emotes` (154 Mo, dossier `stream/`), qui déclare aussi les fichiers `.ytyp` de ses objets (`DLC_ITYP_REQUEST`). Elle ne contient aucun script.

```cfg
ensure vc_emotes
```

Sans elle, ces animations sont masquées : avant de proposer une animation `custom`, le client vérifie que ses dictionnaires et ses objets existent dans le jeu, et garde la réponse. Une animation indisponible répond « Animation indisponible sur ce serveur. ».

## Blueprint {#blueprint}

| Action | Réglages |
| --- | --- |
| **Animation** (`emote.play`) | Animation choisie dans la liste (recherche par nom ou par commande), durée en secondes (0 : jusqu'à `X`), **Barre de progression** de la même durée, texte de la barre, bouger ou non, annulable avec `X`. |
| **Arrêter l'animation** (`emote.stop`) | — |

Avec la barre, l'animation et la barre démarrent ensemble ; à la fin, l'animation s'arrête et l'action réussit. Annulée, l'animation s'arrête et l'objet utilisé est gardé. Cette action a sa propre barre : le sous-menu générique « Barre de progression » n'apparaît pas sur ce type.

Reliée à un objet (Blueprint › Objets utilisables), l'animation se joue quand on utilise l'objet : par exemple « Sandwich », action **Animation** *Sandwich* 5 secondes avec barre, quantité consommée 1. Une animation peut aussi être lancée pendant une autre action avec **Lancer aussi**. Voir [Blueprint](/framework/blueprint/#types-action).

## API {#api}

| Fonction | Côté | Rôle |
| --- | --- | --- |
| `Emotes.Play(id, secondes?)` | client | Joue l'animation ; `secondes` l'arrête après ce temps. `false, raison` : `unsupported`, `unknown_emote`, `cooldown`, `not_in_world`, `wrong_ped`, `in_vehicle`, `unavailable`. |
| `Emotes.Stop()` | client | Arrête l'animation, range les objets, joue l'animation de sortie. |
| `Emotes.IsPlaying()` | client | Une animation est en cours. |
| `Emotes.Get(id)` | client | Les données d'une animation. |
| `Emotes.Options()` | client | Les animations disponibles, pour un sélecteur. |
| `Emotes.OpenMenu()` | client | Ouvre le menu des animations. |

Une barre de progression annulée arrête aussi l'animation en cours (`Progress.Run`).

`config/emotes.lua` :

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `menuKey` | `F5` | Touche du menu. |
| `cancelKey` | `X` | Touche d'arrêt. |
| `commands` | `e`, `emote` | Commandes pour jouer une animation. |
| `menuCommands` | `em`, `emotes` | Commandes du menu. |
| `cooldownMs` | `500` | Délai minimal entre deux animations. |
| `searchLimit` | `495` | Résultats maximum d'une recherche. |

## Licence {#licence}

Les données d'animations (`data/gta5_emotes.lua`) proviennent de [scully_emotemenu](https://github.com/Scullyy/scully_emotemenu), sous licence [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html).
