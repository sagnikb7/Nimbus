# Nimbus frontend design rules

Read this before changing UI. These are the current product decisions, including
intentional exceptions to the card system. Implemented tokens live in
[`client/App.css`](../client/App.css); use the
[development workflow](dev-workflow.md) for implementation and verification.

## Type and hierarchy

- Use Sora for city names, headings, and readings; Manrope for body text,
  controls, labels, and date/time. Keep the existing font pairing.
- Use the eight `--type-*` tokens. The complete scale and display exceptions
  are in [Typography](dev-workflow.md#typography). Change role, weight, and
  contrast before inventing a size. Keep secondary text restrained on phones.
- Use normal casing and light tracking for labels. Reserve uppercase for
  established abbreviations such as AQI, UV, and compass directions.
- Detail roles: `xl` title, `l` section heading, `m` body/status, `s` secondary
  label. Primary detail readings use the 40–64px fluid display exception.
  Give body text 1.65 line height and limit prose to 65ch.

## Dashboard composition

- The main temperature is the focal point, with temperature on the left and
  comparisons on the right. Put the 32px weather icon and the plain 18px Sora 500
  condition text together in a full-width row below both columns. On phones,
  inset the row slightly to follow the visible edge of the temperature digits.
  Long conditions can wrap across that row.
- Group high and low on one compact row using warm up and cool down arrows.
  Preserve accessible names for both. Put “Feels like” below them and align
  its text baseline with the main temperature digits.
  Humidity and wind belong in their dashboard tiles, without duplicate hero rows.
- Keep Saved cities beside the city name. Keep its compact label/icon treatment
  and at least 44px touch height. Place the region left and abbreviated date/time
  right below the city. Show the country alone when the combined label exceeds
  28 characters, using “United Kingdom” for its long official name. Keep the
  full location as the label’s title and allow the visible label to truncate
  if needed so the date and time stay on the same row.
- Put freshness/provider above the outdoor section’s divider. Phones hide the
  refresh control; larger viewports show a right-aligned 44px icon-only button
  immediately before Saved cities in the city-heading row. Automatic refresh follows the [cache policy](weatherapi.md#freshness-and-refresh). Use a compact
  capsule activity selector with one sliding selection and 44px touch targets.
  Use the same type size for the recommended time range and daylight times.
- Use an umbrella for rain-probability chips in the daily forecast; keep
  droplets for moisture readings such as humidity and dew point.
- Every metric tile has exactly two unwrapped text rows: value, then metric
  label, followed by a separate chevron. Use fixed shared rows and spacing.
  Longer measurements use the existing `m` value size rather than wrapping
  or hiding digits. Keep severity text in the accessible name and detail page,
  with tint/border on the tile. EPA-only data shows a category number labeled
  “EPA category”, not a made-up US AQI. Label Moon simply “Moon”.

## Surfaces and intentional exceptions

- Use shared fills, edge, radius, and status tokens. Let dark fills define the
  silhouette; keep borders quiet. Give supported browsers squircle curves with
  a rounded fallback. The resting silhouette must be visible before hover.
- Daylight, Hourly, daily forecast, metric tiles, detail cards, Settings groups, and Share controls share the
  soft-card family. Preserve nested controls and calendar cells as quieter insets.
- At phone widths up to 36rem, Current weather is a full-width opening section:
  no border, no top corners, and a background extending beneath the header.
  Keep safe content insets and soft bottom corners. The final forecast panel
  spans the width and ends flat at the page bottom, including safe-area padding.
  Retain the framed hero and forecast cards on larger viewports.
- The hero has a static weather-derived wash near the upper left and a faint
  cool counter-tint to the right, fading toward its base. Keep the wash visible
  in Light mode against its pale surface. Keep the border uniform where present;
  avoid a prominent corner line. Light mode uses soft card edges with low contrast.
  Daylight and the other dashboard cards keep their existing neutral surfaces;
  do not reintroduce the Daylight glow.
- Settings avoids redundant external Display/Install/About headings; keep the
  Data provider heading inside its card at 16px, provider names at 14px, and
  hints at 12px. Drawer/dialog close buttons are circular 44px targets.
  Share uses a framed portrait preview and a soft controls card; its city name
  keeps the 24px city role. Keep the exported image’s fixed layout separate
  from these UI rules. Settings and Share controls retain 44px touch targets.
- Details put their icon and metric title together in the hero’s first row,
  then show the reading label, value, status, and context below. Keep only
  previous/next and close in the metric toolbar; Settings and Share retain
  toolbar titles. Details use 20–32px card insets and 16–24px gaps,
  and a stronger primary reading than section/body text. Bound wide detail
  content to 80rem. From 60rem, use a compact overview column and one continuous
  content stack beside it, with no row-height gaps between unrelated cards. Keep
  the overview sticky when height allows. Moon phase names use `3xl`, not the
  large numeric display size; keep its horizon illustration bounded.

## Interaction cues

- Reserve hover fills, lifts, scaling, pointer cursors, and action-like focus
  states for controls with an actual action. Passive hourly readings and daily
  forecast rows do not react to hover or become individual tab stops.
- Keep “Now” and “Today” treatments as persistent information, not hover states.
  Put extra chart values behind an explicit disclosure or selectable control,
  not a hover-only tooltip. Scrollable chart regions may retain keyboard focus
  and a visible focus outline so keyboard users can reach the remaining hours.

## Motion and rendering

- Temperature changes use a 650ms, non-overshooting S-curve from the previous
  reading. First load, unit conversion, unchanged values, and reduced motion
  show the actual value immediately. Cancel superseded frames and expose the
  actual temperature to assistive technology. Keep this native implementation
  unless a new requirement justifies a dependency.
- Respect reduced motion in the activity selector, Current weather icon,
  particles, and transitions. Hourly and daily forecast icons remain static.
- Avoid stacked blur layers. The moving mobile header has no backdrop filter;
  its search field uses a solid inset fill. Skip the mobile dashboard entrance
  fade because its background extends behind the header.
- Preserve sticky header, search/menu focus behavior, and the shared full-height
  detail dialog. See [panels and motion](dev-workflow.md#menus-drawers-and-panels).

## Review before handing off

- Start from the live app at the reported viewport; a supplied screenshot is
  evidence, not a substitute for browser verification. Review the complete
  section for visible alignment, text hierarchy, whitespace, and corner shape.
- Check 320px and the reported phone width, tablet, and desktop. Exercise Light,
  Dark, and reduced motion for changed behavior. Check long names, long condition
  text, signed/wide readings, and optional/missing data when relevant.
- Shared detail changes need all ten pages checked for overflow and consistent
  icon insets, plus chart navigation, education disclosures, and dismissal.
- Run the [browser checklist](dev-workflow.md#verify-in-a-browser) and appropriate
  checks. Report actual coverage and any open device-specific checks. Do not
  claim physical-device or Safari verification from Chromium emulation.
- Update this guide for durable design decisions, the narrow technical guide for
  behavior, and [the tracker](TRACKER.md) for task status. Keep AGENTS.md short
  and link here instead of duplicating the rules.
