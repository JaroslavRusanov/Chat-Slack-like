# План добавления переключателя языка `Chat-Slack-like`

## Метаданные

- **Репозиторий:** `Chat-Slack-like`
- **Ветка:** `language-changer` (создана от `doc-history-2026`, HEAD на момент составления: `314501e`)
- **Дата составления:** 2026-12-10
- **Статус:** реализовано и проверено 2026-12-10 (см. раздел 12)
- **Роль:** architect
- **Целевая ветка:** `language-changer`

---

## 1. Цель и границы

### Цель

Дать пользователю возможность менять язык интерфейса между `ru` и `en`:

- переключатель доступен на всех страницах, включая `login`, `signup`, `not found` и чат;
- смена языка применяется сразу, без перезагрузки страницы;
- выбранный язык сохраняется между сессиями;
- при первом визите язык определяется по браузеру, а при отсутствии поддержки используется `ru`;
- выбор языка не влияет на данные чата (каналы, сообщения, имена пользователей).

### Что уже есть

- `i18next` + `react-i18next` подключены;
- ресурсы `ru` и `en` лежат в `../../frontend-ts/src/locales`;
- все ключевые тексты уже обёрнуты в `t(...)`;
- `fallbackLng: 'ru'`;
- переключателя языка в UI нет: `changeLanguage` в коде не используется.

### Вне scope

- перевод пользовательского контента и названий каналов;
- серверная локализация и локализация сообщений об ошибках API;
- добавление новых языков, кроме `ru` и `en` (структура должна позволять добавить третий язык без переписывания);
- locale-префиксы в URL (`/en/...`), SEO и `hreflang`;
- синхронизация языка между вкладками через событие `storage`;
- добавление `i18next-browser-languagedetector`;
- добавление тестового фреймворка (Vitest/Jest) в рамках этой feature;
- изменение текущего default-языка `ru`.

---

## 2. Требования к поведению

| Сценарий | Ожидаемое поведение |
|---|---|
| Первый визит, `localStorage.language` пуст, браузер `en-US` | интерфейс на `en`, `<html lang="en">` |
| Первый визит, `localStorage.language` пуст, браузер `ru-RU` | интерфейс на `ru`, `<html lang="ru">` |
| Первый визит, браузер `de-DE` или `uk-UA` | fallback на `ru` |
| В `localStorage.language` лежит `en`, браузер `ru-RU` | интерфейс на `en` (сохранённый выбор важнее браузера) |
| В `localStorage.language` лежит мусор (`xx`, `en-US`, `''`) | невалидное значение игнорируется; берётся браузер, затем `ru` |
| Пользователь выбрал `en` | все тексты сразу на `en`, `localStorage.language = 'en'`, `<html lang="en">` |
| Перезагрузка страницы после выбора | язык остаётся выбранным |
| Ошибка записи в `localStorage.language` (например, `setItem` бросает исключение) | приложение не падает; язык меняется в рамках сессии |
| Страницы `login`, `signup`, `*`, `/` | переключатель виден во всех случаях |
| Мобильная ширина | navbar не ломается, переключатель и кнопка «Выйти» не перекрываются |
| Клавиатура | переключатель доступен и управляется с клавиатуры |

---

## 3. Текущее состояние

### 3.1. Инициализация i18n

`../../frontend-ts/src/locales/i18n.ts`:

```ts
void i18next
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ru',
    debug: true,
    interpolation: { escapeValue: false },
  });
```

Проблемы:

- нет явного `lng`, поэтому фактический язык зависит от внутреннего разрешения i18next и fallback;
- нет списка поддерживаемых языков;
- нет сохранения выбора;
- нет синхронизации атрибута `lang` у `<html>`.

### 3.2. Navbar

`../../frontend-ts/src/App.tsx` содержит:

```tsx
<nav className="shadow-sm navbar navbar-expand-lg navbar-light bg-white">
  <div className="container">
    <Link className="navbar-brand" to="/">Hexlet Chat</Link>
    <AuthButton />
  </div>
</nav>
```

`AuthButton` рендерится только для авторизованного пользователя, поэтому на `login`/`signup` справа сейчас пусто. Переключатель должен быть виден всегда.

### 3.3. HTML

`../../frontend-ts/index.html` содержит `<html class="h-100" lang="en">`. Статический `lang="en"` не совпадает с fallback `ru` и должен синхронизироваться с реальным языком.

### 3.4. Версии i18n

`../../frontend-ts/package.json`:

```text
i18next        ^27.0.0
react-i18next  ^18.0.0
```

Важно: в текущем рабочем дереве `node_modules` устарел (`i18next@26.7.2`, `react-i18next@17.1.13`, `npm ls` показывает `invalid`). Перед началом работы обязателен `npm ci` из корня. Это не относится к feature, но без чистой установки проверки будут недостоверными.

---

## 4. Архитектурные решения (ADR)

### 4.1. Без нового пакета-детектора

**Решение:** не добавлять `i18next-browser-languagedetector`.

Причины:

- поддерживается два языка;
- нужна простая логика: `localStorage` → `navigator.languages` → `ru`;
- детектор добавляет зависимость и собственный набор настроек ради ~20 строк кода;
- правило проекта — избегать лишних зависимостей.

### 4.2. Единый источник списка языков

**Решение:** новый модуль `../../frontend-ts/src/locales/languages.ts` хранит:

- `SUPPORTED_LANGUAGES`;
- тип `Language`;
- `DEFAULT_LANGUAGE`;
- ключ и безопасные read/write для `localStorage`;
- нормализацию кода языка;
- определение начального языка.

Причины:

- компонент и инициализация i18n используют один список;
- добавление третьего языка — изменение одной константы и файла ресурсов;
- чистые функции можно покрыть тестами, когда в проекте появится тестовая инфраструктура.

### 4.3. Ключ хранения — `language`

**Решение:** хранить выбор в `localStorage` под ключом `language`.

Причины:

- ключ читаемый и не конфликтует с `token`/`userName`;
- детектор не используется, поэтому стандартный `i18nextLng` не обязателен;
- ключ вынесен в константу, при необходимости легко мигрировать.

### 4.4. Сохраняем только явный выбор

**Решение:** записывать в `localStorage` только при действии пользователя, а не при автоматическом определении.

Причины:

- браузерный язык может измениться, и при отсутствии явного выбора разумно следовать браузеру;
- явный выбор пользователя всегда имеет приоритет.

### 4.5. Переключатель в глобальном navbar

**Решение:** разместить компонент в `App.tsx` рядом с `AuthButton`, а не внутри `Chat` или страниц логина.

Причины:

- navbar общий для всех маршрутов;
- переключатель доступен до авторизации;
- не дублируется в четырёх местах.

### 4.6. Runtime-переключение без URL-префиксов

**Решение:** не менять маршруты и не добавлять `/:lang`.

Причины:

- приложение — SPA без SSR/SEO-требований;
- текущая маршрутизация и ссылки остаются нетронутыми;
- риск регрессии минимален.

### 4.7. Нативные названия языков — константа, а не перевод

**Решение:** `Русский` и `English` хранить в компоненте/модуле как `LANGUAGE_NAMES`, а в ресурсы добавлять только подпись переключателя (`Язык интерфейса` / `Interface language`).

Причины:

- названия языков — имена собственные и обычно не переводятся;
- не нужно дублировать `Русский` в обоих файлах локалей;
- проще добавлять новые языки.

---

## 5. Целевая структура изменений

| Файл | Действие | Назначение |
|---|---|---|
| `../../frontend-ts/src/locales/languages.ts` | создать | Константы языков, тип, нормализация, чтение/запись `localStorage`, выбор начального языка |
| `../../frontend-ts/src/locales/i18n.ts` | изменить | `lng`, `supportedLngs`, `fallbackLng`, экспорт `changeLanguage`, синхронизация `<html lang>` |
| `../../frontend-ts/src/components/LanguageSwitcher/LanguageSwitcher.tsx` | создать | Dropdown-переключатель на Bootstrap |
| `../../frontend-ts/src/App.tsx` | изменить | Подключить переключатель в navbar, выровнять правую группу |
| `../../frontend-ts/src/locales/en/en.ts` | изменить | Ключ `languageSwitcher.label` |
| `../../frontend-ts/src/locales/ru/ru.ts` | изменить | Ключ `languageSwitcher.label` |
| `../../frontend-ts/index.html` | изменить | Статический `lang="ru"` как безопасный default до инициализации i18n |

Новые зависимости и изменения `../../package-lock.json` **не требуются**.

---

## 6. Этапы

### Этап 0. Preflight

**Задачи:**

1. Убедиться, что ветка создана и рабочее дерево содержит только этот план:
   ```bash
   git status --short --branch
   ```
2. Привести `node_modules` в соответствие с lockfile:
   ```bash
   npm ci
   ```
   `postinstall` выполнит `npm ci` во `frontend-ts`.
3. Проверить baseline:
   ```bash
   cd frontend-ts
   npm run lint
   npm run build
   ```
4. Зафиксировать текущее поведение: при пустом `localStorage` открыть `/login` и `/` и проверить, что интерфейс рендерится без ошибок.

**Критерий:** `npm ls i18next react-i18next` не показывает `invalid`; lint и build зелёные; рабочее дерево чистое, кроме плана.

**Коммит:** без изменений кода.

---

### Этап 1. Ядро выбора и сохранения языка

**Файлы:**

- `../../frontend-ts/src/locales/languages.ts` (новый);
- `../../frontend-ts/src/locales/i18n.ts`;
- `../../frontend-ts/index.html`.

**Задачи:**

1. Создать `languages.ts`:

   ```ts
   export const SUPPORTED_LANGUAGES = ['ru', 'en'] as const;
   export type Language = (typeof SUPPORTED_LANGUAGES)[number];

   export const DEFAULT_LANGUAGE: Language = 'ru';
   export const LANGUAGE_STORAGE_KEY = 'language';

   export const LANGUAGE_NAMES: Record<Language, string> = {
     ru: 'Русский',
     en: 'English',
   };

   export const isLanguage = (value: string | null | undefined): value is Language =>
     value !== null
     && value !== undefined
     && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

   // 'en-US' -> 'en', 'xx' -> null
   export const normalizeLanguage = (value: string | null | undefined): Language | null => {
     if (!value) return null;
     const base = value.trim().toLowerCase().split('-')[0];
     return isLanguage(base) ? base : null;
   };

   export const getStoredLanguage = (): string | null => {
     if (typeof window === 'undefined') return null;
     try {
       return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
     } catch {
       return null;
     }
   };

   export const storeLanguage = (language: Language): void => {
     if (typeof window === 'undefined') return;
     try {
       window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
     } catch {
       // localStorage может быть недоступен — выбор действует до перезагрузки
     }
   };

   const getBrowserLanguages = (): string[] => {
     if (typeof navigator === 'undefined') return [];
     if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
       return [...navigator.languages];
     }
     return navigator.language ? [navigator.language] : [];
   };

   export const getInitialLanguage = (): Language => {
     const stored = normalizeLanguage(getStoredLanguage());
     if (stored) return stored;

     for (const candidate of getBrowserLanguages()) {
       const language = normalizeLanguage(candidate);
       if (language) return language;
     }

     return DEFAULT_LANGUAGE;
   };
   ```

2. Обновить `i18n.ts`:

   ```ts
   import i18next from 'i18next';
   import { initReactI18next } from 'react-i18next';
   import resources from './index';
   import {
     DEFAULT_LANGUAGE,
     SUPPORTED_LANGUAGES,
     getInitialLanguage,
     normalizeLanguage,
     storeLanguage,
   } from './languages';
   import type { Language } from './languages';

   const initialLanguage = getInitialLanguage();

   export const syncDocumentLanguage = (language: string): void => {
     if (typeof document === 'undefined') return;
     document.documentElement.lang = normalizeLanguage(language) ?? DEFAULT_LANGUAGE;
   };

   i18next.on('languageChanged', syncDocumentLanguage);
   syncDocumentLanguage(initialLanguage);

   void i18next
     .use(initReactI18next)
     .init({
       resources,
       lng: initialLanguage,
       supportedLngs: [...SUPPORTED_LANGUAGES],
       fallbackLng: DEFAULT_LANGUAGE,
       debug: true,
       interpolation: { escapeValue: false },
     });

   export const changeLanguage = async (language: Language): Promise<void> => {
     await i18next.changeLanguage(language);
     storeLanguage(language);
   };

   export default i18next;
   ```

   Требования к реализации:

   - `changeLanguage` сохраняет язык **после** успешной смены;
   - `languageChanged` обновляет `document.documentElement.lang`;
   - `changeLanguage` не должен падать при ошибке записи в `localStorage`;
   - `debug: true` можно оставить как есть — это не часть feature.

3. В `../../frontend-ts/index.html` заменить `lang="en"` на `lang="ru"` как безопасный статический default до выполнения JS.

**Критерий:**

- при пустом `localStorage` начальный язык соответствует браузеру (для `en-*` — `en`, иначе `ru`);
- при `localStorage.language = 'en'` начальный язык `en`;
- при `localStorage.language = 'xx'` приложение выбирает браузер/`ru`;
- в консоли нет ошибок инициализации i18n;
- `document.documentElement.lang` совпадает с текущим языком.

**Коммит:** `feat(i18n): add language resolution and persistence`

---

### Этап 2. UI-переключатель и интеграция в navbar

**Файлы:**

- `../../frontend-ts/src/components/LanguageSwitcher/LanguageSwitcher.tsx` (новый);
- `../../frontend-ts/src/App.tsx`;
- `../../frontend-ts/src/locales/en/en.ts`;
- `../../frontend-ts/src/locales/ru/ru.ts`.

**Задачи:**

1. Добавить ключи локализации.

   `en.ts`:

   ```ts
   languageSwitcher: {
     label: 'Interface language',
   },
   ```

   `ru.ts`:

   ```ts
   languageSwitcher: {
     label: 'Язык интерфейса',
   },
   ```

2. Создать `LanguageSwitcher.tsx` на `react-bootstrap`:

   ```tsx
   import { Button, Dropdown } from 'react-bootstrap';
   import { useTranslation } from 'react-i18next';
   import {
     DEFAULT_LANGUAGE,
     LANGUAGE_NAMES,
     SUPPORTED_LANGUAGES,
     normalizeLanguage,
   } from '../../locales/languages';
   import type { Language } from '../../locales/languages';
   import { changeLanguage } from '../../locales/i18n';

   const LanguageSwitcher = () => {
     const { t, i18n } = useTranslation();
     const current = normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? DEFAULT_LANGUAGE;
     const label = `${t('languageSwitcher.label')}: ${LANGUAGE_NAMES[current]}`;

     const handleSelect = (language: Language) => {
       if (language === current) return;
       void changeLanguage(language).catch((error: unknown) => {
         console.error(error);
       });
     };

     return (
       <Dropdown align="end">
         <Dropdown.Toggle
           as={Button}
           variant="link"
           className="text-decoration-none px-2"
           aria-label={label}
         >
           {current.toUpperCase()}
         </Dropdown.Toggle>
         <Dropdown.Menu>
           {SUPPORTED_LANGUAGES.map((language) => (
             <Dropdown.Item
               key={language}
               active={language === current}
               onClick={() => handleSelect(language)}
             >
               {LANGUAGE_NAMES[language]}
             </Dropdown.Item>
           ))}
         </Dropdown.Menu>
       </Dropdown>
     );
   };

   export default LanguageSwitcher;
   ```

   Требования:

   - текущий язык виден в toggle (`RU` / `EN`);
   - `aria-label` содержит переведённую подпись и название текущего языка;
   - пункты показывают нативные названия (`Русский`, `English`);
   - активный пункт помечен;
   - повторный выбор текущего языка не пишет лишний раз в `localStorage`;
   - переключение доступно с клавиатуры (поведение Bootstrap `Dropdown`);
   - компонент не использует `dangerouslySetInnerHTML`.

3. Подключить переключатель в `App.tsx`:

   ```tsx
   import LanguageSwitcher from './components/LanguageSwitcher/LanguageSwitcher';
   ```

   ```tsx
   <div className="container">
     <Link className="navbar-brand" to="/">Hexlet Chat</Link>
     <div className="d-flex align-items-center gap-2 ms-auto">
       <LanguageSwitcher />
       <AuthButton />
     </div>
   </div>
   ```

   Требования:

   - переключатель отображается на `login`, `signup`, `not found` и в чате;
   - при неавторизованном пользователе (`AuthButton` возвращает `false`) правый блок не разваливается;
   - на узком экране navbar остаётся в одну строку без горизонтального скролла.

**Критерий:**

- переключатель виден на всех маршрутах;
- смена `ru ↔ en` сразу обновляет navbar, формы, чат, модальные окна и уведомления;
- выбранный язык сохраняется в `localStorage.language` и переживает reload;
- `<html lang>` обновляется;
- lint и build проходят.

**Коммит:** `feat(ui): add language switcher to navbar`

---

### Этап 3. Проверка, edge cases и полировка

**Файлы:** только те, где обнаружены дефекты. Не расширять scope.

**Задачи:**

1. Проверить нормализацию кодов:
   - `en`, `en-US`, `EN-us` → `en`;
   - `ru`, `ru-RU` → `ru`;
   - `de-DE`, `uk-UA`, `xx`, `''`, `null` → fallback.
2. Проверить ошибку записи в `localStorage.language`:
   - в DevTools подменить `Storage.prototype.setItem` так, чтобы запись ключа `language` бросала исключение;
   - приложение не должно падать, смена языка должна работать в рамках сессии.
3. Проверить, что переключение не ломает:
   - формы `login`/`signup` и их ошибки валидации;
   - модальные окна `add`/`rename`/`remove`;
   - `toastify`-уведомления;
   - plural-формы `chatBox.messages` для `ru` (`_one/_few/_many`) и `en` (`_one/_other`);
   - realtime-события и активный канал.
4. Проверить мобильную версию (например, 375 px): navbar не переполняется, dropdown не уходит за экран.
5. Проверить клавиатурную навигацию: `Tab` до переключателя, `Enter`/`Space`, стрелки в меню, `Esc`.
6. Проверить, что после смены языка сообщения и названия каналов не переводятся и не меняются.

**Известное ограничение:** уже показанные `toastify`-уведомления и уже отображённые ошибки валидации могут остаться на старом языке до следующего события. Это допустимо и не требует принудительной перерисовки всех уведомлений.

**Критерий:** все пункты QA из раздела 7 пройдены; новых ошибок в консоли нет.

**Коммит:** только если были правки: `fix(i18n): polish language switcher edge cases`

---

## 7. Проверки

### 7.1. Обязательные команды

```bash
cd frontend-ts
npm run lint
npm run build
```

### 7.2. Ручной QA

| # | Шаг | Ожидание |
|---|---|---|
| 1 | Очистить `localStorage`, выставить браузер `en-US`, открыть `/login` | интерфейс на `en`, toggle `EN`, `<html lang="en">` |
| 2 | Переключить на `Русский` | тексты сразу на `ru`, `localStorage.language = 'ru'`, `<html lang="ru">` |
| 3 | Перезагрузить страницу | интерфейс остаётся на `ru` |
| 4 | Переключить на `English`, перезагрузить | интерфейс остаётся на `en` |
| 5 | Вручную записать `localStorage.language = 'xx'`, перезагрузить | fallback на браузер/`ru`, без падения |
| 6 | Открыть `/signup` и `*` (несуществующий маршрут) | переключатель виден, смена языка работает |
| 7 | Войти как `admin/admin`, открыть чат | navbar, каналы, сообщения, ввод и модальные окна переводятся |
| 8 | Отправить сообщение, создать/переименовать/удалить канал | realtime работает, язык не влияет на данные |
| 9 | Проверить `{{count}} сообщений` при 1, 2, 5 сообщениях на `ru` и `en` | корректные plural-формы |
| 10 | Открыть DevTools Console | нет ошибок i18n, React и Bootstrap |
| 11 | Мобильная ширина 375 px | navbar не ломается, dropdown доступен |
| 12 | Пройти переключатель с клавиатуры | фокус виден, меню открывается/закрывается |

### 7.3. Проверка исходников

```bash
# в коде не должно остаться захардкоженных переключений языка
grep -R "changeLanguage\|language" frontend-ts/src --include=*.ts --include=*.tsx

# ключ должен использоваться только через константу
grep -R "language" frontend-ts/src/locales
```

---

## 8. Риски и митигация

| Риск | Вероятность | Влияние | Митигация |
|---|---|---|---|
| Устаревший `node_modules` даёт ложные результаты проверок | высокая | medium | `npm ci` на этапе 0 |
| i18next 27 / react-i18next 18 изменили поведение `resolvedLanguage` | низкая | medium | проверить `i18n.resolvedLanguage` и `i18n.language` в браузере, fallback через `normalizeLanguage` |
| Ошибка записи в `localStorage.language` (`setItem` бросает исключение) | низкая | medium | try/catch в `languages.ts` |
| Неверное определение браузера (`en-US`, `de-DE`) | средняя | low | нормализация до базового кода + fallback `ru` |
| Переключатель ломает мобильный navbar | средняя | medium | flex-группа `ms-auto`, `align="end"`, QA на 375 px |
| Смена языка не перерисовывает компонент | низкая | high | использовать `useTranslation()`; проверить все страницы |
| Валидационные сообщения остаются на старом языке | средняя | low | задокументировано как допустимое; схема создаётся при рендере и обновится при следующей валидации |
| `debug: true` шумит в production | низкая | low | вне scope; не менять в этой feature |
| Добавление третьего языка требует правок в нескольких местах | низкая | low | единый `SUPPORTED_LANGUAGES` + `LANGUAGE_NAMES` + файл ресурсов |

---

## 9. Definition of Done

- [x] Ветка `language-changer` содержит только изменения, описанные в плане.
- [x] `../../frontend-ts/src/locales/languages.ts` создан; список языков, тип, нормализация и storage-хелперы централизованы.
- [x] `i18n.ts` инициализируется с `lng`, `supportedLngs` и `fallbackLng`.
- [x] `changeLanguage` меняет язык и сохраняет выбор в `localStorage.language`.
- [x] `<html lang>` обновляется при старте и при смене языка.
- [x] Переключатель виден на `login`, `signup`, `not found` и в чате.
- [x] Смена языка применяется без перезагрузки.
- [x] Выбор сохраняется между перезагрузками.
- [x] Невалидное сохранённое значение не ломает приложение.
- [x] Ошибка записи в `localStorage.language` не ломает приложение.
- [x] Тексты `ru` и `en` полные; plural-ключи не сломаны.
- [x] `npm run lint` проходит.
- [x] `npm run build` проходит.
- [x] Ручной QA из раздела 7.2 пройден.
- [x] Новые зависимости и изменения lockfile отсутствуют.
- [x] Новых ошибок в консоли браузера нет.

---

## 10. Чек-лист прогресса

- [x] Этап 0. Preflight и чистая установка
- [x] Этап 1. Ядро выбора и сохранения языка
- [x] Этап 2. UI-переключатель и navbar
- [x] Этап 3. QA и edge cases

---

## 11. Снимок репозитория на момент составления плана

```text
branch:  language-changer (от doc-history-2026)
HEAD:    314501e docs: archive resolved plans and record 8.1 decision

node:    >=24 (по package.json)
i18next:        ^27.0.0 (в package.json; node_modules требует npm ci)
react-i18next:  ^18.0.0 (в package.json; node_modules требует npm ci)
```

Текущая инициализация:

```ts
void i18next.use(initReactI18next).init({
  resources,
  fallbackLng: 'ru',
  debug: true,
  interpolation: { escapeValue: false },
});
```

Текущий navbar:

```tsx
<Link className="navbar-brand" to="/">Hexlet Chat</Link>
<AuthButton />
```

Текущий `lang` в `index.html`: `en`.

Перед стартом этапа 1 повторно проверить:

```bash
git status --short --branch
git log --oneline -1
npm ci
cd frontend-ts && npm run lint && npm run build
```

Если состояние отличается от раздела 11 — сначала обновить этот раздел, затем начинать этап 1.

---

## 12. Фактический результат (2026-12-10)

### Реализовано

- `../../frontend-ts/src/locales/languages.ts` — новый модуль со списком языков, типом `Language`, нормализацией кодов, безопасным `localStorage` и выбором начального языка.
- `../../frontend-ts/src/locales/i18n.ts` — `lng`, `supportedLngs`, `fallbackLng`, экспорт `changeLanguage`, синхронизация `<html lang>`.
- `../../frontend-ts/src/components/LanguageSwitcher/LanguageSwitcher.tsx` — Bootstrap-dropdown с `RU`/`EN` и нативными названиями языков.
- `../../frontend-ts/src/App.tsx` — переключатель подключён в navbar и виден на всех маршрутах.
- `../../frontend-ts/src/locales/en/en.ts`, `frontend-ts/src/locales/ru/ru.ts` — ключ `languageSwitcher.label`.
- `../../frontend-ts/index.html` — статический `lang="ru"` как безопасный default до инициализации.
- Новые зависимости не добавлялись; `../../package-lock.json` не изменялся.

### Проверки

- `npm ci`: выполнен, установлены `i18next@27.2.11`, `react-i18next@18.0.3`; `npm audit` — 0 vulnerabilities.
- Node runtime при lint/build: `v24.24.0`.
- `npm run lint` — без ошибок.
- `npm run build` — успешно; единственное предупреждение — существующее предупреждение Vite о чанке >500 kB.
- Production-сборка проверена на временном порту `5201` через `start-server`.
- Браузерный QA:
  - переключение `ru ↔ en` мгновенно обновляет все страницы и чат;
  - `localStorage.language` сохраняется и переживает reload;
  - `<html lang>` меняется на `ru`/`en`;
  - невалидное `localStorage.language = 'xx'` приводит к fallback на `ru` без падения;
  - при выбросе исключения из `Storage.prototype.setItem` для ключа `language` язык всё равно меняется, ошибок на странице нет;
  - plural-формы проверены: `1 сообщение`, `3 сообщения` / `3 messages`;
  - логин `admin/admin`, каналы и отправка сообщений работают после смены языка;
  - на ширине 375 px горизонтального скролла нет, переключатель доступен;
  - ошибок i18n/React в консоли не обнаружено.

### Остаточное замечание

- Уже показанные toast-уведомления и уже отображённые ошибки валидации не переводятся задним числом — это задокументированное допустимое поведение (раздел 6, этап 3).
