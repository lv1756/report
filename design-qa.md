# Design QA

## Evidence

- VI source: `E:/湘江研究院/VI系统/A2标准组合规范-三版.pdf`, page 2
- VI source: `E:/湘江研究院/VI系统/A3色彩规范-三版.pdf`
- VI source: `E:/湘江研究院/VI系统/A4辅助图形规范-三版.pdf`, page 3
- Desktop implementation: `E:/湘江研究院/qa/vi-v3/implementation-desktop.png`
- Chart implementation: `E:/湘江研究院/qa/vi-v3/implementation-balance.png`
- Mobile implementation: `E:/湘江研究院/qa/vi-v3/implementation-mobile-390.png`
- Narrow implementation: `E:/湘江研究院/qa/vi-v3/implementation-mobile-320.png`
- Combined comparison: `E:/湘江研究院/qa/vi-v3/compare-vi-source-desktop.png`
- Mobile menu correction: `E:/湘江研究院/qa/vi-v6/01-mobile-menu-fixed.png`
- Mobile ending: `E:/湘江研究院/qa/vi-v6/02-mobile-footer.png`
- Desktop ending: `E:/湘江研究院/qa/vi-v6/03-desktop-footer.png`
- B4.08 comparison: `E:/湘江研究院/qa/vi-v6/compare-reference-implementation.png`

The visual target is the institute VI manual, not the earlier report-cover screenshot. The web layout therefore preserves the existing report reading structure while applying the official lockup, color system, auxiliary graphic, type direction, and restrained surface language.

## VI Fidelity

- Logo: the horizontal full-color lockup is exported directly from A2 page 2. It is not recreated with CSS, SVG, or substitute type.
- Auxiliary graphic: the A4 page 3 ribbon remains available as a manual-derived reserve asset but is intentionally omitted from the hero. On the report cover it lacked a clear alignment anchor and read as an unfinished placeholder rather than useful brand structure.
- Color mapping: Xiangjiang blue `#2C9FC8` is the primary chart and rule color; common blue `#0068B7` is the action state; vision blue `#171C61` is used for navigation and headings; harmony green and eco yellow are secondary chart colors; red is limited to risk/decline contexts.
- Typography: the page uses the VI-compatible Chinese sans-serif stack throughout. Decorative serif and Georgia number treatments were removed.
- Surfaces: cards are flat with 4px radius, fine borders, and restrained shadow use. There are no gradients, glow effects, particles, or improvised brand shapes.
- Navigation: the requested fixed left chapter rail is retained on desktop and becomes a functional drawer on mobile.

## Responsive Checks

- 1280 x 900: no document-level horizontal overflow; fixed sidebar visible; hero height 780px; all 14 chart canvases rendered.
- 768 x 1024: no document-level horizontal overflow; mobile header active; KPI values fit; all 14 chart canvases rendered.
- 390 x 844: effective content width 375px; no horizontal overflow; hero height 776px and the following section remains visible.
- 320 x 740: effective content width 305px; no horizontal overflow; H1 and all KPI cells fit; hero height 705px and the following section remains visible.
- Mobile chart: the asset/liability chart renders at 341 x 360 CSS px with non-zero canvas dimensions and legible axes, legend, and caption.

## Functional Checks

- Desktop chapter navigation scrolls to the selected section and updates the active state.
- Mobile contents button opens the drawer, exposes the navigation, closes after section selection, and restores page scrolling.
- Asset/liability segmented control changed the active metric and updated the title, values, and source from figure 1-1 to figure 1-2.
- Company regulator filter selected `湖南省文资委` and returned `3 / 21` rows.
- Chart captions continue to expose metric, period, unit, and report figure/page source.
- Browser console warning/error log is empty.

## Version 6 Mobile And Ending Check

- At 390 x 844, the fixed mobile header is exactly 84px high and the drawer begins at y=84; their rectangles do not overlap.
- The duplicate drawer lockup is hidden on mobile. The official lockup appears once in the fixed header, followed directly by the 12-section navigation.
- The drawer still exposes all sections, the report date, active state, backdrop, and close-after-selection behavior.
- The final identification area follows the B4.08 hierarchy: Xiangjiang-blue separator, white surface, official horizontal lockup, report title, organization/date, and return link.
- The final area is 327px high on mobile and 170px high on desktop, with no document-level horizontal overflow.

## GitHub Pages Checks

- `index.html` remains at the project root.
- `.nojekyll` is present.
- No history routing is used.
- No build step, backend, database, React, or Vue dependency is present.
- `vi-theme.css`, `style.css`, `data.js`, `echarts.min.js`, `app.js`, and both VI PNG assets returned HTTP 200 from the local static server.
- All local references use relative `./` paths. ECharts is bundled locally, so charts do not depend on a CDN being reachable.

## Remaining P3

- The current lockup and auxiliary graphic are high-resolution manual-derived PNG exports. Replace them in place with official transparent SVG/PNG files when the institute supplies those assets; no layout or code change is required.

final result: passed
