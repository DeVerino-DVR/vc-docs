# Mettre à jour les natives

Deux fichiers décrivent les natives, pour deux usages :

| Fichier | Usage | Mise à jour |
| --- | --- | --- |
| `data/natives.json` de cette documentation | L'[explorateur](/natives/), les pages par namespace et les statistiques. | Remplacer le fichier et pousser sur `main`. |
| `vc_core/game/natives.lua` du framework | Les hashes appelés par `vc_core/game/`. | `npm run natives <natives.json>` dans `vc_core/tools`, depuis la NativeDB de ScriptHook VI. |

## Publier un nouveau dump dans l'explorateur

1. Remplacer `data/natives.json` par le nouveau fichier.
2. Vérifier en local, si besoin :

   ```sh
   npm run docs:dev
   ```

3. Commiter et pousser :

   ```sh
   git add data/natives.json
   git commit -m "natives: dump PS5 01.002.001"
   git push
   ```

GitHub Actions reconstruit le site et le publie en quelques minutes. L'explorateur, les pages par namespace, les statistiques et la page [Natives du framework](/gta6/natives) sont recalculés automatiquement.

### Format du fichier

Le fichier regroupe les natives par namespace, puis par hash :

```json
{
  "PLAYER": {
    "0x11DC91E6D75B42D3": {
      "name": "SET_MAX_WANTED_LEVEL",
      "confidence": "confirmed",
      "params": [
        { "type": "int", "name": "level", "comment": "(0 = police off)" }
      ],
      "return_type": "void",
      "ps5_handler": "0x6BBBEA0",
      "build": "PS5 01.002.001",
      "comment": "live 2026-11-26"
    }
  }
}
```

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `name` | Oui | Nom de la native. Les natives sans nom utilisent `_0x<hash>`. |
| `confidence` | Oui | `confirmed`, `likely`, `guess` ou `unnamed`. Voir [Niveaux de confiance](/reference/types#niveaux-de-confiance). |
| `params` | Oui | Liste des paramètres : `type`, `name` et `comment` (facultatif). |
| `return_type` | Oui | Type de retour. Voir [Types](/reference/types). |
| `ps5_handler` | Non | Adresse du handler dans l'exécutable. |
| `build` | Non | Build du jeu analysé. |
| `comment` | Non | Note de recherche, affichée telle quelle. |

Le namespace `UNKNOWN` n'a pas de page dédiée, car il contient trop de natives. Il reste consultable dans l'[explorateur](/natives/).

### Documenter une native

Pour faire avancer une native d'un niveau de confiance :

- **`unnamed` → `guess`** : proposer un nom à partir de la structure du handler ou d'une comparaison avec GTA V.
- **`guess` → `likely`** : nommer les paramètres et décrire le comportement observé dans le code.
- **`likely` → `confirmed`** : tester en jeu et noter le résultat et la date dans `comment`, par exemple `live 2026-11-26: refills sprint stamina`.

Garder le **hash** comme clé : c'est lui qui identifie la native dans les liens de la documentation.

## Régénérer la table du framework

`vc_core/game/natives.lua` est une table `ViceCountry.Natives = { NOM = 0xHASH }`. Elle est générée depuis la NativeDB de [ScriptHook VI](https://github.com/modpapi/scripthook-vi) (`nativedb/db/<build>/natives.json`, CC BY 4.0) :

```sh
cd "resources/[vice-country]/vc_core/tools"
npm run natives chemin/vers/natives.json
```

Le générateur ignore les natives sans nom (`_0x…`) et, quand un même nom apparaît plusieurs fois, garde le hash au niveau de confiance le plus élevé : `verified-high`, `verified-medium`, `verified-descriptive`, `verified-deny`, `corroborated`, `inferred-high`, `inferred-medium`, `guide`, `guide-order-conflict`. Le fichier généré compte 2 053 natives pour le build Xbox 1.0.2.1.

Après régénération, démarrer le serveur : chaque fichier de `game/` déclare ses natives avec `Game.Natives(...)` et signale par son nom toute native disparue.

## Mettre à jour les natives du framework dans la documentation

`data/framework-natives.json` liste les natives appelées par `vc_core/game/`, avec l'état de la capacité qu'elles portent :

```json
{
  "supports": { "teleport": "confirmed", "heading": "lead" },
  "natives": [
    {
      "lua": "Game.Entity.SetCoords",
      "native": "SET_ENTITY_COORDS",
      "hash": "0xF9F5FD94F97BC258",
      "file": "vc_core/game/entity.lua",
      "support": "teleport",
      "role": "Téléportation : (entity, vec3, false, false, false, false, -1.0)"
    }
  ],
  "runtime": [
    { "name": "CreateThread, Wait", "resource": "vc_core", "role": "Threads coopératifs" }
  ]
}
```

`supports` reprend `Game.Supports` ; `support` vaut `null` pour une native de lecture sans capacité associée. Le site cherche chaque hash dans `data/natives.json` pour afficher son niveau de confiance et signaler un nom différent.
