# Как развернуть каталог Dr. Nona на VPS?

Публичный каталог `https://www.drnona.md` работает на VPS в Docker Compose. Caddy выпускает сертификаты Let's Encrypt и перенаправляет `drnona.md` на `www.drnona.md`. CRM остаётся на Vercel, а её база размещается в Neon. Конфигурация VPS лежит в [deploy/vps](../deploy/vps/docker-compose.yml).

Развёртывание не означает разрешение на релиз. Пока в [статусе релиза](RELEASE_STATUS.md) остаются P0/P1, каталог работает в режиме `CATALOG_ACCESS=preview`: вход по паролю и `X-Robots-Tag: noindex`.

## Схема

```text
браузер ──https://www.drnona.md──▶ Caddy :443 ──▶ catalog:4173 (статика + /api/applications, /api/reviews)
          https://drnona.md ── 308 ──▶ www                │ HMAC-подписанный запрос по HTTPS
                                                         ▼
сотрудники, Telegram ──────────────────────────▶ CRM на Vercel ──▶ Neon Postgres
```

Каталог хранит только общий секрет прокси. Учётные данные базы, Telegram и доступа к CRM задаются только в окружении CRM на Vercel.

## Что купить

| Ресурс | Рекомендация | Почему |
|---|---|---|
| VPS | Ubuntu 24.04 LTS, 2 vCPU, 2–4 GB RAM, 30 GB SSD, публичный IPv4, регион Франкфурт или рядом | На сервере работает только каталог. Сборка с пререндером требует около 2 GB памяти, поэтому при 2 GB RAM добавьте swap. |
| Домен | `drnona.md` с записями `www` и apex | Сертификаты выпускаются автоматически после того, как DNS указывает на VPS. |
| Neon | Платный план (Launch или выше), регион AWS Europe (Frankfurt), Postgres 17 | Платный план даёт восстановление на момент времени. Регион рядом с функциями Vercel (`fra1`) снижает задержку. |

## DNS

| Имя | Тип | Значение |
|---|---|---|
| `www.drnona.md` | A | IPv4 VPS |
| `drnona.md` | A | IPv4 VPS |
| `crm.drnona.md` (если CRM получит свой домен) | CNAME | значение из Vercel → Project → Domains |

## Neon и CRM на Vercel

1. Создайте проект Neon в регионе AWS Europe (Frankfurt) с Postgres 17.
2. В Vercel-проекте CRM задайте Production-переменные:
   - `DATABASE_URL`: pooled-строка Neon (в хосте есть `-pooler`) с параметрами `sslmode=require&pgbouncer=true&connect_timeout=15`. Функциям Vercel нужен именно pooled-адрес, а Prisma 6 требует `pgbouncer=true`.
   - `DATABASE_URL_UNPOOLED`: direct-строка с параметрами `sslmode=require&connect_timeout=15`. Её использует `prisma migrate deploy` из `vercel.json` CRM.
   - `CONTACT_ALLOWED_ORIGINS=https://www.drnona.md`.
   - `CONTACT_PROXY_SHARED_SECRET`: то же значение, что в `catalog.env` на VPS.
   - `CRM_BASIC_USER`, `CRM_BASIC_PASSWORD` и переменные Telegram остаются прежними.
3. В настройках Vercel-проекта CRM выберите регион функций `fra1` и Node.js 22.x.
4. Задеплойте CRM в production из актуального `main`. Каталог показывает подтверждение заказа только при ответе `accepted: true`, который появился в коммите `3540ff9`. Production-деплой из `7724fa7` этого поля не отдаёт.
5. Тестовые данные в базе допустимы до запуска. В день запуска очистите базу по решению владельца: создайте в Neon новую пустую ветку или базу, переключите на неё `DATABASE_URL` и `DATABASE_URL_UNPOOLED` и передеплойте CRM. Миграции применятся при сборке.

## Подготовка сервера

Выполните команды от root или через `sudo`:

```bash
adduser deploy && usermod -aG sudo deploy        # вход только по SSH-ключу
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443 && ufw enable
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
curl -fsSL https://get.docker.com | sh && usermod -aG docker deploy
mkdir -p /opt/drnona/env && chown -R deploy:deploy /opt/drnona && chmod 700 /opt/drnona/env
```

Под пользователем `deploy` клонируйте репозиторий полностью, без `--depth`, потому что сборка проверяет историю коммитов:

```bash
git clone https://github.com/EsinencuP/Dr-Nona.git /opt/drnona/catalog
cd /opt/drnona/catalog/deploy/vps
cp .env.example .env
cp env/caddy.env.example /opt/drnona/env/caddy.env
cp env/catalog.env.example /opt/drnona/env/catalog.env
chmod 600 /opt/drnona/env/*.env
```

Заполните файлы. В `.env` и `catalog.env` замените `CRM-PRODUCTION-DOMAIN` на production-домен CRM. Когда появится e-mail для уведомлений о сертификатах, раскомментируйте блок `email` в `Caddyfile`.

## Первый запуск

```bash
cd /opt/drnona/catalog/deploy/vps
docker compose up -d --build
docker compose ps                                   # catalog в статусе healthy
docker compose logs caddy | grep -i "certificate obtained"
```

## Приёмка на сервере

Эти проверки закрывают техническую часть P0-CONTACT:

1. Без пароля preview `https://www.drnona.md` отвечает 401. После входа страница открывается и отдаёт `X-Robots-Tag: noindex, nofollow`. `https://drnona.md` перенаправляет на `www`.
2. Тестовая заявка из каталога даёт подтверждение в интерфейсе, создаёт одну запись в CRM и одно сообщение в Telegram.
3. Повторная отправка после обрыва ответа не создаёт дубль.
4. Недоступность CRM показывает пользователю ошибку, а не ложный успех.
5. Отзыв отправляется, появляется в модерации CRM и публикуется только после одобрения.

## Обновление и откат

```bash
cd /opt/drnona/catalog && git pull
cd deploy/vps && docker compose up -d --build
```

Для отката переключите репозиторий на предыдущий тег или коммит через `git checkout <ref>` и повторите `docker compose up -d --build`. CRM откатывается средствами Vercel (Instant Rollback).

## Переход в публичный режим

1. Закройте все P0/P1 и добейтесь успешного `npm run release:check`.
2. Очистите базу CRM, как описано в разделе о Neon.
3. Установите `CATALOG_ACCESS=public` в `caddy.env` и выполните `docker compose up -d caddy`.
4. Отключите или защитите старый деплой каталога на Vercel, чтобы в сети не оставалось копии с неутверждённым содержимым.
5. Добавьте `https://www.drnona.md` в Google Search Console, отправьте sitemap и проверьте страницы товаров в Rich Results Test.
