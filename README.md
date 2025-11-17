# 🚀 M2CDP - Conduite de Projet Développement

Application full-stack moderne pour la gestion de projets avec authentification JWT, développée avec Node.js, Angular et MongoDB.

## 📋 Description

Ce projet est une application complète de gestion de projets comprenant :

- **Backend REST API** - API Node.js/Express avec authentification JWT
- **Frontend** - Application Angular avec AnalogJS
- **Base de données** - MongoDB pour le stockage persistant
- **Cache** - Redis pour l'optimisation des performances
- **Documentation** - Swagger UI pour l'API

## 🏗️ Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Frontend  │─────▶│   Backend   │─────▶│   MongoDB   │
│  (Angular)  │      │  (Node.js)  │      │             │
└─────────────┘      └─────────────┘      └─────────────┘
                            │
                            ▼
                     ┌─────────────┐
                     │    Redis    │
                     │   (Cache)   │
                     └─────────────┘
```

## 🚀 Démarrage rapide avec Docker (Recommandé)

### Prérequis

- [Docker](https://www.docker.com/get-started)
- [Docker Compose](https://docs.docker.com/compose/install/)

### Installation et lancement

```powershell
# 1. Cloner le projet
git clone https://gitlab.emi.u-bordeaux.fr/baprevot/conduite-de-projet-developpement.git
cd conduite-de-projet-developpement

# 2. Configurer les variables d'environnement
Copy-Item .env.example .env
# Éditer .env et changer JWT_SECRET

# 3. Lancer tous les services
docker-compose up -d
# ou
make up

# 4. Voir les logs
docker-compose logs -f
# ou
make logs
```

C'est tout ! 🎉 L'application est maintenant accessible :

- **Frontend**: http://localhost
- **Backend API**: http://localhost:5000
- **Documentation API**: http://localhost:5000/docs

Pour plus de détails sur Docker, consultez [DOCKER.md](./DOCKER.md)

## 💻 Installation manuelle (Sans Docker)

### Prérequis

- Node.js 20+
- MongoDB 7+
- Redis 7+
- npm ou yarn

### Backend

```powershell
cd backend
npm install

# Configurer .env (voir backend/README.md)
# Démarrer MongoDB et Redis

npm run dev  # Mode développement
# ou
npm start    # Mode production
```

Voir [backend/README.md](./backend/README.md) pour plus de détails.

### Frontend

```powershell
cd frontend
npm install
npm run dev  # Mode développement
```

Voir [frontend/README.md](./frontend/README.md) pour plus de détails.

## 📁 Structure du projet

```
.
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
│   │   └── app/        # Composants et pages
│   ├── Dockerfile      # Image Docker frontend
│   ├── nginx.conf      # Configuration Nginx
│   └── package.json
│
├── docker-compose.yml       # Orchestration production
├── docker-compose.dev.yml   # Orchestration développement
├── DOCKER.md               # Documentation Docker complète
└── README.md              # Ce fichier
```

## 🔐 Fonctionnalités

### Backend API

- ✅ Authentification JWT
- ✅ CRUD complet pour les projets
- ✅ Gestion des utilisateurs (inscription/connexion)
- ✅ Middleware d'authentification
- ✅ Documentation Swagger interactive
- ✅ Hash sécurisé des mots de passe (bcrypt)
- ✅ Support Redis pour le cache

### Frontend

- ✅ Interface utilisateur Angular moderne
- ✅ AnalogJS pour SSR et routing
- ✅ TailwindCSS pour le styling
- ✅ Communication avec l'API REST

## 🛣️ Routes API principales

| Méthode | Route                 | Description         | Auth |
| ------- | --------------------- | ------------------- | ---- |
| POST    | `/api/users/register` | Inscription         | ❌   |
| POST    | `/api/users/login`    | Connexion           | ❌   |
| GET     | `/api/projects`       | Liste des projets   | ✅   |
| GET     | `/api/projects/:id`   | Détails d'un projet | ✅   |
| POST    | `/api/projects`       | Créer un projet     | ✅   |
| PUT     | `/api/projects/:id`   | Modifier un projet  | ✅   |
| DELETE  | `/api/projects/:id`   | Supprimer un projet | ✅   |

## 🧪 Tests

Des exemples de requêtes HTTP sont disponibles dans `backend/client/`:

- `rest.http` - Requêtes pour les projets
- `user.http` - Requêtes pour l'authentification

Utilisez l'extension **REST Client** de VS Code pour les exécuter.

## 🔧 Configuration

### Variables d'environnement Backend

```env
HOST=localhost
PORT=5000
DB_NAME=M2CDP
COLLECTION=projects
MONGO_URI=mongodb://localhost:27017
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your_secure_secret
```

### Docker Compose Services

- **mongodb** - Base de données (port 27017)
- **redis** - Cache (port 6379)
- **backend** - API REST (port 5000)
- **frontend** - Interface web (port 4200)

## 📊 Monitoring et Logs

```powershell
# Voir tous les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f backend

# Status des services
docker-compose ps

# Statistiques de ressources
docker stats
```

## 🐛 Dépannage

### Problèmes courants

**Port déjà utilisé :**

```powershell
# Modifier les ports dans docker-compose.yml
```

**Connexion MongoDB échouée :**

```powershell
docker-compose logs mongodb
docker exec -it m2cdp-mongodb mongosh --eval "db.adminCommand('ping')"
```

**Cache Redis ne fonctionne pas :**

```powershell
docker exec -it m2cdp-redis redis-cli ping
```

Plus de solutions dans [DOCKER.md](./DOCKER.md)

## 🚀 Déploiement

### Production

1. Changer `JWT_SECRET` dans `.env`
2. Configurer un reverse proxy (Traefik, Nginx) pour HTTPS
3. Mettre en place des backups automatiques
4. Configurer le monitoring

```powershell
docker-compose up -d --build
```

### Développement (avec hot reload)

```powershell
docker-compose -f docker-compose.dev.yml up -d
```

## 📚 Documentation

- [Backend README](./backend/README.md) - Documentation détaillée de l'API
- [Frontend README](./frontend/README.md) - Documentation du frontend
- [DOCKER.md](./DOCKER.md) - Guide Docker complet

## 🛠️ Technologies utilisées

### Backend

- Node.js 20
- Express 5
- MongoDB 7 (Mongoose)
- Redis 7
- JWT (jsonwebtoken)
- bcrypt
- Swagger UI

### Frontend

- Angular 20
- AnalogJS
- TailwindCSS 4
- Vite 7

### DevOps

- Docker & Docker Compose
- Nginx
- MongoDB
- Redis

## 👥 Contribution

1. Fork le projet
2. Créer une branche : `git checkout -b feature/ma-feature`
3. Commit : `git commit -m 'Ajout de ma feature'`
4. Push : `git push origin feature/ma-feature`
5. Ouvrir une Pull Request

## 📞 Support

Pour toute question ou problème :

- Consulter la documentation dans `/docs`
- Vérifier les logs : `docker-compose logs`

## ✨ Auteurs

Projet Master 2 CDP - Université de Bordeaux
Groupe mercredi 2 :

- Bastien PREVOT
- Guilhem BONNEFOUS
- Mohamed Adam BADAOUI
