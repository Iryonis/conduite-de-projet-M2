# 🚀 M2CDP - Issue Tracker

Application full-stack moderne de gestion de projets et d'issues avec authentification JWT, développée avec Node.js, Express, Angular et MongoDB.

## 📋 Description

Ce projet est une application complète de gestion de projets comprenant :

- **Backend REST API** - Node.js 22 + Express 5 avec JWT authentication
- **Frontend** - Angular avec Tailwind CSS
- **Base de données** - MongoDB 6 avec Mongoose ODM
- **Documentation** - Swagger/OpenAPI pour l'API, Markdown pour le reste
- **Testing** - Vitest (backend) + Angular Testing Library (frontend)
- **DevOps** - Docker Compose + ESLint + Prettier + Husky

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
┌─────────────────┐      ┌──────────────────┐      ┌─────────────┐
│    Frontend     │────▶ │     Backend      │─────▶│   MongoDB   │
│  Angular + TW   │ HTTP │  Express + JWT   │      │  Database   │
│   Port 4200     │      │    Port 5000     │      │  Port 27017 │
└─────────────────┘      └──────────────────┘      └─────────────┘
```

### 📁 Structure du projet

```
├── backend/                     # API REST Node.js 22
│   ├── src/
│   │   ├── config/             # Configuration (DB, JWT, logs)
│   │   ├── controllers/        # Logique métier (auth, projects, issues, tasks, releases)
│   │   ├── middleware/         # Auth JWT, validation, logging
│   │   ├── models/             # Schémas Mongoose (User, Project, Issue, Task, Release)
│   │   └── routes/             # Routes API + Swagger docs
│   ├── tests/                  # Tests Vitest (unit + integration)
│   ├── client/                 # Fichiers .http pour tester l'API
│   ├── logs/                   # Logs Winston (error.log, combined.log)
│   ├── Dockerfile              # Image Docker backend
│   ├── README.md               # Documentation technique backend
│   └── package.json
│
├── frontend/                    # Application Angular
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/    # Composants réutilisables
│   │   │   ├── guards/        # Guards (auth, guest)
│   │   │   ├── interceptors/  # HTTP interceptors (auth token)
│   │   │   ├── pages/         # Pages de l'application
│   │   │   └── services/      # Services Angular (auth, API)
│   │   └── tests/             # Tests Angular Testing Library
│   ├── Dockerfile             # Image Docker frontend
│   ├── nginx.conf             # Config Nginx pour production
│   ├── README.md              # Documentation frontend
│   └── package.json
│
├── nginx-proxy/                 # Reverse proxy (optionnel)
├── docker-compose.yml           # Production
├── docker-compose.dev.yml       # Développement avec hot-reload
├── DOCKER.md                    # Documentation Docker complète
├── Makefile                     # Commandes Docker simplifiées
├── eslint.config.mts            # Configuration ESLint
├── package.json                 # DevOps dependencies (Husky, linting)
└── README.md                    # Ce fichier
```

---

## Installation et Démarrage en mode développement

### 🐳 Démarrage rapide avec Docker (Recommandé)

#### Prérequis

- [Docker](https://www.docker.com/get-started) 20.10+
- [Docker Compose](https://docs.docker.com/compose/install/) 2.0+

#### Installation et lancement

```powershell
# 1. Cloner le projet
git clone https://gitlab.emi.u-bordeaux.fr/baprevot/conduite-de-projet-developpement.git
cd conduite-de-projet-developpement

# 2. Configurer les variables d'environnement
Copy-Item .env.example .env
# ⚠️ IMPORTANT: Éditer .env et changer JWT_SECRET

# 3. Installer les dépendances DevOps (Husky, ESLint)
npm install

# 4. Lancer tous les services (MongoDB + Backend + Frontend)
make dev-up
# OU sans Make: docker-compose -f docker-compose.dev.yml up --build

# 5. Voir les logs
make logs
# OU: docker-compose -f docker-compose.dev.yml logs -f
```

**Commandes utiles** :
```bash
make dev-down    # Arrêter les services
make dev-restart # Redémarrer
make clean       # Nettoyer les volumes
```

Pour plus de détails sur Docker, consultez [DOCKER.md](./DOCKER.md)

### 💻 Installation manuelle (Sans Docker)

#### Prérequis

- **Node.js 22+** ([Download](https://nodejs.org/))
- **MongoDB 6+** ([Download](https://www.mongodb.com/try/download/community))
- **npm 11+** (inclus avec Node.js)

_Versions antérieures non testées et non supportées._

#### 1. Backend

```powershell
cd backend
npm install

# Créer .env (voir backend/README.md pour les détails)
Copy-Item .env.example .env

# Démarrer MongoDB
mongod  # OU docker run -d -p 27017:27017 mongo:6

# Lancer le serveur (hot-reload avec nodemon)
npm run dev  # http://localhost:5000
```

📖 **Documentation complète** : [backend/README.md](./backend/README.md)

#### 2. Frontend

```powershell
cd frontend
npm install

# Lancer l'application Angular
npm run dev  # http://localhost:4200
```

📖 **Documentation complète** : [frontend/README.md](./frontend/README.md)

#### 3. DevOps & Linting

```powershell
# À la racine du projet
npm install  # Installe Husky, ESLint, Prettier
```

**Extensions VS Code recommandées** :
- ESLint
- Prettier
- REST Client (pour tester l'API avec les fichiers .http)

**Configuration** :
- Activer "Format On Save" dans VS Code
- Le commit linter Husky s'exécute automatiquement

**Format des commits** :
```
[feature|fix|doc|test] Description
```

**Exemples** :
```
[feature] Add user profile page
[fix] Correct JWT expiration handling
[doc] Update README installation steps
[test] Add unit tests for auth controller
```

### 🌐 Accès aux services

L'application est maintenant accessible :

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:4200 | Interface utilisateur Angular |
| **Backend API** | http://localhost:5000 | API REST Express |
| **API Docs** | http://localhost:5000/docs | Documentation Swagger/OpenAPI |
| **MongoDB** | localhost:27017 | Base de données (local uniquement) |

---

## 🛣️ Routes API principales

**Base URL** : `http://localhost:5000/api`

### Authentification

| Méthode | Route            | Description                         | Auth |
| ------- | ---------------- | ----------------------------------- | ---- |
| POST    | `/users/register` | Créer un compte                    | ❌   |
| POST    | `/users/login`    | Se connecter (reçoit JWT)          | ❌   |
| GET     | `/users`          | Liste de tous les utilisateurs      | ✅   |
| GET     | `/users/:id`      | Détails d'un utilisateur            | ✅   |

### Projets

| Méthode | Route                          | Description                        | Auth | Owner |
| ------- | ------------------------------ | ---------------------------------- | ---- | ----- |
| GET     | `/projects`                    | Liste des projets de l'utilisateur | ✅   | -     |
| GET     | `/projects/:id`                | Détails d'un projet                | ✅   | -     |
| POST    | `/projects`                    | Créer un nouveau projet            | ✅   | -     |
| PUT     | `/projects/:id`                | Modifier un projet                 | ✅   | -     |
| DELETE  | `/projects/:id`                | Supprimer un projet                | ✅   | ✅    |
| POST    | `/projects/:id/members`        | Ajouter un membre                  | ✅   | ✅    |
| DELETE  | `/projects/:id/members/:userId`| Retirer un membre                  | ✅   | ✅    |
| PATCH   | `/projects/:id/test`           | Mettre à jour le statut des tests  | ✅   | ✅    |
| PATCH   | `/projects/:id/documentation`  | Mettre à jour la documentation     | ✅   | -     |

### Issues

| Méthode | Route                           | Description                  | Auth |
| ------- | ------------------------------- | ---------------------------- | ---- |
| GET     | `/projects/:projectId/issues`   | Liste des issues d'un projet | ✅   |
| GET     | `/issues/:id`                   | Détails d'une issue          | ✅   |
| POST    | `/projects/:projectId/issues`   | Créer une issue              | ✅   |
| PUT     | `/issues/:id`                   | Modifier une issue           | ✅   |
| DELETE  | `/issues/:id`                   | Supprimer une issue          | ✅   |
| PATCH   | `/issues/:id/close`             | Fermer une issue             | ✅   |
| PATCH   | `/issues/:id/reopen`            | Rouvrir une issue            | ✅   |
| PATCH   | `/issues/:id/assign`            | Assigner à un utilisateur    | ✅   |
| PATCH   | `/issues/:id/unassign`          | Désassigner un utilisateur   | ✅   |

### Tâches

| Méthode | Route                    | Description                  | Auth |
| ------- | ------------------------ | ---------------------------- | ---- |
| GET     | `/issues/:issueId/tasks` | Liste des tâches d'une issue | ✅   |
| GET     | `/tasks/:id`             | Détails d'une tâche          | ✅   |
| POST    | `/issues/:issueId/tasks` | Créer une tâche              | ✅   |
| PUT     | `/tasks/:id`             | Modifier une tâche           | ✅   |
| DELETE  | `/tasks/:id`             | Supprimer une tâche          | ✅   |
| PATCH   | `/tasks/:id/close`       | Fermer une tâche             | ✅   |
| PATCH   | `/tasks/:id/reopen`      | Rouvrir une tâche            | ✅   |
| PATCH   | `/tasks/:id/assign`      | Assigner à un utilisateur    | ✅   |
| PATCH   | `/tasks/:id/unassign`    | Désassigner un utilisateur   | ✅   |

### Releases

| Méthode | Route                                   | Description                    | Auth | Owner |
| ------- | --------------------------------------- | ------------------------------ | ---- | ----- |
| GET     | `/projects/:projectId/releases`         | Liste des releases d'un projet | ✅   | -     |
| GET     | `/projects/:projectId/releases/latest`  | Dernière release d'un projet   | ✅   | -     |
| GET     | `/releases/:id`                         | Détails d'une release          | ✅   | -     |
| POST    | `/projects/:projectId/releases`         | Créer une release              | ✅   | -     |
| PUT     | `/releases/:id`                         | Modifier une release           | ✅   | -     |
| DELETE  | `/releases/:id`                         | Supprimer une release          | ✅   | ✅    |

📖 **Documentation complète de l'API** : [backend/README.md](./backend/README.md) ou http://localhost:5000/docs

---

## 🧪 Tests

### Tester l'API avec REST Client

Des fichiers `.http` prêts à l'emploi sont disponibles dans `backend/client/` :

| Fichier | Contenu |
|---------|----------|
| **`user.http`** | Authentification (register, login, liste utilisateurs) |
| **`project.http`** | Projets (CRUD, membres, tests, documentation) |
| **`issue.http`** | Issues (CRUD, assign, close, reopen) |
| **`tasks.http`** | Tâches (CRUD, assign, close, reopen) |
| **`release.http`** | Releases (CRUD, dernière release) |

**Installation** : Extension VS Code [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)

### 📝 Exemple d'utilisation

1. **Créer un compte** : `user.http` → `POST /users/register`
2. **Se connecter** : `POST /users/login` → Copier le token JWT
3. **Configurer le token** : Coller dans la variable `@token` des fichiers `.http`
4. **Tester les endpoints** : Exécuter les requêtes protégées

**Format des fichiers** :
```http
### Variables
@baseUrl = http://localhost:5000/api
@token = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

### Register
POST {{baseUrl}}/users/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

### Tests automatisés

#### Backend (Vitest + Supertest)

**Location** : `backend/tests/`

```powershell
cd backend
npm install

# Tous les tests
npm test

# Tests unitaires uniquement
npm run test:unit

# Tests d'intégration uniquement
npm run test:integration

# Tests en mode watch
npm run test:watch
```

**Structure** :
```
tests/
├── unit/          # Tests unitaires des controllers
├── integration/   # Tests d'intégration des routes
└── helpers/       # Utilitaires de test (DB setup)
```

#### Frontend (Angular Testing Library + Jasmine)

**Location** : `frontend/src/tests/`

```powershell
cd frontend
npm install

# Tous les tests
npm test

# Tests en mode watch
npm run test:watch

# Tests avec coverage
npm run test:coverage
```

**Tests couverts** :
- Components (auth, dashboard, navbar, etc.)
- Services (auth, issue, project, task, release)
- Guards (auth, guest, home redirect)
- Interceptors (auth token injection)

---

## 🐛 Dépannage

### 📊 Logs et monitoring

**Docker logs** :
```bash
# Tous les logs
docker-compose -f docker-compose.dev.yml logs -f

# Service spécifique
docker-compose -f docker-compose.dev.yml logs -f backend
docker-compose -f docker-compose.dev.yml logs -f frontend

# Status des conteneurs
docker-compose -f docker-compose.dev.yml ps

# Ressources utilisées
docker stats
```

**Backend logs (Winston)** :
- `backend/logs/error.log` - Erreurs uniquement
- `backend/logs/combined.log` - Tous les logs

### ⚠️ Problèmes courants

| Problème | Solution |
|----------|----------|
| **Port déjà utilisé** | Changer le port dans `docker-compose.dev.yml` ou tuer le processus : `npx kill-port 5000` |
| **MongoDB connection failed** | Vérifier que MongoDB tourne : `docker-compose ps` |
| **CORS errors** | Vérifier que le proxy Angular pointe sur `http://localhost:5000` |
| **JWT token expired** | Se reconnecter pour obtenir un nouveau token (validité : 1h) |
| **Module not found** | Supprimer `node_modules/` et réinstaller : `npm ci` |
| **Docker build failed** | Nettoyer : `docker system prune -a` puis rebuild |

**Réinitialisation complète** :
```bash
# Arrêter et supprimer tous les conteneurs/volumes
make clean
# OU
docker-compose -f docker-compose.dev.yml down -v

# Rebuild from scratch
make dev-up
```

Plus de solutions dans [DOCKER.md](./DOCKER.md) et [backend/README.md](./backend/README.md)

---

## 🔧 Configuration

### Variables d'environnement

**Backend** (`.env` à la racine) :
```env
# Server
HOST=localhost
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017
DB_NAME=M2CDP

# Authentication
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters
JWT_EXPIRES_IN=1h

# Logging
LOG_LEVEL=info
```

⚠️ **IMPORTANT** : Changez `JWT_SECRET` en production !

### Docker Compose Services

| Service | Port | Description |
|---------|------|-------------|
| **mongodb** | 27017 | Base de données MongoDB 6 |
| **backend** | 5000 | API REST Express |
| **frontend** | 4200 (dev) / 80 (prod) | Application Angular |

## 🚀 Déploiement en production

### Prérequis production

1. ✅ Changer `JWT_SECRET` dans `.env` (32+ caractères aléatoires)
2. ✅ Configurer un reverse proxy HTTPS (Nginx, Traefik)
3. ✅ Mettre en place des backups MongoDB automatiques
4. ✅ Configurer le monitoring (logs, métriques)
5. ✅ Utiliser des secrets Docker/Kubernetes (pas de `.env` en clair)

### Lancer en production

```bash
# Build et démarrage
docker-compose up -d --build

# Vérifier les services
docker-compose ps

# Voir les logs
docker-compose logs -f
```

**Recommandations** :
- Utiliser un orchestrateur (Kubernetes, Docker Swarm)
- Mettre en place des health checks
- Configurer des limites de ressources (CPU, RAM)
- Activer HTTPS avec Let's Encrypt

## 📚 Documentation

### Documentation technique

| Document | Description |
|----------|-------------|
| [backend/README.md](./backend/README.md) | **Documentation complète du backend** (507 lignes) - Architecture, API endpoints, code organization, testing, debugging |
| [frontend/README.md](./frontend/README.md) | Documentation du frontend Angular |
| [DOCKER.md](./DOCKER.md) | Guide complet Docker (installation, commandes, troubleshooting) |
| [backend/TEST.md](./backend/TEST.md) | Stratégie de tests backend |
| [backend/TRANSLATION_SUMMARY.md](./backend/TRANSLATION_SUMMARY.md) | Vue d'ensemble de la codebase backend |

### Documentation API

- **Swagger UI** : http://localhost:5000/docs (documentation interactive)
- **Fichiers .http** : `backend/client/*.http` (exemples de requêtes)

## 📞 Support

Pour toute question ou problème :

1. 📖 Consulter la documentation appropriée (voir ci-dessus)
2. 🐛 Vérifier les logs : `docker-compose logs` ou `backend/logs/error.log`
3. 🔍 Chercher dans les [issues existantes](https://gitlab.emi.u-bordeaux.fr/baprevot/conduite-de-projet-developpement/-/issues)
4. ➕ Ouvrir une nouvelle issue sur GitLab
5. 📧 Contacter les auteurs (voir ci-dessous)

## ✨ Auteurs

Projet Master 2 CDP - Université de Bordeaux
Groupe 2 mercredi :

- Bastien PREVOT
- Guilhem BONNEFOUS
- Mohamed Adam BADAOUI
