# Réseau et callbacks

Tout ce qui vient d'un client passe par `Net` ou `Callback`, qui vérifient la source, l'état du serveur, le débit, la permission, la taille et le schéma des arguments avant d'appeler le code du module. Les réglages sont dans `config/net.lua`.

Les événements et callbacks se nomment `vc:<domaine>:<action>`.

## `Net` côté serveur {#net-serveur}

### `Net.On` {#net-on}

```lua
local Net <const> = ViceCountry.Net
local Schema <const> = ViceCountry.Schema

Net.On('vc:garage:park', {
    args = { Schema.Integer({ min = 1 }) },
    maxPerSecond = 4,
    allow = function(src) return true end
}, function(src, vehicleId)
end)
```

| Option | Défaut | Rôle |
| --- | --- | --- |
| `args` | — | Liste de [schémas](/framework/core/runtime#schema), un par argument. Les arguments surnuméraires sont refusés. |
| `maxBytes` | `inbound.maxBytes` | Taille maximale estimée des arguments. |
| `maxPerSecond` | `inbound.maxPerSecond` | Appels par seconde et par joueur. |
| `allow(src)` | — | Permission, par exemple `Permissions.Guard('garage.use')`. |
| `notReady(src, ...)` | — | Appelé à la place du handler tant que le serveur n'a pas fini de démarrer. Sans lui, l'événement est ignoré. |

Les contrôles s'enchaînent dans cet ordre : source valide, serveur prêt, débit, permission, taille, schéma. Un refus appelle `Net.Reject`. Une erreur dans le handler est journalisée et refusée avec `server_error`. Déclarer deux fois le même nom lève une erreur.

### `Net.Emit` {#net-emit}

```lua
Net.Emit(nom, cible, ...) -> boolean
```

Envoie un événement fiable à un joueur, ou à tous avec `-1`. Un événement plus lourd que `outbound.reliableLimit` est abandonné avec un avertissement : utiliser `Net.EmitLarge`. Les diffusions sont plafonnées par seconde à `outbound.perPlayerBudget` octets par joueur connecté, avec un minimum de `outbound.minThroughput`.

### `Net.EmitLarge` et `Net.Transfer` {#net-emitlarge}

```lua
Net.EmitLarge(nom, cible, ...) -> boolean
Net.Transfer(nom, cible, blob) -> boolean
```

`EmitLarge` envoie directement si la charge tient dans `reliableLimit`, sinon l'encode et la découpe en morceaux de `transfer.chunkBytes`, envoyés par `transfer.chunksPerTick` toutes les `transfer.intervalMs` ms. Le client reçoit `vc:net:transfer:start` puis `vc:net:transfer:chunk`, et appelle le handler `Net.On` du même nom une fois le tout réassemblé. La liste complète des points d'interaction part ainsi à chaque connexion.

| Refus | Cause |
| --- | --- |
| `transfer_limit` | Plus de `transfer.maxBytes`. |
| `transfer_queue_full` | Plus de `transfer.maxPlayerTransfers` en cours, ou files pleines (`maxPlayerQueueBytes`, `maxGlobalQueueBytes`). |

Un transfert sans réponse après `transfer.timeoutMs` est abandonné des deux côtés.

### `Net.RateLimit`, `Net.Reject`, `Net.IsPlayer` {#net-reject}

```lua
Net.RateLimit(clé, src, limite, fenêtreMs?) -> limité, compteur
Net.Reject(src, nom, raison, détails?) -> référence
Net.IsPlayer(src) -> boolean
```

`Reject` journalise un refus avec une référence `NET-<joueur>-<numéro>` et prévient le client par `vc:net:rejected` au plus une fois par `inbound.noticeGapMs`. Le client affiche alors une notification en français (voir [Interface](/framework/ui/)). `détails` accepte `actual`, `limit` et `message`.

## `Net` côté client {#net-client}

| Fonction | Rôle |
| --- | --- |
| `Net.On(nom, handler)` | Reçoit un événement du serveur. Le handler tourne dans un `pcall`. |
| `Net.Send(nom, ...)` | Envoie au serveur ; `false, 'payload_limit'` au-dessus de `inbound.maxBytes`. |
| `Net.OnRefused(fn)` | `fn(payload)` à chaque `vc:net:rejected` : `name`, `reason`, `reference`, `actual`, `limit`. |
| `Net.Internal(nom, onComplete, onFailure)` | Reçoit un transfert brut sans le décoder. Réservé aux callbacks. |

Le client refuse un transfert dont le nom n'est pas déclaré, dont la taille ou le nombre de morceaux est incohérent, ou qui dépasse `transfer.maxPlayerTransfers` et `transfer.maxPlayerQueueBytes`.

## `Callback` {#callback}

Un callback est une question posée par un côté, à laquelle l'autre répond `true, …` ou `false, raison`.

### Serveur : `Callback.Register` {#callback-register}

```lua
local Callback <const> = ViceCountry.Callback
local Permissions <const> = ViceCountry.Permissions
local Player <const> = ViceCountry.Player

Callback.Register('vc:garage:list', {
    args = { Schema.String({ min = 1, max = 32 }) },
    allow = Permissions.Guard('garage.use'),
    maxPerSecond = 2
}, function(src, garage)
    local player <const> = Player.Get(src)
    if not player then return false, 'player_not_loaded' end
    return true, {}
end)
```

Les options sont `args`, `allow`, `maxPerSecond` (défaut `callback.maxPerSecond`) et `maxBytes` (plafonné à `callback.maxRequestBytes`). Le handler doit renvoyer un booléen en premier : sinon le client reçoit `invalid_response`. Une erreur donne `server_error`. Une réponse plus lourde que `callback.directResponseBytes` part en transfert découpé ; si c'est impossible, le client reçoit `response_failed`.

Les raisons renvoyées par les modules sont soit un code en snake_case connu du client, soit une phrase en français affichée telle quelle.

### Serveur : `Callback.AwaitClient` {#callback-awaitclient}

```lua
Callback.AwaitClient(src, nom, timeoutMs?, ...) -> ok, ...
```

Pose une question à un client et suspend le thread courant. Le délai par défaut est `callback.timeoutMs`. Raisons d'échec : `invalid_player`, `payload_limit`, `timeout`, `player_dropped`, `client_error`, `unknown_callback`, ou la raison renvoyée par le client. Le spawn, le changement de modèle, le mini-jeu de crochetage, les effets du [blueprint](/framework/blueprint/#effets) (barre de progression, confirmation, animation…) et les commandes staff (`vc:staff:effect`) passent par là.

### Client : `Callback.Await` et `Callback.Register` {#callback-await}

```lua
Callback.Await(nom, ...) -> ok, ...
Callback.Register(nom, function(...) return true end)
```

`Await` suspend le thread courant jusqu'à la réponse ou `callback.timeoutMs`. `Register` déclare une réponse du client : le handler renvoie `true, …` ou `false, raison` ; tout autre retour donne `client_error` au serveur.

### `Notify.Call` {#notify-call}

```lua
local Notify <const> = ViceCountry.Notify

CreateThread(function()
    local ok <const>, vehicles <const> = Notify.Call('vc:garage:list', 'central')
    if not ok then return end
end)
```

`Notify.Call` est `Callback.Await` suivi, en cas d'échec, d'une notification d'erreur : les codes `permission`, `rate_limit`, `timeout`, `not_ready`, `player_not_loaded`, `invalid_arguments`, `payload_limit`, `server_error` et `unknown_callback` sont traduits ; toute autre raison est affichée telle quelle. Les menus l'utilisent pour chaque action du joueur.

## Codes de refus {#codes}

| Code | Origine |
| --- | --- |
| `rate_limit` | Trop d'appels par seconde pour cet événement ou ce callback. |
| `permission` | `allow` a refusé. |
| `payload_limit` | Arguments trop lourds, à l'envoi ou à la réception. |
| `invalid_arguments` | Un schéma a refusé ; le détail est dans le journal du serveur. |
| `server_error` | Erreur Lua dans le handler serveur. |
| `client_error` | Erreur ou retour invalide dans le handler client. |
| `not_ready` | Le serveur termine son démarrage. |
| `unknown_callback` | Nom inconnu. |
| `timeout` | Pas de réponse dans `callback.timeoutMs`. |
| `player_dropped` | Le joueur interrogé s'est déconnecté. |
| `transfer_limit`, `transfer_queue_full` | Transfert refusé, voir plus haut. |

## Configuration {#configuration}

`config/net.lua` :

| Réglage | Défaut | Rôle |
| --- | --- | --- |
| `inbound.maxBytes` | `8192` | Taille maximale d'un événement reçu d'un client. |
| `inbound.maxPerSecond` | `20` | Débit par défaut d'un événement, par joueur. |
| `inbound.noticeGapMs` | `1500` | Délai minimal entre deux `vc:net:rejected` pour un même joueur. |
| `outbound.reliableLimit` | `15000` | Au-dessus, `Net.Emit` abandonne et il faut `Net.EmitLarge`. |
| `outbound.perPlayerBudget` | `16384` | Budget de diffusion par joueur et par seconde. |
| `outbound.minThroughput` | `2000000` | Budget de diffusion minimal par seconde. |
| `transfer.chunkBytes` | `10000` | Taille d'un morceau. |
| `transfer.intervalMs` | `25` | Intervalle entre deux envois de morceaux. |
| `transfer.chunksPerTick` | `8` | Morceaux envoyés par intervalle, tous joueurs confondus. |
| `transfer.maxBytes` | `262144` | Taille maximale d'un transfert. |
| `transfer.maxPlayerTransfers` | `2` | Transferts simultanés par joueur. |
| `transfer.maxPlayerQueueBytes` | `524288` | File d'attente par joueur. |
| `transfer.maxGlobalQueueBytes` | `4194304` | File d'attente globale. |
| `transfer.timeoutMs` | `20000` | Abandon d'un transfert inactif. |
| `callback.timeoutMs` | `20000` | Attente maximale d'une réponse. |
| `callback.maxPerSecond` | `8` | Débit par défaut d'un callback, par joueur. |
| `callback.maxRequestBytes` | `16384` | Taille maximale d'une requête. |
| `callback.directResponseBytes` | `12000` | Au-dessus, la réponse part en transfert découpé. |
