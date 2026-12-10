# План обновления зависимостей `Chat-Slack-like`

## Метаданные

- **Репозиторий:** `Chat-Slack-like`
- **Ветка:** `update-2026` (HEAD на момент составления: `820742a`; итог — PR #22)
- **Базовая точка:** merge PR #21 (`fix-lint`)
- **Дата составления:** 2026-12-09
- **Статус:** выполнен — этапы 0–8 закрыты; этап 8.1 (npm workspaces) не выполняется — обоснование в разделе этапа 8
- **Роль:** architect (план фиксирует решения и порядок, а не только список версий)

---

## 1. Цель и границы

### Цель

Привести зависимости проекта в актуальное и безопасное состояние так, чтобы:

- runtime соответствовал требованиям серверного пакета и не был EOL;
- в `npm audit` не оставалось critical/high ни в корне, ни во `frontend-ts`;
- обновления мажоров выполнялись контролируемо, по одному этапу;
- после каждого этапа проект собирался, проходил lint и запускался;
- обновление не меняло поведение приложения.

### Что считается эталоном

Текущее поведение приложения на `820742a`: логин/регистрация, каналы, сообщения, realtime через Socket.IO, локализация ru/en, production-раздача из `frontend-ts/dist`.

### Вне scope

- рефакторинг приложения и изменение UI;
- переход на npm workspaces (вынесен в опциональный этап 8);
- обновление **ESLint 10** и **TypeScript 7** — заблокировано peer-зависимостями (раздел 7);
- добавление тестов (Vitest/e2e);
- правка автогенерируемого `.github/workflows/hexlet-check.yml`;
- обновление `formik`, `leo-profanity`, `yup`, `classnames`, `bootstrap` за пределы патчей (актуальных мажоров нет).

---

## 2. Правила

1. **Один этап — один коммит (или PR).** Это упрощает review и откат.
2. **Не использовать `npm audit fix --force`.** В этом репозитории он предлагает деградацию `@hexlet/chat-server` до `1.1.6` и понижение плагинов.
3. **Не использовать `--legacy-peer-deps`.** Именно так возник рассинхрон `@eslint/js@10` ↔ `eslint@9` (см. `spec/resolved/migration.plan.md`, решение 12.2). Если peer-конфликт — значит обновление заблокировано, а не «обойти флагом».
4. **Корень и `frontend-ts` обновляются раздельно.** У них разные `package.json` и `package-lock.json`.
5. **Lockfile коммитится вместе с `package.json`.** После каждого этапа оба lockfile должны быть синхронизированы.
6. **После каждого этапа:** `lint` → `build` → smoke-тест. Без этого этап не считается закрытым.
7. **Не обновлять заблокированные пакеты** (ESLint 10, TypeScript 7) до снятия блокеров.
8. **Правки кода допустимы только вынужденные** — если мажор изменил API. Такая правка входит в тот же этап и явно описывается в коммите.
9. **Runtime фиксируется в двух местах:** `.nvmrc` и `engines` в обоих `package.json`.
10. **Аудит сравнивается с baseline**, а не «на глаз»: количество critical/high должно уменьшаться, остаток — задокументирован.

---

## 3. Исходное состояние

### 3.1. Платформа

| Параметр | Факт | Проблема |
|---|---|---|
| Node.js | `20.20.0` | Node 20 — EOL с апреля 2026 |
| `.nvmrc` | `20` | фиксирует EOL-версию |
| npm | `11.12.1` | ок |
| `engines` в `package.json` | отсутствует | несовпадение runtime не ловится на install |
| Lockfile version | 3 (оба) | ок |

### 3.2. Манифесты

| Файл | Содержимое | Проблема |
|---|---|---|
| `package.json` (корень) | `@hexlet/chat-server ^2.0.4`, `jiti ^2.6.1` | сервер 2.x тянет critical/high; `jiti` нужен ESLint для `eslint.config.ts`, но объявлен не в том пакете |
| `frontend-ts/package.json` | React 19.2, Vite 7.3, ESLint 9.39, `@eslint/js ^10.0.1`, `@types/node ^26.6.6` | `@eslint/js` не соответствует ESLint; типы Node новее runtime |
| `npm ci` фронтенда | через `postinstall` в корне (`cd frontend-ts && npm ci`) | два lockfile, хрупкая связка |

### 3.3. Аудит на baseline

| Область | critical | high | moderate | low | Основной источник |
|---|---:|---:|---:|---:|---|
| Корень | 3 | 13 | 14 | 0 | `@hexlet/chat-server@2` (fastify 4, lodash, fast-jwt, fastify-cli) |
| `frontend-ts` | 1 | 20 | 5 | 1 | react-router, vite, socket.io-parser, i18next, eslint-plugin-functional |

Production-only аудит фронтенда: `6 high, 2 moderate`. Из них:

- `react-router-dom` — high, фиксится в пределах `^7` (7.18.7);
- `vite` — high, фиксится в пределах `^7` (7.3.8);
- `socket.io-parser` — high, фиксится обновлением `socket.io-client` до 4.8.4;
- `ws` — high, остаётся даже после обновления `socket.io-client` (нужен override);
- `lodash` / `lodash-es` — high, приходят из `formik`; обновляются в пределах `^4.17.21` до 4.18.1;
- `i18next` — moderate, фикс только в 26.x (мажор).

### 3.4. Ключевые отставания

| Пакет | Установлено | Wanted | Latest | Этап |
|---|---|---|---|---|
| `@hexlet/chat-server` | 2.0.4 | 2.0.4 | **3.0.0** | 2 |
| `react-router-dom` | 7.13.0 | **7.18.7** | 7.18.7 | 3 |
| `vite` | 7.3.1 | **7.3.8** | **8.4.2** | 3 → 5 |
| `@vitejs/plugin-react` | 5.1.2 | **5.2.0** | **6.3.1** | 3 → 5 |
| `socket.io-client` | 4.8.3 | **4.8.4** | 4.8.4 | 3 |
| `@reduxjs/toolkit` | 2.11.2 | **2.16.0** | 2.16.0 | 3 |
| `react` / `react-dom` | 19.2.3 | **19.3.1** | 19.3.1 | 3 |
| `react-redux` | 9.2.0 | **9.3.1** | 9.3.1 | 3 |
| `react-toastify` | 11.0.5 | **11.2.0** | 11.2.0 | 3 |
| `bootstrap` | 5.3.8 | **5.3.9** | 5.3.9 | 3 |
| `i18next` | 25.8.0 | 25.10.10 | **26.7.2** | 4 |
| `react-i18next` | 16.5.3 | 16.6.6 | **17.1.13** | 4 |
| `eslint` | 9.39.2 | **9.39.5** | 10.16.0 (blocked) | 1 (предусловие) |
| `@eslint/js` | 10.0.1 | — | 10.16.0 | 1 (предусловие) |
| `@types/node` | 26.6.6 | 26.6.11 | 26.6.11 | 1 (→ 24.x) |
| `@typescript-eslint/*` | 8.53.1 | **8.75.0** | 8.75.0 | 3 |
| `eslint-plugin-functional` | 6.6.3 | 6.6.3 | **10.0.1** | 6 |
| `eslint-import-resolver-typescript` | 3.10.1 | 3.10.1 | **4.4.6** | 6 |
| `globals` | 16.5.0 | 16.5.0 | **17.15.0** | 6 |
| `eslint-plugin-react-hooks` | 7.0.1 | **7.1.1** | 7.1.1 | 3 |
| `typescript` | 5.9.3 | 5.9.3 | 7.0.2 (blocked) | hold |

---

## 4. Целевая матрица

| Пакет | После плана | Этап |
|---|---|---|
| Node.js | 24 LTS | 1 |
| `@hexlet/chat-server` | 3.0.0 | 2 |
| `react` / `react-dom` | 19.3.1 | 3 |
| `react-redux` | 9.3.1 | 3 |
| `@reduxjs/toolkit` | 2.16.0 | 3 |
| `react-router-dom` | 7.18.7 | 3 |
| `react-toastify` | 11.2.0 | 3 |
| `bootstrap` | 5.3.9 | 3 |
| `socket.io-client` | 4.8.4 | 3 |
| `lodash` / `lodash-es` | 4.18.1 (транзитивно через `formik`) | 3 |
| `ws` | 8.23.1 (override) | 2/3 |
| `deepmerge-ts` | 8.0.2 (override) | 6 |
| `i18next` | 26.7.2 | 4 |
| `react-i18next` | 17.1.13 | 4 |
| `vite` | 8.4.2 | 5 |
| `@vitejs/plugin-react` | 6.3.1 | 5 |
| `eslint` | 9.39.5 (major 10 — blocked) | 1 (предусловие) |
| `@eslint/js` | 9.39.5 | 1 (предусловие) |
| `@typescript-eslint/*` | 8.75.0 | 3 |
| `eslint-plugin-react-hooks` | 7.1.1 | 3 |
| `eslint-plugin-functional` | 10.0.1 | 6 |
| `eslint-import-resolver-typescript` | 4.4.6 | 6 |
| `globals` | 17.15.0 | 6 |
| `@types/node` | 24.19.x | 1 |
| `typescript` | 5.9.3 (7 — blocked) | hold |
| `jiti` | 2.7.0 в `frontend-ts` (перенесён) | 3 |

---

## 5. Этапы

### Этап 0. Baseline и фиксация аудита

**Задачи:**

1. Убедиться, что рабочее дерево чистое, и зафиксировать текущие версии:
   ```bash
   git status --short
   node -v
   npm -v
   git rev-parse --short HEAD
   ```
2. Сохранить baseline-аудит (команда `npm audit` возвращает код 1 при найденных уязвимостях, поэтому `|| true`):
   ```bash
   AUDIT_DIR="$TMPDIR/deps-audit"
   mkdir -p "$AUDIT_DIR"

   (cd frontend-ts && npm audit --json > "$AUDIT_DIR/frontend.before.json" || true)
   npm audit --json > "$AUDIT_DIR/root.before.json" || true

   node -e "for (const f of ['root','frontend']) { const j=require(process.argv[1]+'/'+f+'.before.json'); console.log(f, j.metadata.vulnerabilities) }" "$AUDIT_DIR"
   ```
3. Сохранить список отставаний:
   ```bash
   npm outdated || true
   (cd frontend-ts && npm outdated) || true
   ```
4. Проверить, что baseline зелёный:
   ```bash
   cd frontend-ts
   npm run lint
   npm run build
   cd ..
   ```

**Критерий:** audit сохранён, `lint` и `build` проходят, рабочее дерево чистое (кроме этого плана).

**Коммит:** без изменений кода; при необходимости — только `spec/resolved/update.plan.md`.

**Фактический результат (2026-12-09):** baseline зафиксирован этим планом (коммит `3cd3031 docs: add dependency update plan`): исходные версии и результаты `npm audit`/`npm outdated` зафиксированы в разделе 1, baseline `lint` и `build` были зелёными. Отдельный коммит не создавался.

---

### Этап 1. Node.js 24 LTS и выравнивание типов

Почему: Node 20 EOL; `@hexlet/chat-server@3` требует Node ≥ 22.12; `@types/node@26` не соответствует runtime.

**Файлы:**

- `.nvmrc`
- `package.json` (корень)
- `frontend-ts/package.json`
- `frontend-ts/package-lock.json`

**Задачи:**

1. Установить и активировать Node 24:
   ```bash
   nvm install 24
   nvm use 24
   node -v    # ожидается v24.x
   ```
2. Зафиксировать версию:
   ```bash
   echo 24 > .nvmrc
   ```
3. Добавить `engines` в **оба** `package.json`:
   ```json
   "engines": {
     "node": ">=24"
   }
   ```
4. **Вынужденное предусловие.** Любой `npm install` во `frontend-ts` блокируется существующим peer-конфликтом `@eslint/js@10.0.1` ↔ `eslint@9.39.2` (`ERESOLVE`). Правила запрещают `--legacy-peer-deps`, поэтому выравнивание ESLint выполняется здесь, а не на этапе 3:
   ```bash
   cd frontend-ts
   npm install -D eslint@9.39.5 @eslint/js@9.39.5
   ```
   Это то же изменение, которое планировалось на этапе 3; этап 3 теперь только проверяет результат.
5. Выровнять типы Node по runtime:
   ```bash
   cd frontend-ts
   npm install -D @types/node@^24.19.4
   ```
6. Пересобрать `node_modules` под новый runtime (нативные бинарники Vite/Rolldown):
   ```bash
   cd ..
   rm -rf node_modules frontend-ts/node_modules
   npm ci
   ```
   `postinstall` сам выполнит `npm ci` во `frontend-ts`.

**Критерий:**

```bash
node -v                          # v24.x
npm ls @hexlet/chat-server --depth=0   # 2.0.4 (пока)
npm ls @types/node --prefix frontend-ts --depth=0   # 24.19.x
cd frontend-ts && npm ls eslint @eslint/js --depth=0   # 9.39.5 / 9.39.5
cd frontend-ts && npm run lint && npm run build
```

Примечание: на этом этапе `npm ci` ещё может выводить `EBADENGINE` для `fast-jwt@3.3.3` (требует Node `<22`). Это ожидаемо и снимается на этапе 2 вместе с `@hexlet/chat-server@3`.

**Коммит:** `chore(deps): require Node 24 and align @types/node`

**Откат:** `git revert <sha>`.

---

### Этап 2. `@hexlet/chat-server 2.0.4 → 3.0.0`

Почему: это главный источник critical/high в корне. Версия 3 использует Fastify 5, убирает lodash и runtime-зависимости вроде `eslint-config-airbnb`, требует Node ≥ 22.12 (уже выполнено на этапе 1).

Совместимость подтверждена README пакета: CLI `start-server` и флаги (`-s`, `-p`, `-a`) не изменились, REST-эндпоинты и Socket.IO-события (`newMessage`, `newChannel`, `renameChannel`, `removeChannel`) те же. Приложение использует только CLI, без импорта Fastify-плагина.

**Задачи:**

1. Обновить пакет в корне:
   ```bash
   npm install @hexlet/chat-server@^3.0.0
   ```
   Учтите: `postinstall` повторно выполнит `npm ci` во `frontend-ts`.
2. Проверить версию и CLI:
   ```bash
   npm ls @hexlet/chat-server --depth=0
   npx start-server --version
   ```
3. Проверить аудит корня:
   ```bash
   npm audit --omit=dev
   ```
4. Если остаётся high по `ws` (транзитивно через `engine.io`), добавить точечный override в корневой `package.json`:
   ```json
   "overrides": {
     "ws": "^8.23.1"
   }
   ```
   Затем:
   ```bash
   npm install
   npm ls ws
   ```
5. Smoke-тест сервера:
   ```bash
   make build
   make start &
   curl -s -X POST http://localhost:5001/api/v1/login \
     -H 'Content-Type: application/json' \
     -d '{"username":"admin","password":"admin"}'
   ```
   Ожидается JSON с `token` и `username`.

**Критерий:**

- `@hexlet/chat-server` — 3.0.0;
- `npm audit --omit=dev` в корне: critical = 0, high = 0 (если остаётся `ws` — override применён и проверен);
- вход через `admin/admin` работает;
- `make build && make start` работают.

**Фактический результат (2026-12-09):** `npm install @hexlet/chat-server@^3.0.0` удалил 317 транзитивных пакетов; `npm audit` в корне — **0 vulnerabilities**. Override `ws` не потребовался. Smoke-тест на порту 5101: `POST /api/v1/login` → 200 с `token`/`username`, `GET /api/v1/channels` → `general`, `random`.

**Коммит:** `chore(deps): upgrade @hexlet/chat-server to v3`

**Откат:** `git revert <sha>` (возвращает и `package.json`, и lockfile).

---

### Этап 3. Безопасные патчи и minor во `frontend-ts`

Почему: большая часть high закрывается в текущих мажорах. Мажоры (`i18next`, `vite`) намеренно вынесены в этапы 4–5.

**Задачи:**

1. Обновить всё в пределах существующих диапазонов:
   ```bash
   cd frontend-ts
   npm update
   ```
   Ожидаемо обновятся: `react`/`react-dom` 19.3.1, `react-redux` 9.3.1, `@reduxjs/toolkit` 2.16.0, `react-router-dom` 7.18.7, `react-toastify` 11.2.0, `bootstrap` 5.3.9, `socket.io-client` 4.8.4, `vite` 7.3.8, `@vitejs/plugin-react` 5.2.0, `eslint` 9.39.5, `@typescript-eslint/*` 8.75.0, `eslint-plugin-react-hooks` 7.1.1, `@types/react`/`@types/react-dom`, транзитивные `lodash`/`lodash-es` 4.18.1.
2. **Проверить** выравнивание `@eslint/js` (уже выполнено на этапе 1 как вынужденное предусловие):
   ```bash
   npm ls eslint @eslint/js --depth=0   # оба 9.39.5
   ```
   Если по какой-то причине значения разошлись — вернуть `npm install -D eslint@9.39.5 @eslint/js@9.39.5`.
3. Зафиксировать TypeScript на 5.9.x (не обновлять до 7):
   ```bash
   npm install -D typescript@~5.9.3
   ```
4. Добавить override для `ws` (если ещё не добавлен), потому что `engine.io-client` тянет `ws ~8.21`, а исправленная версия — 8.23.1:
   ```json
   "overrides": {
     "ws": "^8.23.1"
   }
   ```
   ```bash
   npm install
   npm ls ws lodash lodash-es
   ```
5. **Перенести `jiti` из корня во `frontend-ts`.** Он не «мусор»: ESLint 9 использует его для загрузки `eslint.config.ts`. Удаление из корня ломает `npm run lint` с ошибкой `The 'jiti' library is required for loading TypeScript configuration files`. Правильное место — пакет, где лежит конфиг:
   ```bash
   cd frontend-ts
   npm install -D jiti@^2.7.0
   cd ..
   npm uninstall jiti
   ```
6. Проверить результат:
   ```bash
   cd frontend-ts
   npm run lint
   npm run build
   npm audit --omit=dev
   npm audit || true
   ```

**Ожидаемый остаток после этапа:**

- `npm audit --omit=dev`: только `i18next` moderate (закрывается на этапе 4);
- полный `npm audit`: плюс `eslint-plugin-functional` → `deepmerge-ts` high (закрывается на этапе 6);
- critical = 0 в обеих областях.

**Критерий:**

- версии из целевой матрицы (этап 3) установлены;
- `@eslint/js` = 9.39.5, `eslint` = 9.39.5;
- `typescript` = 5.9.3;
- `npm ls ws` → 8.23.1, `npm ls lodash lodash-es` → 4.18.1;
- `jiti` 2.7.0 — в `frontend-ts`, в корне отсутствует;
- lint и build проходят;
- новых critical/high относительно ожидаемого остатка нет.

**Фактический результат (2026-12-09):** `npm update` обновил 129 пакетов; `ws` поднят override'ом до 8.23.1, `lodash`/`lodash-es` — до 4.18.1. Итоговый аудит: корень — **0 vulnerabilities**, frontend `--omit=dev` — только `i18next` moderate, полный frontend — 8 (2 high, 6 moderate) из-за `eslint-plugin-functional@6` (закрывается на этапе 6). `jiti` перенесён в `frontend-ts`, после чего lint снова проходит.

**Коммит:** `chore(deps): apply safe frontend updates`

**Откат:** `git revert <sha>`.

---

### Этап 4. `i18next 25 → 26` + `react-i18next 16 → 17`

Почему: moderate-уязвимость `i18next` (deepExtend DoS) не исправлена в 25.x. `react-i18next@17` требует `i18next >= 26.2`, поэтому обновлять нужно парой.

**Задачи:**

1. Обновить пару:
   ```bash
   cd frontend-ts
   npm install i18next@^26.7.2 react-i18next@^17.1.13
   ```
2. Проверить peer-зависимости:
   ```bash
   npm ls i18next react-i18next
   ```
3. Проверить `src/locales/i18n.ts`: инициализация, `fallbackLng`, `interpolation.escapeValue`.
4. Ручной smoke:
   - переключение ru/en;
   - интерполяция (`{{count}}`, `{{name}}`);
   - plural-ключи (`_one/_other` для en, `_few/_many` для ru);
   - отсутствие ошибок в консоли.

**Критерий:**

- `i18next` ≥ 26.7.2, `react-i18next` ≥ 17.1.13;
- `npm audit --omit=dev` → 0 critical/high/moderate (допустимы low с обоснованием);
- локализация работает в обе стороны;
- lint и build проходят.

**Фактический результат (2026-12-09):** `i18next@26.7.2`, `react-i18next@17.1.13`. Runtime-smoke на Node (init → `t` → plural → `changeLanguage`) прошёл: `ru` → «Привет, Мир | 3 элемента», `en` → «Hello, World | 3 items». `npm audit --omit=dev` — **0 vulnerabilities**. Полный аудит — 7 (2 high, 5 moderate), всё ещё `eslint-plugin-functional@6` (этап 6). Lint и build проходят.

**Примечание:** в текущем UI переключателя языка нет (`grep` по `changeLanguage`/`language` не находит использования). Поэтому проверка локализации выполнена на уровне библиотеки; добавление UI-переключателя — вне scope плана.

**Коммит:** `chore(deps): upgrade i18next and react-i18next`

**Откат:** `git revert <sha>`.

---

### Этап 5. `Vite 7 → 8` + `@vitejs/plugin-react 5 → 6`

Почему: major-обновление сборщика. Vite 8 использует Rolldown; `plugin-react@6` требует `vite ^8`. Конфиг проекта простой, поэтому риск умеренный.

**Задачи:**

1. Обновить пару:
   ```bash
   cd frontend-ts
   npm install -D vite@^8.4.2 @vitejs/plugin-react@^6.3.1
   ```
2. Проверить, что опциональные peer-зависимости `plugin-react@6` (`oxc-transform-react`, `@rolldown/plugin-babel`, `babel-plugin-react-compiler`) не обязательны и не требуются проекту.
3. Проверить `vite.config.ts`:
   - `plugins: [react()]`;
   - dev-порт 5002;
   - proxy `/api` → `http://localhost:5001`;
   - proxy `/socket.io` → `ws://localhost:5001`.
4. Проверки:
   ```bash
   npm run build
   npm run dev      # проверить http://localhost:5002 и прокси
   npm run preview
   ```
5. Production-проверка из корня:
   ```bash
   cd ..
   make build
   make start
   ```

**Критерий:**

- `vite` 8.4.2, `@vitejs/plugin-react` 6.3.1;
- dev-сервер работает с backend на 5001, включая WebSocket;
- production build и раздача из `frontend-ts/dist` работают;
- lint и build проходят.

**Фактический результат (2026-12-09):** `vite@8.4.2`, `@vitejs/plugin-react@6.3.1`; правок в `vite.config.ts` не потребовалось. Build: 574 модуля, `dist/index.html` + `index-CUNR4kDb.js` (749.67 kB) + `index-CoLeeNf-.css` (288.10 kB). Dev-сервер проверен на свободном порту 5102 (порт 5002 занят локальным dev-сервером пользователя): `/` → 200, `/src/main.tsx` трансформируется. Preview на 5103: `/` и JS-ассет → 200. Production: `make build` + `start-server -p 5104 -s ./frontend-ts/dist` → `/` 200, ассет 200, `POST /api/v1/login` → 200. Lint и build проходят.

**Коммит:** `chore(deps): upgrade Vite 8 and plugin-react 6`

**Откат:** `git revert <sha>`.

---

### Этап 6. Мажоры lint-инструментов

Почему: `eslint-plugin-functional@6` тянет уязвимый `deepmerge-ts` (high, dev-only). Заодно обновляются resolver и `globals`. ESLint 10 при этом **не** обновляется (заблокирован, раздел 7).

Важно: `eslint-plugin-functional@10.0.1` **всё ещё** зависит от `deepmerge-ts ^7.1.5` (уязвимый диапазон `<8.0.0`), поэтому одного мажора плагина недостаточно — нужен точечный override до 8.x.

**Задачи:**

1. Обновить dev-зависимости:
   ```bash
   cd frontend-ts
   npm install -D \
     eslint-plugin-functional@^10.0.1 \
     eslint-import-resolver-typescript@^4.4.6 \
     globals@^17.15.0 \
     eslint-plugin-react-hooks@^7.1.1
   ```
2. Прогнать lint:
   ```bash
   npm run lint
   ```
3. Если `functional/*` правила переименованы или изменили поведение — поправить `eslint.config.ts`. Правила, которые сейчас отключены (`functional/no-conditional-statements`, `functional/immutable-data` и т.д.), проверить на существование в v10.
4. Убедиться, что `globals@17` по-прежнему предоставляет `globals.browser`.
5. Проверить, что resolver v4 работает с `eslint-plugin-import` (а не требует только `import-x`):
   ```bash
   npm ls eslint-import-resolver-typescript eslint-plugin-import
   ```
6. Добавить override, потому что `eslint-plugin-functional@10` всё ещё использует уязвимый `deepmerge-ts ^7.1.5`:
   ```json
   "overrides": {
     "deepmerge-ts": "^8.0.2",
     "ws": "^8.23.1"
   }
   ```
   ```bash
   npm install
   npm ls deepmerge-ts
   npm run lint
   ```
7. Финальный аудит:
   ```bash
   npm audit
   ```

**Критерий:**

- `eslint-plugin-functional` 10.0.1, resolver 4.4.6, `globals` 17.15.0, `eslint-plugin-react-hooks` 7.1.1;
- `eslint` остаётся 9.39.5;
- `deepmerge-ts` 8.0.2 через override;
- `npm run lint` проходит без ошибок;
- `npm audit`: critical = 0, high = 0 (допустимы moderate/low с обоснованием);
- build проходит.

**Фактический результат (2026-12-09):** обновлены `eslint-plugin-functional@10.0.1`, `eslint-import-resolver-typescript@4.4.6`, `globals@17.15.0`, `eslint-plugin-react-hooks@7.1.1`. Правок в `eslint.config.ts` не потребовалось: правила `functional/*` в v10 сохранились, `globals.browser` доступен. После мажора плагина оставались 2 high из-за `deepmerge-ts@7.1.6`; override `deepmerge-ts ^8.0.2` снял их. `npm audit` во frontend — **0 vulnerabilities**, в корне — **0**. Lint и build проходят.

**Коммит:** `chore(deps): upgrade ESLint tooling`

**Откат:** `git revert <sha>`.

---

### Этап 7. Финальная проверка и чистая установка

**Команды:**

```bash
# чистая установка
rm -rf node_modules frontend-ts/node_modules
npm ci

# фронтенд
cd frontend-ts
npm run lint
npm run build
npm audit
cd ..

# production
make build
make start
```

**Ручной QA:**

- регистрация и логин (`admin/admin` и новый пользователь);
- сохранение `token`/`userName`;
- 401 → разлогин и редирект на `/login`;
- создание, переименование, удаление канала;
- realtime: `newChannel`, `renameChannel`, `removeChannel`;
- отправка сообщения и realtime `newMessage`;
- фильтрация `leo-profanity`;
- автоскролл к последнему сообщению;
- маршруты `/`, `/login`, `/signup`, `*` → NotFound;
- переключение ru/en;
- production-раздача из `frontend-ts/dist`.

**Проверка версий:**

```bash
npm ls @hexlet/chat-server --depth=0
(cd frontend-ts && npm ls react react-dom vite typescript eslint i18next react-i18next --depth=0)
```

**Критерий:** все пункты QA пройдены, audit без critical/high, оба lockfile закоммичены, рабочее дерево чистое.

**Фактический результат (2026-12-09):**

- Чистая установка выполнена из `git archive HEAD` в изолированной копии (рабочие `vite` на :5002 и backend на :5001 пользователя не затрагивались): `npm ci` в корне (postinstall → `npm ci` во frontend), `init` + `build` — OK, `npm audit` в корне и во frontend — **0 vulnerabilities**.
- Production-раздача из `frontend-ts/dist` на временном порту 5105: `/` → 200, JS-ассет → 200, `POST /api/v1/login` → 200, `GET /api/v1/channels` → `general`/`random`, `GET /api/v1/messages` → 200.
- Браузерный QA (production build на 5105, ошибок в консоли нет):
  - логин `admin/admin` → редирект на `/`, `token`/`userName` в `localStorage`;
  - отправка сообщения → появляется в чате;
  - создание канала → появляется в списке; переименование → обновляется; удаление → исчезает;
  - realtime `newMessage` (сообщение создано через API из другой вкладки) → появилось без перезагрузки;
  - регистрация нового пользователя → редирект на `/`;
  - фильтрация `leo-profanity` → мат заменён на `****`;
  - маршруты `/login`, `/signup`, `*` → страница «Страница не найдена»;
  - «Выйти» → `/login`; невалидный токен → `/login`.
- Версии: `@hexlet/chat-server@3.0.0`; `react`/`react-dom` 19.3.1, `vite` 8.4.2, `typescript` 5.9.3, `eslint` 9.39.5, `i18next` 26.7.2, `react-i18next` 17.1.13.
- Остаточные замечания: переключателя ru/en в UI нет (как и на этапе 4), локализация проверена на уровне библиотеки; автоскролл отдельно не измерялся — сообщения отображаются в конце списка; предупреждение Vite о чанке >500 kB сохраняется (code-splitting вне scope).

**Коммит:** `chore(deps): finalize dependency update`

---

### Этап 8 (опционально). Архитектурные улучшения

Не входит в Definition of Done. Выполнять отдельными PR после этапа 7.

1. **npm workspaces.** Объединить корень и `frontend-ts` в один lockfile:
   ```json
   "workspaces": ["frontend-ts"]
   ```
   После этого `postinstall` с `cd frontend-ts && npm ci` больше не нужен. Требует проверки скриптов `build`/`start` и путей к `dist`.
2. **`packageManager`.** Зафиксировать npm:
   ```json
   "packageManager": "npm@11.12.1"
   ```
3. **Renovate/Dependabot.**
   - группировать `minor`/`patch` в один PR;
   - мажоры — отдельными PR;
   - `lockfile-maintenance` — по расписанию;
   - авто-мерж патчей после зелёного CI.
4. **CI-workflow** (новый файл, не трогать `hexlet-check.yml`):
   - Node 24;
   - `npm ci`;
   - `npm run lint`;
   - `npm run build`;
   - `npm audit --audit-level=high`.

**Фактический результат (2026-12-09):** выполнены пункты 2–4, миграция на workspaces (пункт 1) отложена как отдельная задача.

- `packageManager: npm@11.21.3` в корневом `package.json`; добавлен корневой скрипт `lint` (`npm run lint --prefix frontend-ts`), чтобы CI не зависел от структуры каталогов.
- `renovate.json`: группировка minor/patch, мажоры — отдельными PR с `dependencyDashboardApproval`, авто-мерж патчей после зелёного CI, `lockFileMaintenance` по понедельникам, `allowedVersions` для заблокированных ESLint 10 и TypeScript 7. Конфиг проверен `renovate-config-validator` — OK.
- `.github/workflows/ci.yml`: Node из `.nvmrc`, кэш npm по двум lockfile, `npm ci` (запускает `postinstall` → frontend `npm ci`), `lint`, `build`, два аудита с `--audit-level=high`. `hexlet-check.yml` не изменялся.
- Проверка: те же команды прогнаны в изолированной копии рабочего дерева — `npm ci`, `npm run lint`, `npm run build`, оба аудита (0 vulnerabilities) проходят.

**Этап 8.1 (npm workspaces) — решено не выполнять.**

Причины:

- в корне одна зависимость (`@hexlet/chat-server`), поэтому дублирования и конфликтов версий между деревьями практически нет;
- приложение одно, артефакт деплоя один (`frontend-ts/dist`), shared-пакетов нет;
- текущая схема с двумя lockfile проверена чистой установкой, CI и production-smoke; выигрыш от объединения — секунды установки и один файл, а риск затрагивает install, scripts, hoisting и `hexlet-check`;
- npm учитывает `overrides` только в корневом `package.json`, поэтому миграция потребовала бы переноса `ws`/`deepmerge-ts` и перегенерации lockfile;
- Renovate уже корректно работает с двумя lockfile, отдельного выигрыша в обновлениях нет.

Пересмотреть, если появится второй workspace/shared-пакет, установка в CI станет заметно медленной или начнётся рассинхрон lockfile. Тогда — отдельным PR с чек-листом: `workspaces`, удаление `frontend-ts/package-lock.json`, перенос overrides в корень, правка scripts и CI cache, чистая установка, lint/build/preview и проверка `hexlet-check`.

---

## 6. Проверки после каждого этапа

### Обязательный минимум

```bash
# корень
npm ci
npm audit --omit=dev

# фронтенд
cd frontend-ts
npm run lint
npm run build
npm audit --omit=dev
```

### Полная проверка

```bash
cd frontend-ts
npm run lint
npm run build
npm audit

cd ..
make build
make start
```

### Проверка версий

```bash
npm ls @hexlet/chat-server --depth=0
npm ls @types/node --prefix frontend-ts --depth=0

cd frontend-ts
npm ls react react-dom react-router-dom react-redux @reduxjs/toolkit \
  vite @vitejs/plugin-react typescript eslint @eslint/js \
  i18next react-i18next socket.io-client --depth=0
```

---

## 7. Заблокированные обновления

### 7.1. ESLint 10

**Не обновлять.** Peer-зависимости не поддерживают ESLint 10:

| Плагин | Установлено | Peer `eslint` |
|---|---|---|
| `eslint-plugin-import` | 2.32.0 | `^2 … ^9` |
| `eslint-plugin-react` | 7.37.5 | `^3 … ^9.7` |
| `eslint-plugin-jsx-a11y` | 6.10.2 | `^3 … ^9` |
| `@typescript-eslint/*` | 8.75.0 | `^8.57 \|\| ^9 \|\| ^10` |
| `eslint-plugin-react-hooks` | 7.1.1 | до `^10` |
| `eslint-plugin-functional` | 10.0.1 | `^9 \|\| ^10` |

**Решение:** зафиксировать `eslint@9.39.5` и `@eslint/js@9.39.5`. Пересмотреть, когда `eslint-plugin-import`, `eslint-plugin-react` и `eslint-plugin-jsx-a11y` заявят поддержку ESLint 10. Опциональный путь — перейти на `eslint-plugin-import-x@4.19+`, но `react`/`jsx-a11y` всё равно блокируют.

**Команда для перепроверки:**

```bash
npm view eslint-plugin-import peerDependencies
npm view eslint-plugin-react peerDependencies
npm view eslint-plugin-jsx-a11y peerDependencies
npm view eslint-plugin-react-hooks peerDependencies
```

### 7.2. TypeScript 7

**Не обновлять.** `@typescript-eslint@8.75.0` (последняя) требует:

```text
typescript: >=4.8.4 <6.1.0
```

TypeScript 7.0.2 несовместим с текущим lint-стеком. Обновление возможно только после выхода `@typescript-eslint`, поддерживающего TS 7.

**Опция:** TypeScript 6.0.3 формально попадает в peer-диапазон (`<6.1.0`) и может быть обновлён отдельным PR после этапа 7. Это переходный мажор с удалением deprecated-опций, поэтому делать его в рамках текущего плана не рекомендуется.

**Команда для перепроверки:**

```bash
npm view @typescript-eslint/parser peerDependencies
npm view typescript version
```

### 7.3. `formik`

`formik` 2.4.9 — последняя версия; high по `lodash`/`lodash-es` закрывается обновлением транзитивных зависимостей до 4.18.1 (этап 3). Если `formik` обновится до новой major — рассматривать отдельно.

---

## 8. Definition of Done

- [ ] `.nvmrc` = `24`, `engines.node` добавлен в оба `package.json`.
- [ ] `@hexlet/chat-server` = 3.0.0.
- [ ] `jiti` перенесён из корня в `frontend-ts`.
- [ ] `react-router-dom` ≥ 7.18.7, `vite` ≥ 7.3.8, `socket.io-client` ≥ 4.8.4.
- [ ] `ws` = 8.23.1 через override, `lodash`/`lodash-es` = 4.18.1.
- [ ] `i18next` ≥ 26.7.2, `react-i18next` ≥ 17.1.13.
- [ ] `vite` = 8.4.2, `@vitejs/plugin-react` = 6.3.1.
- [ ] `eslint` = 9.39.5, `@eslint/js` = 9.39.5, `typescript` = 5.9.3.
- [ ] `eslint-plugin-functional` = 10.0.1, resolver = 4.4.6, `globals` = 17.15.0.
- [ ] `npm audit` (корень и frontend): critical = 0, high = 0.
- [ ] `npm ci` с нуля проходит в корне и во `frontend-ts`.
- [ ] `npm run lint` и `npm run build` проходят.
- [ ] `make build` и `make start` работают.
- [ ] Ручной QA из этапа 7 пройден.
- [ ] Оба `package-lock.json` обновлены и закоммичены.
- [ ] ESLint 10 и TypeScript 7 **не** обновлены (осознанно).

---

## 9. Риски и решения

### 9.1. `@hexlet/chat-server@3` и совместимость API

README v3 явно фиксирует: REST-эндпоинты и имена Socket.IO-событий не изменились, CLI-флаги те же. Приложение не импортирует Fastify-плагин, поэтому переход затрагивает только версию пакета.

**Решение:** обновлять на этапе 2, сразу после Node 24, и проверять реальным логином + каналом + сообщением.

### 9.2. `npm update` может обновить больше, чем ожидается

`npm update` обновляет все пакеты в пределах semver, включая транзитивные.

**Решение:** после `npm update` просмотреть `git diff` по `package-lock.json` и `npm ls` ключевых пакетов. Если обновился неожиданный пакет — оценить отдельно, при необходимости зафиксировать версию.

### 9.3. Override `ws`

`ws@8.23.1` выходит за диапазон `~8.21.0` у `engine.io-client`, поэтому нужен override. API `ws` в пределах 8.x стабилен, но это всё же форс.

**Решение:** применять только после проверки `npm ls ws`; обязательный smoke-тест WebSocket (каналы и сообщения в реальном времени). Если override ломает сокеты — убрать его и задокументировать остаточный риск до обновления `engine.io-client`.

### 9.4. i18next 26 — мажор

Возможны изменения в опциях инициализации и обработке plurals.

**Решение:** обновлять парой с `react-i18next`, проверять `src/locales/i18n.ts`, ru/en и интерполяцию.

### 9.5. Vite 8 / Rolldown

Vite 8 переходит на Rolldown. Конфиг проекта минимальный, но возможны отличия в обработке ассетов и плагинов.

**Решение:** обновлять после безопасных патчей; проверять dev, build, preview и production-раздачу.

### 9.6. Два lockfile и `postinstall`

Корневой `npm install` запускает `npm ci` во `frontend-ts`. Это работает, но создаёт связанность.

**Решение:** на этапах 1–7 сохранить текущую схему и обновлять оба lockfile. Переход на workspaces — отдельная задача (этап 8).

### 9.7. `npm audit fix --force`

Может откатить `@hexlet/chat-server` и плагины.

**Решение:** запрещён правилами; обновления только вручную по этапам.

### 9.8. Аудит зависит от времени

Новые advisory могут появиться между этапами.

**Решение:** критерий — отсутствие critical/high на момент выполнения этапа, а не фиксированные числа из этого плана; остаток фиксируется в PR.

### 9.9. `@types/node` и runtime

Типы Node 24 должны соответствовать runtime Node 24. Если runtime останется 20 (например, на CI), типы будут описывать недоступные API.

**Решение:** `.nvmrc` + `engines` + проверка `node -v` в CI.

### 9.10. Override `deepmerge-ts`

`eslint-plugin-functional@10.0.1` объявляет `deepmerge-ts ^7.1.5`, а исправление (stack exhaustion) вышло только в 8.x. Без override high остаётся в dev-аудите.

**Решение:** точечный override `deepmerge-ts ^8.0.2`; работоспособность проверяется `npm run lint` (ESLint загружает конфиг через плагин). Если появятся ошибки мержа конфига — откатить override и ждать релиза плагина.

---

## 10. Остаточные риски после выполнения

| Риск | Вероятность | Влияние | Митигация |
|---|---|---|---|
| Override `ws` несовместим с `engine.io-client` | низкая | high (сокеты) | smoke-тест, откат override |
| Override `deepmerge-ts` 8.x несовместим с `eslint-plugin-functional` | низкая | low (dev) | проверка `npm run lint`, откат override |
| i18next 26 меняет plural/interpolation | низкая | medium | QA ru/en, точечные правки |
| Vite 8 ломает сборку ассетов | средняя | medium | проверка build/preview/prod |
| `eslint-plugin-functional@10` переименовал правила | средняя | low (dev) | правка `eslint.config.ts` |
| ESLint 10 / TS 7 остаются недоступными | высокая | low | зафиксировано в разделе 7, пересматривать раз в квартал |
| Новые advisory после обновления | средняя | medium | Renovate/CI audit (этап 8) |

---

## 11. Чек-лист прогресса

- [x] Этап 0. Baseline и фиксация аудита
- [x] Этап 1. Node.js 24 LTS и выравнивание типов
- [x] Этап 2. `@hexlet/chat-server 3.0.0`
- [x] Этап 3. Безопасные патчи и minor
- [x] Этап 4. `i18next 26` + `react-i18next 17`
- [x] Этап 5. `Vite 8` + `@vitejs/plugin-react 6`
- [x] Этап 6. Мажоры lint-инструментов
- [x] Этап 7. Финальная проверка и чистая установка
- [x] Этап 8. `packageManager`, Renovate, CI
- [ ] Этап 8.1 (опционально). npm workspaces — не выполняется (обоснование в разделе этапа 8)

---

## 12. Решения (ADR)

### 12.1. Node.js 24 LTS

- Node 20 — EOL, обновления безопасности не выходят.
- Node 22 — maintenance LTS; Node 24 — актуальный LTS.
- `@hexlet/chat-server@3` требует ≥ 22.12, поэтому 24 покрывает требование с запасом.
- Node 26 также допустим, но 24 консервативнее для экосистемы.

**Решение:** Node 24 LTS, фиксация в `.nvmrc` и `engines`.

### 12.2. `@hexlet/chat-server` 3.0.0

- Закрывает основную массу critical/high.
- CLI и API совместимы, приложение не импортирует Fastify-плагин.
- Единственное требование — Node ≥ 22.12, выполнено этапом 1.

**Решение:** обновлять сразу, не откладывать до конца.

### 12.3. ESLint остаётся на 9

- ESLint 10 несовместим с `eslint-plugin-import`, `eslint-plugin-react`, `eslint-plugin-jsx-a11y`.
- `@eslint/js` приводится к 9.39.5 — устраняется текущий рассинхрон.

**Решение:** hold major, пересматривать при обновлении плагинов.

**Выполнено досрочно на этапе 1:** `@eslint/js@10.0.1` делал невозможным любой `npm install` во `frontend-ts` (`ERESOLVE`). Поэтому `eslint` и `@eslint/js` выровнены на 9.39.5 сразу, без `--legacy-peer-deps`.

### 12.4. TypeScript остаётся на 5.9

- `@typescript-eslint@8.75` не поддерживает TS 7.
- TS 6.0.3 формально совместим, но это переходный мажор; выносится в отдельный PR после этапа 7.

**Решение:** hold, не смешивать с обновлением зависимостей.

### 12.5. `i18next` и `react-i18next` — только парой

- `react-i18next@17` требует `i18next >= 26.2`.
- В 25.x фикса уязвимости нет.

**Решение:** обновлять на этапе 4 одновременно.

### 12.6. `Vite 8` и `@vitejs/plugin-react 6` — только парой

- `plugin-react@6` требует `vite ^8`.
- Vite 8 использует Rolldown.

**Решение:** обновлять на этапе 5 после безопасных патчей.

### 12.7. Override `ws`

- `engine.io-client` фиксирует `ws ~8.21`, исправление — 8.23.1.
- Без override high остаётся в prod-аудите.

**Решение:** точечный override с обязательным smoke-тестом сокетов.

### 12.8. Без `--legacy-peer-deps`

- Текущий рассинхрон `@eslint/js@10` ↔ `eslint@9` возник именно из-за этого флага.
- Peer-конфликт означает блокер, а не повод обойти проверку.

**Решение:** только штатные peer-совместимые версии.

### 12.9. Workspaces — отдельная задача

- Два lockfile и `postinstall` создают хрупкость, но переход на workspaces затрагивает скрипты и структуру проекта.
- Смешивать это с обновлением версий рискованно.

**Решение:** этап 8, отдельный PR.

---

## 13. Снимок репозитория (на момент составления плана)

```text
branch: update-2026
HEAD:   820742a Merge pull request #21 from JaroslavRusanov/fix-lint

node:   v20.20.0
npm:    11.12.1
nvmrc:  20
```

Ключевые версии:

```text
@hexlet/chat-server          2.0.4
jiti                         2.6.1
react / react-dom            19.2.3
react-redux                  9.2.0
@reduxjs/toolkit             2.11.2
react-router-dom             7.13.0
i18next                      25.8.0
react-i18next                16.5.3
socket.io-client             4.8.3
vite                         7.3.1
@vitejs/plugin-react         5.1.2
typescript                   5.9.3
eslint                       9.39.2
@eslint/js                   10.0.1
@types/node                  26.6.6
@typescript-eslint/parser    8.53.1
eslint-plugin-functional     6.6.3
eslint-import-resolver-typescript 3.10.1
globals                      16.5.0
```

Аудит:

```text
root:     critical 3, high 13, moderate 14
frontend: critical 1, high 20, moderate 5, low 1
frontend (--omit=dev): high 6, moderate 2
```

Проверка актуальности перед стартом:

```bash
git status --short
git log --oneline -1
node -v
npm outdated || true
(cd frontend-ts && npm outdated) || true
npm audit --json || true
(cd frontend-ts && npm audit --json) || true
```

Если baseline отличается от раздела 13 — сначала обновить этот раздел, затем начинать этап 1.
