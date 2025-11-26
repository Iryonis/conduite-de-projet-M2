# Utilisation: make <command>

.PHONY: help dev-up dev-down dev-logs dev-restart prod-up prod-down prod-logs prod-restart logs ps clean test

# Par défaut, afficher l'aide
.DEFAULT_GOAL := help

help:
	@echo "======================================"
	@echo "  M2CDP - Commandes Docker"
	@echo "======================================"
	@echo ""
	@echo "DEVELOPPEMENT"
	@echo "  make dev-up          Demarrer en mode dev"
	@echo "  make dev-down        Arreter le mode dev"
	@echo "  make dev-logs        Voir les logs dev"
	@echo "  make dev-restart     Redemarrer en mode dev"
	@echo "  make dev-build       Rebuild en mode dev"
	@echo ""
	@echo "PRODUCTION"
	@echo "  make prod-up         Demarrer en mode prod"
	@echo "  make prod-down       Arreter le mode prod"
	@echo "  make prod-logs       Voir les logs prod"
	@echo "  make prod-restart    Redemarrer en mode prod"
	@echo "  make prod-build      Rebuild en mode prod"
	@echo ""
	@echo "TESTS"
	@echo "  make test            Lancer les tests backend et frontend"
	@echo ""
	@echo "MONITORING"
	@echo "  make logs            Logs en temps reel"
	@echo "  make ps              Statut des conteneurs"
	@echo "  make stats           Stats CPU/RAM"
	@echo ""
	@echo "UTILITAIRES"
	@echo "  make clean           Tout arreter et nettoyer"
	@echo "  make db-reset        Vider la base de donnees"
	@echo "  make shell-backend   Shell du backend"
	@echo "  make shell-frontend  Shell du frontend"
	@echo "  make shell-mongo     Shell MongoDB"
	@echo "  make shell-redis     Shell Redis"
	@echo ""
	@echo "======================================"

# ==========================================
# DEVELOPPEMENT
# ==========================================

dev-up:
	docker compose -f docker-compose.dev.yml up -d
	@echo "-> Dev demarre sur http://localhost"

dev-down:
	docker compose -f docker-compose.dev.yml down

dev-logs:
	docker compose -f docker-compose.dev.yml logs -f

dev-restart:
	docker compose -f docker-compose.dev.yml restart

dev-build:
	docker compose -f docker-compose.dev.yml up -d --build

# ==========================================
# TESTS
# ==========================================

test:
	@echo "======================================"
	@echo "  Lancement des tests"
	@echo "======================================"
	@echo ""
	@echo "-> Tests backend..."
	@cd backend && npm test && cd ..
	@echo ""
	@echo "-> Tests frontend..."
	@cd frontend && npm test -y && cd ..
	@echo ""
	@echo "======================================"
	@echo "  Tests termines!"
	@echo "======================================"

# ==========================================
# PRODUCTION
# ==========================================

prod-up:
	docker compose up -d
	@echo "-> Prod demarre sur http://localhost"

prod-down:
	docker compose down

prod-logs:
	docker compose logs -f

prod-restart:
	docker compose restart

prod-build:
	docker compose up -d --build

# ==========================================
# MONITORING
# ==========================================

logs:
	docker compose logs -f

ps:
	docker ps

stats:
	docker stats

# ==========================================
# UTILITAIRES
# ==========================================

shell-backend:
	docker exec -it m2cdp-backend sh

shell-frontend:
	docker exec -it m2cdp-frontend sh

shell-mongo:
	docker exec -it m2cdp-mongodb mongosh

shell-redis:
	docker exec -it m2cdp-redis redis-cli

# ==========================================
# NETTOYAGE
# ==========================================

clean:
	docker compose down -v
	docker compose -f docker-compose.dev.yml down -v

db-reset:
	docker exec m2cdp-mongodb-dev mongosh --eval "db.getSiblingDB('mongodb').dropDatabase()"
	docker exec m2cdp-mongodb-dev mongosh --eval "db.getSiblingDB('M2CDP').dropDatabase()"
