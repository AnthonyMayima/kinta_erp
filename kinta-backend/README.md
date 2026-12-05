# 🚀 Kinta ERP — Guide de déploiement complet

## Architecture

```
Navigateur (Chrome/Firefox)
        ↕ HTTPS
Render.com (serveur gratuit)
  ├── Node.js + Express (API)
  ├── SQLite (base de données)
  └── Kinta HTML (frontend)
```

---

## ✅ Étape 1 — Préparer les fichiers (5 min)

Vous avez besoin de ce dossier `kinta-backend/` avec :
```
kinta-backend/
├── src/
│   ├── server.js
│   ├── middleware/auth.js
│   └── routes/auth.js, api.js
├── database/schema.js
├── package.json
└── render.yaml
```

Le serveur sert le frontend (`index.html`, `assets/`, `kinta-admin/`) depuis la racine du dépôt :
déployez donc tout le dépôt, pas seulement ce dossier. `render.yaml` définit déjà `rootDir: kinta-backend`.

---

## ✅ Étape 2 — GitHub (10 min)

1. Créer un compte gratuit sur **github.com**
2. Créer un nouveau dépôt public ou privé nommé `kinta-erp`
3. Envoyer tout le dossier Kinta (la racine du dépôt, pas seulement `kinta-backend/`)

---

## ✅ Étape 3 — Déployer sur Render.com (10 min)

1. Créer un compte sur **render.com** (gratuit)
2. Cliquer sur **« New + »** → **« Web Service »**
3. Connecter votre compte GitHub
4. Sélectionner le dépôt `kinta-erp`
5. Renseigner :
   - **Name** : `kinta-erp`
   - **Runtime** : `Node`
   - **Build Command** : `npm install`
   - **Start Command** : `node src/server.js`
6. Cliquer sur **« Create Web Service »**

Render déploie automatiquement. Après environ 3 minutes :
- Votre adresse sera : `https://kinta-erp.onrender.com`
- Test : `https://kinta-erp.onrender.com/health`

---

## ✅ Étape 4 — Frontend

Rien à configurer : le frontend est servi par le même serveur et appelle déjà l'API
à la même adresse (`/api/...`).

---

## ✅ Étape 5 — Créer les comptes de l'équipe

Une fois déployé, ouvrir :
```
https://kinta-erp.onrender.com/api/auth/boutiques
```
Vous verrez l'identifiant de votre boutique.

Créez ensuite les comptes depuis l'interface Kinta → Paramètres → Utilisateurs.

Ou via l'API (avec un outil comme Postman) :
```bash
# Créer un caissier
curl -X POST https://kinta-erp.onrender.com/api/users \
  -H "Authorization: Bearer VOTRE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"login":"caissier1","password":"caisse-1234","role":"caissier","nom":"Marie Ngoma"}'
```

---

## 📋 Comptes par défaut

Lorsque vous créez votre boutique avec `/api/auth/register`, vous choisissez :
- **Identifiant administrateur** : celui que vous voulez
- **Mot de passe administrateur** : celui que vous voulez

Vous créez ensuite les autres comptes depuis l'interface.

---

## 🔐 Rôles et permissions

| Rôle | Accès |
|------|-------|
| **admin** | Tout (paramètres, utilisateurs, suppression) |
| **caissier** | Caisse, ventes, messagerie |
| **vendeur** | Lecture seule (tableau de bord, produits, clients) |
| **comptable** | Comptabilité, messagerie |

---

## 📱 Accès mobile

Une fois déployé, votre équipe peut se connecter depuis :
- **PC** : navigateur Chrome/Firefox → adresse Render
- **Téléphone** : navigateur mobile → même adresse
- **Tablette** : idem

---

## ⚠️ Remarques importantes

1. **Offre gratuite Render** : le serveur « s'endort » après 15 min d'inactivité. La première connexion suivante peut prendre 30 à 60 secondes. Pour l'éviter, passer à une offre payante (environ 7 $/mois).

2. **Sauvegardes** : les données SQLite sont stockées sur le disque Render (1 Go). Exportez régulièrement des sauvegardes JSON depuis les Paramètres.

3. **Sécurité** : changez `JWT_SECRET` dans les variables d'environnement Render (Settings → Environment).

---

## 🔧 Variables d'environnement sur Render

Dans Render → votre service → Environment :

| Variable | Valeur |
|----------|--------|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | `un_long_secret_aleatoire_ici` |
| `DB_PATH` | `/data/kinta.db` |
| `PORT` | `3000` (automatique sur Render) |

---

## 📞 Points d'accès de l'API

| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/api/auth/register` | Créer une nouvelle boutique |
| POST | `/api/auth/login` | Se connecter |
| GET | `/api/dashboard` | Statistiques en temps réel |
| GET/POST | `/api/produits` | Produits |
| GET/POST | `/api/ventes` | Ventes |
| GET/POST | `/api/clients` | Clients |
| GET/POST | `/api/fournisseurs` | Fournisseurs |
| GET/POST | `/api/mouvements` | Trésorerie |
| GET/POST | `/api/depenses` | Dépenses |
| GET/POST | `/api/employes` | Employés |
| GET/POST | `/api/retours` | Retours |
| GET/POST | `/api/commandes` | Commandes fournisseurs |
| GET/POST | `/api/journal` | Journal comptable |
| GET | `/health` | État du serveur |

---

## 🆘 Dépannage

- Consulter les journaux dans Render → Logs
- Ouvrir `/health` pour vérifier que le serveur est en ligne
- Vérifier que le jeton JWT n'a pas expiré (8 heures par défaut)

**Contact support Kinta** : contact@kinta-erp.com
