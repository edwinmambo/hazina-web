# Angular Starter

An opinionated, **UI-framework-agnostic Angular 22 template** combining clean modular architecture, strict code quality & formatting, modern SCSS partials, Vitest, Yarn 4, Git workflow automation, and first-class AI context (`AGENTS.md` + Angular CLI MCP).

> Built by unifying and modernizing the architecture of [`angular-structure`](https://github.com/edwinmambo/angular-structure) and the developer experience of `angular-eslint-prettier-starter` for Angular 22 / TypeScript 6 / Node 26.

## Companion Starters

| Role | Repository | Stack |
| :--- | :--- | :--- |
| **Web Frontend** *(this repo)* | [`edwinmambo/angular-starter`](https://github.com/edwinmambo/angular-starter) | Angular 22, Signals/Zoneless, Vitest, Yarn 4, SCSS, Stylelint, ESLint, Prettier, AI/MCP |
| **Backend API** | [`edwinmambo/nestjs-starter`](https://github.com/edwinmambo/nestjs-starter) | NestJS 12, Prisma 7, Zod, Swagger (`/docs`), Vitest + SWC, Yarn 4, Docker, CI |
| **Mobile App** | [`edwinmambo/flutter-starter`](https://github.com/edwinmambo/flutter-starter) | Flutter 3.50, `material_ui`, Riverpod 3, GoRouter, Dio + cache, Drift SQLite, Dart MCP |

---

## 1. Overview & Philosophy

- **Modern Angular defaults:** Standalone-first (no `NgModule`), **Zoneless**, **Signals**, `inject()`, functional guards & interceptors, built-in control flow (`@if`, `@for`, `@switch`, `@defer`), `@angular/build`, and **Vitest**.
- **Clean architecture without boilerplate:** Clear `core/`, `shared/`, and lazy-loaded `features/` slices under `src/app/` — no monolithic `PublicModule`/`PrivateModule` wrappers.
- **UI-framework-agnostic base:** Ships with pure SCSS partials (`@use` / `@forward`) and **Stylelint** so you can drop in Bootstrap 5, Tailwind CSS 4, or Angular Material per project.
- **Strict quality guardrails:** ESLint flat config (`angular-eslint` + `typescript-eslint`), Prettier (`printWidth: 100`), Stylelint, Husky, `lint-staged`, Commitlint, Commitizen, and GitHub Actions CI.
- **AI-ready out of the box:** Single source of truth in [`AGENTS.md`](./AGENTS.md), thin editor rule files, and Angular CLI MCP server configs (`.vscode/mcp.json`, `.cursor/mcp.json`).

---

## 2. Prerequisites & Version Matrix

| Tool / Framework | Version | Notes |
| :--- | :--- | :--- |
| **Node.js** | `26.x` (pinned in `.nvmrc`) | Supported: `^22.22.3 \|\| ^24.15.0 \|\| ^26.0.0` |
| **Yarn** | `4.19.0` | Stored in `.yarn/releases/` with `nodeLinker: node-modules` |
| **Angular** | `^22.3.x` | `@angular/*`, `@angular/cli`, `@angular/build` |
| **TypeScript** | `~6.0.x` | Strict mode + Angular strict compiler options |
| **RxJS** | `~7.8.x` | Signals interop via `toSignal()` / `toObservable()` |
| **Vitest** | `^5.x` + `jsdom` | Via `@angular/build:unit-test` |
| **Sass** | Dart Sass (`sass`) | SCSS with `@use` / `@forward` partials |
| **ESLint** | Flat config (`eslint.config.js`) | `angular-eslint` + `typescript-eslint` + `templateAccessibility` |
| **Stylelint** | `stylelint-config-standard-scss` | Real SCSS linting |
| **Prettier** | `^3.8.x` | Single config in `.prettierrc` (`printWidth: 100`) |
| **Git Hooks** | Husky 9 + `lint-staged` + Commitlint + Commitizen | Conventional Commits enforced |

---

## 3. Quick Start ("Use This Template")

1. Click **Use this template** on GitHub to create a fresh repository with clean history.
2. Clone your new repo and install dependencies:
   ```bash
   git clone git@github.com:<your-user>/<your-app>.git
   cd <your-app>
   yarn install
   ```
3. **30-second rename checklist** (replace `angular-starter` / `Angular Starter` with your app name):
   - `package.json` → `"name"`
   - `angular.json` → project key and `buildTarget` references
   - `src/index.html` → `<title>`
   - `src/app/app.ts` → `title` signal
   - `src/app/app.spec.ts` → expected `<h1>` text
4. Start the dev server:
   ```bash
   yarn start
   ```
   Navigate to `http://localhost:4200/`.

---

## 4. Project Structure & Folder Responsibilities

```text
angular-starter/
├── .claude/
│   └── CLAUDE.md                    # Thin Claude Code instructions (points to AGENTS.md)
├── .cursor/
│   ├── mcp.json                     # Angular CLI MCP server for Cursor
│   └── rules/angular.mdc            # Thin Cursor rules (points to AGENTS.md)
├── .gemini/
│   └── GEMINI.md                    # Thin Gemini CLI instructions (points to AGENTS.md)
├── .github/
│   ├── copilot-instructions.md      # Thin GitHub Copilot instructions (points to AGENTS.md)
│   └── workflows/ci.yml             # CI: lint, lint:styles, format, test:ci, build
├── .husky/
│   ├── pre-commit                   # Runs lint-staged on staged files
│   └── commit-msg                   # Validates Conventional Commits via commitlint
├── .vscode/
│   ├── extensions.json              # Angular LS, ESLint, Prettier, Stylelint
│   └── mcp.json                     # Angular CLI MCP server for VS Code
├── .yarn/releases/                  # Bundled Yarn 4 binary (no Corepack required)
├── public/                          # Static assets served as-is (img/, svg/, favicon.ico)
├── src/
│   ├── environments/                # environment.ts / environment.development.ts
│   ├── styles/
│   │   └── partials/
│   │       ├── _variables.scss      # Design tokens & Sass variable overrides
│   │       ├── _mixins.scss         # Reusable SCSS mixins
│   │       └── _base.scss           # Base reset & shell layout rules
│   ├── app/
│   │   ├── core/                    # App-wide singletons (no NgModule)
│   │   │   ├── auth/                # Auth state (signals) & auth helpers
│   │   │   ├── guards/              # Functional guards (e.g. auth-guard.ts)
│   │   │   ├── handlers/            # Global ErrorHandler implementations
│   │   │   ├── interceptors/        # Functional interceptors (e.g. error-interceptor.ts)
│   │   │   └── services/            # token, user, login/session services
│   │   ├── shared/                  # Domain-agnostic reusable UI & utilities
│   │   │   ├── components/
│   │   │   ├── directives/
│   │   │   ├── models/
│   │   │   └── pipes/
│   │   ├── features/                # Lazy-loaded vertical slices (each with *.routes.ts)
│   │   ├── app.config.ts            # Global providers (router, httpClient, error listeners)
│   │   ├── app.routes.ts            # Top-level routes using loadChildren / loadComponent
│   │   ├── app.ts                   # Standalone root component (<router-outlet />)
│   │   ├── app.html
│   │   ├── app.scss
│   │   └── app.spec.ts              # Vitest unit tests
│   ├── index.html
│   ├── main.ts                      # bootstrapApplication(App, appConfig)
│   └── styles.scss                  # Root SCSS importing src/styles/partials/*
├── AGENTS.md                        # Single source of truth for AI agents
├── .commitlintrc
├── .editorconfig
├── .nvmrc
├── .prettierignore
├── .prettierrc                      # Single Prettier config (printWidth: 100)
├── .stylelintrc.json                # Stylelint SCSS config
├── .yarnrc.yml                      # Yarn 4 config (nodeLinker: node-modules)
├── angular.json
├── eslint.config.js                 # ESLint flat config (no legacy .eslintrc)
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.spec.json
└── yarn.lock
```

---

## 5. Architecture & Coding Standards

- **Standalone-first:** Never create `NgModule`s and omit redundant `standalone: true`.
- **Angular v20+ naming:** Concise, hyphenated names (`app.ts`, `auth-guard.ts`, `error-interceptor.ts`).
- **Signals & Zoneless:** Use `signal()`, `computed()`, `effect()`, `input()`, `output()`, `model()`, and `viewChild()`. No `zone.js`.
- **Modern DI & templates:** Use `inject()`, built-in control flow (`@if`, `@for`, `@switch`, `@defer`), `host` metadata in decorators, and `NgOptimizedImage`.
- **Functional routing & HTTP:** `CanActivateFn`, `HttpInterceptorFn`, `provideRouter(routes, withComponentInputBinding(), withViewTransitions())`, `provideHttpClient(withInterceptors([errorInterceptor]))`.
- **Strict TypeScript:** Avoid `any`; keep strict template checks enabled.

---

## 6. AI-Ready Workflow

This template uses a **three-layer AI context strategy**:

1. **Static contract (`AGENTS.md`):** Single source of truth describing the exact stack, folder boundaries, naming, commands, and forbidden legacy patterns. Tool-specific files (`.gemini/GEMINI.md`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/angular.mdc`) stay thin and point back to `AGENTS.md` so rules never drift.
2. **Live docs & workspace context (`ng mcp`):** `.vscode/mcp.json` and `.cursor/mcp.json` run `npx -y @angular/cli mcp`, giving AI assistants live access to `angular.dev` docs, `get_best_practices`, `find_examples`, and `list_projects`.
3. **Hard guardrails:** ESLint, Stylelint, Prettier, strict TypeScript, Vitest, Husky/Commitlint, and CI verify every change automatically.

---

## 7. Scripts & Git Workflow

| Command | Purpose |
| :--- | :--- |
| `yarn start` | Start dev server (`http://localhost:4200`) |
| `yarn build` | Production build |
| `yarn watch` | Incremental development build |
| `yarn test` | Run Vitest unit tests in watch mode |
| `yarn test:ci` | Run Vitest once (used in CI) |
| `yarn lint` | Run ESLint on TypeScript & HTML |
| `yarn lint:fix` | Auto-fix ESLint issues |
| `yarn lint:styles` | Run Stylelint on SCSS |
| `yarn lint:styles:fix` | Auto-fix Stylelint issues |
| `yarn format` | Check formatting with Prettier |
| `yarn format:fix` | Format files with Prettier |
| `yarn commit` | Interactive Conventional Commit via Commitizen |
| `yarn ng mcp` | Start the Angular CLI MCP server |

**Git hooks (Husky):**
- `pre-commit` runs `lint-staged` (`eslint --fix` + `prettier --write` on `*.{js,ts,html}`, `stylelint --fix` + `prettier --write` on `*.scss`, `prettier --write` on `*.json`).
- `commit-msg` runs `commitlint` against `@commitlint/config-conventional`.

**Conventional Commit prefixes:** `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `test:`, `chore:`.

---

## 8. How This Template Was Built (Step-by-Step)

1. **Generate a clean Angular 22 skeleton** using Angular CLI (`ng new angular-starter --style=scss --routing --package-manager=yarn --skip-git --skip-install`).
2. **Upgrade to Yarn 4** (`yarn set version stable` + `yarn config set nodeLinker node-modules`), avoiding Corepack dependency on Node 26 while staying 100% compatible with Angular tooling.
3. **Pin runtime & metadata** via `.nvmrc` (`26`) and `engines` in `package.json`.
4. **Establish modular structure** under `src/app/{core,shared,features}`, functional guards/interceptors (`auth-guard.ts`, `error-interceptor.ts`), and `app.config.ts` with `withComponentInputBinding()`, `withViewTransitions()`, and `provideHttpClient(withInterceptors([errorInterceptor]))`.
5. **Organize SCSS & static assets** with `src/styles/partials/{_variables,_mixins,_base}.scss` (`@use`/`@forward`) and `public/{img,svg}`.
6. **Configure ESLint flat config** (`eslint.config.js`) with `@eslint/js`, `typescript-eslint`, `angular-eslint` (`tsRecommended`, `templateRecommended`, `templateAccessibility`), and `eslint-plugin-prettier` covering both `.ts` and `.html`. Removed legacy `.eslintrc`.
7. **Configure Stylelint** (`.stylelintrc.json` extending `stylelint-config-standard-scss`) and removed `*.scss` from ESLint's `lintFilePatterns`.
8. **Configure Prettier** (`.prettierrc` with `printWidth: 100` and Angular HTML parser) as the single formatting config.
9. **Wire Git workflow & CI** with Husky (`pre-commit`, `commit-msg`), `lint-staged`, Commitlint, Commitizen, `.vscode/extensions.json`, and `.github/workflows/ci.yml`.
10. **Add AI context & MCP** with `AGENTS.md`, thin editor instruction files (`.gemini/GEMINI.md`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/angular.mdc`), and Angular CLI MCP configs (`.vscode/mcp.json`, `.cursor/mcp.json`).

---

## 9. Extending for a Specific App

Pick the UI stack that fits your app and **append its AI rule snippet to `AGENTS.md`**:

### Bootstrap 5 + Bootstrap Icons
```bash
yarn add bootstrap bootstrap-icons
# Optional TS types if instantiating Bootstrap JS classes (e.g. new Modal(...))
yarn add -D @types/bootstrap
```
- Override Sass variables in `src/styles/partials/_variables.scss` **before** importing Bootstrap in `src/styles.scss`.
- Add `"node_modules/bootstrap/dist/js/bootstrap.bundle.min.js"` to `angular.json` `scripts` if using interactive JS components (tooltips, popovers, dropdowns, modals).
- **Add to `AGENTS.md`:** Use Bootstrap 5 grid/utilities/components before custom CSS; override Sass tokens in `_variables.scss`; add `aria-hidden="true"` or accessible labels on `bi bi-*` icons.

### Tailwind CSS 4
```bash
yarn add -D tailwindcss @tailwindcss/postcss postcss prettier-plugin-tailwindcss
```
- Create `.postcssrc.json` with `{ "plugins": { "@tailwindcss/postcss": {} } }`.
- Import Tailwind in `src/styles.scss` (`@import "tailwindcss";`) and configure `prettier-plugin-tailwindcss` in `.prettierrc`.
- **Add to `AGENTS.md`:** Use utility-first Tailwind v4 classes; define design tokens with `@theme`; avoid duplicating utilities in custom SCSS; keep class sorting via `prettier-plugin-tailwindcss`.

### Angular Material (Material 3)
```bash
yarn ng add @angular/material
```
- **Add to `AGENTS.md`:** Use Material 3 (`@use '@angular/material' as mat;`) theming tokens, `mat-*` components, and `@angular/cdk` primitives; never override internal `.mdc-*` selectors directly. Use the Angular CLI MCP `search_documentation` tool for Material/CDK guides.

### PWA (`@angular/pwa`)
```bash
yarn ng add @angular/pwa
```

---

## 10. Keeping the Template Up to Date

On each major Angular release:
1. Run `yarn ng update @angular/core @angular/cli` (and update `angular-eslint`, `typescript`, `vitest`, `stylelint`, `prettier`).
2. Update `.nvmrc`, `engines` in `package.json`, and the version matrix in both `AGENTS.md` and `README.md`.
3. Run `yarn lint && yarn lint:styles && yarn format && yarn test:ci && yarn build`.
4. Commit with `chore(deps): upgrade Angular template to vXX` and verify CI passes.
