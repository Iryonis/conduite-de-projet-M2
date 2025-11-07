# Backend Dockerfile
FROM node:20-alpine

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers package.json et package-lock.json
COPY package*.json ./

# Installer les dépendances
RUN npm ci --only=production

# Copier le reste du code source
COPY . .

# Exposer le port
EXPOSE 5000

# Variables d'environnement par défaut (peuvent être écrasées par docker-compose)
ENV NODE_ENV=production

# Démarrer l'application
CMD ["node", "server.js"]
