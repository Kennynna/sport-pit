# groz-pit

Магазин спортивного питания: витрина на Next.js, API и админка каталога на NestJS, база PostgreSQL.

| Папка или файл | Что внутри |
| --- | --- |
| `frontend/` | Витрина и редактор каталога `/admin`. Подробности в [frontend/README.md](frontend/README.md) |
| `backend/` | API товаров, категорий и фото, SQL-миграции |
| `compose.yaml`, `Dockerfile` | Запуск базы, API и витрины в Docker |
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

Для работы только над витриной Docker не нужен, админка без API работать не будет:

```bash
cd frontend
npm ci
npm run dev
```

Витрина пока читает каталог из `frontend/data/products.json`, поэтому правки из админки на ней не видны. Перевод витрины на API — следующий этап плана.
