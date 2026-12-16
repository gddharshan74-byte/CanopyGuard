---
name: motion-and-gsap
description: >-
  Design and implement 60fps web animations, scroll-triggered choreography,
  page transitions, and smooth scrolling using Motion (Framer Motion), GSAP,
  and Lenis while respecting accessibility and Core Web Vitals.
---

# Motion & Scroll Choreography Skill

Use this skill alongside `reactbits` and `modern-frontend-craft` when building high-craft animations and transitions.

## 1. Core Principles
* **GPU-Only Properties**: Animate `transform` (`translate`, `scale`, `rotate`) and `opacity`. Avoid animating `width`, `height`, `top`, `left`, or `box-shadow` directly on scroll.
* **Reduced Motion**: Wrap motion primitives in `prefers-reduced-motion: reduce` checks (e.g., `<MotionConfig reducedMotion="user">` in Motion, or `gsap.matchMedia()`).
* **LCP Protection**: Never hide above-the-fold hero content at `opacity: 0` waiting for JS hydration. Animate from subtle offsets or use CSS `@starting-style` / `animation-fill-mode: both`.

## 2. Tooling & Patterns
* **UI & Layout Transitions (`motion/react`)**: Use `layoutId` for shared-element tabs/pills, `AnimatePresence` for mount/unmount, and spring physics (`stiffness`, `damping`) for tactile micro-interactions.
* **Scroll Choreography (`gsap` + `ScrollTrigger`)**:
  * Always clean up GSAP contexts in React using `useGSAP()` from `@gsap/react` (or `gsap.context()` in `useEffect` return).
  * Use `scrub: true` (or `scrub: 0.5`) for parallax/progress effects tied to scroll position.
* **Smooth Scrolling (`lenis`)**: Sync Lenis with GSAP `ScrollTrigger.update` if both are used, and disable smooth scroll on nested scrollable containers (`data-lenis-prevent`).
