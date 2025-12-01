# Backend - API REST Node.js/Express

## 📋 Description

API REST développée avec **Node.js**, **Express** et **MongoDB** pour la gestion de projets avec authentification JWT. Cette application fournit un système complet de gestion des utilisateurs et des projets avec une documentation interactive Swagger.

## 🚀 Technologies utilisées

- **Node.js** - Runtime JavaScript
- **Express 5.x** - Framework web minimaliste
- **MongoDB** - Base de données NoSQL
- **Mongoose** - ODM (Object Data Modeling) pour MongoDB
- **JWT** (jsonwebtoken) - Authentification par tokens
- **bcrypt** - Hashage sécurisé des mots de passe
- **Swagger** - Documentation API interactive
- **Morgan** - Logger HTTP
- **Nodemon** - Rechargement automatique en développement

## 📁 Structure du projet

```
backend/
├── src/
│   ├── config/
│   │   └── db.js              # Configuration de la base de données
│   ├── controllers/
│   │   ├── authController.js   # Contrôleurs d'authentification
│   │   └── projectsController.js # Contrôleurs de gestion des projets
│   ├── middleware/
│   │   └── requireAuth.js      # Middleware d'authentification JWT
│   ├── models/
│   │   ├── userModel.js        # Modèle utilisateur
│   │   └── projectsModel.js    # Modèle projet
│   └── routes/
│       └── index.js            # Définition des routes API
├── client/
│   ├── rest.http              # Exemples de requêtes pour projets
│   └── user.http              # Exemples de requêtes pour utilisateurs
├── server.js                   # Point d'entrée de l'application
├── package.json
└── .env                        # Variables d'environnement
```

## 🔧 Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- [Node.js](https://nodejs.org/) (version 22 ou supérieure)
- [MongoDB](https://www.mongodb.com/try/download/community) (version 6 ou supérieure)
- npm ou yarn (gestionnaire de paquets)

## ⚙️ Installation

### 1. Cloner le repository

```bash
git clone <votre-repo>
cd backend
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration de l'environnement

Créez un fichier `.env` à la racine du dossier `backend` avec les variables suivantes :

```env
HOST=localhost
PORT=5000

DB_NAME=M2CDP
COLLECTION=projects
MONGO_URI=mongodb://localhost:27017
```

**Variables d'environnement :**

- `HOST` : Hôte du serveur (par défaut : localhost)
- `PORT` : Port d'écoute du serveur (par défaut : 5000)
- `DB_NAME` : Nom de la base de données MongoDB
- `MONGO_URI` : URI de connexion à MongoDB
- `COLLECTION` : Nom de la collection principale

### 4. Démarrer MongoDB

Assurez-vous que MongoDB est en cours d'exécution :

**Windows (PowerShell) :**

```powershell
mongod
```

**Linux/Mac :**

```bash
sudo systemctl start mongod
# ou
brew services start mongodb-community
```

### 5. Lancer l'application

**Mode développement** (avec rechargement automatique) :

```bash
npm run dev
```

**Mode production** :

```bash
npm start
```

L'application sera accessible à l'adresse : **http://localhost:5000**

## 📚 Documentation API

La documentation interactive Swagger est disponible à l'adresse : **http://localhost:5000/docs**

Elle permet de :

- Visualiser toutes les routes disponibles
- Tester les endpoints directement depuis le navigateur
- Voir les schémas de données requis

## 🔐 Authentification

L'API utilise **JWT (JSON Web Tokens)** pour l'authentification.

### Workflow d'authentification :

1. **Inscription** : `POST /api/users/register`
2. **Connexion** : `POST /api/users/login` → Retourne un token JWT
3. **Utilisation** : Ajouter le token dans le header `Authorization` pour les requêtes protégées

**Exemple de header :**

```
Authorization: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 🛣️ Routes disponibles

### Utilisateurs

| Méthode | Route                 | Description                     | Authentification |
| ------- | --------------------- | ------------------------------- | ---------------- |
| GET     | `/api/users`          | Récupérer tous les utilisateurs | ❌               |
| POST    | `/api/users/register` | Créer un nouvel utilisateur     | ❌               |
| POST    | `/api/users/login`    | Connexion utilisateur           | ❌               |

### Projets

| Méthode | Route               | Description                | Authentification |
| ------- | ------------------- | -------------------------- | ---------------- |
| GET     | `/api/projects`     | Récupérer tous les projets | ✅               |
| GET     | `/api/projects/:id` | Récupérer un projet par ID | ✅               |
| POST    | `/api/projects`     | Créer un nouveau projet    | ✅               |
| PUT     | `/api/projects/:id` | Mettre à jour un projet    | ✅               |
| DELETE  | `/api/projects/:id` | Supprimer un projet        | ✅               |

## 📝 Exemples d'utilisation

### Inscription d'un utilisateur

```http
POST http://localhost:5000/api/users/register
Content-Type: application/json

{
    "name": "John Doe",
    "email": "user@example.com",
    "password": "password123"
}
```

### Connexion

```http
POST http://localhost:5000/api/users/login
Content-Type: application/json

{
    "email": "user@example.com",
    "password": "password123"
}
```

**Réponse :**

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "...",
      "name": "John Doe",
      "email": "user@example.com"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Créer un projet (avec authentification)

```http
POST http://localhost:5000/api/projects
Authorization: <votre_token_jwt>
Content-Type: application/json

{
    "name": "Projet Test",
    "describe": "Description du projet"
}
```

## 🧪 Tests

Les fichiers `.http` dans le dossier `client/` contiennent des exemples de requêtes prêtes à l'emploi. Vous pouvez les utiliser avec l'extension **REST Client** de VS Code.

## 🔍 Logs

L'application utilise **Morgan** pour logger toutes les requêtes HTTP en mode `combined`.

Les logs incluent :

- Adresse IP du client
- Méthode HTTP
- URL de la requête
- Code de statut
- Temps de réponse

## ⚠️ Sécurité

- Les mots de passe sont hashés avec **bcrypt** (10 rounds de salage)
- Les tokens JWT ont une durée de validité de **1 heure**
- Tous les endpoints de projets nécessitent une authentification

## 🐛 Dépannage

### MongoDB ne se connecte pas

- Vérifiez que MongoDB est démarré : `mongod`
- Vérifiez l'URI dans le fichier `.env`
- Vérifiez les logs de connexion dans la console

### Erreur "No token provided"

- Assurez-vous d'inclure le header `Authorization` avec un token valide
- Vérifiez que le token n'a pas expiré (durée : 1h)

### Port déjà utilisé

- Changez la valeur de `PORT` dans le fichier `.env`
- Ou arrêtez le processus utilisant le port 5000

## 📦 Scripts disponibles

```bash
npm start      # Démarrer le serveur en mode production
npm run dev    # Démarrer le serveur en mode développement (nodemon)
```
