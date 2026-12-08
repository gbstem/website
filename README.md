# gbSTEM Website

<https://www.gbstem.org/>

## Description

> Inspiring the Next Generation of STEM Innovators

The Greater Boston STEM Program delivers free introductory computer science, math, engineering, and science enrichment to elementary and middle school students.

This website is the primary public face of gbSTEM.org, providing information about the organization, its programs, and how to get involved. **It is primarily maintained by a rotating group of High School and college students.** Because of this, maintaining clear, readable code and robust documentation is highly prioritized.

See [AGENTS.md](AGENTS.md) for information we give to AI agents to help them understand and maintain this codebase.

See [TEST_PLAN.md](TEST_PLAN.md) for more information about how we test this codebase.

## Frameworks and Libraries

This project relies on several key modern web technologies:

- **[Next.js](https://nextjs.org)**: The core React framework used for building the site. We use the modern "App Router" (`app/` directory) for routing, server-side rendering, and static site generation.
  - _Learn more_: [Next.js Documentation](https://nextjs.org/docs) or the [Learn Next.js](https://nextjs.org/learn) tutorial.
- **[React](https://react.dev/)**: The underlying JavaScript library for building user interfaces and component-based architecture.
- **[TypeScript](https://www.typescriptlang.org/)**: A strongly typed programming language that builds on JavaScript, giving you better tooling and strict type-checking at any scale.
- **[Tailwind CSS](https://tailwindcss.com/)**: A utility-first CSS framework packed with classes that can be composed to build any design, directly in your markup. It is the site's only styling system; the colors, font sizes and breakpoints it uses are defined in `app/globals.css`.
- **[Headless UI](https://headlessui.com/)**: Unstyled, accessible React components for the interactive pieces Tailwind can't do alone: the navigation dropdowns (`Menu`) and the team bio popup (`Dialog`). You style them with Tailwind classes like any other element.
- **[Vitest](https://vitest.dev/) & [React Testing Library](https://testing-library.com/)**: Our unit test runner (see [Writing unit tests](#writing-unit-tests)). We write unit tests for components to ensure they render properly and maintain high code coverage, preventing regressions as the codebase is passed between different high school maintainers.
- **[Cypress](https://www.cypress.io/)**: Used for end-to-end integration tests, ensuring the live site functions correctly in a real browser.

## Getting Started with Development

> [!NOTE]
> No environment variables are required to run the public website, so there is no `.env.example` file needed.

First, run the development server:

```bash
# install dependencies
yarn install

# run the development server
yarn dev

# automatically format code
yarn format

# check for style issues
yarn lint

# run unit tests
yarn test

# run real browser end-to-end integration tests
yarn cypress

# build for production
yarn build

# start a production-like server
yarn start
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result for `yarn dev` or `yarn start`. You can start editing any page or component, and when running in `yarn dev` mode, your changes will be reflected in the browser automatically.

### Writing unit tests

Unit tests live in `__tests__/` and run with [Vitest](https://vitest.dev/), configured in `vitest.config.mts`.

```bash
yarn test                                 # run every unit test once
npx vitest                                # watch mode: re-runs the affected tests as you save
npx vitest run __tests__/faq.test.tsx     # just one file
```

The setup favours tests a newcomer can read and trust over raw speed:

- **Nothing is global.** Each file imports what it uses: `import { describe, it, expect, vi } from 'vitest'`.
- **Every test starts with fresh mocks.** Before each test, Vitest clears every mock's recorded calls, resets `vi.fn()`s to the implementation they were created with, and puts back anything replaced with `vi.spyOn`, `vi.stubGlobal` or `vi.stubEnv`. One test's `mockReturnValue` can't leak into the next, and you don't need `vi.clearAllMocks()` in a `beforeEach`. The flip side is that behaviour a mock should always have belongs in `vi.fn(impl)` or in a `beforeEach`, never in a `.mockReturnValue(...)` at the top of the file, which is wiped before the first test.
- **`vi.mock(...)` runs before your imports**, wherever it is written in the file, so the module under test only ever sees the mock. A variable that a mock factory uses straight away must be created with `vi.hoisted(() => ...)` (see the Vitest docs for [`vi.hoisted`](https://vitest.dev/api/vi.html#vi-hoisted)). A module's default export goes under a `default` key: `vi.mock('./Thing', () => ({ default: FakeThing }))`.
- `__tests__/setup.ts` runs before each test file: it adds the DOM matchers (`toBeInTheDocument()` etc.) and empties the page after each test.
- Vitest throws if code reads an export that a `vi.mock` factory didn't define. The error names the missing export, which you can add to the factory.

## Updating Dependencies

It is important to periodically update the project's dependencies to address security vulnerabilities, receive bug fixes, improve performance, and keep up with the latest Next.js and React features. Since this project is maintained by a rotating group of students, regular updates prevent the codebase from falling behind or becoming incompatible with modern deployment platforms like Vercel.

While GitHub Dependabot handles minor and patch dependency updates automatically, we still need to manually run `ncu` to catch major updates that Dependabot misses. Check `npx depcheck` occasionally to catch any missing dependencies. While doing this, also check for the latest yarn berry v4 package manager release and update `packageManager` at the bottom of `package.json` to use that instead.

For those manual updates, we use the [npm-check-updates (ncu)](https://github.com/raineorshine/npm-check-updates) tool to check for and apply updates. Refer to the [installation instructions](https://github.com/raineorshine/npm-check-updates#installation) to install it.

Once `ncu` is installed, follow this sequence of commands to update dependencies:

> [!IMPORTANT]
> **Pin TypeScript to version 6 (`^6.x.x`) due to Next.js not supporting v7 yet and `@types/node` to version 26 (`^26.x.x`) due to us configuring Vercel to use Node.js 26.x**.
>
> When executing `ncu -u`, ensure TypeScript and `@types/node` are not upgraded to major versions beyond v6 and v24, which the commands below avoid, or manually revert their versions in `package.json` before installing.

```bash
# Update pinned dependencies (typescript to v6 and @types/node to v24) to their latest minor/patch versions
ncu -t minor -u typescript "@types/node"

# Update all other dependencies in package.json to the latest versions
ncu --peer --reject typescript,@types/node -u

# Install the updated packages and update yarn.lock
yarn install

# Run unit tests to verify no breaking changes were introduced
yarn test

# Start a development server and run the Cypress test suite
yarn dev &
yarn cypress

# Run lint checks to ensure code style consistency
yarn lint

# Go to http://localhost:3000 and do manual visual checks and tests

# Build the project for production to verify compatibility and compile-time checks
yarn build
```

After verifying that the tests, linting, and build pass successfully, commit and submit both `package.json` and `yarn.lock` to the repository.

## Deploy on Vercel

We use [Vercel](https://vercel.com/) for deployment. They are the creators and main sponsors of Next.js. You can preview changes by pushing branches to this repository, and preview and production URLs will automatically be provided by the Vercel bot.

## Directory and File Index

Below is an alphabetical list of the top-level directories and significant configuration files to help you navigate the codebase:

### Directories

- **`.github/`**: Contains GitHub configuration for GitHub, including our Dependabot configuration for automating minor and patch package updates, and our Continuous Integration (CI) test workflows. Besides `ci.yml` (lint, format, unit tests, Cypress) there is `shared-data.yml`, which checks out the admin repo and diffs our copies of `lib/courses.json` and `lib/semesterDates.json` against the originals there. It runs on every PR **and nightly**, because a rollover that updates admin and forgets this repo produces no PR here for a PR-triggered check to run on.
- **`.husky/`**: Configuration for Husky, managing Git hooks like pre-commit formatting and linting.
- **`.next/`**: Automatically generated directory containing Next.js build output, route manifests, and cache.
- **`.vscode/`**: Contains Visual Studio Code workspace configuration settings, recommended extensions, and tasks.
- **`__tests__/`**: Contains all of our Vitest unit tests, plus `setup.ts`, which runs before each test file. Tests are organized generally by route or component domain (e.g. `programs.test.tsx`, `components.test.tsx`).
- **`app/`**: The core Next.js App Router directory. This handles the application's URL routing. Each subdirectory (like `cs/`, `math/`) with a `page.tsx` file inside represents a distinct page on the site.
- **`components/`**: Reusable React UI components that are imported across multiple pages (e.g., `Navigation.tsx`, `Footer.tsx`, `ClassPage.tsx`). Keeping logic componentized keeps our page files clean.
- **`cypress/`**: Contains our Cypress end-to-end integration tests and configurations, verifying the live site functions correctly in a real browser.
- **`lib/`**: Contains library utilities and centralized static data constants (like the lists of FAQ questions in `faqData.tsx` and the team member information in `teamMembers.ts`), and the security response headers in `security-headers.ts`.
  - **`lib/courses.json`**: The catalog of every course gbSTEM offers, in both halves of the year. Like `semesterDates.json` below it is a verbatim copy of the admin repo's original (`src/lib/data/courses.json`), which the portal and curriculum repos also copy — replace the whole file at each rollover, never hand-edit an entry. Nothing on this site reads it at runtime: the course and track pages hand-declare their own content (see [CLAUDE.md](CLAUDE.md)), and this file exists so `__tests__/courses.test.tsx` can check that every course the portal will let a family register for is actually advertised here, with a page that its track page links to. That was the one copy with no automated check, and the only thing standing between a new course and a marketing site that never mentions it was someone remembering the README.
  - **`lib/semesterDates.json`**: The current semester's key dates, kept in sync across three repos. It is a verbatim copy of the admin repo's `src/lib/data/semesterDates.json`, which the portal repo also copies, so that the public site, the portal, and the admin tool never advertise different dates. Replace the whole file at each semester rollover following the "Adding a New Semester" section of the admin repo's README — do not hand-edit individual fields here. `lib/constants.ts` turns it into the `Date` objects and `REGISTRATION_OPEN`/`INSTRUCTOR_APPS_OPEN`/`SEMESTER_IN_PROGRESS` booleans that the home page, navigation bar, and FAQ branch on.
- **`node_modules/`**: Automatically generated directory containing the project's dependencies.
- **`public/`**: Static assets such as images, logos, and icons that can be accessed publicly by the browser.
- **`scripts/`**: Contains utility/tooling scripts (like test helper scripts).

### Files

- **`.gitignore`**: Specifies which files and directories Git should ignore (like `node_modules/` and `.next/`).
- **`.prettierignore`**: Specifies which files and directories Prettier should ignore when formatting.
- **`.prettierrc`**: Configuration rules for Prettier, ensuring consistent code formatting across the project.
- **`.yarnrc.yml`**: Configuration file for Yarn Berry (v4 package manager), defining package management settings.
- **`AGENTS.md`**: Custom rules and guidelines for AI coding agents interacting with the repository.
- **`CLAUDE.md`**: The conventions every AI coding session needs, linking to topic guides in `docs/` for the details.
- **`cypress.config.ts`**: The configuration file for our Cypress end-to-end testing environment.
- **`eslint.config.mjs`**: Configuration rules for ESLint, ensuring consistent code style and checking for common errors across the project.
- **`LICENSE.md`**: License terms under which this project's code is distributed.
- **`next-env.d.ts`**: Automatically generated TypeScript declaration file that ensures the Next.js types are picked up by the compiler. Do not edit manually.
- **`next-sitemap.config.js`**: Configuration settings for `next-sitemap` to generate dynamic XML sitemaps and robots.txt.
- **`next.config.ts`**: General Next.js build and server configuration file.
- **`package.json`**: Defines the project's details, scripts (like `yarn dev`), and dependencies (the npm packages we rely on).
- **`postcss.config.mjs`**: Configuration for PostCSS, typically used for transforming CSS with plugins.
- **`README.md`**: You are reading this file! It contains the project's onboarding documentation.
- **`vitest.config.mts`**: The unit test configuration. Next.js builds the app itself, so Vitest is the only thing that reads it.
- **`TEST_PLAN.md`**: Detailed markdown document describing the manual and Cypress automated E2E test scenarios.
- **`tsconfig.json`**: Configuration settings for the TypeScript compiler, including our path aliases (like `@/` mapping to the root).
- **`yarn.lock`**: An automatically generated file that locks down the exact versions of dependencies used, ensuring that all developers have identical, reproducible environments.
