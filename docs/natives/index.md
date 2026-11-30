---
title: Explorateur de natives
aside: false
outline: false
editLink: false
pageClass: natives-explorer-page
---

# Explorateur de natives

Les natives GTA 6 extraites du build console. La recherche porte sur le nom, le hash, le handler, les paramètres et les notes de recherche. Les noms au format Lua, comme `GetEntityCoords`, sont aussi reconnus.

<NativeStats compact />

::: details Comment lire une native ?
- Le **niveau de confiance** indique si la native a été testée en jeu. Les quatre niveaux sont décrits dans [Types et confiance](/reference/types#niveaux-de-confiance).
- Le **hash** identifie la native. Il ne change pas quand la native est renommée.
- Le **handler PS5** est l'adresse de la fonction dans l'exécutable console. Il change à chaque build.
- Les **notes de recherche** viennent directement du dump et sont en anglais.
- Un lien de la forme `/natives/#0x…` ouvre directement une native : utiliser « Copier le lien ».
- Les natives que le framework appelle, avec leur état, sont dans [Natives du framework](/gta6/natives).
:::

<NativeExplorer />
