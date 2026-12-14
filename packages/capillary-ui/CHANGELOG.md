# Capillary UI changelog

All notable changes to `@capillaryjs/capillary-ui` are documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic
Versioning.

## Unreleased

## 2.0.0 - 2026-12-14

### Added

- FormField supports an application-owned `suggested` flag with a palette-derived
  tint, an overlaid lightbulb badge with a localized review tooltip, and an
  accessible field description.
  The badge follows the control edge, or the selected row for a radio group.
  Required and suggested states can coexist while native validation still applies.
  The tint defaults to amber, with cool accents in the Orange, Yellow, and Red
  palettes. RadioGroup and date and time controls accept FormField description
  and validation associations.

### Changed

- **Breaking:** application-disabled controls and items require a nonempty
  `{reason: string}` through the `Disabled` type. Disabled controls expose
  the explanation on keyboard focus and pointer hover. Omit the prop or
  pass `false` to leave a control available.

## 1.8.0 - 2026-11-11

### Added

- Add bounded `compareText` results and `TextComparison` unified/split read-only
  presentation, original line numbers, exact newline-aware counts, explicit
  unavailable reasons, keyboard scrolling and inert text.

- Extend the typed, decorative Icon vocabulary with generic file, package,
  code/terminal, inspection and status intentions. Preserve native action names,
  keyboard, disabled/busy behavior and current-color/forced-colors presentation.
- Add the flat, compact Web theme to the shipped stylesheet catalog and the
  built-in theme picker.

### Changed

- Clarify encouraged custom application components alongside component reuse,
  with a complete typed composition/style-dependency example and linked guidance
  across the application guides. Expand the theme reference with public variable
  families, value kinds, fallback and override behavior; document Minimal's
  light-only CSS and its inconsistent adaptive option metadata.

## 1.7.0 - 2026-10-23

### Added

- Let `Textbox` and `TextArea` derive delayed native loading presentation from
  their bound value emitters' fetch state, without requiring an application
  readiness boolean. Explicit busy presentation and command feedback remain
  supported.

- Clarify progressive rendering and independent control availability during
  startup and refresh, including scoped placeholders, genuine prerequisites,
  retained input/content and review with delayed or out-of-order reads.
- Document component-first application authoring and its practical reuse
  threshold. Let `Checkbox<boolean>` use conventional unchecked/checked states
  when a boolean value is supplied; expose TextArea focus/blur and Textbox
  datalist/spell-check/autocapitalize/bounds props for composed browser-native
  behavior, including app-owned range filters backed by Textbox.
- Document workbench, buffered-editing, persistent-feedback and native-disclosure
  recipes. Add MenuButton trigger refs/descriptions and external outcome inputs;
  dismiss supplemental tooltips on activation and use a named PanZoomToolbar region.
- Add bounded `PanZoomViewport` with controlled/owned camera, anchor-preserving
  zoom, pan/fit/reset, native scrolling, named icon/menu/keyboard controls,
  deferred fit requests, resize/ref cleanup and independent geometry helpers.
  Preserve child editing and RTL text; add up/down intent icons.
- Add owner-scoped `createPointerDrag` with thresholded preview/commit,
  capture/identity/cancellation cleanup and keyboard-safe pointer-click
  suppression. Expose Component.listenWhile for temporary traced integrations.
- Add controlled live SplitView pane collapse/restore, retained expanded sizes
  and focus-safe resize cancellation. Add inline nonmodal Drawer with logical
  edges, named close/focus behavior and explicit content-mount policy.
- Add supplemental `Tooltip` with delayed hover/focus, Escape dismissal,
  hoverable text and shared native top-layer positioning without moving focus.
  Button exposes a stable native buttonRef for explicit trigger composition.
- Add `ComboBox` with separate accepted value/search text, strict or explicit
  custom-string entry, local/live options, native editing and listbox keyboard
  behavior. Option loading/replacement/errors retain accepted selection and
  reuse scoped delayed feedback; native forms serialize the accepted value.
- Add native command-aware `Form`, responsive `FormField`/`FormLayout`, and
  multiline `TextArea`. Submit buttons reuse their form's explicit lifecycle,
  with native validation/submitter semantics and busy feedback scoped to the origin.
- Associate outer field help/validation with Textbox, TextArea, Dropdown and
  checkboxes without replacing control-owned error descriptions.
- Add `MenuButton` and `DropdownMenu` for named command actions with native
  top-layer anchoring, keyboard/typeahead navigation, grouping, dismissal and
  focus restoration. Trigger feedback retains invoked command outcomes after close.
- Add runtime `busyDelayMs` (150 ms by default), protected
  `Component.presentBusy()` and reusable `StatusPresentation` styling. Loading
  decoration and busy labels are delayed; ARIA, errors and guards are immediate.
- Add live `selectionBusy` on TreeView, ListView and DataTable. Selection commands
  mark selected items instead of their entire collection; table query feedback
  identifies the initiating header rather than every sort/filter control.

- Add decorative `Icon`, icon/subtle Button presentation, and anchored native
  `Popover` with dismissal, viewport positioning and focus restoration.
- Add live external busy presentation for collections, tabs, table headers and
  filters; show pending router transitions and actual stylesheet loading/retry.
- Let `disableWhileRunning={false}` preserve deliberate repeat/replacement of
  explicitly busy buttons; explicit disabled state continues to win.
- Document complete application theme boundaries and interaction design rules
  for buttons, widget manipulation, icons and mandatory async pending feedback.
  Include the linked interaction guide in the published package.
- Distinguish required operation outcomes, selection with required result loading,
  and independent reactions, including their separate busy/error ownership and
  successful-write/failed-refresh recovery.

### Fixed

- Give scrolling Layout hosts an explicit default keyboard focus entry, including
  Panel bodies. Preserve caller tab order and clear only the default when scrolling
  is disabled; do not rely on a stale native tabindex left by the renderer.
  Explicit tabIndex -1 creates the native attribute even when the default property
  already reads -1, preserving intentional programmatic focus on custom hosts.
- Preserve a popup opened by a menu action; its opening click must not be
  mistaken for a later outside click during event bubbling.
- Remove the actual native `tabindex` attribute when a JSX tabIndex is cleared,
  rather than trying to remove `tab-index`.
- Reconcile static DataTable rows and updated collection render callbacks
  coherently. Keep closed table filter headers isolated from option updates.

## 1.6.0 - 2026-09-30

### Added

- Add declarative command integration: `Button.command`, typed
  `changeCommand` props for editable controls, and opt-in `selectionCommand`
  props for ListView, DataTable, and TreeView. Bound commands reuse their
  original running/error lifecycle; source reconciliation never executes one.
  `commandErrors` and `onCommandInvocationError` make sampler/concurrency
  invocation failures visible inline or explicitly application-owned.

## 1.5.0 - 2026-09-29

### Changed

- Re-export Capillary's canonical `WritableEmitter` structural contract while
  retaining the existing Capillary UI type import path.

## 1.4.1 - 2026-09-20

### Fixed

- Unset the Capillary theme's `--application-background` override and stop
  the theme from painting a `body` background, so the layered radial-gradient
  combination no longer renders behind the theme's controls.

## 1.4.0 - 2026-09-19

### Fixed

- Keep DataTable header borders and column dividers visible while rows scroll,
  and use the theme's table-header background and text tokens consistently.
- Show both sort directions on unsorted table columns and render a
  font-independent filter funnel that remains legible at compact header sizes.
- Apply the Capillary theme's alternating table-row colors through the tokens
  consumed by table rows.

### Changed

- Correct the changelog's package/version boundaries: distinguish historical
  Fray releases and identify notes already shipped in Capillary UI 1.3.0.

## 1.3.0 - 2026-09-18

Historical correction: the following notes were shipped under `Unreleased` in
the published 1.3.0 package. They include changes introduced in earlier
Capillary UI releases; they are retained here as the shipped record, not as
new changes in the next release.

### Fixed

- Set the default GroupBox content gap independently from island spacing, using
  a compact 2px rhythm for controls inside a GroupBox.

- Render unfilled required controls with a transparent negative ✲ marker:
  inside native input surfaces and beside a pseudo-element checkable outline
  extension that does not change the label's layout width.
- Place checkbox and radio validation halos around the complete labelled
  choice while retaining the error border on the painted shell.
- Keep busy buttons visually normal and layer only the working animation over
  their ordinary chrome. Gate ProgressBar's busy animation on an emitter-backed
  `FetchState.Loading` state, applying the working texture to both determinate
  and indeterminate bars so literal indeterminate values remain static.
- Make ProgressBar fill its available inline width while remaining shrinkable
  inside constrained layouts.
- Omit island content padding on direct app-root headers, letting their navbar
  and toolbar own spacing. Preserve nested headers, other islands, outer
  gutters, borders, and shadows across themes and managed/legacy layouts.
- Keep island borders and shadows visible through nested scrollports by using
  existing gutter space inside the clipping boundary. Preserve surface
  alignment, shared gaps, and split resizing without theme clearance tokens.
  Add browser pixel checks for painted borders/shadows and clipping regressions.
- Publish only the maintained Capillary, Shiny, Soft, White, and Minimal themes.
  The former Glossy, Original, Java, Dark, and Sci-fi assets and picker entries
  are removed from the package and applications.
- Make named-theme surfaces, text, borders, and fills palette-derived. In
  particular, Shiny progress chrome now follows the muted surface and primary
  ramps instead of fixed Ice blue stops. Neutral black/white gloss and shadow
  overlays remain intentionally literal.
- Replace hue-named palette status primitives with semantic negative, positive,
  and neutral status colors. Error and success aliases follow the negative and
  positive colors; multi-state checkbox deny, require, and prefer chrome uses
  negative, positive, and neutral respectively.
- Derive shared chrome backgrounds from muted primary palette tones, so panels,
  table headers, button gradients, and disabled surfaces follow palette changes.
  Ice blue preserves exactly `#f5f7f8`, `#ebeff3`, and `#d7dee3`. The derivation
  uses relative HSL colors and sRGB mixing; existing UI aliases remain overridable.
- Add palette-level `--palette-primary-surface-saturation`: `0` removes primary
  hue from the three chrome surfaces, `1` retains their calibrated default.
- Keep unchanged DataTable headers out of row-update renders and avoid redundant
  renderer marker, attribute, dataset, and style writes.
- Preserve table-part names after minification and identify header cells by column.
- Preserve table/header/body identities when loading/error messages or captions change.

- `DataTable` filterable columns no longer keep a permanent document-level
  click listener: the outside-click listener that closes the filter panel is
  now attached only while the panel is open. Previously every click in the
  document fired it, which also flooded event traces with a
  "Table header cell: click" interaction per click. The listener uses the new
  `Component.listenWhile`, so it stays on the normal traced native-event path
  and coalesces with other listeners observing the same click.

### Added

- Add a live `readOnly` state to Dropdown, checkbox variants, RadioButton,
  RadioGroup, Toggle, and stylesheet pickers. Read-only value controls stay
  focusable and readable, expose native `readonly` or `aria-readonly` as
  appropriate, and reject attempted user changes without becoming disabled.
- Add palette-derived base read-only chrome tokens for inputs, dropdowns,
  checkables, and toggles. Themes can override the tokens but no longer need to
  reproduce disabled styling to represent a fixed value.
- Add inherited `islands` layout mode to `CapillaryUiApp` and `Layout`, with
  native `cap-island-layout` / `cap-island-layout-off` traits. One outer inset
  and shared gutters replace accumulated island margins inside opt-in scopes;
  ordinary island content and legacy layouts keep their existing spacing.
  The `--island-gap` and `--island-inset` tokens support theme/application
  overrides, RouteOutlet carries the mode, and SplitView puts its accessible
  separator in one gutter, including zero-gap and RTL resizing.
- Add the light `capillary` theme: bright rounded cards, restrained neutral
  elevation, compact controls, and palette-primary selected states.
- Add an overridable instance diagnostic label and a named table-body consumer.
  Consumer facts report render triggers/passes and own renderer DOM-write counts,
  distinguishing execution from DOM work without changing update scheduling.
- Add `Component.listenWhile(target, type, listener, options)`: like
  `listen`, but returns a function that detaches the listener, for listeners
  that are only active some of the time. It runs through the same traced
  native-event coalescing as `listen` and is removed on destroy if still
  attached.
- Add a `filterable` column flag to `DataTable`: a column marked
  `filterable` derives its header filter options from the field's distinct
  values across the source's unfiltered rows, so options stay stable while
  a filter is applied. Explicit `filterOptions` still take precedence.
  Local and caller-query data sources expose their pre-filter rows through
  the new `TableDataSource.sourceRows`; remote sources fall back to the
  displayed rows.
- Add diagnostic ownership scopes and stable diagnostic labels, automatic
  native interaction roots, component/read/watch and function-consumer facts,
  and reactive child, live-property, and native-binding endpoints. Synchronous
  propagation retains its original interaction through the complete UI chain;
  inspection subtrees can be excluded without hiding application writes.

### Changed

- Use flexbox for single-axis component stacks and simple centered chrome,
  retaining grid only where its track model is needed. This does not change the
  public DOM or layout contract.
- Give all single-line controls the same minimum row footprint with symmetric
  breathing room, including checkbox/radio variants, temporal inputs, and
  ProgressBar. Add `--control-row-min-height` and `--control-row-padding-block`
  without changing painted control shapes or Capillary's `6px 5px` padding.
  Only OptionsBox retains compact rows and owns a fixed 2px vertical option
  rhythm across themes; RadioGroup no longer adds a default gap on top of the
  common row spacing elsewhere.
- Empty required text, temporal, and dropdown controls now have a subtle
  themeable dashed required-value outline. The same outline appears on an
  unchecked two-state `Checkbox`; tri- and quad-state checkboxes intentionally
  do not use native required validity because no single semantic state is the
  required value.
- Retained `Loading` results in `DataTable`, `ListView`, and `TreeView` now
  show a non-blocking translucent animated working texture while their existing
  rows remain visible.

## 1.2.0 - 2026-09-15

### Changed

- Make DataTable, ListView, and TreeView shrink and own overflow before a
  bounded flex layout container must scroll. DataTable header cells now remain
  sticky within the table's scrollport.

### Fixed

- Keep retained table, list, and tree rows visible and busy during background
  loading. Placeholders now represent initial loads and explicit result
  replacement only.

- Make multi-row `DataTable` and `ListView` Shift selection apply the anchor
  row's selected state across the range while retaining rows selected outside it.
- Make caller-supplied query table sources derive their displayed rows from
  the same sort and filter emitters as direct data, while retaining their
  query retry action.
- Render Sidebar's complementary landmark on its component host, removing the
  redundant inner `aside` wrapper while retaining fixed header/toolbar and
  scrolling content behavior.
- Let GroupBoxes size naturally from their content rather than an inherited or
  synthetic preferred width. Fields retain their input floor, shrink before
  wrapping, and their owning region scrolls only below the combined minimum.
- Restore the base theme's `--island-margin` default to `1rem` so island
  surfaces keep their intended separation, and remove Shiny's stale
  `cap-header:has(+ cap-toolbar)` shadow override together with its
  `--section-header-with-toolbar-shadow` variable.
- Normalize line-control sizing and text centering in structural CSS: 24px
  default textbox, dropdown, toggle, and button bodies at 12px UI text.
  Remove Shiny's label/select text offsets and
  prevent toggle border/selection changes from shifting segment text.
- Refine Shiny's input depth, toolbar/table-header chrome, navigation-to-toolbar
  seam, and loading BlockGraph treatment without moving structural layout
  policy into the theme.

### Changed

- Add a static `dataSurface` component trait and generated
  `data-cap-surface="data"` host marker. Island Panels with a header now make
  a sole direct data surface flush with their chrome while retaining normal
  insets for all other bodies; an embedded DataTable uses the Panel label
  instead of a duplicate caption.
- Add explicit natural-size GroupBox `section` and `column` variants for
  nested form layout. Section groups render a larger legend on a top rule;
  sibling column groups render normal-size, semi-bold UI-font headings with a
  small content gap and an axis-local divider. Both variants transpose their
  rule/divider and fill their relevant cross-axis when their immediate Layout
  direction is reversed. Remove the synthetic 15rem GroupBox growth preference.
- Rebuilt the experimental `DatePicker`, `TimePicker`, and `DateTimePicker` on
  the native `<input type="date">`, `<input type="time">`, and
  `<input type="datetime-local">` elements behind a shared `TemporalInput`
  base. `DateTimePicker` now emits a single `LocalDateTime` string instead of
  the `{date, time}` `DateTimeValue` object, `TimePicker` `step` is a second
  count matching the native attribute, and `TimeString` accepts optional
  seconds and milliseconds. The custom calendar dialog, its localization
  messages, and the `timeStepOptions` helper's select usage are removed;
  `localDateTime` utilities add `LocalDateTime` parsing, formatting,
  comparison, `Date` conversion, and date/time split-combine helpers.
- Verify native input font metrics independently of authored line-height to
  account for Firefox's platform-specific single-line minimum on Linux.
- `--control-min-height` defaults to `2em` independently of general UI padding.
  Fields/buttons use 5px inline padding, toggles 6px, and the dropdown trigger
  uses `--dd-btn-width: 1.7em`. Line-control padding no longer consumes generic
  `--space-xs`/`--space-sm` spacing tokens.

## 1.0.0-alpha.1 - 2026-09-14

### Changed

- Renamed the package from `@sylwellsoftware/fray` to
  `@capillaryjs/capillary-ui`, public `Fray*`/`fray*` symbols to
  `CapillaryUi*`/`capillaryUi*`, and supported `fray-*` custom elements and
  CSS/data namespaces to the `cap-*` prefix. Existing released entries below
  retain their historical names.

## Historical Fray releases

The entries below describe released `@sylwellsoftware/fray` versions before the
package was renamed to `@capillaryjs/capillary-ui`. They are retained as
historical release notes and are not Capillary UI release versions.

## Fray 1.4.0 - 2026-09-13

### Added

- Added optional static localization to `FrayRuntime`: applications can supply
  a BCP 47 locale and typed partial `FrayMessageOverrides` from their existing
  localization system. Fray applies immutable per-runtime English fallback,
  uses typed functions for parameterized accessibility messages, and formats
  Gregorian Calendar month/year heading, weekday labels, and day numerals with
  the selected locale.
  Catalog loading, locale policy, application text, live switching, document
  language/direction, and RTL remain application concerns.
- Added textual `ariaLabel` alternatives to `Checkbox` and `TableColumn` for
  Fray-generated accessibility messages when visible labels are rich content.
- Added external destinations to `NavigationBar`: an item whose `to` is
  `{kind: 'external', href}` renders a plain anchor the router never
  intercepts, preserving native link behavior for cross-application and
  cross-origin navigation without requiring a router in the runtime.
- Added the `Breadcrumb` navigation component: an ordered path of ancestor
  router-aware links ending in an `aria-current="page"` current item, with
  optional per-item `onClick` actions and accessible `nav`/`ol` semantics.
- Added the presentation-only `Layout` component with mutually exclusive
  `horizontal`/`vertical` modifiers, named parent allocation, and explicit
  scrolling. `Panel` now composes Layout as its body.
- Made `SplitView` a resizable two-pane control with required SplitPrimary and
  SplitSecondary Layout panes, a focusable separator, pointer dragging,
  orientation-appropriate keyboard resizing, minimum sizes, and `onResize`.
- Expanded the application composition guide with a decision rule for Layout,
  Panel, and SplitView; guidance to prefer intentional layout boundaries over
  anonymous layout wrappers; and updated allocation examples.

- Added `DeclarativeRegion` and `readDeclarativeRegions()` for defining
  parent-specific, non-visual named content regions with duplicate, foreign,
  required-region, and ordinary-content validation.
- Added `PanelToolbar`, `SidebarToolbar`, `SplitPrimary`, `SplitSecondary`,
  `DialogActions`, and `OptionGroupHeaderEnd` declarative region markers.

- Added a packaged application composition guide covering workflow-led screen
  design, persistent shells, state lifetime, layout and scrolling contracts,
  content composition, and component reuse, alongside the repository layout guide.

- Added bounded layout allocation traits: `fray-layout-horizontal`,
  `fray-layout-vertical`, `fray-size-natural`, `fray-size-flexible`, and
  `fray-scroll`. `FrayApp` accepts root `layout`; `Header`, `NavigationBar`,
  `Panel`, `Sidebar`, and `Toolbar` accept explicit host `allocation`.

- **Experimental:** `DatePicker`, `TimePicker`, and `DateTimePicker` components,
  plus `CivilDate` and `TimeString` utility types and helpers. These are exported
  from the package root and tagged `@experimental`; they may change in any
  release until they stabilize and are not yet covered by the 1.x semver
  guarantee.
- `InfoPanel` and `InfoField` components for presenting key-value summary
  information in a bordered panel with an optional title. `InfoPanel` renders
  panel chrome (background, border, shadow) with a `Header` when a `title` is
  provided, and a native `<dl>` grid of `InfoField` children. `InfoField` renders
  a native `dt`/`dd` pair with `label` and `value` props.

### Fixed

- Loading and error presentation is now consistent across actions, line
  inputs, choices, date/time controls, option groups, progress, and data
  views. Loading uses the theme's animated working texture (with reduced-motion
  and forced-colors fallbacks); errors use the semantic error color on the
  relevant native surface plus an accessible icon/message. The icon and hidden
  message are absolute overlays in every context, with details revealed from
  the icon on hover or focus. `ListView`, `DataTable`, and `TreeView` now show
  deterministic Bank2-style placeholders for empty initial loads and animate
  retained rows during refresh; TreeView gains `placeholderCount`. The
  `busy` live prop is available across input/choice controls and
  `OptionGroup`, `Button` gains live `error`, and emitter-backed Dropdown
  options derive busy/error feedback from their fetch snapshot.

- `NavigationBar` now rejects meaningless `exact` matching on external
  destinations; the public item union exposes `exact` only for router-aware
  targets. Blank external hrefs are also rejected consistently.

- `TreeView` now presents a localized loading state rather than a misleading
  empty state while an empty node source is loading. Calendar day cells now use
  the runtime locale's numeral system alongside its localized heading and
  weekday labels.

- Fray-generated table sort/filter and Checkbox state labels no longer coerce
  rich vnode labels to `"[object Object]"`.

- `ListView` now re-renders when its plain-array `items` prop changes. A static
  `items` array was wrapped in an internal emitter only once at construction and
  never synced on `setProps`, so a parent re-render with new items left the list
  showing stale (or empty) content. `setProps` now syncs the owned items emitter,
  matching `TreeView`'s `nodes` contract.

- Sized input controls (`Textbox`, `SelectControl`, `DatePicker`) no longer clip
  invisibly inside narrow containers. Each now caps its field at the container
  width (`max-width: 100%`), shrinks to a usable floor via the new optional
  `--input-min-width` variable (default `6rem`), and lets its host shrink. A
  `Sidebar` toolbar region (`fray-toolbarcontent`) now scrolls horizontally
  (`overflow-x: auto`) when content sits below its floor, matching the existing
  `fray-content` scroll contract — so a control in a resizable pane shrinks,
  then scrolls, rather than being cut off.

- The dropdown trigger glyph now defaults to a universally supported Unicode
  character (U+25BE) in `base.css` instead of `none`, so all themes render the
  `::before` pseudo-element glyph without a per-theme override. The previous
  Shiny-only value used U+23F7, which is absent from Helvetica and common
  sans-serif fonts and did not display in Chrome.

### Changed

- Documented that the document remains application policy: a viewport-sized
  `FrayApp` claims `100vh`, so dedicated app documents must remove the
  browser's default `body` margin to avoid document scrollbars. The guidance
  now appears in the README's root-sizing section and in the application
  composition guide's bounded-chain discussion.

- Panel content now emits a `fray-layout` host instead of `fray-content`.
  SplitView panes are visible Layout components rather than non-visual region
  markers; the previous `orientation`, `direction`, and parent-level pane-label
  props remain migration aliases.

- `Panel`, `Sidebar`, `SplitView`, `Dialog`, and `OptionGroup` now accept their
  secondary structural content through parent-specific region children rather
  than `FrayChild`-valued `toolbar`, `primary`, `secondary`, `actions`, and
  `headerEnd` props. The removed prop forms fail with migration guidance.

- Documented and enforced the theme contract as it actually works. Custom
  properties remain the primary instrument and must be declared on `:root`
  inside `@layer theme`, but a theme may also write ordinary CSS rules,
  including component-host, trait, part, ARIA-state, and pseudo-element
  selectors, when no variable expresses the intended difference. Such rules
  must sit outside `@layer theme`, since component CSS is injected as an
  unlayered `<style>` element prepended to `<head>` and would otherwise outrank
  them. The previous documentation restricted every theme except Shiny to
  variables only, which contradicted both the cascade design and the shipped
  Shiny theme.

- Component chrome text is now consistently non-selectable. `user-select: none`
  covers section `Header` titles, `OptionGroup`/`OptionsPanel` legends, native
  `select` shells (`Dropdown`, `TimePicker`, `ThemePicker`, `ColorPicker`),
  `Toolbar`, `Breadcrumb`, `NavigationBar`, `ProgressBar`, `InfoPanel`,
  `DescriptionList`, `FilterPanel`, `Dialog` titles, the `DatePicker` trigger
  and calendar popup, the `DateTimePicker` legend, and every Fray-rendered
  `label` element. The `DatePicker` text input explicitly keeps
  `user-select: text`. The generated `styles/structural.css` now also includes
  `Breadcrumb`, `Header`, `InfoPanel`, `OptionGroup`, `OptionsPanel`,
  `RadioGroup`, `DatePicker`, `DateTimePicker`, and `TimePicker`, which were
  missing from the stylesheet manifest.

## Fray 1.3.1 - 2026-09-08

### Fixed

- Removed the fixed height from checkable controls so their layout follows the
  active line-height and supports wrapped label content.

- Published npm packages now include this changelog alongside their release
  history.

## Fray 1.3.0 - 2026-09-08

### Added

- Added independent `--navigation-bar-*` and `--navigation-link-*` theme
  variables. Navigation now defaults to text-link presentation rather than
  inheriting generic button chrome.
- Added `NavigationBar`, a labelled native navigation list over `RouteLink`
  destinations, and `RouteOutlet`, an application-emitter-backed owner for
  non-tab literal routes with nested scope propagation.
- Added the shared `ContentMountPolicy` type. Outlets support eager,
  lazy-retained, and active-only branch lifetime and preselect a pending direct
  route before mounting content.
- Added `TabPanel.mountPolicy` with eager, lazy-retained, and active-only
  content lifecycles while preserving stable semantic tabpanel shells and the
  current eager default. Routed panels preselect a matching pending literal
  route before first content render, avoiding transient default-view mounts
  during direct nested restoration.

### Changed

- Shiny now presents `NavigationBar` as a light, text-link navigation strip
  beneath application chrome instead of a dark action-bar surface.

## Fray 1.2.0 - 2026-09-08

### Added

- Added `OptionGroup`, a labelled `fieldset`/`legend` shell with a `headerEnd` slot for controls that need a standardized semantic grouping.
- Added `OptionsPanel`, extending `GroupPanel` with a flex-column content area and a configurable group gap, designed to contain `OptionGroup` children. `OptionsPanel` now styles nested `fieldset`/`legend` elements with flex-column stretch layout, bordered legends, and neutral palette text color.
- Added `FrayHostElementTagNameMap` and `FrayElementTagNameMap` types to register
  custom `fray-*` host elements as JSX intrinsic tags, enabling TSX-only
  authoring without explicit `h()` calls.
- Added `FrayApp` and `mountFrayApp()`. `FrayApp` provides a fixed block-level
  `fray-app` root, optional viewport-axis sizing, and a `main`/`none` landmark
  policy; the mount helper collects and injects its dependency CSS before the
  first commit.
- Adjusted font-styling in general to be more sensible
- Improved base css of CategoryHidepanel for more compact layout

### Changed

- Refined `GroupPanel` layout from a rigid grid to a flexible row so the
  vertical header and content adapt naturally to varying label lengths and
  content sizes. The header chrome is now self-contained, removing the need
  for per-heading-level style overrides.
- Tightened `OptionsPanel` and `OptionGroup` spacing for a more compact,
  form-like appearance that better suits dense control panels. The content
  area now stretches to fill available height, and fieldset legends sit
  closer to their controls with reduced gaps and padding.
- Gave `CheckableControl` a fixed row height so checkboxes and radios align
  consistently across different label and font configurations.
- Added a shared `border-radius` to the `.colored` trait so gradient
  surfaces round consistently with other bordered elements.

### Fixed

- `FrayApp` now applies the theme canvas, text color, font family, font size,
  and line height even when embedded. Existing viewport root traits now apply
  the published text color as well as typography.
- RadioGroup basic rendering adjusted

## Fray 1.1.1 - 2026-09-07

### Changed

- Replaced legacy `h()`-first documentation with a comprehensive TSX-first
  guide covering every public component, reactive template form, data-source
  ownership rule, service/routing boundary, and styling contract.
- Restored the framework overview's design rationale for native browser
  semantics, meaningful HTML/CSS separation, and the complementary intent
  behind the Glue and Fray names.

## Fray 1.1.0 - 2026-09-07

### Added

- Added `GroupPanel`, a labelled control-group surface with a bordered body
  and a full-height vertical `Header` using the normal section-header chrome.

### Changed

- Added a reusable `colored` presentation trait that paints explicit
  `--c1`/`--c2`/`--c3` triplets as a gradient and lets Shiny add shared depth
  through `--colored-shadow`. `TreeView` now accepts `itemLabelClassName` and
  `itemLabelStyle` callbacks so applications can decorate the block label next
  to an expander without painting the entire semantic tree row.
- Made `GroupPanel` headers narrower and corrected their box model, with a
  small content gap, right inset, and a minimal inset between the vertical
  header and the group border.
- Replaced Shiny's hard-coded blue section-header gradient stop with the
  existing primary palette anchor and derived its translucent highlight stops
  from the light palette endpoint.
- Reorganized the public Meridian style lab around a persistent Scope/View
  navigation rail and flat sibling-island layouts for Portfolio, Register,
  Change, and Analysis. Portfolio attention, Register criteria, and Analysis
  visibility now derive independently from shared application scope while the
  selected change remains durable across local filtering.

### Fixed

- Application roots using either `fray-fill-horizontal` or
  `fray-fill-vertical` now consume the published `--font-family`,
  `--font-size`, and `--line-height` tokens, preventing inherited controls and
  native content from falling back to the browser's serif defaults.

## Fray 1.0.0 - 2026-09-06

### Added

- Independent `fray-fill-horizontal` and `fray-fill-vertical` application-root
  modifiers with axis-specific sizing/overflow behavior and a white
  `--application-background` canvas. Applications combine both modifiers for
  fullscreen behavior; runtime mounting itself remains sizing-neutral.
- An explicit common `island` component modifier and catalogued
  `--island-*` surface variables, allowing themes to elevate only deliberate
  application surfaces instead of inferring boundaries from component nesting.
- `data-fray` renderer ownership markers on every Fray-created element, fixed
  one-hyphen `fray-<stem>` component hosts, a variable-only base stylesheet,
  and the `setFrayAppearance()`/`getFrayAppearance()` document appearance API.
- Base-to-derived component CSS collection, including dependencies declared at
  every class level, for meaningful component styling inheritance.
- Explicit component-specific `live()` prop allowlists, enforced consistently
  by typed JSX/`h()` authoring and the runtime renderer.
- `Label` component with a live `text` prop for accessible form field labeling.
- `Header` component with a native `h1`–`h6` level and source-owned Section
  Header treatment.

### Changed

- Regenerated structural CSS to match the fixed component host names.
- Palette ramps can independently mix their primary, secondary, or neutral
  light and dark sides toward palette-selected hue endpoints.
- Normal applications register their root component and inject only reachable
  component CSS. Base owns semantic defaults and palette derivation; named
  colors and themes are independent variable-only files with no base import.
- The public style lab has returned to a native zero-component baseline for
  strict component-at-a-time CSS review.
- Interactive controls now expose consistent live availability and validation
  contracts: `Textbox`/`Dropdown` accept live disabled, required, and error
  state; checkboxes, radio controls, and toggles accept live disabled, required,
  and error state; standalone radios also accept live checked state.
- `RadioGroup.options` remains an ordinary array supplied through explicit owner
  renders, and raw `valueEmitter` behavior is unchanged.
- Enabled strict TypeScript compiler checking.
- Restarted the public component treatments for Button, the Checkbox family,
  DescriptionList/DescriptionItem, Dialog, Dropdown, FilterPanel, Header,
  ListView, Panel, Placeholder, ProgressBar, RadioGroup/RadioButton, Sidebar,
  SplitView, the DataTable/TableHeader family, TabLine/TabPanel, Textbox,
  Toggle, and Toolbar around fixed light-DOM parts, native/ARIA state
  selectors, and reachable component-local CSS. ProgressBar preserves native
  progress semantics while presenting its label through the legacy-compatible
  clipped completed surface.
- Rebuilt the public style lab as the reactive Meridian Change Office workflow
  so approved component CSS is exercised through application-owned scope,
  filtering, selection, routing, and retained-screen state.
- Restarted TreeView around a native tree list, fixed expander/label parts,
  semantic selection and expansion selectors, and declarative TreeItem updates;
  the style lab now uses that hierarchy alongside live theme and colour pickers.

### Removed

- Configurable Fray component host prefixes and overrides, plus the obsolete
  top-level `themes/light.css` and `themes/dark.css` compatibility bundles.
- The named `baseStyles` recipe registry and its public types; shared component
  CSS now follows meaningful class inheritance.

### Fixed

- Island sizing reacts to the application root's opted-in viewport axes with
  corresponding bounds and overflow, and component ancestry rejects islands
  nested within other islands.
- Toggle and TabLine native buttons now honor configured UI text scaling;
  Toggle's default selected surface also preserves AA text contrast, and the
  Sidebar browser contract follows its fixed light-DOM content part.
- `SplitView` panes are keyboard-focusable so their owned overflow remains
  operable without a pointing device.
- `Panel` now composes `Header`, uses trait classes for content orientation, and
  owns only its surface, content layout, and live disabled presentation.
- `Sidebar` now has a fixed `fray-sidebar` CSS host while retaining its native
  complementary `aside` region.
- `SplitView` now uses class-owned direction and pane hooks, a simple two-pane
  flex layout, and its existing native/ARIA pane semantics.
- FilterPanel retains its component-relative Bank2 anchor without a deferred
  viewport offset that caused the panel to flicker out of view.
- Multi-state Checkbox variants synchronize the native checked property after
  every semantic transition.

## Fray 0.7.0 - 2026-09-04

### Added

- Contextually discovered hierarchical browser routing with immutable literal
  and dynamic route descriptors, ordered cancellable resolvers, canonical
  fallback, and structured transition/issue state.
- History/path, hash, and memory navigation adapters plus native `RouteLink`,
  `RouteValue`, `RouteQuery`, and route-aware `TabPanel` integration.

### Changed

- `FrayRuntime` can carry a caller-owned router, and routed component children
  inherit their mounted route lineage without changing Glue or unrouted
  component behavior.

## Fray 0.6.0 - 2026-09-04

### Added

- Prefix-free public theme traits for complete and split custom-component
  treatments, including data-component and colored visualization surfaces.
- Primary, secondary, and neutral 50–950 palette ramps with documented
  light/default/dark aliases and contrast endpoints.

### Changed

- Themes now target native elements, traits, and native/ARIA state inside
  `@scope`; component and part diagnostics are no longer presentation hooks.
- Color files expose palette language only. Themes map that palette to button,
  input, panel, status, selection, and visualization roles.
- Theme/color root attributes and public custom properties are prefix-free;
  see the semantic-markup and theming migration guidance.

## Fray 0.5.0 - 2026-09-03

### Changed

- Two-state checkboxes with custom semantic values expose the second value as
  the checked state, so native checkbox interactions remain correct for
  bindings such as `visible`/`hidden`.

## Fray 0.4.0 - 2026-09-03

### Added

- Typed service keys, immutable providers, lazy application scopes, and
  declared class-component service access through `FrayRuntime`.

### Changed

- Application services are registered at the composition root and inherited by
  nested class components without service prop-drilling.

## Fray 0.3.0 - 2026-09-03

### Added

- Stable list, tree, table, dialog, filter, selection, and placeholder exports.
- Versioned semantic filter-state composition and persistence helpers.
- Read-only keyed tree-node projections and immutable writable-root updates.
- Explicit local, caller-query, handler, and REST table data-source adapters.

### Changed

- `FilterMode` values are `neutral`, `prefer`, `require`, and `deny`.
- Generic filter dimensions reject denied matches, require every required value,
  accept any preferred value when preferences are active, and ignore neutral
  values.
- Single-select lists and tables use item-or-null emitters; array emitters
  require explicit multi-selection.
- `DataTable` uses one of `data`, `dataSource`, or `rest` instead of legacy
  query/REST props.

## Fray 0.2.0 - 2026-09-03

### Added

- Generated theme-neutral structural CSS, replaceable treatment bundles, color
  palettes, and theme/color picker components.

### Changed

- Components consume semantic styling variables rather than embedded theme
  colors, and published package checks validate CSS subpaths.
- Fray's Glue peer range follows the compatible Glue `0.2.x` line.

## Fray 0.1.0-alpha.1 - 2026-09-02

### Added

- Initial public packaging with strict TypeScript declarations, ESM JSX
  runtimes, accessible controls, supported themes, and initial data APIs.

### Changed

- Glue is Fray's external peer dependency.
