# Menus

Le module `Menu` (`vc_core/ui/client/menu.lua`) affiche des menus en liste ou en carrousel de vignettes, entièrement contrôlés au clavier. Le style suit l'interface de GTA 6 : titres condensés, listes transparentes, dégradé de fond, sélection en dégradé clair et bande horizontale de vignettes. `vc_ui` ne fait qu'afficher la page ; voir [Pont entre le core et la page](/framework/ui/#pont).

## Exemple

```lua
local Menu <const> = ViceCountry.Menu

Menu.Open({
    startPage = 'services',
    pages = {
        {
            id = 'services',
            title = 'Vice Country',
            mode = 'list',
            entries = {
                { id = 'cut', label = 'Coupe', price = 65 },
                { id = 'color', label = 'Couleur', price = 49 },
                { id = 'free', label = 'Consultation', price = 0 },
                { id = 'style', label = 'Style', value = 'Classique' }
            }
        }
    }
}, {
    onSelect = function(pageId, itemId, value, entryType)
        if pageId == 'services' and itemId == 'cut' then
            CreateThread(function() ViceCountry.Notify.Call('vc:salon:buy', 'cut') end)
        end
    end
})
```

## API {#api}

### `Menu.Open` {#menu-open}

```lua
Menu.Open(definition, handlers?) -> boolean, reason?
```

Ouvre un menu. Renvoie `false, 'invalid_menu'` si `definition` n'est pas une table, `false, 'invalid_handlers'` si `handlers` n'est ni une table ni `nil`. La page valide ensuite la structure complète : si elle est invalide, le menu est fermé et le core journalise un avertissement `UI`. Le focus clavier est donné sans curseur souris.

Rouvrir un menu avec la **même table** `handlers` remplace la définition sans appeler `onClose` : c'est ainsi qu'on change de page ou qu'on affiche des résultats de recherche. Ouvrir un menu avec d'autres `handlers` appelle d'abord `onClose` des précédents, sans raison.

### Se déplacer menu ouvert {#canmove}

Sans réglage, le joueur **marche, court et tourne la caméra** pendant que le menu est ouvert : seules les touches du menu (flèches, Entrée, Espace, Retour arrière, Échap) sont retirées au jeu, et tout le clavier l'est pendant une saisie. Une définition peut porter `canMove = false` : le joueur reste figé, et tous les contrôles du jeu sont coupés tant que le menu est ouvert. Le créateur de personnage et la demande de confirmation du blueprint l'utilisent.

```lua
Menu.Open({ startPage = 'confirm', canMove = false, pages = pages }, handlers)
```

### `Menu.Close` {#menu-close}

```lua
Menu.Close()
```

### `Menu.IsOpen` et `Menu.IsOpenWith` {#menu-isopen}

```lua
Menu.IsOpen() -> boolean
Menu.IsOpenWith(handlers) -> boolean
```

`IsOpenWith` indique si le menu ouvert est celui de ces `handlers` : un module s'en sert avant de rafraîchir son menu sur un événement serveur.

### `Menu.IsEditing` {#menu-isediting}

```lua
Menu.IsEditing() -> boolean
```

Un champ de saisie est en cours d'édition (callback NUI `menu:editing`). Un script qui lit le clavier du jeu pendant le menu l'ignore alors : le studio du créateur ne tourne pas la caméra pendant qu'on tape un nom, et la touche d'interaction des points ne part pas.

### `Menu.SetApplied` {#menu-setapplied}

```lua
Menu.SetApplied(pageId, itemId) -> boolean, reason?
```

Marque le choix `itemId` du carrousel `pageId` comme appliqué, avec une coche. À appeler **après** la confirmation du serveur. Renvoie `false, 'invalid_selection'` si les arguments ne sont pas des chaînes.

### `Menu.SetValue` {#menu-setvalue}

```lua
Menu.SetValue(pageId, itemId, value) -> boolean, reason?
```

Met à jour la valeur d'une entrée **sans** appeler `onChange`. Renvoie `false, 'invalid_value'` si la valeur n'est pas un booléen, une chaîne de 2 000 caractères au plus ou un nombre fini.

### `Menu.Pages` {#menu-pages}

```lua
Menu.Pages(prefix, title, entries, parent?, empty?) -> MenuPage[]
```

Découpe une longue liste en pages de 99 entrées, nommées `prefix:1`, `prefix:2`… Chaque page, sauf la dernière, se termine par l'entrée `submenu` « Page suivante » ; chaque page revient à la précédente avec Échap, la première à `parent`. Les titres deviennent « Titre 1/3 », « Titre 2/3 »… quand il y a plusieurs pages. Une liste vide donne une page avec une entrée `value` libellée `empty`, ou « Aucun élément ».

### `Menu.Quantity` {#menu-quantity}

```lua
Menu.Quantity(id, label, value, max) -> MenuEntry
```

Renvoie un curseur de 1 à `max`, pas de 1, avec `value` ramené à `max`. Quand `max` vaut 1 ou moins, renvoie une entrée `value` à 1 : un curseur exige `min < max`.

### `Menu.Definition` {#menu-definition}

```lua
Menu.Definition(startPage, pages, focus?) -> MenuDefinition
```

Assemble une définition à partir d'une liste mêlant des pages et des listes de pages, comme celles de `Menu.Pages`. `focus` est l'`id` de l'entrée sélectionnée à l'ouverture.

### Rendre un menu

Un module décrit son menu par une fonction `render(start, focus)` qui reconstruit toutes les pages depuis son état et appelle `Menu.Open` avec la même table `handlers` à chaque fois. Rouvrir sur la page courante avec le `focus` de l'entrée modifiée garde la ligne sous le curseur. C'est le motif du menu staff, `vc_core/admin/staff/client/staff.lua` :

```lua
local handlers <const> = {}
local state <const> = { item = nil, amount = 1, job = nil, grade = 1 }

local function render(start, focus)
    local pages <const> = { rootPage(), givePages(), characterPage(), worldPage() }
    if state.item then pages[#pages + 1] = amountPage() end
    Menu.Open(Menu.Definition(start or 'staff', pages, focus), handlers)
end

function handlers.onChange(_, itemId, value)
    if itemId == 'job' then
        state.job, state.grade = value, 1
        render('character', 'job')
    end
end
```

## Handlers {#handlers}

| Champ | Arguments | Appelé quand |
| --- | --- | --- |
| `onSelect` | `pageId, itemId, value, entryType` | Le joueur valide une entrée ou un choix de carrousel. Une saisie validée par Entrée arrive ici avec `entryType = 'input'`. |
| `onChange` | `pageId, itemId, value, entryType` | Le joueur modifie une valeur : sélecteur, case, curseur ou saisie. |
| `onPage` | `pageId` | Une page s'affiche, à l'ouverture et à chaque navigation (callback NUI `menu:page`). Le créateur de personnage y place sa caméra. |
| `onFocus` | `pageId, itemId` | Une ligne ou une vignette est mise en avant, à l'ouverture d'une page et à chaque déplacement (callback NUI `menu:focus`). Sert à prévisualiser sans valider : le créateur montre la teinte survolée, l'éditeur de blueprint la zone d'interaction d'un point. |
| `onClose` | `reason` | Le menu se ferme. `reason` vaut `'user'` quand le joueur le ferme (Retour arrière ou Échap sur la première page) ; il est absent quand un script le ferme ou l'ouvre avec d'autres `handlers`. |

- `entryType` vaut `button`, `select`, `input`, `checkbox`, `slider` ou `carousel`. Les entrées `submenu` naviguent dans la page sans appel ; les entrées `value` ne sont pas sélectionnables.
- Un sous-menu ouvert depuis un autre y revient sur `onClose('user')` : le Blueprint et les Peds rouvrent ainsi le menu staff.
- Une saisie émet son changement à la validation ou à la sortie du champ, pas à chaque caractère.
- Les handlers tournent dans le callback NUI et sont protégés par `pcall` : un travail qui attend le serveur part dans son propre `CreateThread`.
- Une sélection n'applique rien en jeu. Le serveur valide chaque action.

## Définition d'un menu

### `MenuDefinition`

| Champ | Type | Description |
| --- | --- | --- |
| `startPage` | `string` | `id` de la page affichée à l'ouverture. |
| `pages` | `MenuPage[]` | De 1 à 64 pages, avec des `id` uniques. |
| `focus` | `string` | `id` de l'entrée ou du choix sélectionné à l'ouverture, dans la page de départ. Ignoré s'il n'existe pas ou s'il est désactivé. |
| `canMove` | `boolean` | `false` fige le joueur tant que le menu est ouvert. Voir [Se déplacer menu ouvert](#canmove). |

### `MenuPage`

| Champ | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant unique. |
| `title` | `string` | Titre affiché. |
| `mode` | `'list'` \| `'carousel'` | Liste d'entrées ou bande de vignettes. |
| `entries` | `MenuEntry[]` | Mode `list` : de 1 à 100 entrées. |
| `choices` | `MenuChoice[]` | Mode `carousel` : de 1 à 200 choix. |
| `menu` | `string` | Page parente pour Retour arrière et Échap. Prioritaire sur `parent` et sur l'historique de navigation. |
| `parent` | `string` | Ancien nom de `menu`, toujours accepté. |
| `description` | `string` | Texte affiché en bas de la liste, quand la ligne sélectionnée n'a pas sa propre description. |
| `applied` | `string` | Mode `carousel` : `id` du choix appliqué, affiché avec une coche. |

Tous les `id` référencés par `startPage`, `menu`, `parent` et les entrées `submenu` doivent exister dans `pages`. Les boucles de pages parentes sont refusées.

### `MenuEntry`

| Champ | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant unique dans la page. |
| `label` | `string` | Libellé. |
| `type` | `string` | Voir [Types d'entrées](#types-d-entrees). `button` par défaut, ou `submenu` si `menu` est défini. |
| `description` | `string` | Texte affiché en bas de la liste quand la ligne est sélectionnée, à la place de celui de la page. Les sauts de ligne sont conservés. |
| `price` | `number` | Prix positif ou nul, affiché avec `$`. Un prix de 0 reste visible. |
| `value` | `string` \| `number` \| `boolean` | Valeur. Sans prix, elle est affichée à droite. |
| `disabled` | `boolean` | Entrée non sélectionnable. |
| `color` | `string` | Couleur du libellé. |
| `rightLabel` | `string` \| `number` | Texte affiché à droite. |
| `rightColor` | `string` | Couleur de la valeur, de `rightLabel` et de l'icône de droite. |
| `rightIcon` | `string` | Icône de droite : `lock`, `check`, `star`, `warning`, `info`, `chevron` ou `heart`. |

Les couleurs acceptent `#RGB`, `#RRGGBB` ou `#RRGGBBAA`. Sur la ligne sélectionnée, textes et icônes passent en encre foncée pour rester lisibles.

### Types d'entrées {#types-d-entrees}

| `type` | Champs | Comportement |
| --- | --- | --- |
| `button` ou absent | `label`, `price`, `value` | Action à la validation. |
| `value` | `value` | Valeur en lecture seule à droite. |
| `select` ou `selected` | `options`, `value` | Choix avec Gauche / Droite. De 1 à 100 options uniques. |
| `input` | `value`, `placeholder`, `maxLength` | Entrée ouvre la saisie, Entrée valide, Échap annule. `maxLength` vaut 128 par défaut, 500 au maximum. |
| `checkbox` | `value = true/false` | Entrée ou Espace bascule la coche. |
| `slider` | `value`, `min`, `max`, `step` | Réglage avec Gauche / Droite. `min < max`, `step` vaut 1 par défaut, et `value` doit tomber sur un pas. |
| `submenu` | `menu = 'id_cible'` | Ouvre la page indiquée. |

Les options d'un sélecteur sont des chaînes ou des objets `{ label = 'Classique', value = 'classic' }`. Le `value` du sélecteur correspond à la **valeur** de l'option, pas à son index. Les valeurs sont conservées pendant les allers-retours entre pages.

```lua
Menu.Open({
    startPage = 'main',
    pages = {
        {
            id = 'main', title = 'Vice Country', mode = 'list',
            entries = {
                { id = 'style', type = 'select', label = 'Style', options = { 'Classique', 'Sport' }, value = 'Classique' },
                { id = 'name', type = 'input', label = 'Nom', value = '', placeholder = 'Votre texte', maxLength = 24 },
                { id = 'enabled', type = 'checkbox', label = 'Activer', value = false },
                { id = 'level', type = 'slider', label = 'Intensité', value = 50, min = 0, max = 100, step = 5 },
                { id = 'more', type = 'submenu', label = 'Autres options', menu = 'details' }
            }
        },
        {
            id = 'details', title = 'Détails', mode = 'list', menu = 'main',
            entries = {
                { id = 'state', type = 'value', label = 'Statut', value = 'En service', rightColor = '#9AD9B2', rightIcon = 'check' },
                { id = 'new', label = 'Nouvelle tenue', rightLabel = 'Nouveau', rightColor = '#F0CD85', rightIcon = 'star' }
            }
        }
    }
})
```

### `MenuChoice`

Les vignettes d'une page en mode `carousel` :

| Champ | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant unique dans la page. |
| `label` | `string` | Libellé. |
| `description` | `string` | Texte descriptif. |
| `price` | `number` | Prix positif ou nul. |
| `image` | `string` | Image placée dans `public/assets`, référencée par `assets/…` (png, jpg, webp ou svg). |
| `color` | `string` | Couleur au format `#RRGGBB`. |
| `style` | `string` | Illustration intégrée : `short`, `bob`, `long`, `braid`, `wave` ou `bun`. |
| `disabled` | `boolean` | Choix non sélectionnable. |

```lua
{
    id = 'color', title = 'Couleur', mode = 'carousel', menu = 'salon', applied = 'brown',
    choices = {
        { id = 'brown', label = 'Brun naturel', color = '#58402f', price = 49 },
        { id = 'black', label = 'Noir de jais', color = '#15191d', price = 49 },
        { id = 'platinum', label = 'Blond polaire', color = '#d3c8b4', price = 59 }
    }
}
```

### Limites de validation

| Élément | Limite |
| --- | --- |
| Textes (`id`, `label`, `title`, `description`…) | 1 à 500 caractères |
| Pages | 1 à 64 |
| Entrées par page | 1 à 100 |
| Choix par carrousel | 1 à 200 |
| Options d'un sélecteur | 1 à 100 |
| `placeholder` | 128 caractères |

`Menu.Pages` respecte ces limites : 99 entrées plus « Page suivante » par page. Le menu des peds (`vc_core/admin/peds/client/peds.lua`), le menu des animations et l'éditeur de blueprint s'en servent.

## Contrôles

| Touche | Action |
| --- | --- |
| Haut / Bas | Parcourir les lignes. |
| Gauche / Droite | Modifier un sélecteur ou un curseur, ou parcourir les vignettes. |
| Entrée | Valider. |
| Espace | Basculer une case à cocher. |
| Échap / Retour arrière | Revenir à la page parente ou fermer le menu. |

Pendant une saisie, Retour arrière efface du texte et Échap annule la modification. La souris ne survole ni ne sélectionne les éléments du menu. En jeu, le menu ne demande pas de curseur.

Aucun menu n'affiche d'entrée « Retour » : Retour arrière revient à la page précédente. Les listes n'affichent pas de barre de défilement : la ligne sélectionnée reste visible. Fermer un menu par Échap n'ouvre pas le menu pause du jeu.

## Démonstration

Avec `setr vc_debug true`, la commande `/vc_menu` ouvre ou ferme le salon de démonstration de la page. Les prix et choix y sont fictifs ; elle ne modifie aucune donnée de jeu.
