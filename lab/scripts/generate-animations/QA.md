# Visual QA record

Date: 2026-12-17. Environment: Fedora 45, headless Chromium from the Playwright cache (`chromium-1255`), Bun 1.4.5. Fonts present during rendering: Inter, Liberation Sans, Noto Sans, Liberation Mono.

## What was checked

| Check | How | Result |
| --- | --- | --- |
| XML syntax, root attributes, `<title>`/`<desc>`, forbidden content, internal references, single loop duration | `bun run animations:check` | 17/17 pass |
| Loads in an HTML `<img>` served as `image/svg+xml`, at 830 px and 375 px | `bun run animations:check --frames DIR` | 17/17 pass |
| Loop seam: frame at 0 s vs frame at the end, pixel diff | `animations:check` | All animated assets below 0.2 % changed pixels |
| Visible text leaving the canvas at 0, 25, 50, 75, 95 % | `animations:check` | None |
| Reduced motion: no running animations, poster frame shown | `animations:check` (inline document, `prefers-reduced-motion: reduce` emulated) | Pass; every poster frame was inspected and shows a complete, explanatory state |
| Frames at 0, 25, 50, 75, 95 % and at story beats, inspected by eye | `bun run animations:frames` | See fixes below |
| Brand mark at 16, 24, 32, 64 and 128 px on dark and white | `assets/preview.html` | Recognizable at 24 px; the tile version works on both backgrounds |
| Project checks after the change | `bun run check`, `bun test` | Pass (18 tests) |

## Issues found and fixed during QA

- Box-drawing characters and repeated spaces broke the accessibility tree layout (font fallback, whitespace collapsing). The tree guides are now vector paths, and the generator rejects such text.
- The typing cover showed as a dark block over highlighted rows after typing. It is now hidden once typing ends.
- Labels overlapping: clock and status icons (hero), drag badge and cursor tag (hero), inspection tag over "PLACES" (hero), the cache badge over its title (architecture), the result chip over the Submit row (prompts), reuse steps over the result (workflow replay), task text over workspace names (parallel workspaces).
- Architecture labels were too small at README width: nodes were widened and type sizes raised (titles 14.5 px, subtitles 12 px).
- Honesty fixes: "Repeat yesterday's workflow" is labeled Concept, because cache keys include the process ID; the safety scene shows the harness's real error, `Window changed, stopping batch`.

## Known limits

- Rendering on GitHub was not verified from here. The files avoid everything GitHub strips from SVG images (scripts, external resources, `foreignObject`).
- Headless Chromium did not pass the emulated `prefers-reduced-motion` setting into `<img>` documents, so reduced motion was verified with inline SVG. A real operating-system setting applies to images in current browsers.
- At 375 px the 1200–1280 px wide diagrams are only legible for headings. On mobile, GitHub opens the image full size on tap.
- Rendering was checked in Chromium only, not in Firefox or Safari.
