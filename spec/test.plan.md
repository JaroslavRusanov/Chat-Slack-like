# План внедрения E2E-тестов на Playwright `Chat-Slack-like`

## Метаданные

- **Репозиторий:** `Chat-Slack-like`
- **Ветка плана:** `test-baseline` (HEAD на момент составления: `5300079`, merge PR #36)
- **Ветка реализации:** `dev-tests-2026` (от `main` `8ad8e70`)
- **Базовая точка:** актуальный `main` после merge PR #36
- **Дата составления:** 2026-12-10
- **Статус:** этапы 0–8 выполнены 2026-12-11
- **Роль:** architect

---

## 1. Цель и границы

### Цель

Добавить в проект воспроизводимый E2E-набор на Playwright, который:

- проверяет приложение как единое целое: React → RTK Query → REST → Socket.IO → localStorage;
- покрывает критические пользовательские сценарии: авторизация, каналы, сообщения, realtime, i18n;
- запускается одной командой из чистого checkout;
- автоматически поднимает backend и frontend, не требует ручной подготовки;
- работает в CI и не зависит от порядка тестов;
- даёт диагностику при падении: trace, screenshot, video, HTML-отчёт.

### Что считается эталоном

Поведение приложения на `5300079`:

- `admin / admin` входит в чат;
- регистрация создаёт пользователя и сразу авторизует его;
- каналы `general` и `random` неудаляемы;
- каналы и сообщения синхронизируются между клиентами через Socket.IO;
- язык интерфейса переключается между `ru` и `en` и сохраняется;
- production-сборка раздаётся `@hexlet/chat-server` на порту `5001`.

### Вне scope

- Vitest, Jest, unit- и component-тесты;
- тесты backend-сервера `@hexlet/chat-server`;
- API-контрактные тесты без браузера;
- Firefox и WebKit (baseline — только Chromium);
- visual regression и screenshot-diff;
- нагрузочное тестирование;
- проверка security-заголовков, JWT-подписи и серверной авторизации;
- мобильные устройства и отдельная адаптивная вёрстка;
- исправление багов приложения, найденных тестами (фиксируются отдельно);
- замена `npm test` в `frontend-ts` на unit-тесты.

---

## 2. Ключевые решения

| Решение | Обоснование |
|---|---|
| **Playwright, а не Vitest** | Главные риски проекта находятся на стыках REST, WebSocket, localStorage и роутинга. Vitest с моками эти стыки не проверяет. |
| **Тесты в корне репозитория** | E2E проверяет весь стек: корневой `@hexlet/chat-server` + `frontend-ts`. Корень — естественная точка запуска. |
| **Запуск против production-сборки** | Один сервер на `5001`, нет прокси и расхождений между dev/prod. `vite dev` остаётся для ручной разработки. |
| **Один воркер, `fullyParallel: false`** | Backend хранит состояние в памяти. Параллельные тесты будут влиять друг на друга. Realtime-тесты используют два контекста внутри одного воркера. |
| **Уникальные данные на тест** | Сервер не очищает состояние между тестами. Уникальные имена пользователей и каналов исключают `409` и ложные совпадения. |
| **Только Chromium в baseline** | Быстрее CI, меньше flaky. Кросс-браузерность добавляется отдельным этапом при необходимости. |
| **Без моков сети и сокета** | E2E должен проверять реальную интеграцию. Моки допустимы только для внешних сервисов, которых в проекте нет. |
| **Селекторы по ролям, тексту и существующим ID** | `getByRole`, `getByLabel`, `#channels-box`, `#messages-box`, `#body`. CSS-классы Bootstrap не использовать. |
| **Минимум изменений в коде приложения** | Сначала используем существующие доступные имена и ID. `data-testid` добавляем только если стабильного локатора нет. |
| **Один этап — один коммит/PR** | Упрощает review, откат и поэтапную проверку. |

---

## 3. Текущее состояние

### 3.1. Тестовая инфраструктура

| Проверка | Факт |
|---|---|
| `npm test` в корне | Заглушка: `echo "Error: no test specified" && exit 1` |
| `frontend-ts/package.json` | Нет `vitest`, `playwright`, `@testing-library` |
| CI | Только `lint`, `build`, `npm audit` |
| Playwright config | Отсутствует |
| E2E-тесты | Отсутствуют |
| Тестовые данные | Нет |
| Артефакты тестов | Нет |

### 3.2. Runtime и запуск

| Параметр | Значение |
|---|---|
| Node.js | `26` (`.nvmrc`), `engines: >=24` |
| Backend | `@hexlet/chat-server@3.0.0`, Fastify + Socket.IO |
| Порт backend | `5001` |
| Порт frontend dev | `5002`, прокси `/api` и `/socket.io` на `5001` |
| Production-сборка | `frontend-ts/dist`, раздаётся сервером на `5001` |
| Состояние backend | В памяти, сбрасывается при рестарте |
| Дефолтные данные | `admin / admin`, каналы `general` и `random` |
| Дефолтный язык | `ru`, но i18next определяет язык браузера |

### 3.3. Важные особенности для тестов

1. **Playwright по умолчанию использует `en-US`.** Приложение выберет английский язык, если в `localStorage.language` пусто. В конфиге нужно явно задать `locale: 'ru-RU'` для русского baseline.
2. **JWT хранится в `localStorage` под ключами `token` и `userName`.** Это позволяет готовить авторизованный контекст без UI-логина.
3. **Сервер не изолирует состояние.** Тесты не должны зависеть от количества каналов и сообщений, созданных другими тестами.
4. **Realtime-события приходят всем клиентам.** Для проверки нужны два browser context.
5. **`start-server` требует существующую директорию статики.** Перед запуском сервера нужен `frontend-ts/dist`.
6. **Нет серверной авторизации сокета** (в сервере стоит `TODO`). Это вне scope, но важно помнить при диагностике.

---

## 4. Целевая структура

```text
/
├── playwright.config.ts
├── tsconfig.e2e.json
├── package.json                  # + @playwright/test, scripts
├── e2e/
│   ├── fixtures/
│   │   └── test.ts               # расширенный test: user, authenticatedPage
│   ├── helpers/
│   │   ├── api.ts                # регистрация/логин/каналы/сообщения через API
│   │   ├── data.ts               # уникальные username/channel/message
│   │   ├── selects.ts            # локаторы и работа с каналами/модалками
│   │   └── texts.ts              # тексты ru/en для ассертов
│   └── tests/
│       ├── 01-auth.spec.ts
│       ├── 02-navigation.spec.ts
│       ├── 03-channels.spec.ts
│       ├── 04-messages.spec.ts
│       ├── 05-realtime.spec.ts
│       └── 06-i18n.spec.ts
├── test-results/                 # gitignore
└── playwright-report/            # gitignore
```

> `frontend-ts/` не меняется, кроме случаев, когда без минимального `data-testid` невозможно построить стабильный локатор. Такие изменения оформляются отдельным коммитом с обоснованием.

---

## 5. Этапы

### Этап 0. Baseline и подготовка

**Цель:** зафиксировать исходное состояние и убедиться, что приложение запускается без тестов.

**Действия:**

1. Убедиться, что ветка `test-baseline` создана от актуального `main`.
2. Выполнить чистую установку:
   ```bash
   npm ci
   npm run lint
   npm run build
   ```
3. Запустить production-сборку и пройти smoke вручную:
   ```bash
   make start
   ```
   Проверить: логин `admin/admin`, каналы, отправка сообщения, переключение языка.
4. Зафиксировать в плане фактические версии Node/npm и commit SHA.

**Критерии приёмки:**

- `npm ci`, `npm run lint`, `npm run build` проходят;
- приложение открывается на `http://localhost:5001`;
- ручной smoke подтверждает эталонное поведение.

**Коммит:** нет (только фиксация baseline).

---

### Этап 1. Установка Playwright и первый smoke-тест

**Цель:** получить рабочий `playwright test`, который сам поднимает production-сборку и проверяет доступность приложения.

**Действия:**

1. Установить зависимости в корень:
   ```bash
   npm i -D @playwright/test typescript @types/node
   npx playwright install chromium
   ```
2. Создать `playwright.config.ts`:

   ```ts
   import { defineConfig, devices } from '@playwright/test';

   const PORT = 5001;
   const baseURL = `http://localhost:${PORT}`;

   export default defineConfig({
     testDir: './e2e',
     outputDir: './test-results',
     fullyParallel: false,
     workers: 1,
     retries: process.env.CI ? 1 : 0,
     timeout: 30_000,
     expect: { timeout: 7_000 },
     reporter: [
       ['list'],
       ['html', { outputFolder: 'playwright-report', open: 'never' }],
     ],
     use: {
       baseURL,
       locale: 'ru-RU',
       trace: 'retain-on-failure',
       screenshot: 'only-on-failure',
       video: 'retain-on-failure',
     },
     projects: [
       { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
     ],
     webServer: {
       command: `npm run build && npx start-server --port ${PORT} --static ./frontend-ts/dist`,
       url: baseURL,
       reuseExistingServer: false,
       timeout: 180_000,
       stdout: 'pipe',
       stderr: 'pipe',
     },
   });
   ```

3. Создать `e2e/tests/00-smoke.spec.ts`:

   ```ts
   import { test, expect } from '@playwright/test';

   test('неавторизованный пользователь попадает на страницу входа', async ({ page }) => {
     await page.goto('/');
     await expect(page).toHaveURL(/\/login$/);
     await expect(page.getByRole('heading', { name: 'Войти' })).toBeVisible();
   });
   ```

4. Добавить скрипты в корневой `package.json`:

   ```json
   {
     "scripts": {
       "test": "npm run test:e2e",
       "test:e2e": "playwright test",
       "test:e2e:ui": "playwright test --ui",
       "test:e2e:headed": "playwright test --headed",
       "test:e2e:report": "playwright show-report"
     }
   }
   ```

5. Добавить в `.gitignore`:

   ```gitignore
   /test-results/
   /playwright-report/
   /blob-report/
   /playwright/.cache/
   ```

**Критерии приёмки:**

- `npm run test:e2e` из корня поднимает сервер и проходит smoke;
- повторный запуск не требует ручного старта приложения;
- в case падения создаются trace/screenshot;
- `npm run lint` и `npm run build` не сломаны.

**Коммит:** `test(e2e): add Playwright baseline setup`.

---

### Этап 2. Тестовый harness и изоляция данных

**Цель:** убрать дублирование и подготовить инфраструктуру для остальных сценариев.

**Действия:**

1. `e2e/helpers/data.ts`:

   ```ts
   const suffix = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

   export const uniqueUser = () => ({
     username: `e2e_${suffix()}`.slice(0, 20), // регистрация: 3–20 символов
     password: 'secret123',
   });

   export const uniqueChannel = (prefix = 'ch') =>
     `${prefix}_${suffix()}`.slice(0, 20); // канал: 3–20 символов
   ```

2. `e2e/helpers/api.ts` — подготовка данных через backend, чтобы не тратить время на UI-регистрацию в каждом тесте:

   ```ts
   import type { APIRequestContext } from '@playwright/test';

   export const signupViaApi = async (
     request: APIRequestContext,
     user: { username: string; password: string },
   ) => {
     const response = await request.post('/api/v1/signup', { data: user });
     if (!response.ok()) {
       throw new Error(`signup failed: ${response.status()} ${await response.text()}`);
     }
     return response.json() as Promise<{ token: string; username: string }>;
   };
   ```

3. `e2e/fixtures/test.ts` — расширенный `test`:

   - `user` — уникальный пользователь, созданный через API;
   - `authenticatedPage` — новый context с `token` и `userName` в `localStorage`;
   - `secondUser`/`secondPage` — для realtime-тестов.

   Инициализация авторизации:

   ```ts
   await context.addInitScript(
     ([token, userName]) => {
       localStorage.setItem('token', token);
       localStorage.setItem('userName', userName);
     },
     [user.token, user.username],
   );
   ```

4. `e2e/helpers/selects.ts` — локаторы:

   - канал: `page.locator('#channels-box li').filter({ hasText: name })`;
   - активный канал: `#channels-box button.btn-secondary`;
   - сообщения: `#messages-box`;
   - ввод сообщения: `#body`;
   - модалки: `getByRole('dialog')` + `getByRole('button', { name: ... })`.

5. `e2e/helpers/texts.ts` — тексты `ru`/`en`, чтобы не дублировать строки. Допускается импорт объектов из `frontend-ts/src/locales/ru/ru.ts` и `en/en.ts`.

**Критерии приёмки:**

- каждый тест получает уникального пользователя;
- авторизованный контекст не требует UI-логина;
- нет общих изменяемых данных между тестами;
- хелперы типизированы и не используют `any`;
- тесты не зависят от порядка выполнения.

**Коммит:** `test(e2e): add fixtures and test data helpers`.

---

### Этап 3. Авторизация и навигация

**Цель:** покрыть вход, регистрацию, выход, защищённые роуты и 404.

**Сценарии:**

| ID | Приоритет | Сценарий | Ожидание |
|---|---|---|---|
| AUTH-01 | P0 | Неавторизованный открывает `/` | Редирект на `/login` |
| AUTH-02 | P0 | Вход `admin/admin` | Переход на `/`, видны каналы и кнопка «Выйти» |
| AUTH-03 | P0 | Неверный пароль | Остаёмся на `/login`, поля подсвечены, токен не сохранён |
| AUTH-04 | P0 | Выход | Токен и `userName` удалены, редирект на `/login` |
| AUTH-05 | P0 | Перезагрузка после входа | Сессия сохраняется |
| AUTH-06 | P1 | Регистрация нового пользователя | Переход на `/`, токен сохранён |
| AUTH-07 | P1 | Валидация регистрации | Короткий username/password и несовпадение паролей показывают ошибки |
| AUTH-08 | P1 | Регистрация существующего пользователя | Ошибка `409`, пользователь не авторизован |
| NAV-01 | P1 | Неизвестный URL | Страница 404 |
| NAV-02 | P1 | Попытка открыть `/` после выхода | Редирект на `/login` |

**Особенности:**

- для AUTH-03 не привязываться к тексту toast: сейчас при неверных данных показывается «Ошибка соединения», хотя это UX-баг. Ассерт — на `is-invalid` и отсутствие токена.
- для AUTH-08 использовать уникального пользователя, созданного в тесте.
- AUTH-05 проверять через `page.reload()`.

**Критерии приёмки:**

- все P0-сценарии зелёные;
- тесты не используют фиксированные паузы;
- найденные баги описаны в `spec/test.findings.md` (создаётся по мере необходимости), но не исправляются в этом PR.

**Коммит:** `test(e2e): cover authentication and navigation`.

---

### Этап 4. Каналы

**Цель:** покрыть создание, переименование, удаление и ограничения каналов.

**Сценарии:**

| ID | Приоритет | Сценарий | Ожидание |
|---|---|---|---|
| CH-01 | P0 | Открыть чат | Видны `general` и `random` |
| CH-02 | P0 | Создать канал | Канал появляется в списке, становится активным, показан toast |
| CH-03 | P1 | Валидация создания | Имя короче 3 или длиннее 20 символов не создаётся |
| CH-04 | P1 | Дубликат имени | Показывается «Должно быть уникальным» |
| CH-05 | P0 | Переименовать канал | Старое имя исчезает, новое отображается в списке и заголовке |
| CH-06 | P0 | Удалить канал | Канал исчезает, активным становится `general` |
| CH-07 | P1 | Неудаляемые каналы | У `general` и `random` нет меню управления |
| CH-08 | P1 | Отмена модалки | Канал не создаётся/не меняется |

**Особенности:**

- имена каналов генерировать уникально;
- для меню использовать `getByRole('button', { name: /Управление каналом/ })` внутри `li` нужного канала;
- после удаления проверять именно активный канал, а не только отсутствие элемента.

**Критерии приёмки:**

- CRUD каналов покрыт;
- тесты не предполагают, что в списке есть только `general` и `random`;
- toast-сообщения проверяются через `getByRole('alert')` или текст, без ожидания фиксированного времени.

**Коммит:** `test(e2e): cover channel management`.

---

### Этап 5. Сообщения

**Цель:** покрыть отправку, отображение и фильтрацию сообщений по каналу.

**Сценарии:**

| ID | Приоритет | Сценарий | Ожидание |
|---|---|---|---|
| MSG-01 | P0 | Отправить сообщение | Текст появляется в `#messages-box`, поле очищается |
| MSG-02 | P1 | Пустое сообщение | Не отправляется, счётчик не меняется |
| MSG-03 | P1 | Сообщения разных каналов | В каждом канале видны только его сообщения |
| MSG-04 | P1 | Счётчик сообщений | В заголовке корректное число |
| MSG-05 | P2 | Спецсимволы и HTML | Текст отображается как текст, без выполнения разметки |
| MSG-06 | P2 | Profanity-фильтр | Запрещённое слово маскируется (если поведение стабильно) |

**Особенности:**

- для MSG-03 создать два уникальных канала и отправить по сообщению;
- не проверять порядок сообщений, если он не гарантирован контрактом;
- MSG-05 использовать строку вида `<script>alert(1)</script>` и проверять текстовое содержимое.

**Критерии приёмки:**

- отправка и отображение стабильны при нескольких прогонах;
- нет `waitForTimeout`;
- тест не зависит от сообщений, созданных другими тестами.

**Коммит:** `test(e2e): cover messages`.

---

### Этап 6. Realtime через Socket.IO

**Цель:** доказать, что события сервера доходят до второго клиента без перезагрузки.

**Сценарии:**

| ID | Приоритет | Сценарий | Ожидание |
|---|---|---|---|
| RT-01 | P0 | Пользователь A отправляет сообщение | Пользователь B видит его без reload |
| RT-02 | P1 | A создаёт канал | Канал появляется у B |
| RT-03 | P1 | A переименовывает канал | Новое имя появляется у B |
| RT-04 | P1 | A удаляет канал | Канал исчезает у B |
| RT-05 | P2 | B был в удалённом канале | B переключается на `general` |

**Особенности:**

- два браузерных контекста с разными пользователями в одном тесте;
- оба пользователя должны быть на одном канале;
- использовать `expect(...).toHaveText()` / `expect.poll()`, а не `waitForTimeout`;
- для RT-05 учитывать, что сейчас при удалении активного канала выставляется hardcoded `defaultChannel` с `id: '1'`. Если тест выявит расхождение с реальным id — зафиксировать как finding, не подгонять тест под баг.

**Критерии приёмки:**

- realtime-тесты стабильны при трёх последовательных запусках;
- нет гонок между отправкой и проверкой;
- тесты не используют один и тот же context для двух пользователей.

**Коммит:** `test(e2e): cover realtime events`.

---

### Этап 7. Локализация и базовый UX

**Цель:** покрыть переключатель языка, сохранение выбора и определение языка браузера.

**Сценарии:**

| ID | Приоритет | Сценарий | Ожидание |
|---|---|---|---|
| I18N-01 | P0 | Открыть приложение с `ru-RU` | Русские тексты, `<html lang="ru">` |
| I18N-02 | P0 | Переключить на English | Английские тексты, `<html lang="en">`, `localStorage.language = en` |
| I18N-03 | P1 | Перезагрузка после переключения | Язык сохраняется |
| I18N-04 | P1 | Открыть с `en-US` без сохранённого выбора | Английский интерфейс |
| I18N-05 | P1 | Переключатель на login/signup/404 | Доступен на всех страницах |
| I18N-06 | P2 | Клавиатурная доступность | Переключатель открывается и выбирается с клавиатуры |

**Особенности:**

- глобальный `locale: 'ru-RU'` в конфиге;
- для I18N-04 создать отдельный context с `locale: 'en-US'` и пустым `localStorage`;
- тексты брать из `texts.ts`, а не хардкодить в каждом тесте.

**Критерии приёмки:**

- переключение языка не требует reload;
- выбор сохраняется;
- `<html lang>` синхронизирован;
- тесты не падают из-за анимации dropdown.

**Коммит:** `test(e2e): cover localization`.

---

### Этап 8. CI, документация и стабилизация

**Цель:** включить тесты в обязательную проверку и сделать запуск понятным для команды.

**Действия:**

1. Добавить в `.github/workflows/ci.yml` после `Build`:

   ```yaml
   - name: Install Playwright browsers
     run: npx playwright install --with-deps chromium

   - name: Typecheck E2E
     run: npm run typecheck:e2e

   - name: E2E
     run: npm run test:e2e

   - name: Upload Playwright artifacts
     if: failure()
     uses: actions/upload-artifact@v4
     with:
       name: playwright-report
       path: |
         playwright-report/
         test-results/
       retention-days: 7
   ```

2. Добавить `tsconfig.e2e.json`:

   ```json
   {
     "compilerOptions": {
       "target": "ES2022",
       "module": "ESNext",
       "moduleResolution": "Bundler",
       "strict": true,
       "noEmit": true,
       "skipLibCheck": true,
       "types": ["node", "@playwright/test"]
     },
     "include": ["playwright.config.ts", "e2e/**/*.ts"]
   }
   ```

3. Добавить скрипт:

   ```json
   {
     "scripts": {
       "typecheck:e2e": "tsc -p tsconfig.e2e.json --noEmit"
     }
   }
   ```

4. Добавить цель в `Makefile`:

   ```make
   e2e:
   	@echo "Running Playwright E2E..."
   	@npm run test:e2e
   ```

5. Обновить `README.md`: как установить браузер, как запустить тесты, где смотреть отчёт.

6. Прогнать набор три раза подряд, устранить flaky-тесты.

7. Зафиксировать в плане итоговый статус и найденные баги.

**Критерии приёмки:**

- CI зелёный на чистом runner;
- при падении доступны HTML-отчёт, trace и screenshot;
- `npm run typecheck:e2e` проходит;
- `npm run lint` и `npm run build` не затронуты;
- время E2E в CI — ориентир до 5 минут после установки зависимостей.

**Коммит:** `ci: run Playwright e2e tests`.

---

## 6. Матрица покрытия по этапам

| Этап | Файлы тестов | Кол-во сценариев | Приоритет |
|---|---|---:|---|
| 0 | — | 0 | Подготовка |
| 1 | `00-smoke.spec.ts` | 1 | P0 |
| 2 | — | 0 | Инфраструктура |
| 3 | `01-auth.spec.ts`, `02-navigation.spec.ts` | 10 | P0/P1 |
| 4 | `03-channels.spec.ts` | 8 | P0/P1 |
| 5 | `04-messages.spec.ts` | 6 | P0/P1/P2 |
| 6 | `05-realtime.spec.ts` | 5 | P0/P1/P2 |
| 7 | `06-i18n.spec.ts` | 6 | P0/P1/P2 |
| 8 | CI + docs | — | Инфраструктура |

Итого: **36 сценариев**, из них P0 — 14, P1 — 18, P2 — 4.

---

## 7. Правила написания тестов

1. **Никаких `waitForTimeout`.** Только web-first assertions (`toHaveText`, `toHaveURL`, `toBeVisible`) и `expect.poll`.
2. **Никаких CSS-классов Bootstrap** в локаторах. Только роли, доступные имена, текст, стабильные ID. Единственное согласованное исключение — `#channels-box button.btn-secondary` для активного канала (см. журнал этапа 4).
3. **Один тест — одна проверяемая история.** Подготовка данных — через API, проверка — через UI.
4. **Тесты независимы.** Нельзя полагаться на то, что предыдущий тест создал канал или сообщение.
5. **Данные уникальны.** Username и channel name генерируются с timestamp/random и укладываются в лимиты 3–20 символов.
6. **Realtime — только два контекста.** Не переиспользовать один `page` для двух пользователей.
7. **Не мокать REST и Socket.IO.** Это противоречит цели E2E.
8. **Падающий тест не «лечится» retry.** Retry — только страховка в CI; flaky-тест должен быть исправлен.
9. **Найденный баг приложения не исправляется в тестовом PR.** Он фиксируется в `spec/test.findings.md` или issue, тест либо отмечается `test.fixme` с ссылкой, либо проверяет текущее поведение осознанно.
10. **Секреты не используются.** Только локальные `admin/admin` и сгенерированные тестовые пользователи.

---

## 8. Риски и меры

| Риск | Влияние | Мера |
|---|---|---|
| Общее состояние backend в памяти | Тесты влияют друг на друга | `workers: 1`, уникальные данные, независимые сценарии |
| Socket.IO события приходят асинхронно | Flaky realtime-тесты | `expect.poll`, web-first assertions, trace |
| `npm run build` внутри `webServer` | Долгий старт | Таймаут 180 с, сборка один раз, при необходимости вынести build в отдельный шаг |
| Занят порт `5001` | Тесты не стартуют | `make clean` перед запуском, явная ошибка Playwright |
| Playwright по умолчанию `en-US` | Русские тексты не находятся | Глобальный `locale: 'ru-RU'` |
| Анимации Bootstrap | Элементы ещё не кликабельны | Playwright auto-wait, без ручных пауз |
| Hardcoded `defaultChannel.id = '1'` | Ложные ожидания после удаления канала | Не опираться на id, проверять имя/видимость |
| Новые зависимости ломают `npm audit` | CI падает на audit | Проверить audit после установки, зафиксировать версии |
| Долгий CI | Замедление PR | Только Chromium, один воркер, кэш браузеров при необходимости |

---

## 9. Порядок выполнения и коммиты

```text
0. baseline            → без коммита
1. Playwright setup    → test(e2e): add Playwright baseline setup
2. harness             → test(e2e): add fixtures and test data helpers
3. auth + navigation   → test(e2e): cover authentication and navigation
4. channels            → test(e2e): cover channel management
5. messages            → test(e2e): cover messages
6. realtime            → test(e2e): cover realtime events
7. i18n                → test(e2e): cover localization
8. CI + docs           → ci: run Playwright e2e tests
```

После каждого этапа:

```bash
npm run typecheck:e2e
npm run test:e2e
npm run lint
npm run build
```

---

## 10. Критерии готовности всего плана

- [ ] Playwright установлен в корне, браузер Chromium устанавливается одной командой.
- [ ] `npm run test:e2e` из чистого checkout поднимает стек и проходит все тесты.
- [ ] Покрыты P0-сценарии: вход, выход, регистрация, каналы, сообщения, realtime, язык.
- [ ] Набор стабилен: три последовательных прогона без flaky.
- [ ] Нет `waitForTimeout` и CSS-локаторов на классы Bootstrap.
- [ ] Тесты не зависят от порядка и не делят изменяемые данные.
- [ ] При падении сохраняются trace, screenshot, video и HTML-отчёт.
- [ ] CI запускает E2E и typecheck, артефакты загружаются при падении.
- [ ] `README.md` и `Makefile` содержат команды запуска.
- [ ] Найденные баги приложения задокументированы, но не смешаны с тестовым PR.
- [ ] `npm run lint` и `npm run build` остаются зелёными.

---

## 11. Что сознательно не делаем сейчас

- не добавляем Vitest и unit-тесты — это отдельный трек;
- не тестируем backend напрямую;
- не запускаем Firefox/WebKit;
- не делаем visual regression;
- не настраиваем мобильные проекты;
- не рефакторим приложение ради тестируемости;
- не добавляем `data-testid` массово;
- не исправляем баги, найденные первыми прогонами, в рамках тестового PR.

---

## 12. Открытые вопросы к review

1. Согласовать, что `npm test` в корне начинает означать E2E, а не заглушку.
2. Согласовать production-сборку как единственный режим E2E (без `vite dev`).
3. Согласовать `workers: 1` и последовательный запуск как осознанную плату за in-memory backend.
4. Решить, нужен ли `typecheck:e2e` отдельным шагом CI или достаточно компиляции Playwright.
5. Решить судьбу найденных UX-багов: отдельные issue или `test.fixme` с ссылкой.

---

## 13. Журнал выполнения

### 2026-12-10 — этапы 0–1

- Ветка реализации `dev-tests-2026` создана от актуального `main` (`8ad8e70`).
- Локальная среда: Node.js `26.15.0`, npm `11.21.3` (по `.nvmrc`).
- Этап 0: `npm ci`, `npm run lint`, `npm run build` — успешно; `npm audit --audit-level=high` — 0 уязвимостей в корне и `frontend-ts`.
- Smoke backend: `GET /` → `200`, `POST /api/v1/login` (`admin/admin`) → `200`.
- Этап 1: установлены `@playwright/test@1.65.2`, `typescript@7.0.2`, `@types/node@26.6.12`; Chromium установлен через `npx playwright install chromium`.
- Добавлены `playwright.config.ts`, `e2e/tests/00-smoke.spec.ts`, скрипты `test:e2e*` и записи в `.gitignore`.
- Проверка: `npm run test:e2e` — 1 passed; `npm run lint` — успешно.

### 2026-12-10 — этап 2

- Добавлены `e2e/helpers/data.ts`, `e2e/helpers/api.ts`, `e2e/helpers/selects.ts`, `e2e/helpers/texts.ts`, `e2e/fixtures/test.ts`.
- Фикстуры `user`, `secondUser`, `authenticatedPage`, `secondPage` создают уникального пользователя через API и авторизуют контекст через `localStorage` без UI-логина.
- API-хелперы покрывают регистрацию, логин, создание/удаление канала и отправку сообщения; ошибки API выбрасываются с HTTP-статусом и телом ответа.
- Локаторы вынесены в `selects.ts`, тексты берутся из `frontend-ts/src/locales` через `texts.ts`.
- Проверка harness временным тестом: `authenticatedPage` открывает чат, `secondPage` работает в отдельном контексте, канал, созданный через API, виден после reload — 2 passed (временный тест удалён после проверки).
- `npm run test:e2e` — 1 passed (smoke); ad-hoc `tsc --noEmit` для конфига, фикстур и хелперов — успешно.

### 2026-12-11 — этап 3

- Добавлены `e2e/helpers/auth.ts`, `e2e/tests/01-auth.spec.ts`, `e2e/tests/02-navigation.spec.ts`.
- Покрыты AUTH-01…AUTH-08 и NAV-01…NAV-02: редирект неавторизованного, вход `admin/admin`, неверный пароль, выход, сохранение сессии после reload, регистрация, ошибки валидации, повторная регистрация (409), 404 и защита корневого маршрута после выхода.
- Проверки опираются на роли, ID полей и тексты из `texts.ts`; фиксированных пауз нет.
- `npm run test:e2e` — 11 passed, два последовательных прогона подряд; `npm run lint` — успешно; ad-hoc `tsc --noEmit` для всех e2e-файлов — успешно.

### 2026-12-11 — этап 4

- Добавлены `e2e/helpers/channels.ts`, `e2e/tests/03-channels.spec.ts`; расширены локаторы каналов и модалок в `e2e/helpers/selects.ts`.
- Покрыты CH-01…CH-08: наличие `general`/`random`, создание с активацией и toast, валидация длины 3–20, дубликат имени, переименование списка и заголовка, удаление с переключением на `general`, отсутствие меню у неудаляемых каналов и отмена модалок создания/переименования.
- Подготовка каналов для rename/delete/cancel выполняется через API, проверка — через UI; имена уникальны, тесты не предполагают, что в списке только `general` и `random`.
- Селекторы меню используют роли и тексты; acknowledged-исключение — `#channels-box button.btn-secondary` для активного канала из этапа 2.
- `npm run test:e2e` — 19 passed, два последовательных прогона подряд (9.5 с и 14.8 с).
- По замечанию review в CH-04 добавлено ожидание появления канала после UI-логина; повторный прогон — 19 passed (9.7 с). `npm run lint` и ad-hoc `tsc --noEmit` — успешно.
- Создан `spec/test.findings.md`: зафиксированы два UX-бага с toast «Ошибка соединения» при неверном пароле и при валидации канала; тесты намеренно не проверяют текст этих toast.

### 2026-12-11 — этап 5

- Добавлены `e2e/helpers/messages.ts`, `e2e/tests/04-messages.spec.ts`.
- Покрыты MSG-01…MSG-06: отправка и очистка поля, пустое и пробельное сообщение, изоляция сообщений по каналам, счётчик с русскими формами множественного числа, экранирование HTML и маскировка profanity-фильтром.
- Каналы для тестов создаются через API, сообщения для MSG-03 — тоже через API; проверки выполняются через UI. Имена каналов и тела сообщений уникальны.
- `npm run test:e2e` — 25 passed, два последовательных прогона подряд (11.9 с и 12.1 с); `npm run lint` — успешно; ad-hoc `tsc --noEmit` для всех e2e-файлов — успешно.
- Новых багов приложения на этапе 5 не найдено; profanity-фильтр ведёт себя стабильно.

### 2026-12-11 — этап 6

- Добавлен `e2e/tests/05-realtime.spec.ts`.
- Покрыты RT-01…RT-05: сообщение от A к B, создание/переименование/удаление канала у второго клиента без reload, переключение B на `general` после удаления активного канала.
- Используются два независимых контекста (`authenticatedPage` и `secondPage`) с разными пользователями; перед действиями A оба клиента дожидаются загрузки чата. Проверки только web-first assertions, без `waitForTimeout`.
- `npm run test:e2e` — 30 passed, три последовательных прогона подряд (16.4 с, 16.0 с, 17.1 с); `npm run lint` — успешно; ad-hoc `tsc --noEmit` для всех e2e-файлов — успешно.
- RT-05 проверяет активный канал по имени `general`, а не по id. При текущем сервере `general.id === '1'`; зависимость приложения от hardcoded id зафиксирована как FIND-03 и вынесена в отдельный PR/issue.

### 2026-12-11 — этап 7

- Добавлены `e2e/helpers/language.ts`, `e2e/tests/06-i18n.spec.ts`.
- Покрыты I18N-01…I18N-06: русский интерфейс при `ru-RU`, переключение на English без reload, сохранение языка после перезагрузки, определение `en-US` без сохранённого выбора, доступность переключателя на login/signup/404 и переключение с клавиатуры; во всех сценариях переключения проверяется запись `localStorage.language`.
- Для I18N-04 создаётся отдельный контекст с `locale: 'en-US'` и пустым `localStorage`; тексты берутся из `texts.ts`, названия языков и ключ хранения — из `frontend-ts/src/locales/languages.ts`.
- `npm run test:e2e` — 36 passed, два последовательных прогона подряд (18.4 с и 18.0 с); `npm run lint` — успешно; ad-hoc `tsc --noEmit` для всех e2e-файлов — успешно.
- Новых багов приложения на этапе 7 не найдено; `<html lang>` синхронизируется, выбор языка сохраняется.

### 2026-12-11 — этап 8

- В `.github/workflows/ci.yml` после шага `Build` добавлены установка Chromium, `npm run typecheck:e2e`, `npm run test:e2e` и загрузка `playwright-report/` и `test-results/` артефактом при падении (retention 7 дней).
- Добавлены `tsconfig.e2e.json` и скрипт `npm run typecheck:e2e`; в `Makefile` добавлена цель `e2e`; в `README.md` описаны установка браузера, запуск тестов, просмотр отчёта и путь артефактов.
- `npm run typecheck:e2e`, `npm run lint` и `npm run build` — успешно.
- `npm run test:e2e` — 36 passed, три последовательных прогона подряд (18.4 с, 18.7 с, 18.2 с). Flaky-тестов не выявлено.
- Итоговый набор: 36 сценариев (P0 — 14, P1 — 18, P2 — 4) в 7 spec-файлах, только Chromium, один воркер.
- Найденные баги приложения: FIND-01 и FIND-02 (некорректный toast «Ошибка соединения»), FIND-03 (hardcoded `defaultChannel.id = '1'`). Все три вне scope тестового PR; тесты проверяют текущее стабильное поведение.
- CI-прогон на GitHub ещё не выполнялся: ветка не запушена. Зелёный статус на чистом runner нужно подтвердить после push.
- По review уточнены README (`--with-deps` для установки Chromium) и §7 плана (согласованное исключение `#channels-box button.btn-secondary`). `npm audit --audit-level=high` в корне и в `frontend-ts` — 0 уязвимостей.
