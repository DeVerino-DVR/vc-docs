# Blueprint

Le blueprint permet au staff de composer des comportements **en jeu, par menus**. Rien ne se code et il n'y a pas de graphe à relier : chaque action, condition et point porte un numéro, et ses réglages sont générés depuis son type. Les développeurs ajoutent des types ; le staff les assemble.

| Entité | Rôle | Table |
| --- | --- | --- |
| **Action** | Un comportement typé : ouvrir un coffre, crocheter, donner un objet, téléporter, notifier, enchaîner d'autres actions… | `vc_blueprint_actions` |
| **Condition** | Une règle typée, rattachée à une action : posséder un objet, avoir un job, une heure, une chance, une combinaison. | `vc_blueprint_conditions` |
| **Point** | Une position du monde reliée à une action : le joueur s'approche, voit le prompt, appuie sur `E`. | `vc_blueprint_points` |
| **Objet lié** | Un objet du catalogue relié à une action : l'utiliser déclenche l'action. Voir [Objets](/framework/items/#usage). | `vc_item_actions` |

Les trois tables ont les colonnes `id`, `name`, `type`, `data` (JSON des réglages), `updated_by`, `created_at`, `updated_at`. Tout est chargé en mémoire au démarrage ; chaque modification est écrite aussitôt.

## Réglages communs {#reglages}

| Entité | Champ | Type | Défaut |
| --- | --- | --- | --- |
| Action | `name` | texte 1–64 | « Nouvelle action », ou le libellé du type |
| | `enabled` | oui/non | oui |
| | `condition` | condition, facultative | — |
| | `cooldown` | entier 0–86400 (secondes) | 0 |
| | `prompt` | texte ≤ 64 | — |
| Condition | `name` | texte 1–64 | « Nouvelle condition » |
| | `negate` | oui/non | non |
| | `message` | texte ≤ 120 | message du type |
| Point | `name` | texte 1–64 | « Nouveau point » |
| | `enabled` | oui/non | oui |
| | `action` | action, facultative | — |
| | `position` | position | la position du staff à la création |
| | `radius` | nombre 0,5–15 (mètres) | 1,5 |
| | `prompt` | texte ≤ 64 | — |

Les réglages propres au type (ses **détails**) suivent dans la fiche, sous le titre « Réglages ».

## Guide du staff {#guide}

Le menu s'ouvre par `F10` › **Blueprint** (permission `blueprint.edit`). Les listes ont une recherche par nom, type ou numéro ; au-delà de 30 pages, le menu affiche « Affine la recherche pour voir la suite ».

### Un coffre à clé réservé à la police {#guide-coffre}

1. **Actions › Créer une action**, type **Ouvrir un coffre**. La fiche s'ouvre avec ses réglages.
2. **Clé** : choisir *Clé en bronze*. **Propriétaire** : *Un job*, puis **Job** › *Police de Vice City*, grade minimum 1.
3. Régler **Emplacements** et **Poids maximum** en tapant directement la valeur. **Nom** : « Coffre du poste ».
4. Se placer devant le coffre, retour au menu Blueprint : **Créer un point ici**, choisir l'action.

Un joueur qui s'approche voit « E · ouvrir le coffre ». Un policier ou un porteur de la clé ouvre le coffre ; les autres lisent « Il te faut : Clé en bronze. ».

### Un crochetage qui ouvre un coffre {#guide-crochetage}

1. Créer une action **Ouvrir un coffre**, propriétaire *Tout le monde*, sans clé. Aucune action ne se déclenche seule : sans point ni objet lié, ce coffre n'est accessible que par l'action qui l'enchaîne.
2. Créer une action **Crochetage** : goupilles, difficulté, **Outil requis** *Crochet*, casse de l'outil, puis **Action en cas de réussite** › le coffre.
3. **Créer un point ici** avec l'action de crochetage.

Le joueur voit « E · crocheter », doit posséder un crochet, joue le mini-jeu ; en cas de réussite le coffre s'ouvre, en cas d'échec le crochet peut casser.

### La fiche d'une entité {#guide-fiche}

- **Type** : change le type et remet les détails à leurs défauts.
- Les textes, nombres, cases et sélecteurs se modifient en ligne ; une valeur hors limites est refusée avec « Valeur invalide. ».
- Un objet, un job, une action ou une condition s'ouvre dans un sélecteur avec recherche. Une liste se gère dans une sous-page (ajouter, retirer, quantité).
- **Position** : « ma position » enregistre la position et le cap actuels.
- **Tester sur moi** (actions, permission `blueprint.test`), **Aller au point** (points), **Dupliquer**, **Supprimer** avec confirmation.
- **Utilisé par** liste les entités et objets liés qui référencent celle-ci (20 au plus).

## Types d'action {#types-action}

| Type | Catégorie | Réglages | Effet |
| --- | --- | --- | --- |
| `none` · Aucune | Général | — | Ne fait rien. Pratique pour préparer un point. |
| `notify` · Notification | Général | `message` (1–200), `kind` (info, succès, avertissement, erreur) | Affiche un message. |
| `sequence` · Plusieurs actions | Général | `actions`, `stopOnFailure` (oui) | Exécute des actions dans l'ordre. |
| `chance` · Chance | Général | `percent` (1–100), `success`, `failure` | Tire au sort l'action à lancer. |
| `delay` · Attente | Général | `seconds` (1–600), `action` | Attend puis lance l'action. |
| `teleport` · Téléportation | Joueur | `destination` (position) | `Spawn.Teleport`. Prompt « se téléporter ». |
| `character.model` · Changer de personnage | Joueur | `character` (Lucia, Jason) | `Spawn.SetModel`, enregistré sur le personnage. |
| `wanted` · Niveau de recherche | Joueur | `level` (0–5) | Effet client `wanted` ; 0 efface les étoiles. |
| `item.give` · Donner un objet | Objets | `item`, `count` (1–1000) | `Inventory.Add`. |
| `item.remove` · Retirer un objet | Objets | `item`, `count`, `success`, `failure` | Retire, puis enchaîne selon le résultat. |
| `job.set` · Donner un job | Joueur | `job`, `grade` (1–20) | Change le job, republie le personnage, notifie. |
| `spawn.point` · Point d'apparition | Monde | — | Les points reliés deviennent des apparitions pour les nouveaux personnages. |
| `storage.open` · Ouvrir un coffre | Objets | `slots`, `weight`, `owner`, `key`, `personal` | Voir [Coffres](/framework/items/#coffres). Prompt « ouvrir le coffre ». |
| `lockpick` · Crochetage | Activités | `pins` (1–10), `difficulty` (facile, normale, difficile), `tool` (défaut *Crochet*), `breakChance` (0–100), `success`, `failure` | Mini-jeu de 120 s au plus, puis enchaîne. Prompt « crocheter ». |

La difficulté règle la tolérance et la vitesse du mini-jeu : facile 32° et 0,55 tour/s, normale 20° et 0,85, difficile 11° et 1,25.

## Types de condition {#types-condition}

| Type | Catégorie | Réglages | Message par défaut |
| --- | --- | --- | --- |
| `all` · Toutes les conditions | Logique | `conditions` | Conditions non remplies. |
| `any` · Au moins une condition | Logique | `conditions` | Aucune condition remplie. |
| `item.has` · Posséder un objet | Objets | `item`, `count` (1–10000) | Il te faut : *objet*. / Il te faut *objet* x*n*. |
| `job.is` · Avoir un job | Personnage | `job`, `grade` minimum | Réservé : *job*. |
| `owner.is` · Être le propriétaire | Personnage | `owner` | Accès réservé. |
| `time.between` · Heure de jeu | Monde | `from`, `to` (0–23) | Pas à cette heure-ci. |
| `chance` · Chance | Logique | `percent` (1–100) | Pas de chance. |
| `group.is` · Rang staff | Personnage | `group` (rang minimum) | Réservé au staff. |

Une plage horaire peut passer minuit (22 → 6). **Inverser le résultat** retourne n'importe quelle condition ; **Message en cas de refus** remplace le message du type.

## Types de champ {#champs}

`Blueprint.Fields` décrit à la fois la validation serveur et le formulaire du menu. Un champ a un `id` (`^[%a][%w]*$`), un `kind`, un `label`, et selon le type `min`, `max`, `default`, `optional`, `options`, `placeholder`, `description`.

| `kind` | Valeur | Validation | Menu |
| --- | --- | --- | --- |
| `text` | chaîne | longueur UTF-8 entre `min` et `max` (64), espaces rognés | saisie |
| `integer` | entier | entre `min` et `max` | saisie |
| `number` | nombre fini | entre `min` et `max` | saisie, virgule acceptée |
| `boolean` | booléen | | case à cocher |
| `choice` | une des `options` (`{ value, label }`) | | sélecteur |
| `item` | id du catalogue | existe | sélecteur avec recherche |
| `items` | `{ [item] = quantité }` | objets connus, quantités 1–`maxCount` (1000), 20 objets au plus | sous-page |
| `action`, `condition` | numéro | entier ≥ 1 | sélecteur |
| `actions`, `conditions` | liste de numéros | 20 au plus | sous-page |
| `position` | `{ x, y, z, heading }` | ±20000 en x et y, z entre −1000 et 5000, cap normalisé | « ma position » |
| `owner` | `{ type = 'everyone' }`, `{ type = 'character', id }`, `{ type = 'job', id, grade }` | job connu, grade dans ses grades | sous-page |
| `job` | id de `data/jobs.lua` | existe | sélecteur |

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

## Exécution {#execution}

### `Blueprint.Run` {#blueprint-run}

```lua
Blueprint.Run(player, actionId, base?, depth?) -> boolean, reason?
```

1. Refuse au-delà de `Config.Blueprint.maxDepth` (16) enchaînements : `too_deep`.
2. L'action doit exister (`missing_action`), être activée (`disabled_action`) et avoir un type connu (`unknown_type`).
3. La recharge est **par personnage** : `cooldown` encore actif → `cooldown`.
4. La condition de l'action, si elle existe, est vérifiée par `Blueprint.Check`.
5. Les détails sont revalidés (« Action #n mal configurée »).
6. `run(context, details)` tourne dans un `pcall` : une erreur est journalisée et renvoie `action_error`. `false, message` du type est transmis tel quel ; `true` arme la recharge.

`base` fournit le contexte d'origine : `{ point, origin = 'point' }`, `{ item, origin = 'item' }`, `{ origin = 'staff' }`. `Blueprint.Use(player, actionId, base)` fait la même chose et notifie le joueur de l'échec avec `Blueprint.Explain(reason)`, qui traduit les raisons ci-dessus.

### `Blueprint.Check` {#blueprint-check}

```lua
Blueprint.Check(player, conditionId, context?, depth?) -> boolean, message?
```

Refuse au-delà de `conditionDepth` (8) imbrications (`too_nested`), exige une condition et un type existants (`missing_condition`), revalide ses détails, appelle `check(context, details, depth)` dans un `pcall` (`condition_error`). `negate` inverse le résultat. Le message de refus est, dans l'ordre, celui réglé par le staff, celui du type (chaîne ou fonction des détails), ou « Condition non remplie. ».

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

Le client reçoit tous les points actifs à sa connexion (`vc:blueprint:points`) et chaque changement ensuite (`vc:blueprint:point`, avec `nil` pour un retrait). Un point n'est envoyé que s'il est activé, relié à une action activée et positionné. Les points sont rangés dans une grille de 32 m ; toutes les `intervalMs`, le client cherche le plus proche dans `range` dont le rayon contient le joueur, et affiche le prompt. Aucun prompt n'est affiché quand une interface est ouverte.

Le texte du prompt vient, dans l'ordre, du point, de l'action, du type, ou vaut « interagir ». La touche `+vc_interact` envoie `vc:blueprint:use` (4 par seconde, `cooldownMs` entre deux appuis) ; le serveur vérifie que le joueur est dans le monde, que le point est actif et que le joueur est à portée (`Blueprint.IsNear` : rayon + `tolerance`), sinon « Tu es trop loin. ».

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

Une action qui doit agir sur le jeu du joueur passe par un effet : le serveur appelle le callback client `vc:blueprint:effect` avec le nom de l'effet et ses arguments. `Blueprint.Effect(name, fn)` déclare un effet côté client ; `fn(...)` renvoie `true`, ou `false, reason`. L'effet `wanted` (niveau 0 à 5) existe ; il refuse si `Game.Can('wanted')` est faux.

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
        { id = 'door', kind = 'integer', label = 'Numéro de porte', min = 1 },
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
| `description` | affichée dans le catalogue | idem |
| `prompt` | texte par défaut des points | — |
| `fields` | liste de champs | liste de champs |
| `run(context, details) -> true \| false, message` | requis | — |
| `check(context, details, depth) -> boolean` | — | requis |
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
| `Blueprint.Kinds`, `Blueprint.Fields` | Les définitions des trois entités et les types de champ. |

## Callbacks de l'éditeur {#callbacks}

Tous exigent `blueprint.edit`, sauf `vc:blueprint:test` qui exige `blueprint.test`. `kind` est `action`, `condition` ou `point`.

| Callback | Arguments | Limite |
| --- | --- | --- |
| `vc:blueprint:catalog` | — | 2/s |
| `vc:blueprint:list` | `kind` | 6/s |
| `vc:blueprint:get` | `kind`, `id` | 10/s |
| `vc:blueprint:create` | `kind`, `type?`, `name?` | 2/s |
| `vc:blueprint:set` | `kind`, `id`, `scope`, `field`, `value` | 10/s |
| `vc:blueprint:type` | `kind`, `id`, `type` | 4/s |
| `vc:blueprint:duplicate` | `kind`, `id` | 2/s |
| `vc:blueprint:delete` | `kind`, `id` | 2/s |
| `vc:blueprint:point:create` | `actionId?`, `position` | 2/s |
| `vc:blueprint:test` | `id` | 2/s |

Les réponses d'entité ont la forme `{ id, kind, type, values, details, usage }`, où `usage` liste les références (« Action #3 · Coffre », « Objet · Crochet »). Les créations et suppressions sont journalisées avec l'identifiant de l'auteur.
