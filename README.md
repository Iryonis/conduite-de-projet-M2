# 🚀 M2CDP - Issue Tracker

Issue Tracker est une application full-stack moderne pour la gestion de projets avec authentification JWT, développée avec ExpressJs, Angular et MongoDB.

## 📋 Description

Ce projet est une application complète de gestion de projets comprenant :

- **Backend REST API** - API Node.js/Express avec authentification JWT
- **Frontend** - Application Angular avec Tailwind
- **Base de données** - MongoDB pour le stockage persistant
- **Documentation** - Swagger UI pour l'API / fichiers Markdown pour le reste

---

- [🏗️ Architecture](#️-architecture)
- [🚀 Installation et Démarrage](#-installation-et-démarrage-en-mode-développement)
  - [Démarrage rapide avec Docker](#-démarrage-rapide-avec-docker-recommandé)
  - [Installation manuelle](#-installation-manuelle-sans-docker)
- [🛣️ Routes API principales](#️-routes-api-principales)
  - [Authentification](#authentification)
  - [Projets](#projets)
  - [Issues](#issues)
  - [Tâches](#tâches)
  - [Releases](#releases)
- [🧪 Tests](#-tests)
  - [Exemple d'utilisation](#exemple-dutilisation)
  - [Tests unitaires et d'intégration](#tests-unitaires-et-dintégration)
- [🐛 Dépannage](#-dépannage)
  - [📊 Monitoring et Logs](#-monitoring-et-logs)
  - [Problèmes courants](#problèmes-courants)
- [🚀 Déploiement](#-déploiement)
- [🔧 Configuration](#-configuration)
- [📚 Documentation supplémentaire](#-documentation-supplémentaire)
- [📞 Support](#-support)
- [✨ Auteurs](#-auteurs)

---

## 🏗️ Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Frontend  │────▶│   Backend   │─────▶│   MongoDB   │
│  (Angular)  │      │  (Express)  │      │             │
└─────────────┘      └─────────────┘      └─────────────┘
```

### 📁 Structure du projet

```
├── backend/              # API REST Node.js
│   ├── src/
│   │   ├── config/      # Configuration DB
│   │   ├── controllers/ # Logique métier
│   │   ├── middleware/  # Middlewares (auth, etc.)
│   │   ├── models/      # Modèles Mongoose
│   │   └── routes/      # Routes API
│   ├── Dockerfile       # Image Docker backend
│   └── package.json
│
├── frontend/            # Application Angular
│   ├── src/
│   │   ├── app/        # Composants et pages
│   │   |     ├── components/     # Composants réutilisables
│   │   |     ├── guards/         # Gardes de route
│   │   |     ├── interceptors/   # Intercepteurs HTTP
│   │   |     ├── pages/          # Pages principales
│   │   |     └── services/       # Services Angular
│   │   └── tests/      # Tests unitaires et d'intégration
│   ├── Dockerfile      # Image Docker frontend
│   ├── nginx.conf      # Configuration Nginx
│   └── package.json
│
├── docker-compose.yml       # Orchestration production
├── docker-compose.dev.yml   # Orchestration développement
├── DOCKER.md               # Documentation Docker complète
└── README.md              # Ce fichier
```

---

## Installation et Démarrage en mode développement

### 🚀 Démarrage rapide avec Docker (Recommandé)

#### Prérequis

- [Docker](https://www.docker.com/get-started) (version 20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 2.0+)

#### Installation et lancement

```sh
# 1. Cloner le projet
git clone https://gitlab.emi.u-bordeaux.fr/baprevot/conduite-de-projet-developpement.git
cd conduite-de-projet-developpement

# 2. Configurer les variables d'environnement
Copy-Item .env.example .env
# Éditer .env et changer JWT_SECRET

# 3. Installer les dépendances de DevOps
npm install

# 4. Lancer tous les services en mode developpement avec hot-reload
make dev-up

# 5. Voir les logs
make logs
```

Pour plus de détails sur Docker, consultez [DOCKER.md](./DOCKER.md)

### 💻 Installation manuelle (Sans Docker)

#### Prérequis

- Node.js 22+
- MongoDB 6+
- npm 11+

_Utiliser des versions antérieures à vos risques et périls._

#### Backend

```sh
cd backend
npm install

# Configurer .env (voir backend/README.md)
# Démarrer MongoDB

npm run dev  # Mode développement
```

Voir [backend/README.md](./backend/README.md) pour plus de détails.

#### Frontend

```sh
cd frontend
npm install
npm run dev  # Mode développement
```

Voir [frontend/README.md](./frontend/README.md) pour plus de détails.

#### DevOps & Monitoring

```sh
# à la racine du projet
npm install
```

_Installer les extensions VS Code Eslint et Prettier, et activez le formatage onSave pour le linting automatique._

Le commit linter est exécuté automatiquement avant chaque commit via Husky.
Vos commits doivent être de la forme :

```
"[feature|fix|doc|test] Description"
```

### Accéder à l'application

C'est tout ! 🎉 L'application est maintenant accessible :

- **Frontend**: http://localhost
- **Backend API**: http://localhost:5000
- **Documentation API**: http://localhost:5000/docs

---

## 🛣️ Routes API principales

### Authentification

| Méthode | Route                 | Description                         | Auth |
| ------- | --------------------- | ----------------------------------- | ---- |
| POST    | `/api/users/register` | Inscription d'un nouvel utilisateur | ❌   |
| POST    | `/api/users/login`    | Connexion et obtention du JWT       | ❌   |
| GET     | `/api/users`          | Liste de tous les utilisateurs      | ✅   |
| GET     | `/api/users/:id`      | Détails d'un utilisateur            | ✅   |

### Projets

| Méthode | Route                    | Description                        | Auth |
| ------- | ------------------------ | ---------------------------------- | ---- |
| GET     | `/api/projects`          | Liste des projets de l'utilisateur | ✅   |
| GET     | `/api/projects/:id`      | Détails d'un projet                | ✅   |
| POST    | `/api/projects`          | Créer un nouveau projet            | ✅   |
| PATCH   | `/api/projects/:id`      | Modifier un projet                 | ✅   |
| DELETE  | `/api/projects/:id`      | Supprimer un projet                | ✅   |
| PATCH   | `/api/projects/:id/test` | Mettre à jour le statut des tests  | ✅   |

### Issues

| Méthode | Route                             | Description                  | Auth |
| ------- | --------------------------------- | ---------------------------- | ---- |
| GET     | `/api/projects/:projectId/issues` | Liste des issues d'un projet | ✅   |
| GET     | `/api/issues/:id`                 | Détails d'une issue          | ✅   |
| POST    | `/api/projects/:projectId/issues` | Créer une nouvelle issue     | ✅   |
| PATCH   | `/api/issues/:id`                 | Modifier une issue           | ✅   |
| DELETE  | `/api/issues/:id`                 | Supprimer une issue          | ✅   |

### Tâches

| Méthode | Route                        | Description                  | Auth |
| ------- | ---------------------------- | ---------------------------- | ---- |
| GET     | `/api/issues/:issueId/tasks` | Liste des tâches d'une issue | ✅   |
| GET     | `/api/tasks/:id`             | Détails d'une tâche          | ✅   |
| POST    | `/api/issues/:issueId/tasks` | Créer une nouvelle tâche     | ✅   |
| PATCH   | `/api/tasks/:id`             | Modifier une tâche           | ✅   |
| DELETE  | `/api/tasks/:id`             | Supprimer une tâche          | ✅   |

### Releases

| Méthode | Route                                      | Description                    | Auth |
| ------- | ------------------------------------------ | ------------------------------ | ---- |
| GET     | `/api/projects/:projectId/releases`        | Liste des releases d'un projet | ✅   |
| GET     | `/api/projects/:projectId/releases/latest` | Dernière release d'un projet   | ✅   |
| GET     | `/api/releases/:id`                        | Détails d'une release          | ✅   |
| POST    | `/api/projects/:projectId/releases`        | Créer une nouvelle release     | ✅   |
| PATCH   | `/api/releases/:id`                        | Modifier une release           | ✅   |
| DELETE  | `/api/releases/:id`                        | Supprimer une release          | ✅   |

---

## 🧪 Tests

Des exemples de requêtes HTTP sont disponibles dans `backend/client/` :

- **`user.http`** - Authentification (register, login, liste utilisateurs)
- **`project.http`** - Gestion des projets (CRUD, statut tests)
- **`issue.http`** - Gestion des issues (CRUD par projet)
- **`tasks.http`** - Gestion des tâches (CRUD par issue)
- **`release.http`** - Gestion des releases (CRUD, dernière release)

_Utilisez l'extension **REST Client** de VS Code pour exécuter ces requêtes._

### Exemple d'utilisation

1. **Créer un compte** : Exécuter la requête dans `user.http` → `POST /api/users/register`
2. **Se connecter** : Exécuter `POST /api/users/login` pour obtenir le token JWT
3. **Copier le token** dans la variable `@token` des fichiers `.http`
4. **Tester les routes** : Exécuter les requêtes protégées (projets, issues, tâches, releases)

### Structure des fichiers .http

Chaque fichier contient :

- ✅ **Variables d'environnement** (`@baseUrl`, `@token`, etc.)
- ✅ **Requêtes GET/POST/PATCH/DELETE** avec exemples de données
- ✅ **Commentaires explicatifs** pour chaque endpoint
- ✅ **Exemples de réponses** attendues

## Tests unitaires et d'intégration

### Backend

Les tests unitaires et d'intégration pour le backend sont situés dans le dossier `backend/tests/`.
Ils utilisent `Vitest` et `Supertest`.
Lancez les en allant dans le dossier `backend/` et en exécutant :

```sh
npm install
npm run test
```

### Frontend

Les tests unitaires pour le frontend sont situés dans le dossier `frontend/src/app/`.
Ils utilisent `Angular Testing Library`.
Lancez les en allant dans le dossier `frontend/` et en exécutant :

```sh
npm install
npm run test
```

---

## 🐛 Dépannage

### 📊 Monitoring et Logs

En cas de problème, utilisez les commandes suivantes pour diagnostiquer :

```sh
# Voir tous les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f backend

# Status des services
docker-compose ps

# Statistiques de ressources
docker stats
```

### Problèmes courants

**Port déjà utilisé :**

```sh
# Libérer le port utilisé
sudo lsof -i :<PORT>
sudo kill -9 <PID>
# OU
# Modifier les ports dans docker-compose.yml
```

**Connexion MongoDB échouée :**

```sh
docker-compose logs mongodb
docker exec -it m2cdp-mongodb mongosh --eval "db.adminCommand('ping')"
```

Plus de solutions dans [DOCKER.md](./DOCKER.md)

---

## 🚀 Déploiement

## 🔧 Configuration

### Variables d'environnement Backend

```env
HOST=localhost
PORT=5000
DB_NAME=M2CDP
COLLECTION=projects
MONGO_URI=mongodb://localhost:27017
JWT_SECRET=your_secure_secret
```

### Docker Compose Services

- **mongodb** - Base de données (port 27017)
- **backend** - API REST (port 5000)
- **frontend** - Interface web (port 4200)

### Production

1. Changer `JWT_SECRET` dans `.env`
2. Configurer un reverse proxy (Traefik, Nginx) pour HTTPS
3. Mettre en place des backups automatiques
4. Configurer le monitoring

```sh
docker-compose up -d --build
```

## 📚 Documentation supplémentaire

- [Backend README](./backend/README.md) - Documentation détaillée de l'API
- [Frontend README](./frontend/README.md) - Documentation du frontend
- [DOCKER.md](./DOCKER.md) - Guide Docker complet

## 📞 Support

Pour toute question ou problème :

- Consulter la documentation dans `/docs`
- Vérifier les logs : `docker-compose logs`
- Ouvrir une issue sur le dépôt GitLab
- Contacter les auteurs (voir ci-dessous)

## ✨ Auteurs

Projet Master 2 CDP - Université de Bordeaux
Groupe 2 mercredi :

- Bastien PREVOT
- Guilhem BONNEFOUS
- Mohamed Adam BADAOUI
