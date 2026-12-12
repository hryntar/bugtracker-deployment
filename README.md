# BugTracker IS — розгортання з Docker

Курсова робота з дисципліни «Розгортання інформаційних систем».
Тема: «Розгортання інформаційної системи, створеної засобами React JS, з використанням інструменту Docker».
Виконав: Гринчук Тарас, група РІ-41.

Інформаційна система — трекер помилок (баг-трекер): клієнт на React, REST API на Express та база даних PostgreSQL.

## Архітектура

```
Браузер ──► NGINX (контейнер client: React SPA + reverse proxy /api)
                 │
                 ▼
            Express API (контейнер server, Prisma ORM)
                 │
                 ▼
            PostgreSQL (контейнер db, том db-data)
```

| Каталог / файл | Призначення |
|---|---|
| `client/` | React 19 + Vite + TanStack Router/Query + Tailwind; `Dockerfile` (multi-stage: Node → NGINX), `nginx.conf` |
| `server/` | Express 5 + Prisma 7 + PostgreSQL; `Dockerfile` (multi-stage), міграції в `prisma/migrations` |
| `compose.yaml` | Опис усього стеку для Docker Compose |
| `.github/workflows/ci-cd.yml` | Конвеєр CI/CD у GitHub Actions |

## Інструменти

1. **Docker, Docker Compose** — контейнеризація та опис стеку.
2. **GitHub Actions** — CI/CD-конвеєр.
3. **Docker Hub** — реєстр образів.
4. **NGINX** — вебсервер для статичних файлів React та reverse proxy для API.
5. **Terraform** — створення сервера в AWS (етап 2).
6. **Prometheus + Grafana** — моніторинг (етап 3).

## Конвеєр CI/CD

На кожен push і pull request у `main`:

1. **Client** — `npm ci`, ESLint, тести Vitest, збірка Vite.
2. **Server** — `npm ci`, генерація Prisma Client, компіляція TypeScript, тести Vitest + Supertest.
3. **Smoke test** — збірка обох образів, запуск усього стеку через `docker compose up --wait`, перевірка фронтенду, API через NGINX і захисту маршрутів.
4. **Publish** (тільки `main`) — публікація образів у Docker Hub з тегами `latest` і SHA коміту.

## Запуск локально

Потрібен Docker з Compose v2.

```bash
cp .env.example .env      # задайте POSTGRES_PASSWORD і JWT_SECRET
docker compose up -d --build
```

Застосунок буде доступний на http://localhost. Міграції бази даних застосовуються автоматично під час старту контейнера `server`.

Корисні команди:

```bash
docker compose ps                 # стан сервісів і healthcheck-ів
docker compose logs -f server     # логи API
docker compose down               # зупинити (дані в томі db-data зберігаються)
docker compose down -v            # зупинити і видалити дані
```

## Налаштування репозиторію GitHub

Для публікації образів у Settings → Secrets and variables → Actions потрібно додати:

| Тип | Назва | Значення |
|---|---|---|
| Variable | `DOCKERHUB_USERNAME` | ім'я користувача Docker Hub |
| Secret | `DOCKERHUB_TOKEN` | Access Token з Docker Hub (Account settings → Personal access tokens, права Read & Write) |

## Розробка без Docker

```bash
# API
cd server && npm ci && cp .env.example .env
npx prisma generate && npx prisma migrate dev && npm run dev

# Клієнт (в іншому терміналі)
cd client && npm ci && npm run dev
```
