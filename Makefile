.PHONY: clean backend frontend dev build start e2e

# Останавливаем процессы на портах 5001 и 5002
clean:
	@echo "Stopping processes on ports 5001 and 5002..."
	-@lsof -i :5001 -t | xargs kill -9 || true
	-@lsof -i :5002 -t | xargs kill -9 || true

# Запуск backend
backend:
	@echo "Starting backend (chat-server) on port 5001..."
	@npx start-server -s ./frontend-ts/dist &

# Запуск frontend-ts (Vite)
frontend:
	@echo "Starting frontend (Vite) on port 5002..."
	@cd frontend-ts && npm run dev &

# Полный dev-сервер
dev: clean backend frontend
	@echo "Dev environment started."

# Production-сборка фронтенда
build:
	@echo "Building frontend (frontend-ts)..."
	@rm -rf frontend-ts/dist
	@cd frontend-ts && npm run build

# Production-сервер: API и собранная статика на одном порту
start:
	@echo "Starting production server on port 5001..."
	@npx start-server -s ./frontend-ts/dist

# E2E-тесты Playwright
e2e:
	@echo "Running Playwright E2E..."
	@npm run test:e2e



