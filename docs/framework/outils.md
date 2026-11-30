# Outils et vérification

`vc_core/tools/` contient le lint, les générateurs et le banc d'essai. Tout se lance depuis ce dossier après `npm ci`.

| Commande | Effet |
| --- | --- |
| `npm run lint` | Refuse toute variable globale inconnue dans le framework. |
| `npm test` | Joue le scénario complet sur un vrai Lua 5.4, deux fois : en GTA 6 puis en GTA 5. Valide chaque message d'interface. |
| `npm run natives <natives.json>` | Régénère `game/natives.lua` depuis une NativeDB au format ScriptHook VI. |
| `npm run data [dossier]` | Régénère `data/*.lua` depuis les TSV de `vc_data`. |

## Lint {#lint}

`lint.mjs` analyse chaque fichier `.lua` des dossiers `core`, `game`, `ui`, `character`, `items`, `blueprint`, `activities` et `admin` avec `luaparse` (les attributs `<const>` et `<close>` sont retirés avant l'analyse, luaparse ne connaissant pas Lua 5.4). Il parcourt l'arbre et relève chaque identifiant non local qui n'est ni du Lua standard, ni une fonction du runtime Cfx utilisée par le framework, ni `ViceCountry`.

`game/natives.lua` est ignoré. Une faute de frappe sur une locale, un `local` oublié ou une fonction du runtime non listée font échouer la commande, avec le fichier et la ligne. Pour utiliser une nouvelle fonction du runtime, l'ajouter à la constante `RUNTIME` du script.

## Banc d'essai {#test}

`npm test` lance `python test/e2e.py`. Il demande Python 3, le module `lupa` (`pip install lupa`), et Node pour la validation finale. Sans la variable `VC_GAME`, le script se relance deux fois, avec `VC_GAME=gta6` puis `VC_GAME=gta5`, et échoue si l'une des deux passes échoue. `VC_GAME=gta5 python test/e2e.py` ne joue qu'un jeu.

### Ce qu'il simule {#test-simulation}

- **Deux runtimes Lua 5.4** (`lupa`), un serveur et un client, qui chargent les vrais fichiers de `vc_core` dans l'ordre exact de `fxmanifest.lua`, avec `prelude.lua` : threads en coroutines, `promise`, `json`, `msgpack`, `GetGameTimer` piloté par le test, convar `vc_game` du jeu joué.
- **Un faux réseau** : `TriggerServerEvent` et `TriggerClientEvent` remplissent une boîte de sortie que le test achemine vers l'autre runtime, ce qui exerce `Net`, les callbacks et les transferts découpés.
- **Une base MySQL en mémoire** (`mocks_server.lua`) : `oxmysql` est remplacé par un routeur qui comprend les requêtes du framework et garde les tables en Lua. Les joueurs simulés ont un identifiant Discord et les ACE se règlent par le test.
- **Un faux jeu GTA 6** (`mocks_client.lua`) : les natives appelées via `Citizen.InvokeNative` sont comptées et simulent position, modèle et horloge ; `LocalPlayer.state` et les state bags fonctionnent.
- **Un faux runtime FiveM** (`mocks_gta5.lua`, chargé en plus sur GTA 5) : les natives nommées de FiveM, qui renvoient `1` ou `false` comme le vrai runtime, avec le ped, les vêtements, les checkpoints, les animations et les véhicules.
- **La NUI** : les messages envoyés à `vc_ui` sont collectés, et le test répond comme la page le ferait (`ui:ready`, `menu:select`, `menu:change`, `menu:focus`, `menu:page`, `lockpick:result`).

### Le scénario {#test-scenario}

1. Démarrage du serveur, migrations, conversion de l'ancien format d'inventaire en cases.
2. Connexion d'un joueur Discord, rang donné par l'ACE `vc.group.admin`. Sur GTA 6, compte et personnage Lucia enregistrés au premier spawn ; sur GTA 5, rien en base avant la validation du créateur.
3. GTA 5 : créateur dans le studio, joueur figé, modèle freemode, traits en direct, teinte survolée puis validée, passage au modèle masculin, prénom et nom obligatoires, studio quitté, modèle et apparence appliqués au spawn.
4. Joueur dans le monde, state bag du personnage reçu ; `vc_group` par ID unique depuis la console, ID unique publié au client, `/id`, `/giveitem` par ID unique, ID inconnu refusé ; action et objet refusés proprement pour un personnage non enregistré. GTA 5 : `/revive`, `/car`, `/dv`, créateur rouvert par le staff puis retour à sa position.
5. Menu staff sans entrée « Retour », déplacement libre ; objets donnés, cases « objet reçu / retiré » affichées.
6. Blueprint par les menus : action **Ouvrir un coffre**, champs générés, clé, propriétaire *Un job*, emplacements modifiés en ligne, valeur invalide refusée, renommage.
7. Point créé à la position du staff, sous-menu **Marqueur** : checkpoint créé en direct, sans boucle (GTA 5), aucun marqueur sur GTA 6 ; zone d'interaction affichée pendant le réglage ; prompt affiché près du point.
8. Coffre refusé sans clé, ouvert dans la vue inventaire avec la clé, dépôt case par case, vue rafraîchie, coffre fermé avec la vue.
9. Objet utilisable : action déclenchée, objet consommé ; raccourci 1 sur un objet sans action refusé.
10. Crochetage par « Tester sur moi », réussite, action de réussite enchaînée.
11. Inventaire au sol : crochet posé, ramassé et empilé, don refusé sans joueur à côté.
12. Peds et Blueprint sans entrée « Retour » : Retour arrière rouvre le menu staff.
13. GTA 5 : animations listées et jouées avec leurs flags et leurs objets, arrêt, arrêt automatique ; barre de progression avec « Lancer aussi », soin, inventaire refusé pendant la barre, barre annulée qui garde l'objet.
14. Sauvegardes différées en base (inventaire enregistré case par case), déconnexion sauvegardée, aucune erreur dans les journaux.

En dernier, `validate.cjs` transpile les schémas TypeScript de `vc_ui` (menus, inventaire, objets reçus, barre de progression, notifications, prompt, crochetage) et valide chaque message collecté : un message que la page refuserait fait échouer le test. Le rapport se termine par `TOUT EST VERT` ou par le nombre d'échecs.

### Ajouter une étape {#test-ajouter}

`e2e.py` fournit des aides : `menu(label)` récupère le dernier menu ouvert, `entry(definition, page, label)` cherche une entrée, `select` et `change` jouent un choix ou une saisie, `thread(code)` exécute du Lua côté client, `server.execute(code)` et `client.execute(code)` lisent l'état, `notified(text)` cherche une notification, `ok(condition, label)` consigne un résultat. Chaque nouvelle fonctionnalité ajoute ses étapes à la suite du scénario.

## Natives {#natives}

`natives.mjs` lit une NativeDB au format de ScriptHook VI (namespaces, puis hashes, chaque native avec `name` et `vi.confidence`). Il ne garde que les noms valides (`^[A-Z_][A-Z0-9_]*$`, sans les `_0x…`) et, quand plusieurs hashes portent le même nom, celui dont la confiance est la plus haute :

| Confiance | Rang |
| --- | --- |
| `verified-high`, `verified-medium`, `verified-descriptive`, `verified-deny` | 9 à 6 |
| `corroborated` | 5 |
| `inferred-high`, `inferred-medium` | 4, 3 |
| `guide`, `guide-order-conflict` | 2, 1 |

Le résultat est `game/natives.lua`, une table `ViceCountry.Natives = { NOM = 0x… }` triée. Le build actuel donne 2053 natives. Voir [Couche du jeu](/framework/game/#natives).

## Données du jeu {#data}

`data.mjs` lit les TSV de `vc_data` (ou du dossier passé en argument) et écrit `data/peds.lua`, `vehicles.lua`, `weapons.lua`, `weather.lua`, `controls.lua` et `areas.lua`. Les peds sont regroupés en neuf catégories traduites, les véhicules en treize d'après leur page du compendium, les contrôles limités aux noms connus.

| Fichier de `vc_data` | Lignes | Contenu |
| --- | --- | --- |
| `peds.tsv` | 2521 | Nom, clé 64 bits, joaat, catégorie. |
| `vehicles.tsv` | 327 | Nom, clé, joaat, page du compendium ; 197 clés relevées en jeu. |
| `weapons.tsv` | 112 | Armes et causes de dégâts. |
| `ammo.tsv` | 17 | Types de munitions. |
| `areas.tsv` | 199 | Zones nommées, centre `x, y`. |
| `controls.tsv` | 83 | Contrôles `INPUT_*`, 64 nommés. |
| `weather.tsv` | 14 | Types de météo, 5 nommés. |
| `natives-cles.tsv` | 75 | Natives utiles au framework, signature typée, cellules. |

Sources : la NativeDB et le `trainer_data.inc` de [ScriptHook VI](https://github.com/modpapi/scripthook-vi) (CC BY 4.0 pour la base ; seuls les couples hash/nom sont repris du trainer), et [NotHGM/gta6-hash-database](https://github.com/NotHGM/gta6-hash-database) (MIT) pour les peds, véhicules, armes et zones. Deux dépôts ont été écartés volontairement, pour leur licence ou le refus de leur auteur.

## Ajouter une fonctionnalité {#ajouter}

1. Créer `<domaine>/<fonctionnalité>/<côté>/<fichier>.lua`, avec `shared`, `server` ou `client` ; seuls les dossiers utiles existent. L'en-tête est toujours le même : l'annotation `---@diagnostic disable: undefined-global`, la capture de `ViceCountry`, puis les services utilisés en locales `<const>`.
2. Déclarer le module : `local Mine <const>, module <const> = ViceCountry.Module('Mine', { 'Callback', 'Database' })`. Les `OnStart` suivent l'ordre des dépendances ; un cycle ou une dépendance absente bloque le démarrage avec un message clair.
3. Ajouter chaque fichier à `fxmanifest.lua`, après ceux qu'il utilise au chargement.
4. Toute donnée venant du client passe par un schéma (`args`) et, si besoin, une permission (`allow = Permissions.Guard(...)`). Les erreurs attendues renvoient `false, 'raison'`.
5. Pas de boucle par frame : le travail récurrent passe par `Scheduler.Register`.
6. Les natives du jeu ne s'appellent que dans `game/`, pour GTA 6 et pour GTA 5 ; une étape propre à un jeu vérifie `Game.Can(...)`.
7. Le SQL ne s'écrit que dans `core/database/server/` : une migration dans `schema.lua`, les requêtes dans un repository (voir [Base de données](/framework/core/database#ajouter)).
8. `npm run lint`, puis une étape dans `e2e.py` et `npm test`, qui joue les deux jeux.

Les règles complètes sont dans `vc_core/ARCHITECTURE.md` et dans [Architecture et conventions](/guide/architecture).
