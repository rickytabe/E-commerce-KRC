---
name: Kerosene Republic (KRC) Storefront
description: A conventional, high-density electronics marketplace in the logo's black, globe green and ocean blue.
colors:
  ink: "#111318"
  ink-2: "#3b3f47"
  muted: "#646a74"
  line: "#e2e4e8"
  surface: "#f3f4f6"
  white: "#ffffff"
  nav: "#22262d"
  green: "#2f7a1f"
  green-hover: "#26661a"
  green-tint: "#eaf4e4"
  blue: "#1768aa"
  blue-tint: "#e8f1fa"
  red: "#c4281c"
  amber: "#a35200"
  star: "#f2a900"
typography:
  hero:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  section:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  product-title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.35
  price:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
    fontFeature: "\"tnum\", \"lnum\""
  price-hero:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "\"tnum\", \"lnum\""
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  meta:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  gutter-mobile: "16px"
  gutter-desktop: "24px"
  grid-gap: "12px"
  section-gap: "24px"
  shell: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.white}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.green-hover}"
  button-buy-now:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.lg}"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "40px"
  qty-stepper:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "36px / 44px"
  product-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px"
  discount-badge:
    backgroundColor: "{colors.red}"
    textColor: "{colors.white}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  condition-badge:
    backgroundColor: "{colors.blue-tint}"
    textColor: "{colors.blue}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  input-search:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "44px"
  category-nav:
    backgroundColor: "{colors.nav}"
    textColor: "{colors.white}"
    height: "40px"
---

# Design System: Kerosene Republic (KRC) Storefront

## Overview

KRC's storefront is a **conventional marketplace on purpose**. The owner asked for the Amazon/Alibaba business logic that shoppers already know: a huge browsable catalog, search with filters, multi-image galleries, variants, specs, wholesale tiers and −/qty/+ steppers. Familiarity is the feature. Shoppers in Cameroon mostly browse on mid-range Android phones over mobile data, and they compare prices across sellers. A store that behaves the way they expect earns trust faster than one with a novel look.

Brand lives in the details. The palette comes straight from the logo: a black head silhouette, a globe with green land and ocean blue, and a black wordmark. Green is the one action color. Blue marks links and the "refurbished" condition. Everything else is ink on white cells over a light grey page.

The page is built from **white cells on a grey surface** (`surface`): header, sections, cards, filter panel and buy box each sit on white with a 1px `line` border and an 8px radius. Density is high (12px grid gaps, 14px body text), as marketplaces need.

Replaced world: the earlier "Commemorative Pagne" direction (indigo/saffron, medallion with rotating slogan) was discarded in Dec 2026 at the owner's request. Don't bring its motifs, circular product frames or display face back.

## Colors

### Primary
- **Globe Green** `#2f7a1f` (`--krc-green`): Add to cart, Search, primary CTAs, the active wholesale tier, in-stock and delivery-ETA text, cart and wishlist count badges. Hover `#26661a`. Tint `#eaf4e4` for value-strip icon discs, the selected tier and the "New" condition badge.

### Secondary
- **Ocean Blue** `#1768aa` (`--krc-blue`): text links ("See all", "View cart", brand link, breadcrumbs on hover, product-title hover), focus outline, and the "Refurbished" badge (on `#e8f1fa`).

### Signal
- **Discount Red** `#c4281c`: the −% badge, "You save", the wishlist heart when saved, out-of-stock text.
- **Low-stock Amber** `#a35200`: "Only N left" (5.2:1 on white).
- **Star** `#f2a900`: the flash-deal bolt only. No star ratings are shown until real reviews exist.

### Neutral
- **Ink** `#111318`: text, utility bar, Buy now button, page-number selection, countdown digits.
- **Nav** `#22262d`: the category menu bar, a step lighter than ink so it reads as separate from the utility bar.
- **Ink 2** `#3b3f47`: secondary text. **Muted** `#646a74`: meta text such as brand, was-price and counts (4.9:1 on white).
- **Line** `#e2e4e8`: every border and divider. **Surface** `#f3f4f6`: page background, hover fill, image wells.

### Named Rules
- **One action color.** Only green fills a primary action. Buy now is ink, so the two buttons in the buy box stay distinct without a second hue.
- **Color carries state, text carries meaning.** Stock, discount and condition are always written in words; color only reinforces them.

## Typography

One family: **Archivo** (variable, `--font-ui`, latin + latin-ext for French). No display face. Marketplace hierarchy comes from weight and size, not from contrast between typefaces.

### Hierarchy
- **Hero** (800, clamp 1.5–2.25rem, -0.015em): carousel slide titles only.
- **Section** (800, 1.25rem, tight tracking): "Flash deals", "Shop by category", "Explore all products".
- **Product title** (700, 1.5rem): PDP h1. Card titles are 14px regular, clamped to 2 lines with reserved height so cards align.
- **Price** (700, tabular): 18px on cards, 30px on the PDP. Every FCFA figure uses `.tabular`, formatted `289 000 FCFA` with fr-FR grouping.
- **Body** 14px / **Meta** 12px.

### Named Rules
- **No eyebrows, no uppercase labels.** Section titles stand alone, with "See all" right-aligned.
- **Prices are never decorative.** They're tabular, ink-colored, and the old price is struck through in muted text beside them.

## Layout

- Shell: max-width 1440px, 16px gutters on mobile and 24px on desktop.
- Sticky header, three stacked bars: utility (32px, ink), main (logo, deliver-to, search, account, wishlist, cart) and category nav (40px, `nav`, scrolls horizontally).
- Homepage: hero row with a 220px category sidebar, the carousel, and a 260px right column (sign-in box and two promo boxes, xl+ only). Then a stack of white section cells: flash deals (rail), categories (11-up tiles), best sellers (rail), all products (2→6 column grid with "Load more"), brands.
- Listing: 240px sticky filter panel plus the results column. Results go 2/3/4/5-up. Paging is 24 per page. Filters move to a left drawer below lg.
- PDP: gallery, info and a 320px sticky buy box at xl. Below xl the buy box spans full width under the other two. On mobile, a fixed bottom bar repeats price and Add to cart.
- Cart: lines plus a 340px sticky summary.

## Elevation & Depth

Flat cells defined by borders. Shadow appears only on things that float or respond:

### Shadow Vocabulary
- Card hover: `0 6px 20px -6px rgb(17 19 24 / .18)`.
- Toast: `0 12px 32px -8px rgb(17 19 24 / .28)`.
- Floating arrows (carousel, rails, gallery): Tailwind `shadow`/`shadow-md` on white circles.
- Mobile buy bar: `0 -4px 16px -6px rgb(17 19 24 / .15)`.
- Header: a 1px `line` shadow, not a blur.

## Shapes

- Cells, cards, buttons and inputs: 8px (`rounded-lg`). Badges: 4px. Toast: 12px.
- Full circles only for icon buttons (wishlist, arrows, close), color swatches and count badges.
- **Product imagery is always square and never framed in circles or rings.** Category tiles are rounded squares.

## Components

### Buttons
Primary green (44px; 36px in cards; 48px in the buy box). Buy now ink. Secondary white with a `line` border. Outline-ink "Load more", which inverts on hover. Pressed state: `active:scale-[0.98]`. Disabled: `line` fill with muted text.

### Quantity stepper (`qty-stepper.tsx`)
`[−] [qty] [+]` in a bordered 8px pill, sm 36px or md 44px. The input accepts typing and is clamped to stock. With `min={0}` (cards, cart), the minus turns into a bin icon at qty 1 and removes the line. On a product card, Add to cart turns into this stepper once the item is in the cart.

### Product card (`product-card.tsx`)
A square photo that swaps to the second image on hover, top-left badges (−% red, Refurbished blue), a wishlist heart at top-right, the brand (meta), a two-line title, the price with was-price, one hint line (wholesale tier in green, else low stock in amber, else warranty), then Add to cart or the stepper.

### Header search
A 2px green border wraps the category select, the input and the green Search button. It submits GET to `/products?q=&category=`.

### Filters & chips
Fieldset groups with radios (category, condition), checkboxes (brand, in-stock) and a min/max price form. Active filters show as removable pill chips plus "Clear all".

### PDP gallery
Vertical thumbnails (horizontal on mobile), with a green border on the active one; hovering a thumbnail selects it. The main square image has a 2× hover zoom that follows the cursor, prev/next arrows and an "n / N" counter.

### Variants
Color swatches are 40px circles with a 2px ink ring when selected. Option pills are 8px boxes with an ink border and surface fill when selected, plus a muted "+delta" price.

### Wholesale tiers
Three tappable tier cards ("1–2 units", "3–9 units", "10+ units"). The active tier follows the quantity and gets a green border and tint. Tapping a tier sets the quantity.

### Toast
Bottom-right (centered on mobile): thumbnail, "Added to cart", the product name, a "View cart" link and a close button. Auto-dismisses after 3.5s. Enters with `toast-in`.

## Motion

Utility motion only: a 240ms expo-out `toast-in` (also used for the filter drawer), a 400ms `fade-in` between carousel slides, color transitions on hover, and a 1.03 image scale on card hover. The carousel auto-advances every 6s, pauses on hover, and doesn't auto-advance under `prefers-reduced-motion`, which also disables both keyframes.

## Do's and Don'ts

### Do:
- Reach for the pattern shoppers already know from Amazon, Jumia or Alibaba before inventing one.
- Use honest product names with a condition and grade ("Refurbished, Grade A, 95% cosmetic").
- Show price, stock, delivery ETA and fee for the chosen region, and wholesale tiers, close to the buy action.
- Write every string in both EN and FR (`src/lib/i18n.ts`).
- Mark placeholder figures (delivery estimates, demo catalog) as samples.

### Don't:
- Don't copy marketplace knock-off spellings ("M-A-CBook") or mimic another store's visual identity.
- Don't show star ratings, review counts or sales counts until they're real.
- Don't frame products in circles, rings or rotating slogans (the retired Pagne world).
- Don't add a second action color, gradient text, eyebrows or unicode glyph icons.
- Don't list the entire catalog on the homepage. Use rails, "Load more", and the paginated `/products`.
