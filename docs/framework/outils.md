# Outils et vérification

`vc_core/tools/` contient le lint, les générateurs et le banc d'essai. Tout se lance depuis ce dossier après `npm ci`.

| Commande | Effet |
| --- | --- |
| `npm run lint` | Refuse toute variable globale inconnue dans le framework. |
| `npm test` | Joue le scénario complet sur un vrai Lua 5.4 et valide chaque message d'interface. |
| `npm run natives <natives.json>` | Régénère `game/natives.lua` depuis une NativeDB au format ScriptHook VI. |
| `npm run data [dossier]` | Régénère `data/*.lua` depuis les TSV de `vc_data`. |

## Lint {#lint}

`lint.mjs` analyse chaque fichier `.lua` des dossiers `core`, `game`, `ui`, `items`, `blueprint`, `activities` et `admin` avec `luaparse` (les attributs `<const>` et `<close>` sont retirés avant l'analyse, luaparse ne connaissant pas Lua 5.4). Il parcourt l'arbre et relève chaque identifiant non local qui n'est ni du Lua standard, ni une fonction du runtime Cfx utilisée par le framework, ni `ViceCountry`.

`game/natives.lua` est ignoré. Une faute de frappe sur une locale, un `local` oublié ou une fonction du runtime non listée font échouer la commande, avec le fichier et la ligne. Pour utiliser une nouvelle fonction du runtime, l'ajouter à la constante `RUNTIME` du script.

## Banc d'essai {#test}

`npm test` lance `python test/e2e.py`. Il demande Python 3, le module `lupa` (`pip install lupa`), et Node pour la validation finale.

### Ce qu'il simule {#test-simulation}

- **Deux runtimes Lua 5.4** (`lupa`), un serveur et un client, qui chargent les vrais fichiers de `vc_core` dans l'ordre exact de `fxmanifest.lua`, avec `prelude.lua` : threads en coroutines, `promise`, `json`, `msgpack`, `GetGameTimer` piloté par le test.
- **Un faux réseau** : `TriggerServerEvent` et `TriggerClientEvent` remplissent une boîte de sortie que le test achemine vers l'autre runtime, ce qui exerce `Net`, les callbacks et les transferts découpés.
- **Une base MySQL en mémoire** (`mocks_server.lua`) : `oxmysql` est remplacé par un routeur qui comprend les requêtes du framework et garde les tables en Lua.
- **Un faux jeu** (`mocks_client.lua`) : les natives appelées via `Citizen.InvokeNative` sont comptées et simulent position, modèle et horloge ; `LocalPlayer.state` et les state bags fonctionnent.
- **La NUI** : les messages envoyés à `vc_ui` sont collectés, et le test répond comme la page le ferait (`ui:ready`, `menu:select`, `menu:change`, `lockpick:result`).

### Le scénario {#test-scenario}

1. Démarrage du serveur, migrations, connexion d'un joueur : compte créé, personnage Lucia créé en base.
2. Démarrage du client, spawn : modèle appliqué, joueur dans le monde, state bag du personnage reçu.
3. `vc_group 1 owner` depuis la console, rang répliqué, menu staff ouvert.
4. Blueprint par les menus : création d'une action **Ouvrir un coffre**, choix de la clé dans le sélecteur, propriétaire *Un job*, modification en ligne des emplacements, refus d'une valeur invalide, renommage.
5. Point créé à la position du staff, prompt « ouvrir le coffre » affiché à l'approche.
6. Interaction refusée sans clé, puis objets donnés par le staff, coffre ouvert, dépôt de deux bouteilles, compteurs vérifiés côté serveur.
7. Objet lié : action **Notification** liée à l'eau, utilisation depuis l'inventaire, consommation.
8. Crochetage : action créée, mini-jeu ouvert par « Tester sur moi », résultat renvoyé, action de réussite enchaînée.
9. Menus inventaire et peds.
10. Sauvegardes différées en base, déconnexion sauvegardée, aucune erreur dans les journaux.

En dernier, `validate.cjs` transpile les schémas TypeScript de `vc_ui` (`parseMenu`, `parseNotify`, `parsePrompt`, `parseLockpick`) et valide chaque message collecté : un menu que la page refuserait fait échouer le test. Le rapport se termine par `TOUT EST VERT` ou par le nombre d'échecs.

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

Le résultat est `game/natives.lua`, une table `ViceCountry.Natives = { NOM = 0x… }` triée. Le build actuel donne 2053 natives. Voir [Couche GTA 6](/framework/game/).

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
6. Les natives du jeu ne s'appellent que dans `game/`.
7. `npm run lint`, puis une étape dans `e2e.py` et `npm test`.

Les règles complètes sont dans `vc_core/ARCHITECTURE.md` et dans [Architecture et conventions](/guide/architecture).
