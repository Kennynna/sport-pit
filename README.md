# groz-pit

Магазин спортивного питания: витрина на Next.js, API и админка каталога на NestJS, база PostgreSQL.

| Папка или файл | Что внутри |
| --- | --- |
| `frontend/` | Витрина и редактор каталога `/admin`. Подробности в [frontend/README.md](frontend/README.md) |
| `backend/` | API товаров, категорий и фото, SQL-миграции, тесты на отдельной базе |
| `compose.yaml`, `Dockerfile` | Запуск базы, API и витрины в Docker |
| [DEPLOY.md](DEPLOY.md) | Деплой на сервер, бэкап, обновление |
| `PRODUCT-PLAN.md` | План перехода на единую модель товара |
| `frontend/PROJECT_STATUS.md` | Журнал: что сделано и с чего продолжить |
| `.interface-design/system.md` | Правила оформления админки |

## Запуск

Нужен файл `.env` в корне с переменными `ADMIN_LOGIN`, `ADMIN_HASH` (bcrypt-хеш пароля) и `JWT_SECRET`. В git он не попадает.

```bash
docker compose up --build
```

- Витрина: http://localhost:13000
- Админка: http://localhost:13000/admin
- API: http://localhost:14070/api/products

Для работы над витриной с мгновенным обновлением достаточно базы и API в Docker:

```bash
docker compose up --build -d db backend
cd frontend
npm ci
npm run dev
```

Витрина и админка читают одну базу, поэтому правки видны на сайте сразу. Удаление категории удаляет и её товары с фото, это правило закреплено в базе.

## Проверки

```bash
cd frontend && npm run lint && npm test

docker compose --profile test up -d db-test
cd backend && npm test && npm run test:e2e
```

`db-test` — отдельная база в памяти. Серверные тесты пересоздают её схему и не запускаются на базе, имя которой не оканчивается на `_test`.
