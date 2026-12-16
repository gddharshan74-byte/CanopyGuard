# Design and Motion Specification — CanopyGuard

## 1. Design intention

Create a premium environmental-science and civic-technology brand: cinematic and emotionally engaging on the public landing page; restrained, precise and information-rich in the operational app. Do not make every page look like a creative agency concept or an AI template.

## 2. Typography

- Display and headings: Inter Tight or Manrope, weights 500–700.
- Body and controls: Inter or Manrope, weights 400–600.
- Small data labels, IDs and coordinate readouts: JetBrains Mono.
- Use 12/14/16/18/20/24/30/40/56/72 px scale.
- Body text 15–17 px with line-height 1.5–1.65.
- Hero heading desktop 64–96 px, mobile 38–52 px; natural wrapping.
- Avoid long all-caps mono copy and excessive font mixing.

## 3. Colour tokens

```css
:root {
  --cg-forest-950: #102C25;
  --cg-forest-800: #174B39;
  --cg-leaf-600: #43835B;
  --cg-sage-300: #A7C59A;
  --cg-paper: #F6F7F2;
  --cg-mist: #E7ECE7;
  --cg-charcoal: #1D2924;
  --cg-muted: #65736B;
  --cg-border: #DCE3DC;
  --cg-white: #FFFFFF;
  --cg-warning: #B7791F;
  --cg-danger: #B54747;
  --cg-info: #386B8A;
}
```

Do not use success green for unverified claims. Do not rely on colour alone for status.

## 4. Component and layout system

- 12-column desktop grid.
- 4 px base spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Content maximum width 1440 px.
- Reading width 680–760 px.
- Cards use subtle borders, small shadows only where needed, consistent radii (8/12/16 px).
- Public website uses larger whitespace and full-bleed photography.
- App uses fixed sidebar, top bar, page title, filter/action bar and content grid.
- Map should dominate the GIS page; avoid putting multiple unrelated KPI cards above it.

## 5. Landing-page pinned story

Use the attached Mossline concept only as an interaction reference: a sticky/pinned long-scroll stage, cinematic camera move, atmospheric depth, staged data overlays, hotspots and a solutions surface that arrives after the story. The uploaded specification uses a 640vh pinned story, hidden preloaded video and cached frames, multiple layers, floating rocks, fog, data hotspots and a final rounded solutions panel. CanopyGuard should adopt the narrative technique, not its brand, exact copy, asset URLs, carbon values, fictional sensor claims or blockchain messaging.

### CanopyGuard story beats

1. **Hero — one tree:** original 3D mature urban tree within a Bengaluru-inspired terrain/streetscape; headline `A healthier city begins with the trees we protect.`
2. **Fly-in — tree to street:** camera travels through the canopy and descends toward a roadside tree; roots, crown and built environment appear as visual storytelling.
3. **Tree to locality:** pull out into the locality map; genuine spatial layers appear one by one with source/date labels.
4. **Evidence to action:** show a selected tree profile, a report, professional inspection and work-order path. Any interface preview must be real or labelled illustrative.
5. **GreenPulse:** locality indicators appear separately: canopy, population, heat, air-quality station context, green-space access and biodiversity. Transition to candidate planting locations and a scenario/action plan.
6. **Solutions panel:** warm paper section slides up with three product pillars and navigation into the functional platform.

### Scroll mechanics

- Desktop may use a pinned section around 500–640vh depending on the final storyboard and user testing. Do not blindly copy a fixed value if it causes awkward pacing.
- Use GSAP ScrollTrigger with `scrub` and a single timeline, or Motion `useScroll` for simpler scroll-linked scenes. Do not control the same transform through multiple frameworks.
- For 3D scene, use React Three Fiber. Animate camera position/rotation and selected scene objects from one normalized progress value.
- For pre-rendered video fallback, use an original/appropriately licensed silent video and a poster. Avoid live repeated seeking that causes stutter. If using a frame sequence, use compressed responsive frames, progressive loading, limited cache/memory and a fallback.
- A high-resolution hero poster must be visible before the scene is ready; do not show a blank canvas.
- Add a small progress indicator, `Skip animation` and `Skip to platform` controls.
- After the pinned story, a rounded light panel rises into view with three solution cards.

### Motion curve and timing

- Primary ease: `cubic-bezier(0.2, 0.8, 0.2, 1)` for entrances.
- Standard hover: 180–280 ms.
- Card reveal: 450–700 ms, small stagger.
- Page transition: 250–400 ms; respect reduced motion.
- Scroll-linked camera uses smoothed progress and no layout thrashing.
- Use transform/opacity where possible; do not animate width/height/top/left every frame.
- Keep pointer parallax subtle and disable on touch/reduced motion.
- Card tilt max 3–4 degrees; avoid excessive 3D tilt on data tables.
- Hotspots should be keyboard-focusable and work on touch; click opens details, not hover-only.

## 6. Navbar

### Desktop

- Fixed full-width, height 76–84 px.
- Three zones: wordmark left, centred navigation, actions right.
- Transparent over hero; transition to warm-paper/90% opaque with subtle border after hero.
- Links: Platform, GreenPulse, Data & Methods, Impact, About.
- CTAs: Explore map and Report an issue.
- Logo uses an original leaf/canopy mark and CanopyGuard wordmark.

### Mobile

- 64–72 px header.
- Hamburger opens an accessible drawer/overlay.
- Trap focus while open, close with Escape, restore focus to trigger.
- Keep Report an issue visible or one tap away.
- No hover-dependent functionality.

## 7. Page-specific visual direction

- Command Centre: refined public-sector analytics, compact cards, consistent chart legends and date/source labels.
- Map: neutral basemap, legible tree markers, compact filter rail, layer list, selected-tree drawer and scale/legend.
- Tree profile: editorial record layout, identity band, attribute groups, evidence gallery and timeline.
- Citizen report: friendly stepper, large touch inputs, location picker and clear confirmation.
- Officer triage: high-clarity table/Kanban, status and priority reasons, keyboard-friendly actions.
- Field inspection: mobile-first, one task per screen/section, large inputs, offline state.
- Risk assessment: clear grouped inspection factors, calculation steps, method-version disclosure and human review.
- Maintenance: work-order timeline, assignment card, evidence comparison and verification state.
- Health analytics: meaningful variety of charts, not scatter-only. Include line charts for repeated observations, bars for categorical comparison, stacked bars for composition, histograms/box plots for distributions and maps for geography.
- GreenPulse: map-led analysis with indicator cards, evidence panels, confidence/data coverage labels, methodology drawer and action plan.
- Planting planner: candidate-site map, constraint checklist, scenario controls, low/base/high estimate and downloadable plan.
- Provenance: searchable source table, release cards, schema/CRS summary, hash and limitations.

## 8. Photography and 3D assets

- Use original 3D tree/urban environment assets, commissioned or generated imagery, or verified licensed photographs.
- Do not reuse the Mossline asset URLs or any image without permission.
- Create `CONTENT_AND_ASSET_REGISTER.md` with asset file, creator/source, licence, retrieval date, allowed use, attribution and alt text.
- Prefer authentic Bengaluru streets/trees and native species references over generic rainforest imagery.
- Avoid fake sensor equipment, fake station IDs or fabricated environmental data in visual overlays.

## 9. Performance and accessibility

- Use WebGL only in the public hero; do not load a heavy 3D scene in the operational pages.
- Lazy-load 3D model and textures, use compressed glTF and device-aware DPR.
- Pause/render less when offscreen.
- Mobile fallback: static/short video scene, no expensive pinned camera path.
- Reduced-motion: remove pin/scrub camera; reveal the story as simple stacked content.
- Provide alt text for imagery, accessible map/list alternative and chart summary tables.
- Test keyboard, touch, contrast, zoom, 200% scaling and screen reader labels.
