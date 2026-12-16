---
name: reactbits
description: >-
  Install, configure, and customize animated React UI components from React Bits
  (reactbits.dev) using the shadcn or jsrepo CLI. Use when adding hero text
  animations, interactive backgrounds, micro-interactions, or scroll/hover
  effects to a React/Next.js/Vite frontend.
---

# React Bits (`reactbits.dev`) Skill

Use this skill when adding high-craft animated React components from **React Bits** (`https://reactbits.dev`).

## 1. Installation

React Bits copies component source code directly into your project (no monolithic `react-bits` package). Choose the CLI that matches your setup:

### Option A: `shadcn` CLI (Recommended when `components.json` exists)
```bash
npx shadcn@latest add @react-bits/<ComponentName>-<Flavor>
```

### Option B: `jsrepo` CLI
```bash
npx jsrepo@latest add https://reactbits.dev/r/<ComponentName>-<Flavor>
```

*(Use `pnpm dlx`, `yarn dlx`, or `bun x --bun` if using another package manager.)*

### Flavor Suffixes
Match the suffix to the project's stack:
* `-TS-TW` — TypeScript + Tailwind CSS (most common for modern Next.js / Vite)
* `-TS-CSS` — TypeScript + Plain CSS
* `-JS-TW` — JavaScript + Tailwind CSS
* `-JS-CSS` — JavaScript + Plain CSS

Example:
```bash
npx shadcn@latest add @react-bits/SplitText-TS-TW
```

## 2. Usage & Quality Guidelines

1. **Restraint & Purpose**: Use animations to guide attention (hero typography, key CTAs, subtle backgrounds), not on every card or section.
2. **Accessibility (`prefers-reduced-motion`)**: Always ensure animated components respect `prefers-reduced-motion: reduce` so users sensitive to motion get a clean static fallback.
3. **Performance**:
   * Lazy-load heavy WebGL/Canvas backgrounds (e.g., `next/dynamic` with `ssr: false` or `React.lazy`) so they do not block Largest Contentful Paint (LCP).
   * Prefer GPU-composited properties (`transform`, `opacity`) over layout-triggering properties.
4. **Customization**: After installing, adjust colors, timing, and easing to match the project's design tokens rather than keeping default demo colors.
