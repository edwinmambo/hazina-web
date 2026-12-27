# AGENTS.md

Single source of truth for AI coding agents working in this Angular starter repository.
Keep tool-specific rule files (`.gemini/GEMINI.md`, `.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/angular.mdc`) thin and aligned with this file.

## Stack & Versions

- **Angular:** `22.x` (`@angular/*`, `@angular/cli`, `@angular/build`)
- **Node.js:** `26.x` (pinned in `.nvmrc`; supported: `^22.22.3 || ^24.15.0 || ^26.0.0`)
- **TypeScript:** `6.0.x` (strict compiler + Angular strict template checks)
- **Package manager:** **Yarn 4** (`nodeLinker: node-modules` in `.yarnrc.yml`)
- **Reactivity:** Signals-first + **Zoneless** (no `zone.js`), RxJS `7.8.x` for async streams
- **Styling:** **SCSS** (Dart Sass) with `@use` / `@forward` partials under `src/styles/partials/`
- **Linting & Formatting:** ESLint flat config (`eslint.config.js`), `angular-eslint`, Stylelint (`.stylelintrc.json`), Prettier (`.prettierrc`, `printWidth: 100`)
- **Testing:** **Vitest** via `@angular/build:unit-test` (`jsdom`)
- **Git workflow:** Husky (`pre-commit` → `lint-staged`, `commit-msg` → `commitlint`), Conventional Commits, Commitizen (`yarn commit`)

## Project Structure

```text
public/                      # Static assets (img/, svg/, favicon.ico)
src/
├── environments/            # environment.ts / environment.development.ts
├── styles/
│   └── partials/            # _variables.scss, _mixins.scss, _base.scss
├── app/
│   ├── core/                # App-wide singletons (auth/, guards/, handlers/, interceptors/, services/)
│   ├── shared/              # Domain-agnostic reusable UI (components/, directives/, models/, pipes/)
│   ├── features/            # Lazy-loaded vertical slices (each with *.routes.ts)
│   ├── app.config.ts        # Global providers (router, httpClient + interceptors, error listeners)
│   ├── app.routes.ts        # Top-level route table using loadChildren / loadComponent
│   └── app.ts               # Standalone root shell component
├── index.html
├── main.ts
└── styles.scss
```

### Folder Rules
- Put **app-wide singletons, auth, guards, interceptors, and global error handlers** in `src/app/core/`.
- Put **reusable, domain-agnostic UI building blocks** in `src/app/shared/`.
- Put **business domains** in `src/app/features/<feature-name>/` with their own `<feature-name>.routes.ts` and internal folders (`components/`, `data-access/`, `models/`, `pipes/`, `services/`).
- Do not place `core/`, `shared/`, or `features/` directly under `src/` outside `src/app/`.
- Put static images/SVGs in `public/`, not `src/assets/`.

## Angular Best Practices

- **Standalone only:** Never generate `NgModule`. Do not redundantly add `standalone: true` (it is the default).
- **Angular v20+ naming:** Use concise hyphenated names without redundant type suffixes where standard (e.g., `app.ts`, `auth-guard.ts`, `error-interceptor.ts`, `user-service.ts`).
- **Signals & State:** Use `signal()`, `computed()`, and `effect()` for local state. Use `input()`, `output()`, `model()`, and `viewChild()` instead of `@Input()` / `@Output()`. Bridge RxJS with `toSignal()` / `toObservable()`.
- **Zoneless:** Do not add `zone.js` or assume Zone-triggered change detection.
- **Dependency Injection:** Use `inject()` instead of constructor parameter injection.
- **Templates:** Use built-in control flow (`@if`, `@for`, `@switch`, `@defer`) instead of `*ngIf` / `*ngFor` / `*ngSwitch`. Use `NgOptimizedImage` for static images.
- **Host bindings:** Declare host bindings/listeners in the `@Component` / `@Directive` `host` object — do not use `@HostBinding` / `@HostListener`.
- **Routing:** Lazy-load feature routes with `loadChildren` or `loadComponent`. Use `withComponentInputBinding()`.
- **Guards & Interceptors:** Functional only (`CanActivateFn`, `HttpInterceptorFn`) registered via `provideHttpClient(withInterceptors([...]))`.
- **TypeScript:** Keep strict typing; avoid `any` (use `unknown`). Prefer `protected readonly` for template-only component state.
- **Accessibility:** Keep `@angular-eslint/template/accessibility` passing; provide meaningful labels and `aria-*` attributes.

## Styling & Formatting Rules

- Write SCSS with `@use` / `@forward` (never `@import`).
- Keep design tokens in `src/styles/partials/_variables.scss`.
- Keep `.prettierrc` as the single Prettier config (`printWidth: 100`, `singleQuote: true`, `arrowParens: 'avoid'`).
- Ensure `yarn lint:styles` passes with zero errors.

## Testing

- Write unit tests with **Vitest** (`ng test` / `yarn test:ci`).
- Import standalone components directly into `TestBed.configureTestingModule({ imports: [...] })`.
- Prefer `await fixture.whenStable()` in zoneless tests.
- Do not add Karma or Jasmine packages.

## Commands

```bash
yarn start            # Dev server (http://localhost:4200)
yarn build            # Production build
yarn test             # Vitest watch mode
yarn test:ci          # Vitest single run (CI)
yarn lint             # ESLint (TypeScript + HTML)
yarn lint:fix         # ESLint auto-fix
yarn lint:styles      # Stylelint (SCSS)
yarn lint:styles:fix  # Stylelint auto-fix
yarn format           # Prettier check
yarn format:fix       # Prettier write
yarn commit           # Commitizen interactive commit
yarn ng mcp           # Start Angular CLI MCP server
```

## Commits & PRs

- Follow **Conventional Commits** (`feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `test:`, `chore:`).
- Always ensure `yarn lint`, `yarn lint:styles`, `yarn format`, `yarn test:ci`, and `yarn build` pass before completing work.

## Do Not Use (Legacy Patterns)

- `NgModule`, `standalone: true`, `zone.js`, `Karma`, `Jasmine`, `@angular-devkit/build-angular`, `.eslintrc`
- Constructor parameter DI, `@Input()` / `@Output()`, `@HostBinding` / `@HostListener`
- `*ngIf` / `*ngFor` / `*ngSwitch`
- Class-based `CanActivate` / `HttpInterceptor`
- Sass `@import`

## Optional UI Frameworks

This base template is intentionally UI-framework-agnostic. When adding a UI library to a derived app, append its rules below:
- **Bootstrap 5 + Bootstrap Icons:** Use Bootstrap grid/utilities/components before custom CSS; override Sass variables in `src/styles/partials/_variables.scss` before importing Bootstrap; add `aria-hidden="true"` or accessible labels on `bi bi-*` icons.
- **Tailwind CSS 4:** Use utility-first classes with `@import "tailwindcss";` in `src/styles.scss`; define tokens with `@theme`; sort classes via `prettier-plugin-tailwindcss`; avoid duplicating utilities in custom SCSS.
- **Angular Material (M3):** Use `@use '@angular/material' as mat;` theming tokens and `mat-*` / `@angular/cdk` primitives; avoid overriding internal `.mdc-*` selectors directly.
