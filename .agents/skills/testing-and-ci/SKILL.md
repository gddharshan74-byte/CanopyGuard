---
name: testing-and-ci
description: >-
  Write and run unit, integration, and end-to-end (E2E) tests with Vitest
  and Playwright, plus type-checking and lint verification before shipping.
---

# Testing & CI Verification Skill

Use this skill to verify correctness, prevent regressions, and keep builds green.

## 1. Verification Pyramid
* **Static Checks**: Run type-checking (`tsc --noEmit`) and linting (`eslint` / `biome`) after significant changes.
* **Unit & Integration Tests (Vitest / Jest)**: Test pure business logic, validation schemas, and API handlers with realistic edge cases (empty inputs, invalid auth, boundary values).
* **End-to-End Tests (Playwright)**: Cover critical user journeys (sign up/login, core CRUD flow, checkout/form submission) across desktop and mobile viewports.

## 2. Best Practices
* Test behavior and user-visible outcomes, not internal implementation details.
* Use accessible locators (`getByRole`, `getByLabel`, `getByText`) in Playwright rather than brittle CSS/XPath selectors.
* Never skip or weaken failing assertions to make a suite pass—fix the underlying bug or update the test only when requirements intentionally changed.
