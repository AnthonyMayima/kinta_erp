# Kinta — version web

Logiciel de gestion commerciale (caisse, stock, crédits clients, trésorerie et comptabilité)
pour les commerces de Brazzaville, en République du Congo. L'application est en français et
les montants sont en francs CFA (FCFA), avec une TVA à 18 %.

## Démarrage

Il faut [Node.js](https://nodejs.org) 18 ou plus récent (la version LTS convient) et Git.

```powershell
git clone <adresse du dépôt>
cd <dossier du dépôt>\kinta-backend
npm install
npm start
```

Ouvrez ensuite `http://localhost:3000` et connectez-vous avec `admin` / `kinta2026`.
C'est le serveur 1, la boutique avec des données générées. Voir [Les deux serveurs](#les-deux-serveurs)
pour le second serveur, qui sert à tester une nouvelle boutique.

Sous Windows PowerShell, si `npm` est bloqué par la stratégie d'exécution des scripts, utilisez
`npm.cmd install` et `npm.cmd start` à la place.

## Structure

- `index.html` : structure de l'application
- `assets/css/styles.css` : styles de Kinta
- `assets/js/app.js` : logique et interactions JavaScript
- `assets/js/devise.js` : affichage des montants en francs CFA
- `assets/vendor/chart.umd.min.js` : graphiques, disponibles hors connexion
- `assets/icons/favicon.svg` : icône du site

## Les deux serveurs

Kinta peut fonctionner sous forme de deux serveurs totalement séparés sur le même ordinateur. Chacun a sa propre base de données : rien de ce qui est fait sur l'un n'apparaît sur l'autre.

| | Serveur 1 — boutique principale | Serveur 2 — nouvelle boutique de test |
|---|---|---|
| Adresse | `http://localhost:3000` | `http://localhost:3001` |
| Lancement | `npm.cmd start` dans `kinta-backend` | double-clic sur `demarrer-nouvelle-boutique.bat` |
| Base de données | `kinta-backend/database/kinta.db` | `kinta-backend/database/kinta-new.db` |
| Contenu | La **Boutique Poto-Poto**, déjà remplie de données générées : produits, clients, ventes, dépenses, employés, retours, commandes fournisseurs… | Démarre **vide**. Sert à tester la création et la gestion d'une toute nouvelle boutique. |

### Serveur 1 — la boutique avec des données générées

Ce serveur permet de découvrir Kinta avec des données réalistes déjà en place : chaque page
(tableau de bord, caisse, rapports, comptabilité…) a quelque chose à montrer.

```powershell
cd kinta-backend
npm.cmd install
npm.cmd start
```

Ouvrez ensuite `http://localhost:3000` et connectez-vous avec `admin` / `kinta2026`.
L'ouverture directe de `index.html` ne permet pas la connexion à l'API.

### Serveur 2 — tester une nouvelle boutique

Ce serveur permet de suivre le parcours complet d'un nouveau client : création de la boutique,
ajout des produits et des utilisateurs, ouverture de la caisse et première vente.

1. Double-cliquez sur `demarrer-nouvelle-boutique.bat`, puis ouvrez `http://localhost:3001`.
2. Au premier lancement, cliquez sur **Créer une nouvelle boutique** et renseignez le commerce ainsi que son administrateur.

Cette instance utilise `kinta-backend/database/kinta-new.db` et ne touche jamais la base
`kinta.db` de la Boutique Poto-Poto. Elle active aussi une horloge de test, pour simuler une
autre date et tester les rapports et les clôtures de journée.

Pour repartir d'une boutique vide, arrêtez le serveur 2 puis lancez (depuis le dossier `kinta`) :

```powershell
Remove-Item -LiteralPath '.\kinta-backend\database\kinta-new.db' -Force -ErrorAction SilentlyContinue
Get-ChildItem -LiteralPath '.\kinta-backend\database\backups' -File |
  Where-Object Name -Like 'kinta-new-*.db' |
  Remove-Item -Force
.\demarrer-nouvelle-boutique.bat
```

### Lancer les deux serveurs en même temps

Depuis le dossier du dépôt, dans PowerShell :

```powershell
Start-Process cmd.exe -ArgumentList '/k','cd /d kinta-backend && npm.cmd start'; Start-Process '.\demarrer-nouvelle-boutique.bat'
```

## Vérification automatique

Les parcours critiques peuvent être vérifiés sans toucher aux bases réelles :

```powershell
cd kinta-backend
npm.cmd test
```

Le test utilise une base temporaire et contrôle la création de boutique, les mots de passe,
les conflits de synchronisation et la clôture de caisse, ainsi que les ventes à crédit,
la clôture par le gérant, l'affichage des dépenses, les historiques de comptes et les
couleurs Excel.

## Caisse et trésorerie

- L'écran de caisse est organisé comme dans les supermarchés : catalogue à gauche, ticket au
  centre, paiement à droite (afficheur du total, billets rapides, pavé numérique).
- Le champ de recherche reçoit directement les codes-barres d'une douchette : Entrée ajoute le
  produit, `3*code` en ajoute 3. Touche Entrée sur un champ vide : encaisser.
- Raccourcis : **F2** rechercher, **F3** espèces, **F4** Mobile Money, **F6** à crédit,
  **F7** mettre le ticket en attente, **F8** reprendre un ticket, **F9** encaisser,
  **↑ ↓** choisir une ligne, **+ / −** quantité, **Suppr** supprimer la ligne.
- Pavé numérique : taper un nombre puis **× Qté** (quantité de la ligne sélectionnée) ou
  **Reçu** (montant donné par le client). Le rendu monnaie, ou le montant manquant, s'affiche
  aussitôt ; une vente en espèces avec un montant reçu insuffisant est refusée.
- Les tickets en attente sont conservés sur le poste, pour l'utilisateur connecté.
- Le bouton à gauche du titre de la page (ou la flèche en haut du menu) réduit le menu latéral
  à une colonne d'icônes ; le choix est mémorisé. **Plein écran** en caisse réduit aussi le menu.
- En caisse, sélectionner un client puis **À crédit** pour enregistrer une vente
  sans encaissement. Le solde dû augmente et le plafond client, s'il est positif,
  est contrôlé. Les règlements se font dans **Clients**.
- Les ventes affichent le caissier enregistré sur la vente. Une ancienne vente
  sans cette information affiche « Non renseigné ».
- Dans **Trésorerie**, cliquer sur **Caisse principale**, **Mobile Money** ou
  **Banque** ouvre son historique, transferts inclus. Le solde des créances clients
  est affiché avec un accès aux règlements.
- **Exporter la trésorerie (Excel)** télécharge un fichier SpreadsheetML `.xml`
  ouvrable dans Excel : entrées vertes, sorties rouges, transferts bleus.
- Le gérant peut clôturer une caisse ouverte depuis **Contrôle**, bouton
  **Clôturer**, après saisie des espèces comptées. Le rapport Z est conservé.

Après une mise à jour, redémarrer le backend et actualiser la page du navigateur.

## Identifiants de démonstration

- Gérant : `admin` / `kinta2026`
- Caissier : `caissier1` / `caisse123`
- Vendeur : `vendeur1` / `vente123`

## Données

Les données sont sauvegardées dans la base du backend et un cache local permet de résister
à une coupure momentanée. En production, définir obligatoirement `JWT_SECRET` et
`INITIAL_ADMIN_PASSWORD`, puis changer le mot de passe initial après la première connexion.

Les nouvelles boutiques et les nouveaux utilisateurs exigent un mot de passe d'au moins
8 caractères. Les comptes déjà créés continuent de fonctionner. Si deux appareils modifient
simultanément les mêmes données, Kinta bloque la sauvegarde la plus ancienne et demande
d'actualiser au lieu d'écraser silencieusement les changements récents.
