# DevSign by PostMelo

L'atelier de design de la suite PostMelo : dessiner les écrans des apps (Lamio, Cairn, TickUp, Metricove…) avec les jetons de la suite et l'accent de chaque produit.

Les fichiers sont gardés sur le serveur, dans une base SQLite (`DATA_DIR`, `./data` par défaut). SQLite vient avec Node 24 : rien à compiler.

## Lancer

```bash
portly start DevSign/web   # http://localhost:3140
```

Sans Portly : `pnpm install && pnpm dev`. Les variables sont décrites dans `.env.example`.

Sans `COMPTE_URL`, `COMPTE_CLIENT_ID` et `COMPTE_CLIENT_SECRET`, DevSign s'ouvre sans connexion, pour une seule personne (usage sur sa machine). Avec, on entre par le Compte PostMelo.

## Ce qu'il y a

- `/fichiers` : les maquettes, filtrables par produit de la suite ; créer (vide ou écrans d'exemple), supprimer.
- `/f/<id>` : l'éditeur. Cadre (F), Rectangle (R), Ellipse (O), Ligne et flèche (L), Texte (T), images (glisser, coller, bouton), Main (H ou espace). Repères magnétiques, alignement et répartition, premier plan et arrière-plan (`]` `[`), copier/coller entre fichiers, ⌥ copie en glissant, ⇧ garde les proportions, tailles d'écran prêtes, export PNG et SVG. Enregistrement automatique.
- `/bibliotheque` : accents des produits, jetons partagés, typographie.
- `/reglages` : thème, jetons pour Claude.

## Claude dans DevSign

`/api/mcp` est un serveur MCP (comme TickUp, StickUp, Metricove). Un jeton créé dans Réglages laisse un assistant lire les fichiers et dessiner dedans : `get_design_system`, `list_files`, `get_file`, `export_svg`, `create_file`, `add_layers`, `update_layers`, `delete_layers`, `update_file`. L'éditeur ouvert affiche ses changements en quelques secondes. Aucun outil ne supprime un fichier entier.

## Pas encore là

Cadres vraiment imbriqués et groupes, plume, mise en page automatique, composants liés, travail à plusieurs en temps réel (aujourd'hui : le dernier qui enregistre l'emporte, l'autre est rechargé), liens TickUp et StickUp. Tout est dans le projet TickUp `DSIGN`.

## Design

Tout suit `DESIGN.md` (kit de démarrage PostMelo). Seul l'accent est propre à DevSign : **lime**, `#4d7c0f` de jour, `#a3e635` de nuit (encre `#1a2e05` sur bouton plein).

À faire avant la bêta (checklist de `DESIGN.md`) : le vrai picto (celui de `public/brand/devsign/` est un SVG provisoire), l'entrée au catalogue du hub, les traductions EN et DE.
