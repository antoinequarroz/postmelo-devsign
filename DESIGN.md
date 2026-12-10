# Design system PostMelo : démarrer un nouveau logiciel

Ce fichier se met à la racine du dépôt d'un nouveau logiciel de la suite (à côté de `CLAUDE.md`, ou recopié dedans). Il s'adresse autant aux humains qu'aux agents de code. Référence complète : charte graphique PostMelo v2.1 (PDF). Source de vérité du code : `postmelo-compte/src/app/globals.css`.

**La règle d'or : tout est identique aux autres apps de la suite, sauf la couleur d'accent.** Si une décision n'est pas couverte ici, copier ce que fait Lamio, Cairn ou le hub, ne pas inventer.

---

## 1. Démarrage (dans l'ordre)

1. **Stack** : Next.js 15+, Tailwind 4, TypeScript, pnpm. Icônes `lucide-react`, toasts `sonner`, `clsx` pour les classes.
2. **Tokens** : copier `src/app/globals.css` de ce kit tel quel. Ne changer que les trois lignes `--accent`, `--accent-ink`, `--accent-soft`, en jour **et** en nuit (repérées par `ACCENT JOUR` / `ACCENT NUIT`).
3. **Polices** dans `src/app/layout.tsx` :
   ```tsx
   import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
   const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
   const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
   const display = Instrument_Serif({ variable: "--font-display-serif", subsets: ["latin"], weight: "400" });
   // <body className={`${geistSans.variable} ${geistMono.variable} ${display.variable} font-sans antialiased`}>
   ```
4. **Thème** : `src/lib/theme-script.ts` en script inline dans `<head>` (avant le premier affichage), plus :
   ```ts
   export const viewport = { themeColor: [
     { media: "(prefers-color-scheme: light)", color: "#efede8" },
     { media: "(prefers-color-scheme: dark)", color: "#0f0f0e" },
   ] };
   ```
   Réglage Auto / Clair / Sombre dans Réglages, stocké dans `localStorage` et posé en `data-theme` sur `<html>`.
5. **Composants** : copier `src/components/ui.tsx` et `src/lib/styles.ts` (Button, Field, inputClass, Kbd, PageHeader, Card, Avatar, Modal). `kit-reference.tsx` montre Badge, Empty, selectClass : à recopier en retirant ce qui est propre au CRM.
6. **Toaster** : `<Toaster position="bottom-center" toastOptions={{ className: "!rounded-xl !border-line-strong !bg-surface !text-ink !shadow-card !font-sans" }} />`.
7. **Picto** : livrer `public/brand/<slug>/icon-light-128.png` et `icon-dark-128.png` (+ 1024 px pour les stores et l'imprimé), favicon, apple-touch-icon 180 px, icônes 192/512 + maskable (variante sombre).
8. **Catalogue** : ajouter le produit dans l'admin du hub (nom, catégorie, famille équipe / média / pilotage, couleur #RRGGBB **identique à l'accent jour de l'app**, statut, URL), puis `/<id>` au filtre Caddy de postmelo.ch.

## 2. Choisir l'accent

- Une teinte distincte des accents existants :

  | Produit | Jour | Nuit | Texte sur bouton (nuit) |
  | --- | --- | --- | --- |
  | Compte / hub | #12805c | #5fd3a8 | #06251a |
  | Lamio | #6f42e6 | #a488ff | #160f2e |
  | Cairn | #4f56e8 | #7c82ff | à définir |
  | TickUp | #181715 | #f3f1ec | #0f0f0e |
  | StickUp | #f2b80c | #f5c330 | #1e1602 |
  | Alfred | #2f5bff | #4166f5 (texte #8aa2ff) | blanc |
  | Metricove | #ff5a1f | #ff5a1f | blanc |
  | Nino Studio | #0b7480 | #4ec4cd (texte #8fdde2) | à définir |
  | Maya Studio | #e5384a | #ff6b78 | #2e0d12 |
  | Orbi | #c026a3 | #f173d1 | #0f0f0e |

- **Jour** : contraste ≥ 4.5:1 sur `--surface` #fbfaf8. Sinon, ajouter un `--accent-text` plus foncé pour le texte.
- **Nuit** : même teinte, plus claire, ≥ 4.5:1 sur #1a1a18. `--accent-ink` = blanc si l'accent est foncé, sinon une encre très foncée de la même teinte.
- `--accent-soft` = l'accent à 12–13 % (jour), 16–18 % (nuit).
- Le dégradé vert → violet est réservé au hub. Un produit ne l'utilise jamais.

## 3. Règles d'interface

**Structure**
- Barre latérale 232 px, fond `bg-bg-2/60` + `backdrop-blur-xl`, bord droit `border-line`. En haut : picto 32 px + nom en `font-display` 21 px + sous-titre 11.5 px `text-ink-3`. En bas : avatar + nom. Sur mobile : barre horizontale défilante.
- Item de nav : `h-9 rounded-lg px-2.5 text-[13.5px]`, icône 16 px. Actif : `bg-surface shadow-card font-medium`, icône `text-accent`. Inactif : `text-ink-2 hover:bg-ink/5`.
- En-tête de page : `PageHeader` (titre serif 28 px, sous-titre 13 px, actions à droite, `border-b border-line`).

**Typographie**
- Instrument Serif (`font-display`) : titres de page, de modale, de section, grands chiffres. Graisse 400 uniquement, jamais sous 20 px, jamais en gras.
- Geist (`font-sans`) pour tout le reste : interface 13–14 px, labels 12 px, légendes 11.5 px, lecture 16 px+.
- Geist Mono (`font-mono`) : code, clés, raccourcis.
- `tabular-nums` (classe `.tabular`) pour les chiffres. Hiérarchie par la couleur : `text-ink` → `text-ink-2` → `text-ink-3`.

**Couleurs**
- Jamais de couleur en dur dans un composant : `bg-surface`, `text-ink-2`, `border-line`, `bg-accent`…
- Un seul bouton `primary` (accent plein) par écran.
- États : `ok`, `warn`, `danger`, toujours avec un mot ou une icône. La nuit, texte des états en #5ee07a / #f0b93a / #ff6b6b.

**Forme**
- Rayons : 6 px badges, 8 px boutons et champs, 12 px cartes, 16 px modales, pilule pour les puces.
- Hauteurs : bouton 36 px (`h-9`), petit 28 px (`h-7`), champ 40 px (`h-10`).
- Ombres : `shadow-card` uniquement, plus l'ombre de modale. La nuit, la profondeur vient des surfaces plus claires.
- Espacement sur la grille de 4 px : 6 px icône/texte, 8–12 px dans une ligne, 20 px dans une carte, 24 px dans une modale.

**Matière et mouvement**
- Grain de film (`body::after`) et halo (`body::before`) déjà dans `globals.css` : ne pas les retirer.
- Courbes `--ease-out`, `--ease-in-out`, `--ease-drawer`. 150–220 ms dans l'app. Classe `.press` sur tout ce qui se clique.
- Tout s'arrête avec `prefers-reduced-motion`.

**Icônes et images**
- Lucide uniquement, `strokeWidth={1.8}`, 16 px par défaut. `text-ink-3` au repos, `text-accent` si actif.
- Pas d'emoji dans l'interface. Pas d'illustration de personnages.
- Données de démo fictives (Camille, Léa, Marc, Julie, Nora), jamais de vrais clients.

**Mode sombre**
- Chaque écran est conçu et testé dans les deux modes.
- Pictos : les deux variantes dans la page, affichées par CSS (`.theme-light` / `.theme-dark`).
- Jamais #000 ni #fff, jamais de filtre `invert` global. Rien ne doit rester en mode jour (iframes, éditeurs, cartes).

**Accessibilité**
- Texte ≥ 4.5:1, focus visible (`focus-visible:ring-2 ring-accent/50`), tout au clavier (Échap ferme, ⌘K cherche).
- `aria-label` sur les boutons-icônes, `aria-hidden` sur les pictos décoratifs, `role="dialog"` + `aria-modal` sur les modales.
- Cibles 36 px minimum (44 pt sur mobile).

## 4. Écrire dans l'interface

- Français d'abord, puis EN et DE. Tutoiement.
- Boutons : verbe ou nom court (« Enregistrer », « Nouveau client »).
- Erreurs : ce qui s'est passé + quoi faire. États vides : quoi faire, pas « rien ».
- Accroche produit en une phrase, quatre fonctions maximum.
- La marque s'écrit **PostMelo**. À l'extérieur de l'app : « <Produit> by PostMelo ».

## 5. Avant la sortie de bêta

- [ ] Tokens identiques au hub, seul l'accent change (jour + nuit).
- [ ] Contrastes de l'accent vérifiés dans les deux modes.
- [ ] Geist, Geist Mono, Instrument Serif chargées, aucune autre police.
- [ ] Composants `ui.tsx` repris sans modification.
- [ ] Barre latérale 232 px, titres serif 28 px.
- [ ] Icônes Lucide uniquement.
- [ ] Picto livré en clair et sombre (128 et 1024 px), favicon, icônes d'app.
- [ ] Produit ajouté au catalogue du hub avec la même couleur, `/<id>` dans Caddy.
- [ ] Accroche et fonctions en FR, EN, DE.
- [ ] Chaque écran testé en clair, en sombre, au clavier, animations réduites.
