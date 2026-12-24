# Spade theme

The web app uses the Spade Core Banking look: Spade purple, zinc neutrals, the
Geist typeface, pill-shaped buttons and one set of corners, in a light and a dark
theme. The palette is the one the customer portal and the public website use, so
the three products read as one.

This page explains where the theme lives, how light/dark switching works, and the
contrast measurements behind every colour.

## Where it lives

| File                                                                                                                | Role                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/theme/_spade.scss`                                                                                             | The Spade layer: tokens, bridges to the upstream token systems, Angular Material overrides, global polish. Loaded last from `src/main.scss`.                                                           |
| `src/app/shared/theme-picker/theme.model.ts`                                                                        | Brand presets. `spade` is the default; tenants can still pick another preset or a custom colour.                                                                                                       |
| `src/theme/_material-palette.scss`                                                                                  | Material palettes. Dark mode uses each brand's light tone (see below).                                                                                                                                 |
| `src/app/shared/theme-toggle/`                                                                                      | The toolbar and login toggle (`theme-toggle.component.*`, upstream's template kept), the mode type (`theme-mode.ts`) and `ThemingService`. The System / Light / Dark choice is in `src/app/settings/`. |
| `src/index.html`                                                                                                    | The no-flash script and the Geist font links.                                                                                                                                                          |
| `src/theme/_dark_content.scss`, `src/app/loans/loans.component.scss`, `src/assets/styles/_entity-list.scss`         | Upstream files whose hard-coded dark greys, link blue and token values were pointed at the Spade tokens.                                                                                               |
| 17 screen stylesheets (journal entries, loan tabs, client general tab, run report, entity header, status rows, ...) | Their per-screen copies of upstream's redesign palette (`--je-*`, `--ch-*`, ...) were re-pointed at the Spade tokens; see [Per-screen palettes](#per-screen-palettes).                                 |
| Loan and savings account dashboards, global dashboard (`dashboard-engine`)                                          | Migrated by hand: literals in rules became `var(--spade-*, <old literal>)`.                                                                                                                            |
| `src/app/shared/theme-toggle/theme-colors.ts`                                                                       | `chartThemeColors()` and `withAlpha()`: the Spade colours for Chart.js, read from `<body>` when a chart is built. See [Charts](#charts).                                                               |

### Why one layer

This repository is a fork that merges openMF/web-app regularly. Every upstream
file restyled by hand becomes a merge conflict at the next sync. So the look is
concentrated in `_spade.scss`, and it reaches the rest of the app by re-pointing
the token systems upstream already uses, rather than by editing components:

1. `--spade-*`: the Spade tokens, defined only in `_spade.scss`.
2. `--brand-primary-100/500/700`: the tenant brand colour. `_spade.scss` declares
   the Spade values on `:root`; `ThemeStorageService` overrides them inline for a
   tenant with another colour. This also makes every upstream
   `var(--brand-primary-500, #1074b9)` fallback unreachable.
3. `--md-sys-color-*` and `--mat-sys-*`: read by the toolbar, side menu and about
   400 component rules. Upstream never defined most of them globally, so they fell
   back to hard-coded Mifos blues and greys.
4. `--ds-*`: upstream's design tokens (`src/assets/styles/_design-tokens.scss`),
   about 2,000 uses. Same names, Spade values. `--ds-action-*` is deliberately
   left alone.
5. Angular Material component tokens, through `mat.*-overrides()` mixins. These
   fail the build if Material renames a token, so a Material upgrade cannot
   silently drop an override.

When an upstream sync brings a new screen, it picks up the Spade palette as long
as it uses one of these token systems. Hard-coded colours in component styles do
not follow; see [Remaining work](#remaining-work).

### Selector rules in `_spade.scss`

- Plain token values go on `body` (light) and `body.dark-theme`.
- Tokens defined with `var()` go on the elements that carry the theme class:
  `body` and the `<mifosx-web-app>` root, which has the class too through
  `WebAppComponent`'s host binding. A custom property's `var()` resolves on the
  element that declares it, so declaring these on `:root` would make dark mode
  inherit values already resolved from the light ones. Missing the app root let
  Material's `.dark-theme` tokens win there and the page measured `#303030`.

## Light, dark and system

Users choose **System**, **Light** or **Dark** in **Settings > Theme and Font**. The
toolbar and login page keep upstream's one-click toggle: it switches to the other
theme and records that as Light or Dark. Its template, accessible name ("Switch to
dark theme" / "Switch to light theme") and single button are upstream's on purpose:
the upstream Playwright suite turns dark mode on through that button, so changing
it would break those tests at every sync.

| Mode         | Behaviour                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| System       | Follows the OS `prefers-color-scheme`, live: the app switches when the OS does, without a reload. The default for anyone who never chose. |
| Light / Dark | Fixed. Never follows the OS (the WEB-1221 guarantee), because the user picked it deliberately.                                            |

Storage, in `localStorage`:

- `mifosXThemeMode`: `"system"`, `"light"` or `"dark"` (JSON string).
- `mifosXThemeDarkEnabled`: the boolean the old two-state toggle stored. Read once
  to migrate: `true` becomes Dark and `false` becomes Light (the old toggle wrote it
  only when pressed, so either value is an explicit choice). Still written, true
  only for Dark, so an older build served from the same origin keeps an explicit
  Dark choice.

**No flash.** An inline script at the top of `<body>` in `src/index.html` applies
the same resolution before Angular loads: it sets `dark-theme` or `light-theme` on
`<body>`, and `color-scheme` and `data-theme` on `<html>`. Dark-mode users therefore
never see the light theme while the bundle loads. The script cannot import
`theme-mode.ts`, so it duplicates the keys and rules: change them together.

`ThemingService` API:

- `setMode(mode)`: what the toggle and Settings call. Persists, publishes on
  `mode`, applies.
- `theme`: the applied class (`light-theme` / `dark-theme`). Charts subscribe to
  re-render.
- `isDarkMode()`: the applied theme. Use this, not
  `SettingsService.themeDarkEnabled`, which is deprecated because in System mode
  on a dark OS nothing "dark" is stored.
- `setDarkMode(dark)`: applies a class without storing a mode. Kept for upstream
  callers.

## Palette

| Token                       | Light                             | Dark                              | Use                                                           |
| --------------------------- | --------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| `--spade-canvas`            | `#f6f6f7`                         | `#0b0b0d`                         | Page behind cards                                             |
| `--spade-surface`           | `#ffffff`                         | `#17171a`                         | Cards, tables, panels                                         |
| `--spade-surface-sunken`    | `#f4f4f5`                         | `#121215`                         | Wells and stripes inside a card                               |
| `--spade-surface-muted`     | `#f4f4f5`                         | `#222226`                         | Inputs, table headers, hover rows                             |
| `--spade-surface-raised`    | `#ffffff`                         | `#1f1f23`                         | Menus, dialogs, popovers                                      |
| `--spade-line`              | `#e4e4e7`                         | `rgb(255 255 255 / 9%)`           | Hairlines, dividers (decorative)                              |
| `--spade-line-strong`       | `#d4d4d8`                         | `rgb(255 255 255 / 16%)`          | Card and button outlines (decorative)                         |
| `--spade-field-border`      | `#8a8a93`                         | `#7a7a84`                         | Input outlines (must reach 3:1)                               |
| `--spade-text-1`            | `#18181b`                         | `#f4f4f5`                         | Primary text                                                  |
| `--spade-text-2`            | `#52525b`                         | `#a1a1aa`                         | Secondary text                                                |
| `--spade-text-3`            | `#696972`                         | `#8b8b94`                         | Tertiary text, hints                                          |
| `--spade-brand`             | `--brand-primary-500` (`#6155f5`) | `--brand-primary-100` (`#9d97ff`) | Fills, links, focus rings, active states                      |
| `--spade-brand-strong`      | `--brand-primary-700` (`#4035c4`) | `--brand-primary-100`             | Brand text on a brand tint                                    |
| `--spade-brand-deep`        | brand-700 at 65% (`#2a227f`)      | the same                          | Fills under white text; text on the light accent in dark mode |
| `--spade-on-brand`          | `#ffffff`                         | `#18181b`                         | Label text on a brand fill                                    |
| `--spade-success` / `-soft` | `#047857` / `#ecfdf5`             | `#6ee7b7` / `#162e28`             | Status                                                        |
| `--spade-warning` / `-soft` | `#b45309` / `#fffbeb`             | `#fcd34d` / `#362a18`             | Status                                                        |
| `--spade-danger` / `-soft`  | `#b91c1c` / `#fef2f2`             | `#fca5a5` / `#351d20`             | Status                                                        |
| `--spade-info` / `-soft`    | `#0369a1` / `#f0f9ff`             | `#7dd3fc` / `#162b37`             | Status, `.alert`                                              |

The dark soft tints are opaque: 14% of the status hue over the surface,
precomputed, so they do not change with what sits behind them.

Shapes: fields 8px, cards 14px, dialogs 20px, buttons and chips pills, small
badges 6px. Type: Geist (`--spade-font-sans`), Geist Mono for figures.

**Dark mode uses the light brand tone.** Material's dark palette takes each
preset's `light` value as hue 500, with dark label text. The saturated mid-tone
used in light mode measured 2.0 to 2.65:1 on the old dark surfaces, failing AA.
`theme.model.spec.ts` checks every preset's `light` tone against the dark surfaces.

**Toolbar.** Light mode keeps the Mifos pattern of a brand-coloured bar, now Spade
purple. In dark mode it is the card surface with a hairline, because the toolbar
hard-codes white text and a bright bar glares at night.

**Account headers.** The brand slab at the top of client, group, centre, loan,
savings, share and deposit views is brand-500 under white text in light mode. In
dark mode the primary role is the light tone, which made a glaring slab and, on
savings, shares and deposits (white text hard-coded upstream), about 2.3:1. Dark
mode paints these headers `--spade-brand-deep` under white text instead: 12.09:1
for Spade and at least 11.99:1 for every preset. Two upstream header
systems exist (`<mifosx-account-header>` and `.account-card .header`); both are
handled in section 5 of `_spade.scss`.

### Charts

Canvas charts cannot read CSS custom properties, so the dashboards hard-coded a
Tailwind blue and slate greys. `chartThemeColors()` in
`src/app/shared/theme-toggle/theme-colors.ts` reads the live `--spade-*` roles
from `<body>` when a chart is built, and the dashboards already rebuild their
charts when `ThemingService.theme` emits. Series map to roles: primary series
brand, interest warning, repaid and deposits success, overdue and withdrawals
danger, a fourth category info, ticks text-3, legends text-2. Only plain tokens
are read (Chart.js cannot parse `color-mix()`); use `withAlpha()` for translucent
fills. Without the Spade CSS (unit tests) each colour falls back to the literal the
dashboard used before.

## Contrast

WCAG 2.2 AA asks 4.5:1 for normal text, 3:1 for large text (24px, or 18.67px bold),
and 3:1 for UI component boundaries and focus indicators (1.4.11). Measured with
the WCAG 2.x relative-luminance formula, with tints computed as the browser's
sRGB `color-mix()`.

| Pair                                       | Light                  | Dark                                | Needs | Status |
| ------------------------------------------ | ---------------------- | ----------------------------------- | ----- | ------ |
| text-1 on canvas                           | 16.40                  | 17.89                               | 4.5   | Pass   |
| text-1 on surface                          | 17.72                  | 16.28                               | 4.5   | Pass   |
| text-1 on raised                           | 17.72                  | 14.94                               | 4.5   | Pass   |
| text-2 on surface-muted                    | 7.03                   | 6.18                                | 4.5   | Pass   |
| text-2 on surface-sunken                   | 7.03                   | 7.30                                | 4.5   | Pass   |
| text-3 on surface-muted                    | 4.94                   | 4.69                                | 4.5   | Pass   |
| text-3 on canvas / sunken                  | 5.03                   | 5.54                                | 4.5   | Pass   |
| field-border on surface-muted              | 3.11                   | 3.73                                | 3.0   | Pass   |
| field-border on surface                    | 3.42                   | 4.21                                | 3.0   | Pass   |
| brand (text, link, focus ring) on surface  | 5.09                   | 7.07                                | 4.5   | Pass   |
| brand on canvas                            | 4.71                   | 7.78                                | 4.5   | Pass   |
| brand on surface-muted                     | 4.63                   | 6.27                                | 4.5   | Pass   |
| on-brand label on brand fill               | 5.09                   | 7.01                                | 4.5   | Pass   |
| brand-strong on strong brand tint          | 6.86                   | 5.09                                | 4.5   | Pass   |
| white on deep brand (`--ds-blue-900`)      | 12.09                  | 12.09                               | 4.5   | Pass   |
| deep brand on light brand accent           | n/a                    | 5.08 (presets 5.05 or more)         | 4.5   | Pass   |
| white on account header                    | 5.09 (brand-500)       | 12.09 (deep; presets 11.99 or more) | 4.5   | Pass   |
| white on dark-mode list button (`#6155f5`) | n/a                    | 5.09                                | 4.5   | Pass   |
| toolbar text on toolbar                    | 5.09 (white on purple) | 17.89                               | 4.5   | Pass   |
| success on its soft tint                   | 5.21                   | 9.47                                | 4.5   | Pass   |
| warning on its soft tint                   | 4.84                   | 9.70                                | 4.5   | Pass   |
| danger on its soft tint                    | 5.91                   | 8.21                                | 4.5   | Pass   |
| info on its soft tint                      | 5.57                   | 8.78                                | 4.5   | Pass   |

Rejected while designing (why the values above differ from the portal's):

- Portal muted `#71717a` on canvas: 4.47. Replaced by `#696972` for text-3.
- Portal `#d4d4d8` as an input border: 1.48. Kept for decorative outlines only.
- `#6155f5` as text on its own strong tint: 4.20. Hence `--spade-brand-strong`.
- Upstream `--ds-text-3` `#8fa5bc` on white: 2.54. Now text-3.
- Upstream dark-mode brand `#1074b9` on `#303030` / `#424242`: 2.65 / 2.02.

Re-measure when changing any value; a small change near a threshold can fail.

## Per-screen palettes

Many upstream screens declare their own copy of the redesign palette on `:host`
and `:host-context(.dark-theme)`, under a screen prefix (`--je-blue-700`,
`--ch-surface`, `--row-state-paid`, ...). They were re-pointed at the Spade tokens
mechanically, with these rules:

- Only custom-property **definitions** change, never the rules that use them.
- A definition changes only when both its role suffix (`-surface`, `-text-2`,
  `-blue-700`, `-paid-bg`, ...) and its current value match the redesign palette's
  light or dark value. A token that merely shares a hex value with another role is
  left alone.
- The old value stays as the `var()` fallback, e.g.
  `--je-surface: var(--spade-surface, #fff)`.
- `font-family: 'DM Sans', ...` (a face that is never loaded) becomes
  `var(--spade-font-sans, 'DM Sans', ...)`.

Role mapping: `blue-700` to brand-strong, `blue-600` to brand, `blue-50/20` to the
brand tints, `blue-900` to brand-deep, `surface`, `surface-alt` (sunken),
`surface-h` (muted), `border`, `border-strong`, `text-1/2/3`, `paid`/`credit` to
success, `partial` to warning, `alert` to danger, `debit` to info, `zero` to text-3.
After an upstream sync, rerun the same mapping on any new screen that copies the
palette.

## Other fixes made with the restyle

- Dark mode inverted every `.profile-image`, turning uploaded client photos into
  negatives. Only the grey placeholder silhouette (`user_placeholder.png`) is
  inverted now.
- The `--loan-*` brand tints were written as Sass `rgba()` around a `var()`, which
  compiles to invalid CSS, so they never rendered. They now use `color-mix()`.
- Upstream's `.alert` used a fixed light blue that glared in dark mode; it uses the
  info tint now.
- The 12px white-blue-white loading strip under the toolbar is now a 3px brand
  gradient that fades to transparent.
- The 404 page was a full-bleed Mifos blue; it is now the page canvas with a
  brand-coloured title.
- On the loan account dashboard, metric labels (slate-400) and status figures
  (emerald-500 and friends) measured about 2.5:1 on white; they use text-3 and the
  status roles now.
- The global dashboard's dark-mode Export button forced light-blue text onto a
  light-purple raised button, and its hover emptied the button: both were written
  for an outlined button. It uses the brand fill and on-brand text now.
- The client signature chip under the photo kept the light brand tone in dark
  mode, under white text; it follows the deep header fill now.

## Keeping upstream's Playwright suite green

Upstream's end-to-end tests run on every PR and some of them check colours. When a
test pinned an upstream palette value, it was changed to resolve the token in the
page and compare with that, so it passes for any brand: the loan approval primary
button (`--md-sys-color-primary`), the teller header (`--ds-blue-900`) and the
investment result figure (`--ds-surface-alt`). Tests that read Spade-branded text
read the label from the served catalogue (the login connection card), and tests
that wait for a translation file match its path, because Spade adds a
cache-busting `?v=` query.

The theme itself was adjusted where the suite measures computed colours:

- The dark soft status tints are opaque, because a contrast check reads
  `getComputedStyle()` and cannot see through alpha.
- `--spade-brand-deep` is dark enough to serve as text on the light brand accent,
  as upstream's navy `--ds-blue-900` does on teller buttons and step icons.
- Geist's figures are wider than Roboto's, so the office services coverage axis
  ("00:00" … "24:00") is tracked in by `-0.03em` (`_spade.scss`, section 7). Its
  labels then fit the 320px layout without overlapping. If another upstream layout
  test fails on a width check, look first at what Geist's metrics do to it.

To run the mocked suite locally: `npm run build`, then
`E2E_SUITE=mocked npx playwright test --project=mocked`.

## Remaining work

- About 1,200 colour literals remain in component styles (outside `var()`
  fallbacks and the re-pointed palettes). Most sit on screens that already read the
  tokens for their main surfaces. Migrate a screen when it looks off-palette, by
  hand, the way the account dashboards were: decide each literal's role (`#fff`
  can be a surface, a label on a fill or a ring) and write
  `var(--spade-<role>, <old literal>)`. The largest left are `manage-dashboards`
  and `dashboard-widget`.
- Other Chart.js charts (reports, dashboard widgets) still use their own colours;
  move them to `chartThemeColors()` as they are touched. Chart tooltips and grid
  lines on the account dashboards keep upstream's neutral values, which suit both
  palettes.
- `dashboard-widget` still darkens map tiles with `filter: invert()`. That is the
  usual technique for raster tiles; removing it means switching to a dark tile
  provider, which is a licensing and attribution decision.
- Some upstream styles name `'DM Sans'` (not loaded, so they fall back to the
  system font) or `Roboto` directly; they do not follow Geist yet.

## Verifying a change

- `npx jest src/app/shared/theme-toggle src/app/shared/theme-picker src/app/settings`
- `npx ng build --configuration production`
- Look at the app in both themes. Set the mode before load with
  `localStorage.setItem('mifosXThemeMode', '"dark"')`, or emulate the OS scheme in
  the browser's dev tools with the mode on System.
