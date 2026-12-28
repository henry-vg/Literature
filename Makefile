.PHONY: help install dev dev-fixtures format format-check typecheck lint
.PHONY: test test-e2e install-browser check build preview

help:
	@printf '%s\n' \
		'make install          Install dependencies from the lockfile' \
		'make dev              Start the development server' \
		'make dev-fixtures     Start the development server with test texts' \
		'make format           Format files with Prettier' \
		'make format-check     Check formatting' \
		'make typecheck        Check TypeScript types' \
		'make lint             Run ESLint' \
		'make test             Run the Vitest suite' \
		'make install-browser  Install headless Chromium for Playwright' \
		'make test-e2e         Run the Playwright suite' \
		'make check            Check types, lint, formatting, and run Vitest' \
		'make build            Build the static site' \
		'make preview          Serve the latest static build'

install:
	npm ci

dev:
	npm run dev

dev-fixtures:
	CONTENT_DIR=tests/fixtures/texts npm run dev

format:
	npm run format

format-check:
	npm run format:check

typecheck:
	npm run typecheck

lint:
	npm run lint

test:
	npm test

install-browser:
	npx playwright install chromium --only-shell

test-e2e:
	npm run test:e2e

check: typecheck lint format-check test

build:
	npm run build

preview:
	npm run preview
