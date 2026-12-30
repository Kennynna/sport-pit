# Деплой groz-pit

Три контейнера в `compose.yaml`:

```
браузер → nginx (HTTPS) → frontend :13000 → backend :4070 → db (PostgreSQL 17)
```

Наружу нужен только `frontend`: запросы `/api/*` он сам передаёт бэкенду. Порты открыты только на `127.0.0.1`.

## Что где лежит

| Путь | Что внутри |
| --- | --- |
| `backend/src/products.controller.ts` | Все маршруты API, SQL-запросы, проверка токена |
| `backend/src/domain/` | Характеристики товаров, создание адреса (slug) из названия |
| `backend/migrations/`, `backend/scripts/migrate.mjs` | Миграции. Новый файл нужно добавить в список внутри `migrate.mjs` |
| `backend/test/` | Тесты API, запуск описан в [README.md](README.md) |
| `frontend/lib/catalog.ts` | Запросы витрины к API |
| `frontend/app/admin/` | Админка, адрес `/admin` |
| `frontend/lib/contacts.ts` | Телефон и соцсети. Сейчас там заглушки |
| `frontend/data/products.json` | Начальный каталог для пустой базы |

Без токена доступны `GET /api/products`, `/api/products/:slug`, `/api/categories`, `/api/photos/:id` и `POST /api/auth/login`. Для `/api/admin/*` нужен `Authorization: Bearer <токен>`, он действует 2 часа.

## Первый запуск

Нужны Docker с Compose и `.env` в корне проекта:

```bash
ADMIN_LOGIN=admin
ADMIN_HASH='$2b$12$...'        # одинарные кавычки обязательны, в хеше есть $
JWT_SECRET=...                 # openssl rand -hex 32
POSTGRES_PASSWORD=...          # openssl rand -hex 16, задать до первого запуска
```

Хеш пароля администратора:

```bash
docker run --rm node:24.12.0-bookworm-slim npx -y bcryptjs@3.0.3 'пароль' 12
```

Рядом с `compose.yaml` создайте `compose.override.yaml`, Compose подхватит его сам:

```yaml
services:
  db:
    restart: unless-stopped
  backend:
    restart: unless-stopped
  frontend:
    restart: unless-stopped
    environment:
      SITE_URL: https://example.ru
```

Запуск:

```bash
docker compose up --build -d
docker compose ps
curl -I http://127.0.0.1:13000/catalog
```

Миграции применяются при старте `backend`. В пустую базу загружаются 723 товара из `products.json`.

## Домен

```nginx
server {
  server_name example.ru;
  client_max_body_size 6m;   # фото до 5 МБ, по умолчанию nginx пропускает 1 МБ
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # обязательно, см. ниже
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

HTTPS подключите через certbot.

**Защита входа.** После 5 неудачных попыток за 15 минут API отвечает этому IP кодом 429, удачные входы не считаются. Код в `backend/src/login-limit.ts`. IP берётся из `X-Forwarded-For`: без этой строки в nginx бот сможет подставлять любой адрес и обходить лимит. Если перед nginx стоит Cloudflare или другой прокси, настройте `real_ip`, иначе все посетители получат общий счётчик. Счётчик хранится в памяти, снять блокировку можно командой `docker compose restart backend`.

## Бэкап и перенос базы

Фото хранятся в базе, отдельно копировать файлы не нужно.

```bash
# сохранить
docker compose exec db pg_dump -U sport_pit -d sport_pit -Fc -f /tmp/backup.dump
docker compose cp db:/tmp/backup.dump ./backup.dump

# восстановить: текущие данные будут заменены
docker compose stop backend
docker compose cp ./backup.dump db:/tmp/backup.dump
docker compose exec db pg_restore -U sport_pit -d sport_pit --clean --if-exists --no-owner /tmp/backup.dump
docker compose start backend
```

`docker compose down -v` удаляет базу вместе с фото.

## Обновление

Сначала сделайте бэкап, затем:

```bash
git pull
docker compose up --build -d
```

Обновляйте `backend` и `frontend` вместе: витрина рассчитана на API той же версии. Логи: `docker compose logs -f backend frontend`.

## Перед открытием сайта

- [ ] Вписать настоящие контакты в `frontend/lib/contacts.ts`.
- [ ] Проверить защиту входа: 6 раз ввести неверный пароль на `/admin`. Шестая попытка должна ответить «Слишком много неудачных попыток входа», а с другого интернета (например, с телефона) вход должен работать.
- [ ] Исправить адрес в `robots.txt`: он записывается при сборке, поэтому `SITE_URL` из `compose.override.yaml` на него не действует и там остаётся `localhost:3000`. На `sitemap.xml` действует.
- [ ] Настроить регулярный бэкап базы.
