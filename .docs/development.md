# Development

The repository holds the library and a small demo application that uses it.

| Path             | What it is                                                       |
| ---------------- | ---------------------------------------------------------------- |
| `src/app/public` | The library. `public.ts` lists what the package exports.         |
| `src/app`        | The demo application around it, which is not published.          |
| `.scripts`       | Scripts for the repository itself, with their own tests.         |
| `.githooks`      | The Git hooks. `npm install` turns them on for your local clone. |
| `dist/npm`       | The built package, as `npm run build:package` writes it.         |
| `dist/ngx-gist`  | The built demo application, as `npm run build` writes it.        |

## Setup

You need Node 24.24.0 or a later Node 24 release, and npm 12.2.2. The install
stops on any other version.

```bash
npm install --global npm@12.2.2
npm ci
npm start
```

## Commands

| Command                 | What it does                                         |
| ----------------------- | ---------------------------------------------------- |
| `npm start`             | Runs the demo application and opens it.              |
| `npm test`              | Runs every unit test and checks the coverage.        |
| `npm run test:watch`    | Runs the tests of `src` again on every change.       |
| `npm run typecheck`     | Checks the types of the code, the specs and scripts. |
| `npm run lint`          | Runs ESLint. `lint:fix` fixes what it can.           |
| `npm run stylelint`     | Runs Stylelint. `stylelint:fix` fixes what it can.   |
| `npm run format`        | Formats every file. `format:check` only reports.     |
| `npm run build`         | Builds the demo application.                         |
| `npm run build:package` | Builds the package.                                  |

## Checks

- The `pre-commit` hook fixes and checks the staged files, and stages only those
  files again.
- The `pre-push` hook runs every unit test.
- Every pull request to `main` runs all of the checks above plus `npm audit`.

Coverage has to stay at 100 percent for statements, branches, functions and
lines. The rules come from `@proangular/eslint-config`,
`@proangular/prettier-config` and `@proangular/stylelint-config`. Fix the code
instead of turning a rule off. ESLint ignores disable comments.

## Line numbers

`highlightjs-line-numbers.js` returns a finished HTML table as a string. Angular
only scopes the styles of elements that it renders itself, so the component does
not insert that string. `NgxGistLineNumbersService.getLines` takes the lines out
of it, and the template renders the table with the class names of the library.
That keeps the styles inside the component, without `::ng-deep`.

## Exceptions to the usual standards

- **Angular Material.** The library is a Material card with Material tabs, so
  Material stays a peer dependency.
- **Native `Date`.** `NgxGist` exposes `created_at` and `updated_at` as `Date`.
  Another type would break the applications that read them, and a date library
  would be one more peer dependency for two values that are only passed on.
- **File and class names.** The files keep endings such as `.component.ts`, and
  the classes keep `Component` in their names, because applications import
  `NgxGistComponent`.
- **No Cypress.** The unit tests render the component and the whole demo page in
  jsdom. They also check that every control has an accessible name.
