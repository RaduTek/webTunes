# AGENTS.md

Guidelines for working on **webTunes**, a modular, iTunes 10-inspired web media player and library manager built with React 19, TypeScript, Vite, and CSS Modules.

---

## Architecture & Project Structure

```text
src/
├── assets/        # SVG glyphs and sidebar icons
├── components/
│   ├── controls/  # Reusable Aqua/Snow Leopard controls (Button, Checkbox, ProgressBar, TabView)
│   ├── icons/     # Icon wrappers
│   ├── info/      # TrackInfoProvider & TrackInfoModal ("Get Info")
│   ├── layout/    # AppShell, TopBar, Sidebar, LcdDisplay, StatusBar, QueueSidebar, NowPlayingArtwork
│   ├── library/   # TrackTable, TrackRow, AlbumGrid, CoverFlow, CoverFlowSplitView, ListPane
│   ├── menu/      # ContextMenu and menu item hooks
│   └── modal/     # Draggable Modal window
├── hooks/         # Shared UI hooks (useLibraryLoad, useWheelSlider, useTypeAhead, etc.)
├── pages/         # Route-level views (Songs, Albums, AlbumDetail, Artists, Genres, Playlist, Sources)
├── sources/       # Pluggable media providers (CatalogProvider, SourceRegistry, demo/, jellyfin/, local/)
├── state/         # React contexts, reducers, and storage helpers
├── styles/        # reset.css, global.css, tokens.css, themes/itunes-10.css
├── types/         # Shared domain types (media, source, etc.)
└── utils/         # Pure formatting, navigation, type-ahead, and sorting helpers
```

- **Reference metrics**: `reference/UI_METRICS_SUMMARY.md` documents extracted iTunes 9.1.1 / 10.6.3 / 11.4 layout dimensions, column widths, and typography. Default visual target is iTunes 10.6.3.
- **Pluggable sources**: New media sources implement `CatalogProvider` and register through `SourceRegistry` rather than coupling UI components to a specific backend.
- **Static-host friendly routing**: `HashRouter` + Vite `base: './'` must be preserved so builds run from any subpath.
- **Branching & releases**: Active development happens on `dev`; `main` is fast-forwarded from `dev` for releases, which triggers `.github/workflows/deploy-pages.yml` to build and publish to GitHub Pages.

---

## Code Rules

### TypeScript & Imports
- TypeScript `strict` mode is enabled, along with `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch`.
- Use the `@/` path alias for imports from `src/` (e.g. `@/components/modal/Modal`).
- Use `type` imports (`import type { ... }` or inline `type`) for type-only symbols.
- Prefix intentionally unused variables or parameters with `_`.
- Keep pure logic (reducers, math, column sizing, type-ahead, mappers) in standalone `.ts` modules so they are easy to unit test without mounting React trees.

### Formatting & Linting
- Follow `.prettierrc` and `.editorconfig`: 4-space indentation, single quotes, semicolons, trailing commas (`all`), 100-character print width, LF line endings.
- Avoid introducing new ESLint errors or `react-hooks` violations.

### Styling & Theming
- Use CSS Modules (`*.module.css`) co-located with components.
- Drive colors, typography, spacing, and shadows through semantic `--wt-*` custom properties in `src/styles/tokens.css`, overridden per theme in `src/styles/themes/` via `[data-theme="..."]`. Avoid hardcoding theme colors directly in component CSS when a token fits.
- Keep interactive UI accessible: proper ARIA roles (`dialog`, `tablist`, `tab`, `tabpanel`, `menu`, etc.), keyboard navigation, and focus management (e.g. modals trap Tab focus and restore focus on close).

### Verification
Before finishing a task, run the relevant checks:
- `npm run typecheck` (`tsc -b --noEmit`)
- `npm test` (`vitest run`)
- `npm run lint` (`eslint .`)
- `npm run format:check` (or `npm run format`)

Add or update co-located `*.test.ts` / `*.test.tsx` tests when changing logic, reducers, or interactive components.

---

## Implementing UI Features for Efficient Rendering

webTunes targets large music libraries (thousands of tracks/albums) and smooth 60–120 fps interactions on Chromium and other browsers. Follow these patterns when building or modifying UI features:

### 1. Split Contexts by Update Frequency
- Never subscribe broad component trees to high-frequency state (playback `currentTime`, active scrubbing, volume changes).
- `PlayerContext` is split into four hooks:
  - `usePlayerActions()` — stable callbacks (does not re-render on state changes)
  - `usePlayerState()` — current track, play/pause, queue, shuffle/repeat
  - `usePlayerVolume()` — volume and mute state
  - `usePlayerTime()` — `currentTime` / `duration` updates
- Always subscribe to the narrowest context hook needed. If adding a new context with both fast-changing and slow-changing values, split it the same way.

### 2. Keep High-Frequency Gestures Out of React State
- Do **not** call `setState` on every `pointermove`, `wheel`, or `scroll` event for purely visual updates (dragging a modal, scrubbing, Cover Flow thumb movement).
- Store transient gesture state in `useRef`, coalesce DOM updates with `requestAnimationFrame`, and mutate `el.style.transform` directly (see `src/components/modal/Modal.tsx` and `src/components/library/CoverFlow.tsx`).
- Flush any pending frame on pointer release (`onLostPointerCapture` / `pointerup`) so the element lands on the exact final position, and `cancelAnimationFrame` on unmount.
- For interactive controls like sliders (`TopBar`, `LcdDisplay`), isolate local drag/scrub state in the leaf component and commit to shared state only when appropriate.

### 3. Animate Compositor-Only Properties & Promote Moving Layers
- Animate `transform: translate3d(x, y, 0)` / `scaleX(...)` and `opacity` instead of layout properties (`left`, `top`, `width`, `height`, `margin`).
- Round translated pixel coordinates (`Math.round`) to prevent subpixel text blur and Chromium re-rasterization churn.
- Add `will-change: transform` to elements that move continuously or carry large blurred `box-shadow`s over semi-transparent scrims (e.g. `Modal`, slider fills/thumbs, Cover Flow cards). Without a dedicated compositor layer, Chromium re-rasterizes the shadow and invalidates the backdrop on every frame.
- Avoid expensive paint effects on layered or frequently updated UI:
  - Do not use `backdrop-filter` on popups or menus (`ContextMenu`).
  - Prefer `opacity` overlays over animated CSS `filter: brightness(...)` (`CoverFlow`).

### 4. Prevent Layout Thrashing in Hot Paths
- Never call layout-reading APIs (`getBoundingClientRect()`, `offsetWidth`, `scrollHeight`) inside `pointermove`, `wheel`, or `scroll` handlers.
- Measure once on `pointerdown` (caching both element bounds and `window.innerWidth` / `window.innerHeight`) or track container dimensions asynchronously with `ResizeObserver`.

### 5. Virtualize & Isolate Large Collections
- Lists that scale with library size (`TrackTable` in both flat and album-grouped modes, `QueueSidebar`) must virtualize rendered rows and avoid recreating per-row closures or objects unnecessarily.
- For large grids that are not manually virtualized (`AlbumGrid`), use `content-visibility: auto` with `contain-intrinsic-size` so off-screen cards skip layout and paint.

### 6. Use CSS Containment Carefully
- Add `contain: layout style` to independent chrome and floating surfaces (`AppShell` panes, `TopBar`, `Sidebar`, `StatusBar`, `ContextMenu`, `Modal` window) to scope style and layout invalidation.
- Add `contain: strict` to fixed-size scroll containers and fixed-height virtualized rows (`TrackTable`, `QueueSidebar`, `AlbumGrid`, `CoverFlow`).
- **Watch out for clipping**: Never put `contain: paint` (or `contain: strict`) on an element that draws an outer `box-shadow` or overflow popout—paint containment clips everything outside the border box.

### 7. Use Declarative CSS Instead of Global Non-Passive Listeners
- Do not attach global non-passive `wheel` or `touchmove` listeners on `window` or `document`; they force Chromium to wait on the main thread before scrolling.
- Use CSS `overscroll-behavior: none`, `overscroll-behavior-x: none`, and `touch-action` (`touch-action: pan-y` on `html`/`body`, `touch-action: none` on draggable title bars and sliders) to control browser gestures on the compositor thread.
