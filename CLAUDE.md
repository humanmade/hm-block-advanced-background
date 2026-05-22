# HM Block Advanced Background

Stacked CSS background layers and backdrop blur for WordPress group blocks.

## Commands

```bash
npm run build              # production build → build/
npm run start              # watch mode
npm run lint:js            # lint JavaScript
npm run playground:start   # start WordPress Playground at http://127.0.0.1:9400
npm run test:e2e           # run Playwright tests
npm run plugin-zip         # create release ZIP
```

## Key files

- `hm-block-advanced-background.php` — bootstrap; enqueues editor assets and registers render filters
- `inc/render.php` — PHP render filters + `filter_block_type_metadata` + `bg_resolve_position()` helper
- `src/index.js` — editor extension (background layers UI + backdrop blur range control)
- `webpack.config.js` — single `index` entry only (editor script, no frontend assets)

## Architecture notes

- **No frontend assets**: Backgrounds and backdrop blur are applied as inline `style=""` attributes by PHP at render time. There is no `view.js` or `view.css`.
- **Two render filters**: Both `render_advanced_background` and `render_backdrop_blur` hook `render_block_core/group` at priority 30. They apply independently — a block can have both.
- **Core background disabled**: `filter_block_type_metadata` sets `supports.background = false` on core/group to avoid double-rendering. Opt-out: `add_filter( 'hm_block_advanced_background/disable_core_background', '__return_false' )`.
- **Attribute stability**: `backgrounds` (array) and `backdropBlur` (number) attribute names are kept identical to the original ol-theme implementation for content backwards compatibility.
- **`bg_resolve_position()`**: Converts a side keyword (left/center/right/top/bottom) + optional CSS offset into a single background-position component. Mirrors the JS `resolvePositionValue()` in `src/index.js`.
- The `__VERSION__` placeholder in the main plugin file is replaced at release time by `release.yml`.
