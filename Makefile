# 🐳 Docker Commands Helper
# Utilisation: make <command>
# Example: make up, make down, make logs, etc.

.PHONY: help up down restart logs build clean dev dev-down status shell-backend shell-frontend shell-mongo shell-redis test

# Afficher l'aide
help:
	@echo "==================================="
	@echo "  M2CDP Docker Commands"
	@echo "==================================="
	@echo ""
	@echo "Production:"
	@echo "  make up          - Démarrer tous les services"
	@echo "  make down        - Arrêter tous les services"
	@echo "  make restart     - Redémarrer tous les services"
	@echo "  make build       - Rebuild les images"
	@echo "  make logs        - Voir les logs de tous les services"
	@echo ""
	@echo "Développement:"
	@echo "  make dev         - Démarrer en mode développement"
	@echo "  make dev-down    - Arrêter le mode développement"
	@echo ""
	@echo "Monitoring:"
	@echo "  make status      - Status des services"
	@echo "  make stats       - Stats CPU/RAM"
	@echo ""
	@echo "Shell Access:"
	@echo "  make shell-backend   - Accéder au backend"
	@echo "  make shell-mongo     - Accéder à MongoDB"
	@echo "  make shell-redis     - Accéder à Redis"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean       - Nettoyer (supprimer volumes)"
	@echo "  make prune       - Nettoyer tout Docker"
	@echo ""

# Production
up:
	docker compose up -d

down:
	docker compose down

restart:
	docker compose restart

build:
	docker compose build

rebuild:
	docker compose up -d --build

logs:
	docker compose logs -f

logs-backend:
	docker compose logs -f backend

logs-frontend:
	docker compose logs -f frontend

# Développement
dev:
	docker compose -f docker-compose.dev.yml up -d

dev-down:
	docker compose -f docker-compose.dev.yml down

dev-logs:
	docker compose -f docker-compose.dev.yml logs -f

# Monitoring
status:
	docker compose ps

stats:
	docker stats

# Shell access
shell-backend:
	docker exec -it m2cdp-backend sh

shell-frontend:
	docker exec -it m2cdp-frontend sh

shell-mongo:
	docker exec -it m2cdp-mongodb mongosh

shell-redis:
	docker exec -it m2cdp-redis redis-cli

# Maintenance
clean:
	docker compose down -v

clean-all:
	docker compose down -v --rmi all

prune:
	docker system prune -af --volumes

# Backup
backup-mongo:
	docker exec m2cdp-mongodb mongodump --out=/data/backup

backup-redis:
	docker exec m2cdp-redis redis-cli SAVE
