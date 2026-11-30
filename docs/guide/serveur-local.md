# Serveur local

Le dépôt contient un serveur FiveM de test, prêt à lancer : `serveur/`. Il fait tourner le framework sur **GTA 5 Legacy** (build 3258), sur le port **30120**, avec `vc_game gta5`. Après un pull, double-clique sur `serveur/LancerServeur.exe`.

## Prérequis

| Outil | Pourquoi |
| --- | --- |
| [MySQL ou MariaDB](https://mariadb.org/download/) | Base de données, démarrée avant le lanceur. Le client `mysql` / `mariadb` sert à créer la base ; sans lui, crée-la à la main. |
| [Node.js](https://nodejs.org) | Compilation de `vc_ui`. |
| Clé de licence | Gratuite sur [portal.cfx.re](https://portal.cfx.re/servers/registration-keys). |
| FiveM avec GTA V Legacy | Le serveur impose la build 3258 : FiveM la télécharge au premier lancement. Si FiveM pour GTA V Enhanced est aussi installé, le lanceur ouvre quand même le client Legacy. |

## Ce que fait le lanceur

`LancerServeur.exe` cherche le dossier qui contient `server.cfg` et `resources/`, puis enchaîne :

| Étape | Détail |
| --- | --- |
| Artefact FiveM | Télécharge l'artefact recommandé dans `artifacts/`, et le met à jour quand une nouvelle version recommandée sort. Si l'API FiveM ne répond pas, l'artefact déjà installé est gardé. |
| Configuration locale | Au premier lancement, demande la clé de licence (`cfxk_…`) et la connexion MySQL, puis écrit `local.cfg`. Connexion par défaut : `mysql://root@localhost/vicecountry?charset=utf8mb4`. |
| Base de données | Vérifie que MySQL / MariaDB répond, puis crée la base si elle n'existe pas (`utf8mb4_unicode_ci`). Le client est cherché dans le `PATH`, puis dans les installations courantes de MariaDB, MySQL, Laragon et XAMPP. |
| Interface | Compile `vc_ui` (`npm ci`, `npm run build`) quand les sources ont changé depuis la dernière compilation. `npm ci` n'est relancé que si `node_modules` manque ou est plus ancien que `package-lock.json`. |
| Port 30120 | Refuse de démarrer si le port est déjà pris : un serveur tourne sans doute déjà. |
| Démarrage | Lance `FXServer.exe` avec OneSync (`+set onesync on +exec server.cfg`), puis ouvre FiveM et s'y connecte dès que `vc_ui` est démarrée. |

`LancerServeur.exe --serveur-seul` démarre le serveur sans ouvrir le jeu.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `server.cfg` | Configuration commune, versionnée. |
| `local.cfg` | Clé de licence et connexion MySQL, propres à chaque poste. Non versionné, modèle dans `local.cfg.example`. Supprime-le pour être redemandé. |
| `artifacts/`, `cache/` | Artefact FiveM et cache du serveur. Non versionnés. |
| `lanceur/` | Source du lanceur (`Lanceur.cs`). `compiler.cmd` recompile `LancerServeur.exe` avec le compilateur C# fourni par Windows (.NET Framework 4). |
| `resources/[dependances]/oxmysql` | `oxmysql` 2.14.4, seule dépendance du framework. |
| `resources/[vice-country]/` | `vc_core`, `vc_ui`, `vc_emotes` et `vc_data`. |

## `server.cfg`

Sans ses commentaires, avec ton identifiant Discord à la dernière ligne :

```cfg
endpoint_add_tcp "0.0.0.0:30120"
endpoint_add_udp "0.0.0.0:30120"

sv_hostname "Vice Country · local"
sv_master1 ""
sv_maxclients 8
sv_enforceGameBuild 3258

setr vc_game "gta5"
set vc_debug "true"

exec local.cfg

ensure oxmysql
ensure vc_core
ensure vc_ui
ensure vc_emotes

add_ace group.admin vc.group.owner allow
add_principal identifier.discord:<ton id> group.admin
```

- `sv_master1 ""` : le serveur n'apparaît pas dans la liste publique.
- `sv_enforceGameBuild 3258` : GTA 5 Legacy.
- `exec local.cfg` charge la clé de licence et `mysql_connection_string`.
- `add_ace group.admin vc.group.owner allow` : sur ce serveur de test, `group.admin` reçoit le rang fondateur (voir [Comptes et ID unique](/framework/core/comptes#rangs)).

## Se donner les droits

Pour avoir tous les droits, ajoute ta ligne à la fin de `server.cfg`, avec ton identifiant Discord (Discord doit être ouvert) :

```cfg
add_principal identifier.discord:<ton id> group.admin
```

Sinon, dans la console du serveur : `vc_group <ID unique> owner`. Ton ID unique s'affiche en jeu avec `/id`, une fois ton personnage enregistré.

## En jeu

Si FiveM ne se connecte pas tout seul : F8, puis `connect localhost:30120`.

À la première connexion, le [créateur de personnage](/framework/personnage) s'ouvre. Rien n'est enregistré en base avant sa validation. Les touches et commandes sont listées dans [Installation](/guide/installation#en-jeu).
