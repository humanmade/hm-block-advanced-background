# HM Block Advanced Background

Stacked CSS background layers and backdrop blur for WordPress `core/group` blocks.

Requires WordPress 6.5+.

## Features

- **Multi-layer backgrounds**: Add multiple image background layers to a group block. Each layer supports image selection, size (auto/contain/cover/custom), X/Y position with unit picker, repeat mode, and fixed (parallax) attachment.
- **Backdrop blur**: Set a `backdrop-filter: blur(Xpx)` value on any group block via a range control.
- **Editor preview**: Background layers are previewed live in the block editor canvas via an injected `<style>` tag.
- **PHP render**: Both features write inline `style=""` attributes at server-render time — no extra CSS file is loaded on the frontend.

## Note on Core Background Support

This plugin disables WordPress Core's native group background panel (`supports.background = false`) to avoid double-rendering. If you need to restore Core's native background support, add this to your theme or plugin:

```php
add_filter( 'hm_block_advanced_background/disable_core_background', '__return_false' );
```

## Installation

```bash
composer require humanmade/hm-block-advanced-background
```

Or download the [latest release ZIP](https://github.com/humanmade/hm-block-advanced-background/releases) and install via the WordPress plugin uploader.

## Architecture

- `src/index.js` — Editor extension. Registers `backgrounds` (array) and `backdropBlur` (number) attributes on `core/group`. Renders the multi-layer background controls and backdrop blur range in the Styles inspector panel.
- `inc/render.php` — `render_block_core/group` filters (prio 30) that stamp background-image/size/position/repeat/attachment and backdrop-filter as inline styles. Also provides `filter_block_type_metadata` to disable Core's background panel.
- `webpack.config.js` — Single `index` entry (editor only — no frontend script or CSS needed).

## Developer workflow

```bash
npm install
npm run build        # production build
npm run start        # watch mode
npm run lint:js      # lint JavaScript
npm run lint:css     # lint CSS (N/A — no .scss files)
npm run playground:start  # start WordPress Playground at http://127.0.0.1:9400
npm run test:e2e     # run Playwright tests
```

## Release workflow

See [RELEASE.md](RELEASE.md).
