# BugTracker IS — розгортання з Docker

Курсова робота з дисципліни «Розгортання інформаційних систем».
Тема: «Розгортання інформаційної системи, створеної засобами React JS, з використанням інструменту Docker».
Виконав: Гринчук Тарас, група РІ-41.
Робоча версія: http://3.73.10.187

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
5. **Terraform** — створення сервера в AWS (інфраструктура як код).
6. **Prometheus + Grafana** — моніторинг: метрики API (prom-client), NGINX, контейнерів (cAdvisor) і сервера (node-exporter), правила алертів, дашборд.

## Конвеєр CI/CD

На кожен push і pull request у `main`:

1. **Client** — `npm ci`, ESLint, перевірка типів TypeScript, тести Vitest.
2. **Server** — `npm ci`, генерація Prisma Client, перевірка типів, тести Vitest + Supertest.
3. **Build** — кожен Docker-образ збирається **один раз** (з кешем шарів GitHub Actions) і зберігається як артефакт запуску.
4. **Smoke test** — ті самі образи завантажуються з артефакту, стек запускається через `docker compose up --no-build --wait`, перевіряються фронтенд, API через NGINX і захист маршрутів.
5. **Publish** (тільки `main`) — ті самі перевірені образи, без повторного збирання, публікуються в Docker Hub з тегами SHA коміту і `latest`.
6. **Deploy** (тільки `main`) — розгортання на сервер AWS EC2 з автоматичним відкатом і перевіркою публічної адреси.

Принцип «build once, deploy many»: у продакшн потрапляє побітово той самий образ, який пройшов smoke-тест.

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

## Сервер в AWS (Terraform)

Інфраструктура описана в `infra/terraform`: EC2 `t3.small` з Ubuntu 24.04 у регіоні `eu-central-1`, security group (80, 443, 22), статична Elastic IP. Docker і Compose встановлюються автоматично при першому старті (`cloud-init.yaml`).

```bash
ssh-keygen -t ed25519 -f ~/.ssh/bugtracker_deploy -C bugtracker-deploy -N ""
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # вставте вміст ~/.ssh/bugtracker_deploy.pub
terraform init
terraform apply                                # виведе public_ip і команду для SSH
```

Видалити всю інфраструктуру (щоб зупинити оплату): `terraform destroy`.

## Автоматичне розгортання

Job `deploy` запускається після публікації образів і лише тоді, коли задано змінну `SERVER_HOST`. Він копіює на сервер `compose.yaml` і `infra/deploy/deploy.sh`, формує `.env` із секретів GitHub і запускає скрипт. Скрипт завантажує образи з тегом SHA коміту, перезапускає стек, чекає healthcheck-ів і **автоматично відкочується** на попередню версію, якщо нова не стартувала. Після цього runner перевіряє публічну адресу.

Додаткові налаштування GitHub (Settings → Secrets and variables → Actions):

| Тип | Назва | Значення |
|---|---|---|
| Variable | `SERVER_HOST` | `public_ip` з виводу Terraform |
| Secret | `SSH_PRIVATE_KEY` | вміст `~/.ssh/bugtracker_deploy` (приватний ключ) |
| Secret | `POSTGRES_PASSWORD` | пароль бази даних (задається один раз: PostgreSQL застосовує його лише при першій ініціалізації тому) |
| Secret | `JWT_SECRET` | довгий випадковий рядок, напр. `openssl rand -hex 32` |
| Secret | `GRAFANA_ADMIN_PASSWORD` | пароль адміністратора Grafana |

## Моніторинг

На сервері разом із застосунком працює профіль Compose `monitoring` (`COMPOSE_PROFILES=monitoring` у `.env`):

| Сервіс | Що збирає |
|---|---|
| Prometheus | збирає метрики кожні 15 с, зберігає 15 днів, правила алертів у `monitoring/prometheus/alerts.yml` |
| API `/metrics` | кількість і тривалість запитів за маршрутами та статус-кодами, пам'ять і event loop Node.js |
| nginx-prometheus-exporter | запити та з'єднання NGINX |
| cAdvisor | CPU і пам'ять кожного контейнера |
| node-exporter | CPU, пам'ять, диск і мережа сервера EC2 |
| Grafana | дашборд «BugTracker — огляд системи» (створюється автоматично з `monitoring/grafana`) |

- Grafana: `http://<SERVER_HOST>/grafana/`, користувач `admin`, пароль — секрет `GRAFANA_ADMIN_PASSWORD`.
- Prometheus (цілі, алерти) доступний лише через SSH-тунель:
  `ssh -i ~/.ssh/bugtracker_deploy -L 9090:localhost:9090 ubuntu@<SERVER_HOST>` → http://localhost:9090/targets

Локально моніторинг вмикається так: `COMPOSE_PROFILES=monitoring docker compose up -d --build`.

## Розробка без Docker

```bash
# API
cd server && npm ci && cp .env.example .env
npx prisma generate && npx prisma migrate dev && npm run dev

# Клієнт (в іншому терміналі)
cd client && npm ci && npm run dev
```
