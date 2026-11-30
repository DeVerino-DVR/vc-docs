# Blueprint

Le blueprint permet au staff de composer des comportements **en jeu, par menus**. Rien ne se code et il n'y a pas de graphe à relier : chaque action, condition et point porte un numéro, et ses réglages sont générés depuis son type. Chaque ligne du menu explique ce qu'elle fait en bas de la liste. Les développeurs ajoutent des types ; le staff les assemble.

| Entité | Rôle | Table |
| --- | --- | --- |
| **Action** | Un comportement typé : ouvrir un coffre, crocheter, donner un objet, jouer une animation, téléporter, notifier, enchaîner d'autres actions… | `vc_blueprint_actions` |
| **Condition** | Une règle typée, rattachée à une action : posséder un objet, avoir un job, une heure, une chance, une combinaison. | `vc_blueprint_conditions` |
| **Point** | Une position du monde reliée à une action : le joueur s'approche, voit le prompt, appuie sur `E`. Un checkpoint du jeu peut la signaler. | `vc_blueprint_points` |
| **Objet utilisable** | Un objet du catalogue relié à une action : l'utiliser depuis l'inventaire déclenche l'action. Voir [Objets](/framework/items/#usage). | `vc_item_actions` |

Les trois tables ont les colonnes `id`, `name`, `type`, `data` (JSON des réglages), `updated_by`, `created_at`, `updated_at`. Tout est chargé en mémoire au démarrage ; chaque modification est écrite aussitôt, par le repository `Database.Blueprint` (voir [Base de données](/framework/core/database#repositories)).

## Guide du staff {#guide}

Le menu s'ouvre par `F10` › **Blueprint** (permission `blueprint.edit`). Sa racine propose **Créer un point ici**, puis **Points**, **Actions**, **Conditions** (avec leur nombre) et **Objets utilisables**. Retour arrière sur la racine ramène au menu staff.

### Un coffre à clé réservé à la police {#guide-coffre}

1. Se placer devant le coffre : **Créer un point ici**, puis **Nouvelle action…** et le type **Ouvrir un coffre**. Le point et l'action sont créés et reliés ; la fiche du point s'ouvre (« Point #n créé à tes pieds. »).
2. **Régler cette action** : **Emplacements**, **Poids maximum**, **Clé** *Clé en bronze*, **Propriétaire** *Un job*, puis **Job** › *Police de Vice City*, grade minimum 1. **Nom** : « Coffre du poste ».
3. De retour sur la fiche du point, **Marqueur** : choisir un type et une couleur ; le checkpoint apparaît aussitôt.

Le joueur qui s'approche voit « E · ouvrir le coffre ». Un policier ou un porteur de la clé ouvre le coffre dans sa vue inventaire ; les autres reçoivent « Il te faut : Clé en bronze. ».

### Un crochetage qui ouvre un coffre {#guide-crochetage}

1. **Actions › Créer une action**, type **Ouvrir un coffre**, propriétaire *Tout le monde*, sans clé. Aucune action ne se déclenche seule : sans point ni objet lié, ce coffre n'est accessible que par l'action qui l'enchaîne.
2. **Créer une action** **Crochetage** : goupilles, difficulté, **Outil requis** *Crochet*, casse de l'outil, puis **Action en cas de réussite** › le coffre.
3. **Créer un point ici** et choisir l'action de crochetage.

Le joueur voit « E · crocheter », doit posséder un crochet, joue le mini-jeu ; en cas de réussite le coffre s'ouvre, en cas d'échec le crochet peut casser.

### Un sandwich qui se mange {#guide-objet}

1. **Actions › Créer une action**, type **Animation** : *Sandwich*, 5 secondes, **Barre de progression** cochée, texte « Tu manges… ».
2. **Objets utilisables** › *Sandwich* : **Action à l'utilisation** › l'action, **Quantité consommée** 1.

Utiliser le sandwich joue l'animation avec une barre de cinq secondes, puis le consomme. Annulée avec `X`, l'animation s'arrête et le sandwich est gardé.

### Les listes {#guide-listes}

Chaque liste commence par **Créer…** et **Rechercher** (par nom, type ou numéro). Une ligne affiche `#n · nom` et le type à droite ; une entité désactivée est grisée. Au-delà de 30 pages, le menu affiche « Affine la recherche pour voir la suite ».

### La fiche d'une entité {#guide-fiche}

- Chaque ligne porte une description, affichée en bas de la liste quand elle est sélectionnée.
- **Type** (actions et conditions) : valider pour changer de type ; ses réglages repartent de zéro.
- Les textes, nombres, cases et sélecteurs se modifient en ligne ; un nombre avec un pas devient un curseur. Une valeur hors limites est refusée avec « Valeur invalide. ».
- Un objet, une animation, un job, une action ou une condition s'ouvre dans un sélecteur avec recherche. Le sélecteur d'action propose **Nouvelle action…**, qui crée l'action, la relie ici, puis la laisse se régler depuis sa fiche.
- Un propriétaire se règle dans une sous-page : *Tout le monde*, *Un personnage* (son numéro) ou *Un job* (job et grade minimum). Une liste d'objets, d'actions ou de conditions se gère dans une sous-page (ajouter, retirer, quantité).
- **Position** : valider déplace le point, ou la destination, à tes pieds.
- Sur un point, **Régler cette action** ouvre la fiche de l'action reliée. La ligne **Distance d'interaction** affiche la zone d'interaction par un checkpoint tant qu'elle est sélectionnée.
- **Barre de progression** (actions) et **Marqueur** (points) sont des sous-menus de la fiche.
- **Tester sur moi** (actions, permission `blueprint.test`), **Aller au point** (points, permission `staff.teleport`), **Dupliquer**, **Supprimer** avec confirmation (**Annuler** / **Supprimer définitivement**).
- **Utilisé par** liste les points, actions, conditions et objets qui référencent l'entité (20 au plus).

### Objets utilisables {#guide-objets}

La liste montre chaque objet du catalogue et le numéro de son action. La fiche d'un objet règle **Action à l'utilisation** (ou *Aucune*) et **Quantité consommée** (0 à 1000) ; la quantité demande d'abord une action.

## Réglages communs {#reglages}

| Entité | Champ | Type | Défaut |
| --- | --- | --- | --- |
| Action | `name` | texte 1–64 | le libellé du type |
| | `condition` | condition, facultative | — |
| | `cooldown` | entier 0–86400 (secondes), par joueur | 0 |
| | `prompt` | texte ≤ 64 | — |
| | `also` | liste d'actions (**Lancer aussi**) | — |
| | `enabled` | oui/non | oui |
| | `progressSeconds` | nombre 0–300, pas de 0,5 (sous-menu **Barre de progression**) | 0 : pas de barre |
| | `progressLabel` | texte 1–60 | « En cours… » |
| | `progressMove` | oui/non : le joueur peut bouger | oui |
| | `progressCancelable` | oui/non : annulable avec `X` | oui |
| Condition | `name` | texte 1–64 | le libellé du type |
| | `negate` | oui/non | non |
| | `message` | texte ≤ 120 | message du type |
| Point | `name` | texte 1–64 | « Nouveau point » |
| | `action` | action, facultative | — |
| | `prompt` | texte ≤ 64 | — |
| | `radius` | nombre 0,5–15, pas de 0,5 (mètres) | 1,5 |
| | `position` | position | la position du staff à la création |
| | `enabled` | oui/non | oui |
| | `markerType` … `markerElevation` | sous-menu **Marqueur**, voir [Marqueur](#marqueur) | invisible |

Les réglages propres au type (ses **détails**) suivent le type dans la fiche.

**Lancer aussi** joue d'autres actions en même temps que celle-ci, avec la même origine : une animation pendant qu'on reçoit un objet, ou pendant la barre de progression. L'échec d'une action lancée aussi est notifié au joueur sans bloquer l'action principale.

**Barre de progression** : la barre passe d'abord, l'action se fait à la fin. Annulée (`X`) ou interrompue par la mort du joueur, rien ne se passe et l'objet utilisé est gardé. Pendant la barre, l'inventaire est fermé et le serveur refuse de l'ouvrir, de déplacer, de donner ou d'utiliser un autre objet. Les types qui ont leur propre barre (`emote.play`) n'affichent pas ce sous-menu.

### Marqueur {#marqueur}

Le marqueur d'un point est un checkpoint du jeu (`CreateCheckpoint`) posé au sol sur le point. Il est créé une fois à l'arrivée des points, recréé quand le point change, supprimé quand il disparaît : aucune boucle, le jeu l'affiche seul. Chaque réglage se voit en direct. Le jeu limite le nombre de checkpoints affichés en même temps. GTA 5 seulement pour l'instant (`Game.Can('marker')`) : sur GTA 6, le sous-menu n'apparaît pas.

| Champ | Réglage | Défaut |
| --- | --- | --- |
| `markerType` | Invisible ; Cylindre, avec une, deux ou trois flèches, flèche circulaire ou drapeau à damier ; Anneau, avec les mêmes variantes ou un avion | Invisible |
| `markerColor` | Gris, Blanc, Noir, Rouge, Orange, Jaune, Vert, Bleu, Violet, Rose | Blanc |
| `markerOpacity` | 0 à 100 %, pas de 5 ; 0 n'affiche plus le checkpoint | 100 |
| `markerSize` | Diamètre, 0,5 à 10 m | 1 |
| `markerHeight` | Hauteur du cylindre, 0,1 à 10 m | 0,5 |
| `markerElevation` | −1 à 5 m ; 0 : posé sur le sol, un anneau debout sur le sol | 0 |

## Types d'action {#types-action}

| Type | Catégorie | Réglages | Effet |
| --- | --- | --- | --- |
| `none` · Aucune | Général | — | Ne fait rien. Pratique pour préparer un point. |
| `notify` · Notification | Général | `message` (1–200), `kind` (information, succès, avertissement, erreur) | Affiche un message. |
| `sequence` · Plusieurs actions | Général | `actions`, `stopOnFailure` (oui) | Exécute des actions dans l'ordre. |
| `chance` · Chance | Général | `percent` (1–100), `success`, `failure` | Tire au sort l'action à lancer. |
| `delay` · Attente | Général | `seconds` (1–600), `action` | Attend puis lance l'action. |
| `progress` · Barre de progression | Général | `label` (1–60), `seconds` (0,5–300), `canMove`, `cancelable`, `success`, `failure` | Barre qui se remplit, puis l'action de fin ; annulée, l'action « si annulée ». Prompt « commencer ». |
| `confirm` · Demande de confirmation | Général | `question` (1–60), `details` (≤ 200), `yes`, `no` | Menu Oui / Non, joueur figé ; sans réponse après 30 s, c'est Non. |
| `teleport` · Téléportation | Joueur | `destination` (position) | `Spawn.Teleport`. Prompt « se téléporter ». |
| `character.model` · Changer de personnage | Joueur | `character` (Lucia, Jason) | `Spawn.SetModel`, enregistré sur le personnage. |
| `wanted` · Niveau de recherche | Joueur | `level` (0–5) | 0 efface les étoiles. |
| `job.set` · Donner un job | Joueur | `job`, `grade` (1–20) | Change le job, republie le personnage, notifie. |
| `health` · Soigner | Joueur | `percent` (1–100, pas de 5) | Remet la santé au niveau choisi. |
| `armor` · Armure | Joueur | `percent` (0–100, pas de 5) | Fixe l'armure ; 0 la retire. |
| `waypoint` · Point GPS | Joueur | `destination` (position) | Place un point sur la carte, avec l'itinéraire. |
| `emote.play` · Animation | Joueur | `emote`, `seconds` (0–600), `bar`, `barLabel`, `canMove`, `cancelable` | Joue une animation de la liste ; 0 seconde : jusqu'à `X`. Avec `bar`, une barre de la même durée. Voir [Animations](/framework/animations#blueprint). |
| `emote.stop` · Arrêter l'animation | Joueur | — | Arrête l'animation en cours et range les objets. |
| `item.give` · Donner un objet | Objets | `item`, `count` (1–1000) | `Inventory.Add`. |
| `item.remove` · Retirer un objet | Objets | `item`, `count`, `success`, `failure` | Retire, puis enchaîne selon le résultat. |
| `storage.open` · Ouvrir un coffre | Objets | `slots`, `weight`, `owner`, `key`, `personal` | Voir [Coffres](/framework/items/#coffres). Prompt « ouvrir le coffre ». |
| `spawn.point` · Point d'apparition | Monde | — | Les points reliés deviennent des apparitions pour les nouveaux personnages. |
| `lockpick` · Crochetage | Activités | `pins` (1–10), `difficulty` (facile, normale, difficile), `tool` (défaut *Crochet*), `breakChance` (0–100), `success`, `failure` | Mini-jeu de 120 s au plus, puis enchaîne. Prompt « crocheter ». |

La difficulté règle la tolérance et la vitesse du mini-jeu : facile 32° et 0,55 tour/s, normale 20° et 0,85, difficile 11° et 1,25. Les actions qui agissent sur le jeu (santé, armure, GPS, animation, niveau de recherche) demandent la capacité correspondante de `Game.Supports` ; sur GTA 6, seule `wanted` est disponible.

## Types de condition {#types-condition}

| Type | Catégorie | Réglages | Message par défaut |
| --- | --- | --- | --- |
| `all` · Toutes les conditions | Logique | `conditions` | Conditions non remplies. |
| `any` · Au moins une condition | Logique | `conditions` | Aucune condition remplie. |
| `chance` · Chance | Logique | `percent` (1–100) | Pas de chance. |
| `cooldown.global` · Recharge partagée | Logique | `seconds` (1–604800) | Quelqu'un vient déjà de le faire, reviens plus tard. |
| `item.has` · Posséder un objet | Objets | `item`, `count` (1–10000) | Il te faut : *objet*. / Il te faut *objet* x*n*. |
| `job.is` · Avoir un job | Personnage | `job`, `grade` minimum | Réservé : *job*. |
| `owner.is` · Être le propriétaire | Personnage | `owner` | Accès réservé. |
| `group.is` · Rang staff | Personnage | `group` (rang minimum) | Réservé au staff. |
| `vehicle.in` · Être dans un véhicule | Personnage | — | Il faut être dans un véhicule. |
| `armed` · Avoir une arme en main | Personnage | — | Il faut avoir une arme en main. |
| `health.min` · Santé minimale | Personnage | `percent` (1–100, pas de 5) | Tu es trop blessé. |
| `time.between` · Heure de jeu | Monde | `from`, `to` (0–23) | Pas à cette heure-ci. |
| `time.real` · Heure réelle | Monde | `from`, `to` (0–23), heure du serveur | Pas à cette heure-ci. |

- Une plage horaire, de jeu ou réelle, peut passer minuit (22 → 6).
- **Recharge partagée** : une seule utilisation pour tout le serveur pendant la durée choisie (un braquage, un largage). La dernière utilisation est gardée en mémoire par condition.
- **Véhicule**, **arme en main** et **santé minimale** lisent le ped côté serveur (OneSync). La santé va de 0 % (100 points) à 100 % (200 points).
- **Inverser le résultat** retourne n'importe quelle condition ; **Message en cas de refus** remplace le message du type.

## Types de champ {#champs}

`Blueprint.Fields` décrit à la fois la validation serveur et le formulaire du menu. Un champ a un `id` (`^[%a][%w]*$`), un `kind`, un `label`, et selon le type `min`, `max`, `step`, `default`, `optional`, `options`, `placeholder`, `description`, `group`.

| `kind` | Valeur | Validation | Menu |
| --- | --- | --- | --- |
| `text` | chaîne | longueur UTF-8 entre `min` et `max` (64), espaces rognés | saisie |
| `integer` | entier | entre `min` et `max` | curseur avec `min`, `max` et `step`, sinon saisie |
| `number` | nombre fini | entre `min` et `max` | curseur avec `min`, `max` et `step`, sinon saisie (virgule acceptée) |
| `boolean` | booléen | | case à cocher |
| `choice` | une des `options` (`{ value, label }`) | | sélecteur |
| `item` | id du catalogue | existe | sélecteur avec recherche |
| `items` | `{ [item] = quantité }` | objets connus, quantités 1–`maxCount` (1000), `maxItems` (20) objets au plus | sous-page |
| `action`, `condition` | numéro | entier ≥ 1 | sélecteur ; pour une action, **Nouvelle action…** |
| `actions`, `conditions` | liste de numéros | `maxItems` (20) au plus | sous-page |
| `position` | `{ x, y, z, heading }` | ±20000 en x et y, z entre −1000 et 5000, cap normalisé | valider prend la position actuelle |
| `owner` | `{ type = 'everyone' }`, `{ type = 'character', id }`, `{ type = 'job', id, grade }` | job connu, grade dans ses grades | sous-page |
| `job` | id de `data/jobs.lua` | existe | sélecteur |
| `emote` | id d'une animation de `data/gta5_emotes.lua` | existe, hors animations à deux | sélecteur avec recherche par nom ou par commande |

- `description` s'affiche en bas du menu quand la ligne est sélectionnée : tout champ que le staff ne comprend pas d'emblée en porte une.
- `step` transforme un `integer` ou un `number` borné en curseur.
- `group` range des champs de base dans un sous-menu de la fiche : `progress` (Barre de progression) et `marker` (Marqueur).

Un champ `optional` accepte l'absence ; sinon l'absence prend le défaut du type, et un champ sans défaut (position, objet) est requis. Les réglages d'une entité sont revalidés à chaque exécution : un réglage devenu invalide refuse l'action avec « Action #n mal configurée : *champ* : *raison* ».

| Fonction | Description |
| --- | --- |
| `Fields.Define(fields, owner)` | Vérifie la déclaration d'une liste de champs, erreur au chargement sinon. |
| `Fields.Default(field)` | Le défaut, copié s'il s'agit d'une table. |
| `Fields.Check(field, value) -> boolean, normalized\|message` | Valide et normalise une valeur. |
| `Fields.Validate(fields, values) -> boolean, details\|message` | Valide tous les champs. |
| `Fields.Defaults(fields)` | Tous les défauts. |
| `Fields.Find(fields, id)` | |
| `Fields.Describe(fields)` | La description envoyée au client pour générer les menus. |
| `Fields.Emote(id)` | Les données d'une animation, ou `nil`. |

## Exécution {#execution}

### `Blueprint.Run` {#blueprint-run}

```lua
Blueprint.Run(player, actionId, base?, depth?) -> boolean, reason?
```

1. Refuse si le personnage n'est pas encore enregistré : « Termine d'abord la création de ton personnage. ».
2. Refuse au-delà de `Config.Blueprint.maxDepth` (16) enchaînements : `too_deep`.
3. L'action doit exister (`missing_action`), être activée (`disabled_action`) et avoir un type connu (`unknown_type`).
4. La recharge est **par personnage** : `cooldown` encore actif → `cooldown`.
5. La condition de l'action, si elle existe, est vérifiée par `Blueprint.Check`.
6. Les détails sont revalidés (« Action #n mal configurée »).
7. Les actions de **Lancer aussi** partent chacune dans leur thread, à la profondeur suivante.
8. Si `progressSeconds` est positif et que le type n'a pas sa propre barre, la barre de progression s'affiche chez le joueur ; annulée → `cancelled` (« Action annulée. »).
9. `run(context, details)` tourne dans un `pcall` : une erreur est journalisée et renvoie `action_error`. `false, message` du type est transmis tel quel ; `true` arme la recharge.

`base` fournit le contexte d'origine : `{ point, origin = 'point' }`, `{ item, origin = 'item' }`, `{ origin = 'staff' }`. `Blueprint.Use(player, actionId, base)` fait la même chose et notifie le joueur de l'échec avec `Blueprint.Explain(reason)`, qui traduit les raisons ci-dessus.

### `Blueprint.Check` {#blueprint-check}

```lua
Blueprint.Check(player, conditionId, context?, depth?) -> boolean, message?
```

Refuse au-delà de `conditionDepth` (8) imbrications (`too_nested`), exige une condition et un type existants (`missing_condition`), revalide ses détails, appelle `check(context, details, depth, condition)` dans un `pcall` (`condition_error`). `negate` inverse le résultat. Le message de refus est, dans l'ordre, celui réglé par le staff, celui du type (chaîne ou fonction des détails), ou « Condition non remplie. ».

### Le contexte {#contexte}

| Champ | Contenu |
| --- | --- |
| `context.player` | L'objet joueur serveur. |
| `context.source` | Son `src`. |
| `context.action` | L'action en cours. |
| `context.point`, `context.item` | Le point ou l'objet d'origine, s'il y en a. |
| `context.origin` | `'action'`, `'point'`, `'item'` ou `'staff'`. |
| `context.depth` | Profondeur d'enchaînement. |
| `context:Run(actionId) -> boolean, reason?` | Lance une autre action à la profondeur suivante ; `nil` renvoie `true`. |
| `context:Notify(text, kind?)` | Notifie le joueur. |

Le même contexte est passé aux conditions, qui peuvent ainsi lire `context.point` ou `context.item`.

## Points {#points}

Le client reçoit tous les points actifs à sa connexion (`vc:blueprint:points`, par `Net.EmitLarge`) et chaque changement ensuite (`vc:blueprint:point`, avec `nil` pour un retrait). Un point n'est envoyé que s'il est activé, relié à une action activée et positionné. Il arrive sous la forme `{ id, x, y, z, h, r, p, m }` : position, cap, rayon, texte d'aide et marqueur.

À l'arrivée d'un point, le client crée son checkpoint (s'il a un marqueur et que `Game.Can('marker')`), et le supprime au retrait. Les points sont rangés dans une grille de 32 m ; toutes les `intervalMs`, le client cherche le plus proche dans `range` dont le rayon contient le joueur, et affiche le prompt. Le prompt reste visible menu ouvert, mais pas quand une autre interface (inventaire, crochetage) est ouverte.

Le texte du prompt vient, dans l'ordre, du point, de l'action, du type, ou vaut « interagir ». La touche `+vc_interact` envoie `vc:blueprint:use` (4 par seconde, `cooldownMs` entre deux appuis, ignorée pendant une saisie dans un menu) ; le serveur vérifie que le joueur est dans le monde, que le point est actif et que le joueur est à portée (`Blueprint.IsNear` : rayon + `tolerance`), sinon « Tu es trop loin. ».

```lua
ViceCountry.Config.Blueprint = {
    maxDepth = 16,
    conditionDepth = 8,
    listPages = 20,
    interact = { key = 'E', label = 'Interagir', range = 12.0, tolerance = 2.5, intervalMs = 250, cooldownMs = 600 }
}
```

Les points reliés à une action **Point d'apparition** sont transmis à `Spawn.SetSpawnPoints` à chaque changement.

## Effets client {#effets}

Une action qui doit agir sur le jeu du joueur passe par un effet : le serveur appelle le callback client `vc:blueprint:effect` avec le nom de l'effet et ses arguments. `Blueprint.Effect(name, fn)` déclare un effet côté client ; `fn(...)` renvoie `true`, ou `false, reason`.

| Effet | Arguments | Rôle |
| --- | --- | --- |
| `wanted` | niveau 0–5 | Niveau de recherche ; refuse si `Game.Can('wanted')` est faux. |
| `progress` | texte, durée (100 à 300 000 ms), bouger, annulable | `Progress.Run` ; `false, 'cancelled'` si annulée. |
| `confirm` | question, précision | Menu Oui / Non figé, 30 s au plus ; `false, 'refused'` pour Non. |
| `health` · `armor` | pourcentage | Demande `Game.Can('vitals')`. |
| `waypoint` | x, y | Demande `Game.Can('waypoint')`. |
| `emote` · `emote.stop` | animation, secondes, texte de barre… | Déclarés par le module `Emotes`, voir [Animations](/framework/animations). |

## Ajouter un type {#ajouter-un-type}

Un type se déclare dans le fichier serveur de sa fonctionnalité. Il apparaît aussitôt dans les menus, avec son formulaire.

```lua
local Blueprint <const> = ViceCountry.Blueprint

Blueprint.Action('door.toggle', {
    label = 'Ouvrir une porte',
    category = 'Monde',
    prompt = 'ouvrir la porte',
    description = 'Ouvre ou ferme une porte si le joueur en est le propriétaire.',
    fields = {
        { id = 'door', kind = 'integer', label = 'Numéro de porte', min = 1, description = 'Le numéro affiché sur la porte.' },
        { id = 'owner', kind = 'owner', label = 'Propriétaire' },
        { id = 'locked', kind = 'action', label = 'Action si verrouillée', optional = true }
    },
    run = function(context, details)
        if not Blueprint.OwnerMatches(context.player, details.owner) then
            local ok <const>, reason <const> = context:Run(details.locked)
            if details.locked then return ok, reason end
            return false, 'Porte verrouillée.'
        end
        return true
    end
})

Blueprint.Condition('door.open', {
    label = 'Porte ouverte',
    category = 'Monde',
    fields = { { id = 'door', kind = 'integer', label = 'Numéro de porte', min = 1 } },
    message = 'La porte est fermée.',
    check = function(context, details) return true end
})
```

| Clé | Action | Condition |
| --- | --- | --- |
| `label` | requis | requis |
| `category` | « Général » par défaut | idem |
| `description` | affichée sous la ligne Type et dans le sélecteur de type | idem |
| `prompt` | texte par défaut des points | — |
| `fields` | liste de champs | liste de champs |
| `ownProgress` | `true` si le type gère sa propre barre : le sous-menu « Barre de progression » est masqué | — |
| `run(context, details) -> true \| false, message` | requis | — |
| `check(context, details, depth, condition) -> boolean` | — | requis |
| `message` | — | chaîne ou `function(details)` |

L'identifiant suit `^[a-z][a-z0-9_]*%.?[a-z0-9_]*$` : un domaine, un point, une action. Un identifiant déclaré deux fois ou un champ mal déclaré lève une erreur au chargement.

## API serveur {#api}

| Fonction | Description |
| --- | --- |
| `Blueprint.Action(id, definition)`, `Blueprint.Condition(id, definition)` | Déclarent un type. |
| `Blueprint.ActionType(id)`, `Blueprint.ConditionType(id)` | La définition d'un type. |
| `Blueprint.Get(kind, id)` | Une entité ; `kind` vaut `'action'`, `'condition'` ou `'point'`. |
| `Blueprint.All(kind)` | La table `{ [id] = entité }`. |
| `Blueprint.List(kind)` | Les entités triées par numéro. |
| `Blueprint.TypeOf(kind, entity)` | La définition du type de l'entité. |
| `Blueprint.Create(kind, typeId, name?, author?) -> entity \| nil, reason` | `unknown_kind`, `unknown_type`, `insert_failed`. |
| `Blueprint.Set(kind, id, scope, fieldId, value, author?) -> entity \| nil, reason` | `scope` vaut `'base'` ou `'details'` ; raison ou message de validation. |
| `Blueprint.SetType(kind, id, typeId, author?)` | Change le type et remet les détails à leurs défauts. |
| `Blueprint.Duplicate(kind, id, author?)` | Copie nommée « *nom* (copie) ». |
| `Blueprint.Delete(kind, id) -> boolean, reason?` | |
| `Blueprint.OnChanged(fn)` | `fn(kind, id, entity)` ; `id` nul au chargement, `entity` nulle à la suppression. |
| `Blueprint.OwnerMatches(player, owner)` | Vrai pour tout le monde, le personnage, ou le job au grade minimum. |
| `Blueprint.IsNear(player, point)` | Rayon + tolérance ; vrai si le serveur ne peut pas lire la position, faux si le point n'a pas de position. |
| `Blueprint.Explain(reason)` | Phrase pour le joueur. |
| `Blueprint.Run`, `Blueprint.Check`, `Blueprint.Use` | Voir [Exécution](#execution). |
| `Blueprint.Catalog()` | Types et champs de base décrits pour le client. |
| `Blueprint.Kinds`, `Blueprint.Fields`, `Blueprint.MarkerColors` | Les définitions des trois entités, les types de champ, les couleurs des marqueurs. |

## Callbacks de l'éditeur {#callbacks}

Tous exigent `blueprint.edit`, sauf `vc:blueprint:test` qui exige `blueprint.test`. `kind` est `action`, `condition` ou `point`.

| Callback | Arguments | Limite |
| --- | --- | --- |
| `vc:blueprint:catalog` | — | 2/s |
| `vc:blueprint:list` | `kind` | 6/s |
| `vc:blueprint:get` | `kind`, `id` | 10/s |
| `vc:blueprint:create` | `kind`, `type?`, `name?` | 2/s |
| `vc:blueprint:set` | `kind`, `id`, `scope`, `field`, `value` | 30/s |
| `vc:blueprint:type` | `kind`, `id`, `type` | 4/s |
| `vc:blueprint:duplicate` | `kind`, `id` | 2/s |
| `vc:blueprint:delete` | `kind`, `id` | 2/s |
| `vc:blueprint:point:create` | `actionId?`, `position` | 2/s |
| `vc:blueprint:test` | `id` | 2/s |

Les réponses d'entité ont la forme `{ id, kind, type, values, details, usage }`, où `usage` liste les références (« Action #3 · Coffre », « Objet · Crochet »). Les créations et suppressions sont journalisées avec l'identifiant de l'auteur.
