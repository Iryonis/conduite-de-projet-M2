# 🐳 Guide Docker - M2CDP Application

Ce guide explique comment utiliser Docker pour déployer l'application complète avec tous ses services.

## 📋 Architecture

L'application est composée de 4 services Docker :

1. **MongoDB** - Base de données NoSQL (port 27017)
2. **Redis** - Cache en mémoire (port 6379)
3. **Backend** - API REST Node.js/Express (port 5000)
4. **Frontend** - Application Angular/AnalogJS (port 4200)

## 🚀 Prérequis

- [Docker](https://www.docker.com/get-started) (version 20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 2.0+)

Vérifiez votre installation :

```powershell
docker --version
docker compose --version
```

## ⚙️ Configuration

### Variables d'environnement

1. Copiez le fichier d'exemple :

```powershell
Copy-Item .env.example .env
```

2. Éditez `.env` et changez les valeurs :

```env
JWT_SECRET=votre_secret_jwt_tres_securise_minimum_32_caracteres
```

⚠️ **Important** : En production, utilisez un secret JWT fort et unique !

## 🛠️ Utilisation du Makefile (Recommandé)

Pour simplifier l'utilisation de Docker, un **Makefile** est disponible avec des commandes courtes et faciles à retenir.

### Commandes principales

```bash
# Afficher toutes les commandes disponibles
make help

# Production
make up          # Démarrer tous les services
make down        # Arrêter tous les services
make restart     # Redémarrer les services
make build       # Reconstruire les images
make rebuild     # Reconstruire et redémarrer

# Développement
make dev         # Démarrer en mode développement avec hot reload
make dev-down    # Arrêter le mode développement
make dev-logs    # Voir les logs en mode dev

# Monitoring
make logs        # Voir les logs de tous les services
make logs-backend    # Logs du backend uniquement
make logs-frontend   # Logs du frontend uniquement
make status      # Status de tous les services
make stats       # Statistiques CPU/RAM en temps réel

# Accès aux shells
make shell-backend   # Ouvrir un shell dans le conteneur backend
make shell-frontend  # Ouvrir un shell dans le conteneur frontend
make shell-mongo     # Ouvrir MongoDB shell
make shell-redis     # Ouvrir Redis CLI

# Maintenance
make clean       # Arrêter et supprimer les volumes
make clean-all   # Supprimer conteneurs, volumes et images
make prune       # Nettoyer tout Docker

# Backup
make backup-mongo    # Sauvegarder MongoDB
make backup-redis    # Sauvegarder Redis
```

### Exemples d'utilisation

```bash
# Démarrer en mode développement
make dev

# Voir les logs en temps réel
make logs

# Redémarrer le backend après modifications
make restart

# Accéder à MongoDB
make shell-mongo

# Arrêter tout proprement
make dev-down
```

### Pourquoi utiliser le Makefile ?

✅ **Commandes courtes** - `make dev` au lieu de `docker compose -f docker-compose.dev.yml up -d`  
✅ **Facile à retenir** - Noms intuitifs et consistants  
✅ **Gain de temps** - Moins de frappe, plus d'efficacité  
✅ **Documentation intégrée** - `make help` affiche toutes les commandes  
✅ **Compatible** - Fonctionne sur Windows (CMD), Linux et Mac

> **Note** : Si vous préférez les commandes docker compose complètes, elles sont documentées dans les sections suivantes.

## 🏃 Démarrage

### Mode Production

Démarrer tous les services :

```bash
make up
# OU
docker compose up -d
```

Voir les logs :

```bash
make logs
# OU
docker compose logs -f
```

Voir les logs d'un service spécifique :

```bash
make logs-backend
make logs-frontend
# OU
docker compose logs -f backend
docker compose logs -f frontend
```

Arrêter tous les services :

```bash
make down
# OU
docker compose down
```

Arrêter et supprimer les volumes (⚠️ supprime les données) :

```bash
make clean
# OU
docker compose down -v
```

### Mode Développement

Pour le développement avec hot reload :

```bash
make dev
# OU
docker compose -f docker-compose.dev.yml up -d
```

En mode développement :

- Le backend redémarre automatiquement à chaque modification
- Le frontend se recharge automatiquement
- Les sources sont montées en volumes pour le live reload
- MongoDB et Redis utilisent des volumes séparés

Arrêter le mode développement :

```bash
make dev-down
# OU
docker compose -f docker-compose.dev.yml down
```

## 🌐 Accès aux services

Une fois démarrés, les services sont accessibles à :

| Service     | URL                        | Description           |
| ----------- | -------------------------- | --------------------- |
| Frontend    | http://localhost           | Application web       |
| Backend API | http://localhost:5000      | API REST              |
| API Docs    | http://localhost:5000/docs | Documentation Swagger |
| MongoDB     | localhost:27017            | Base de données       |
| Redis       | localhost:6379             | Cache                 |

## 🔍 Commandes utiles

### Gestion des conteneurs

```powershell
# Lister les conteneurs en cours d'exécution
docker compose ps

# Redémarrer un service
docker compose restart backend

# Reconstruire les images
docker compose build

# Reconstruire et redémarrer
docker compose up -d --build

# Voir l'utilisation des ressources
docker stats
```

### Accès aux conteneurs

```powershell
# Se connecter au backend
docker exec -it m2cdp-backend sh

# Se connecter à MongoDB
docker exec -it m2cdp-mongodb mongosh

# Se connecter à Redis
docker exec -it m2cdp-redis redis-cli
```

### Nettoyage

```powershell
# Supprimer les conteneurs arrêtés
docker compose down

# Supprimer les conteneurs, volumes et images
docker compose down -v --rmi all

# Nettoyer tout Docker (attention!)
docker system prune -a --volumes
```

## 📊 Volumes

Les données persistantes sont stockées dans des volumes Docker :

- `mongodb_data` - Données MongoDB
- `mongodb_config` - Configuration MongoDB
- `redis_data` - Données Redis

Pour sauvegarder les volumes :

```powershell
# Sauvegarder MongoDB
docker run --rm -v m2cdp_mongodb_data:/data -v ${PWD}:/backup alpine tar czf /backup/mongodb-backup.tar.gz -C /data .

# Sauvegarder Redis
docker run --rm -v m2cdp_redis_data:/data -v ${PWD}:/backup alpine tar czf /backup/redis-backup.tar.gz -C /data .
```

## 🔧 Configuration Redis dans le Backend

Pour utiliser Redis dans votre backend, ajoutez le client Redis :

```bash
cd backend
npm install redis
```

## 🐛 Dépannage

### Le backend ne se connecte pas à MongoDB

```powershell
# Vérifier les logs MongoDB
docker compose logs mongodb

# Vérifier que MongoDB est prêt
docker exec -it m2cdp-mongodb mongosh --eval "db.adminCommand('ping')"
```

### Redis ne démarre pas

```powershell
# Vérifier les logs Redis
docker compose logs redis

# Tester la connexion Redis
docker exec -it m2cdp-redis redis-cli ping
```

### Le frontend ne charge pas

```powershell
# Reconstruire le frontend
docker compose build frontend
docker compose up -d frontend

# Vérifier les logs Nginx
docker compose logs frontend
```

### Problème de permissions (Linux/Mac)

```bash
sudo chown -R $USER:$USER .
```

### Les modifications ne sont pas prises en compte

```powershell
# Forcer la reconstruction
docker compose down
docker compose build --no-cache
docker compose up -d
```

### Port déjà utilisé

Si un port est déjà utilisé, modifiez le mapping dans `docker-compose.yml` :

```yaml
services:
  backend:
    ports:
      - "5001:5000" # Utiliser le port 5001 au lieu de 5000
```

## 📈 Monitoring

### Vérifier la santé des services

```powershell
# Status de tous les services
docker compose ps

# Health check
docker inspect m2cdp-backend | Select-String -Pattern "Health"
```

### Voir les métriques

```powershell
# Utilisation CPU/RAM
docker stats

# Taille des volumes
docker system df -v
```

## 📝 Notes importantes

1. **Sécurité** : Ne commitez jamais le fichier `.env` dans Git
2. **Performances** : Redis améliore considérablement les performances en cachant les requêtes fréquentes
3. **Développement** : Utilisez `docker-compose.dev.yml` pour le hot reload
4. **Production** : Utilisez un reverse proxy (Traefik, Nginx) pour HTTPS

## 🔗 Ressources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [MongoDB Docker Hub](https://hub.docker.com/_/mongo)
- [Redis Docker Hub](https://hub.docker.com/_/redis)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

## 📞 Support

Pour toute question, consultez les logs avec `docker compose logs`.
