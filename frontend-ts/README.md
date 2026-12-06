# Chat-Slack-like — frontend

Фронтенд Slack-подобного чата. Исходники находятся в `frontend-ts/`, бэкенд — пакет
`@hexlet/chat-server` (API и socket.io на порту `5001`).

## Установка

```bash
# из корня репозитория: postinstall сам ставит зависимости frontend-ts
npm ci

# либо точечно
cd frontend-ts && npm ci
```

## Разработка

```bash
# из корня репозитория
make dev   # backend (:5001) + Vite (:5002)
```

## Сборка и запуск

```bash
make build   # сборка фронтенда → frontend-ts/dist
make start   # production: API и собранная статика на :5001
```

## Линтинг

```bash
# из frontend-ts/
make lint        # npm run lint
make lint-fix    # npm run lint:fix
```

## Стек

- React 19
- TypeScript 5.9
- Vite 7
- Redux Toolkit + RTK Query
- React Router
- react-bootstrap
- i18next
- Formik + Yup
- leo-profanity
- react-toastify
- socket.io-client
