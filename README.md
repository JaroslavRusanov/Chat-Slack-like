### Hexlet tests and linter status:
[![Actions Status](https://github.com/JaroslavRusanov/frontend-project-12/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/JaroslavRusanov/frontend-project-12/actions)

[![Maintainability](https://api.codeclimate.com/v1/badges/570d17a97fba207aaa03/maintainability)](https://codeclimate.com/github/JaroslavRusanov/frontend-project-12/maintainability)

### Chat slack

This is a trainer frontend project of web messenger, chat.

Installation

```npm ci```

Develop mode

```make dev```

Production mode

```make build```
```make start```

E2E tests (Playwright)

```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

On Linux `--with-deps` installs the required system libraries; use it when Chromium cannot start.

Run tests against the production build on `http://localhost:5001`; the server is started automatically.
Useful commands:

```bash
npm run test:e2e:headed   # watch the run
npm run test:e2e:ui       # interactive UI mode
npm run test:e2e:report   # open the last HTML report
npm run typecheck:e2e     # typecheck the e2e sources
make e2e                  # the same as npm run test:e2e
```

HTML report is written to `playwright-report/`, traces and screenshots of failed tests — to `test-results/`.
Both directories are uploaded as a CI artifact when the E2E job fails.

Technology

React, React Router Dom, Redux Toolkit Query, React-Bootstrap, React-i18next, Toastify, Leo-profanity

[Example on render.com](https://frontend-project-12-web-mky9.onrender.com/)

AI assisted