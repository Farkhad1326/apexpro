<!-- Project context inspected and corrected after 21st initialization. -->
# Project Design Context

Generated from project sources at 2026-10-06T18:11:39.035Z.

## Project

- Name: apex-website
- Product type: Fitness platform with programs, exercise library and routine builder
- Stack: react, shadcn, tailwind-v4, vite
- Color mode: light and dark, managed by PreferencesProvider
- Density: compact navigation; spacious training destinations

## Sources

- Tokens: src/shared/assets/styles/global.css
- Components: src/shared/ui/shadcn
- Assets: src/shared/assets/images
- Instructions: AGENTS.md

## Components

- Installed: accordion, avatar, badge, button, card, dialog, dropdown-menu, input, label, progress, scroll-area, select, separator, sheet, sidebar, skeleton, tabs, textarea, tooltip
- Preferred primitives: radix-ui

## Tokens

- Existing RGB channel variables provide background, foreground and surface colors.
- Dark accent: #D4F458. Light navigation accent: Tailwind emerald-700 for readable small controls.
- Inter/system sans-serif; heavy italic APEXPRO wordmark.

## Constraints

### Must

- Keep routing, authentication and Azerbaijani/English localization intact.
- Reuse installed Radix primitives and Motion. Respect reduced motion/transparency.

### Avoid

- No nested backdrop filters, continuous decorative effects or unrelated page changes.

## Decisions

- Training groups programs and exercise library with short descriptions. Builder stays visible.
- Store and journal remain direct on desktop. Home is reachable through the labeled brand link.
- One header surface expands into navigation; rim light and pointer reflection express material depth.
- Scroll and expansion increase opacity. Preferences/account popovers use opaque surfaces.
- Below 70rem, a labeled menu reveals routes and native preference selectors; Builder remains in the header.
- 21st catalog search returned HTTP 401; implementation uses inspected local primitives.
