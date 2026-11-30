# Natives du framework

Seul le dossier `vc_core/game/` appelle des natives GTA 6. Chaque fichier déclare les siennes en tête, par leur nom dans `game/natives.lua` :

```lua
local SET_ENTITY_COORDS <const>, SET_ENTITY_HEADING <const> = Game.Natives('SET_ENTITY_COORDS', 'SET_ENTITY_HEADING')
```

`Game.Natives` renvoie les hashes dans l'ordre demandé et lève une erreur avec le nom de chaque native absente. Après un changement de build, les natives à retrouver sont donc listées dès le chargement.

Le tableau est recalculé à chaque build de la documentation depuis `data/framework-natives.json`. L'état vient de `Game.Supports` ; une native sans capacité associée est marquée « Lecture ». Quand le hash existe dans l'[explorateur](/natives/), son nom y est lié avec son niveau de confiance.

<PortingTable />

## Capacités sans native

| Clé | État | Raison |
| --- | --- | --- |
| `entityCreation` | blocked | La création de peds et de véhicules est asynchrone (`Task<T>`) et liée au script appelant. Impossible depuis l'extérieur d'un script pour l'instant. |
| `fade` | missing | Aucun `DO_SCREEN_FADE_*` n'est identifié. |
| `revive` | missing | Réanimation non testée. |
| `session` | missing | Jeu console solo : pas de session réseau à attendre. |

## Fonctions du runtime

Ces fonctions ne sont pas des natives du jeu. Le framework les attend d'un runtime de type Cfx ; elles devront exister, ou être remplacées, dans le runtime GTA 6 PC.

<PortingTable runtime />

## Ajouter une native

1. Déclarer la native dans le fichier concerné de `vc_core/game/` avec `Game.Natives`, et l'envelopper dans une fonction de `Game.Entity`, `Game.Player`, `Game.Streaming` ou `Game.World`.
2. Si elle ouvre une capacité nouvelle, ajouter une clé à `Game.Supports` avec son état, et tester `Game.Can(clé)` dans le module qui l'utilise.
3. Ajouter une ligne à `data/framework-natives.json` de cette documentation : `lua`, `native`, `hash`, `file`, `support` (ou `null`) et `role`. Les hashes se lisent dans `game/natives.lua`.
