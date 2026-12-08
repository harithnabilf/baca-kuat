# Design notes

> Superseded for colour, type and buttons by `spec/REDESIGN.md` (8 Dec, about 10am). Contrast, no-red, motion and target-size rules still apply.

Written 8 Dec 2026, about 12.45am, before any CSS. Measured in the browser from apple.com (home page and the AirPods Pro product page, at 1024 px wide) and read from the Human Interface Guidelines pages on typography, colour, dark mode, layout and accessibility. We take the discipline. No Apple fonts, logos, images or copy are used.

## What was measured

### Type (apple.com, computed styles)

| Use | Size / line height | Weight | Letter spacing |
| - | - | - | - |
| Tile headline (home) | 48 / 52 px | 600 | -0.096 px |
| Smaller tile headline | 32 / 36 px | 600 | +0.064 px |
| Tile subhead | 24 / 28 px, 19 / 23 px | 400 | ~+0.22 px |
| Product page body lead | 24 / 28 px | 600 | |
| Body | 17 / 25 px | 400 | -0.374 px (about -0.022 em) |
| Footer headings and footnotes | 12 / 16 px | 400 | -0.12 px |

- Display sizes use the "Display" cut, body uses the "Text" cut; the stack falls back to Helvetica Neue. We ship the system stack only: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif`.
- Only two weights carry the page: 400 and 600. Hierarchy comes from size, not from many weights.
- HIG iOS default (Large) Dynamic Type: Large Title 34, Title 1 28, Title 2 22, Title 3 20, Body 17, Callout 16, Subhead 15, Footnote 13, Caption 12 (the smallest setting rows read 31 / 25 / 19 / 17 / 14 …, so the default is a few points bigger). Body 17 is the anchor in both places.

### Line length

- Product page lead paragraphs sit in a 555 px column at 24 px, about 45 to 55 characters a line. Subheads are capped at 220 to 390 px.
- Rule for us: running text at most 34 em wide (about 60 characters); lead text at most 28 em.

### Space

- Product page sections: 128 px top padding, 128 to 206 px bottom. Tiles on the home page are separated by a 12 px gap, each tile about 650 px tall with a single headline, one line of subhead and two buttons.
- Most of each tile is empty. One headline, one line, one or two actions. By eye, 60 to 70 percent of a tile is empty space or image.

### Corner radii (count of elements on the product page)

- 28 px is by far the most used (80 elements): cards and media frames. 36 px for large panels, 8 to 12 px for small controls, 980 px (pill) for buttons, 50% for round icon buttons.

### Colour

- Light: page white `#ffffff`, alternate section `#f5f5f7`, fills `#e8e8ed`, primary text `#1d1d1f`, secondary text `#6e6e73`, body text on light panels `rgba(0,0,0,.88)`.
- Dark tiles: background `#000` or `#1d1d1f`, text `#f5f5f7`.
- One accent. Filled button `#0071e3` with white text; text link `#0066cc`; on dark, link `#2997ff`. Nothing else on the page is coloured except product imagery.
- Buttons: pill, 17 px text, padding 11 px 21 px, about 44 px tall. Secondary button is the same pill with accent text and an accent outline.

### HIG rules that apply

- Contrast: at least 4.5:1 up to 17 pt, 3:1 for 18 pt and up or bold. Check light and dark.
- Touch targets: 44 × 44 pt minimum on iOS. The build spec asks for 48 px; we use 48 px minimum and bigger on child screens.
- Dark mode: follow the system. The HIG advises against an app-only appearance switch. The owner's spec asks for a manual switch, so we keep one but default it to "Ikut sistem / Follow system" and keep it in the parent settings, not on the child's screens.
- Colour is never the only signal (colour-blind users). We pair green with a tick and amber with a loop icon and the words "cuba lagi".
- Respect Reduce Motion: no movement when `prefers-reduced-motion: reduce`.
- Order content by importance, top to bottom. Group related things. One primary action.

## What we design from this

### Tokens

| Token | Light | Dark |
| - | - | - |
| `--bg` | `#ffffff` | `#000000` |
| `--bg-2` (alternate section, cards on white) | `#f5f5f7` | `#161617` |
| `--bg-3` (fills, chips) | `#e8e8ed` | `#2c2c2e` |
| `--text` | `#1d1d1f` | `#f5f5f7` |
| `--text-2` | `#6e6e73` | `#a1a1a6` |
| `--line` | `#d2d2d7` | `#38383a` |
| `--accent` (one accent: actions only) | `#0071e3` | `#2997ff` |
| `--accent-text` (links) | `#0066cc` | `#2997ff` |
| `--good` text / fill | `#146c2e` on `#e3f5e8` | `#4cd964` on `#0f2a17` |
| `--try` text / fill (amber) | `#8a4b00` on `#fff1db` | `#ffb340` on `#33240a` |

There is no red anywhere in the product.

### Type scale (px, mobile → wide)

- Reading word: `clamp(52px, 15vw, 96px)`, weight 600, letter spacing -0.01 em. The biggest thing on the reading screen.
- Reading sentence: `clamp(30px, 7.5vw, 48px)`, weight 600, line height 1.35.
- Display (landing hero): 40 → 56, weight 600, line height 1.07.
- Headline: 28 → 40, weight 600.
- Title: 22 → 24, weight 600.
- Body: 17 / 1.47, weight 400, letter spacing -0.022 em.
- Footnote: 13 / 1.38, `--text-2`.

### Shape and space

- Cards 28 px radius, big panels 36 px, chips 14 px, buttons pill.
- Spacing steps 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Section padding 64 px on phones, 128 px on laptops.
- Column: 640 px max for app screens, 980 px for the landing page, text at most 34 em.

### Screens

- **Child screens:** almost no words. Avatar, the card, one big button (record or play), two parent buttons in echo mode. Icons with short labels underneath.
- **Reading card is the hero.** One card per screen. Words in a grid with lots of room, each a 48 px or larger tap target.
- **Parent and teacher screens:** calm lists on `--bg-2` cards, plain sentences, no charts. A row of seven day dots is the only "graph".
- **Landing page:** one idea per section, alternating white and `--bg-2`, 128 px sections on a laptop, a single accent "Cuba sekarang" button.
- Motion: a soft scale on the word when it turns green, a gentle pulse on the record button while listening. Both off under Reduce Motion.
