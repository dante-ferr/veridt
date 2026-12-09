.PHONY: help docs-serve test up down logs web-dev dev test-records load-test upgrade-db

help:
	@echo "dev         Desenvolvimento local: stack Docker + Vite"
	@echo "up          Sobe a stack (docker compose up --build)"
	@echo "down        Para a stack (docker compose down)"
	@echo "logs        Acompanha os logs do Compose"
	@echo "web-dev     Vite em http://localhost:5173 (a stack precisa estar no ar)"
	@echo "test        Roda npm test"
	@echo "test-records EMAIL=...  Publica registros de teste para a conta"
	@echo "load-test   Testes de carga com k6 (a stack precisa estar no ar)"
	@echo "upgrade-db  Aplica em um banco já existente os papéis da trilha de auditoria"
	@echo "docs-serve  Livro em http://localhost:3000"

docs-serve:
	@which mdbook > /dev/null || (echo "O mdBook não está instalado. Instale em https://github.com/rust-lang/mdBook/releases ou com cargo install mdbook" && exit 1)
	@echo "Livro em http://localhost:3000"
	mdbook serve docs

test:
	npm test

up:
	docker compose up --build

down:
	docker compose down

logs:
	docker compose logs -f

web-dev:
	npm run dev -w web

dev:
	docker compose up --build -d
	npm run dev -w web

test-records:
	node scripts/publish-test-records.mjs "$(EMAIL)"

load-test:
	node scripts/run-load-test.mjs

upgrade-db:
	docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U veridt -d veridt -v owner_password="$$RECORDS_OWNER_DB_PASSWORD" -f /opt/records-roles.sql'
