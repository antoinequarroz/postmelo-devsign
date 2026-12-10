# DevSign by PostMelo

L'atelier de design de la suite PostMelo : dessiner les écrans des apps (Lamio, Cairn, TickUp, Metricove…) avec les jetons de la suite et l'accent de chaque produit.

Pour l'instant c'est **le front seul** : les fichiers vivent dans le navigateur (`localStorage`, voir `src/lib/store.ts`). Le serveur, le compte PostMelo et les liens TickUp / StickUp / Cairn restent à brancher.

## Lancer

```bash
portly start DevSign/web   # http://localhost:3140
```

Sans Portly : `pnpm install && pnpm dev`.

## Ce qu'il y a

- `/fichiers` : les maquettes, filtrables par produit de la suite, création d'un fichier.
- `/f/<id>` : l'éditeur. Outils Sélection (V), Cadre (F), Rectangle (R), Ellipse (O), Texte (T), Main (H ou espace). Zoom ⌘ + molette, ⇧1 pour tout voir, ⌘D dupliquer, ⌘Z annuler, flèches pour décaler. Calques (renommer, masquer, verrouiller), composants du kit PostMelo à poser, propriétés, export SVG.
- `/bibliotheque` : accents des produits, jetons partagés, typographie.
- `/reglages` : thème Auto / Clair / Sombre.

## Design

Tout suit `DESIGN.md` (kit de démarrage PostMelo). Seul l'accent est propre à DevSign : **lime**, `#4d7c0f` de jour, `#a3e635` de nuit (encre `#1a2e05` sur bouton plein).

À faire avant la bêta (checklist de `DESIGN.md`) : le vrai picto (celui de `public/brand/devsign/` est un SVG provisoire), l'entrée au catalogue du hub, les traductions EN et DE.
