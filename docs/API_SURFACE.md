# Public API surface

Status: current package-root and documented CSS entry points
Updated: 2026-09-30

This inventory describes the checked-out Capillary, Capillary UI, Capillary Viz,
and optional Capillary DevTools packages. All follow 1.x semantic-versioning
guarantees. Diagnostics additions below require the upcoming Capillary/Capillary
UI 1.2 lines; guarded release preparation owns final version promotion.

Anything exported only from a source file, test fixture, or build directory is
internal unless it appears below or in a package export map.

## Capillary

`@capillaryjs/capillary` is platform-neutral and exports everything through its
package root.

| Area | Runtime exports | Public type families |
| --- | --- | --- |
| Reactive values | `BaseEmitter`, `Emitter`, `DerivedEmitter`, `WritableProjection`, `writableProjection` | readable/writable emitter, notification, snapshot update, source/value inference, mapping and projection option types |
| Fetch state | `FetchState`, `FetchStateValues`, `combineFetchStates` | `FetchStateValue` |
| Live queries | `QueryArg`, `replaceArg`, `LiveQuery` | argument, `LiveQueryExecution`, polling, scheduler, retry, retention, refresh-trigger, `LiveResult`, and `RefreshableLiveResult` contracts |
| Retrieval | `QueryHandler`, `RestQueryHandler` | handler, request, Fetch/URL/response, serializer, parser, and REST option contracts |
| Endpoints | `QueryEndpoint`, `RestEndpoint`, `DerivedEndpoint`, `DerivedLiveResult`, `queryEndpoint`, `restEndpoint`, `derivedEndpoint` | declaration and open-result option types |
| Commands and connections | `AsyncCommand`, `AsyncCommandConcurrencyError`, `connect`, `bindCommand` | executor, context, concurrency, retry, success-occurrence, connection, `BoundCommand`, and `CommandBinding` types |
| Retry | `resolveRetryPolicy`, `computeRetryDelay`, `isAbortError` | `RetryPolicy`, `RetryBackoff`, `ResolvedRetryPolicy`, and `RetryScheduler` contracts |
| Diagnostics | `EventBubble`, `EventBus`, `Diagnostics`, `DiagnosticScope`, `defaultDiagnosticScope`, `diagnosticInfo` | event options/listener, `BubbleGraph`, protocol-v1 node/description/subject/fact/event-kind/outcome/details/observer options |
| Utility | — | `NonEmptyArray` |

Important compatibility boundaries:

- Every readable value provides a synchronous value, fetch state, error, and
  subscription. Notifications have one `{value, fetchState, error, event}`
  shape.
- Endpoint declarations are immutable and reusable. Each `open()` result is
  mutable and caller-owned.
- `LiveQuery` decides when to execute and protects latest-result ownership. Its
  handler decides how retrieval, authentication, wire serialization, and
  response validation work.
- `LiveQuery.refresh()` and `retry()` retain a successful result by default.
  Their `LiveQueryRefreshOptions` may specify `retention: 'replace'` for an
  explicit conceptual dataset transition; retry inherits the failed request's
  policy unless overridden.
- The `LiveQuery` `execution` option is `immediate`, one-way `deferred` activation, or
  permanently `explicit`; `activate()` is idempotent and subscriptions never
  imply activation. Historical `autoFetch: false` still skips only the
  initial request.
- `AsyncCommand` owns one mutation lifecycle and an explicit `ignore`,
  `replace`, or `reject` concurrency policy. Its future-only `succeeded`
  source carries the accepted invocation arguments/result without making a
  historical success part of its current snapshot. Follow-up query state
  remains independent.
- `bindCommand()` remains callable and exposes its original command through
  `.command`; it samples argument sources only on invocation.
- `connect()` routes a future occurrence to one explicit write or action and
  returns idempotent cleanup with a future-only `errors` source. `valueChanges()`
  adapts ordinary value changes explicitly; it does not convert fetch-state
  notifications into success occurrences.
- `LiveQuery.refreshOn` accepts future occurrence sources or `{source,
  retention, dedupeKey}` descriptors. Keys are optional, query-local, bounded
  coverage assertions and never replace backend idempotency.
- `retry` is an opt-in `RetryPolicy` on live queries, commands, and endpoint
  `query` defaults. Per-instance options override endpoint defaults; `null`
  disables an inherited default; absent everywhere means a single attempt.
  Abort, dispose, and superseding requests cancel pending retry timers. A
  failing retry predicate, backoff function, or scheduler settles terminally.
- Diagnostics observe causality but do not retain event history or owners.
  `EventBus` remains root-only; `Diagnostics` observes individual occurrences,
  topology, optional unchanged/input facts, and explicit ownership scopes.

See the [Capillary guide](../packages/capillary/README.md) for full behavior and ownership
rules.

## Capillary UI

`@capillaryjs/capillary-ui` is a browser-only presentation runtime with Capillary as a
peer dependency.

### Runtime and templates

| Export | Purpose |
| --- | --- |
| `Component` | Explicit class-component lifecycle, tracked emitter reads, cleanup, service access, and keyed rendering |
| `CapillaryUiApp`, `mountCapillaryUiApp` | Fixed `cap-app` root, theme-text boundary, bounded child-layout option, and CSS-registering application mount helper |
| `Fragment`, `jsx`, `jsxs`, `jsxDEV` | Automatic JSX runtime |
| `h` | Low-level vnode factory retained for non-JSX integrations |
| `CapillaryUiHostElementTagNameMap`, `CapillaryUiElementTagNameMap` | Custom `cap-*` host element tag maps that extend JSX intrinsic elements |
| `css` | Static CSS template helper |
| `live` | Explicit one-way emitter binding for DOM properties and allowlisted component props |
| `CapillaryUiRuntime`, `createCapillaryUiRuntime`, `defaultCapillaryUiRuntime` | Application-scoped component creation, mounting, styles, services, optional routing, and static localization |
| `CapillaryUiLocalizationOptions`, `CapillaryUiLocalization`, `CapillaryUiMessageOverrides`, `CapillaryUiMessage` | Typed runtime locale and partial Capillary UI-authored message overrides with English fallback |
| `StyleRegistry`, `createStyleRegistry`, `styleRegistry` | Dependency-aware structural CSS collection and injection |
| `createPointerDrag`, `PointerDrag`, `PointerDragOptions`, `PointerDragSnapshot` | Component-owned threshold/capture/preview/commit/cancel lifecycle without domain mutation policy |

Public declaration contracts include component constructors/dependencies,
props, children, vnodes, keys, refs, writable emitters, live bindings and prop
contracts, emitter snapshots, template props, runtime options, and style
registry types.

`Component.listenWhile` is a public traced native-listener adapter returning an
early disposer that also removes its owner cleanup registration. Pointer dragging
reuses it: begin captures caller context and one primary pointer; thresholded
snapshots carry context, element, points, deltas and the native event. Replacement,
Escape, blur, capture failure/loss, cancel, exceptions and disposal release the
gesture. Commit happens once after a drag, never for a click. consumeClick only
suppresses the corresponding pointer-generated click; keyboard clicks remain
available. The app owns accessible/keyboard alternatives and revision/permission
checks. No async subscriber waiting or application transaction is inferred.

Runtime `diagnosticScope`, component static `diagnosticScope`/`diagnosticLabel`,
the overridable instance `diagnosticLabel` getter, and function-component `diagnosticLabel` support opt-in automatic native
interaction, component-read/watch, reactive-child, live-prop, and binding facts.
`DiagnosticConsumerDetails` adds optional trigger, render-pass, and own renderer
DOM-write facts. `Component.update(event?, trigger?)` defaults to dependency for
an EventBubble and explicit otherwise; prop reconciliation supplies parent/dependency.
See the [diagnostics contract](diagnostics.md).

The root exports `CapillaryUiLayoutDirection`, `CapillaryUiLayoutAllocation`, direction-prop
contracts, `CapillaryUiLayoutParticipantProps`, and `CapillaryUiIslandLayoutProps`. Public structural classes provide horizontal or
vertical direct-child arrangement, natural or flexible main-axis allocation,
and explicit bounded scrolling. `CapillaryUiApp.layout` targets the bounded root;
`Layout`, `Header`, `NavigationBar`, `Panel`, `Sidebar`, `SplitView`, and
`Toolbar` opt into the `allocation` argument. Layout is the sole generic layout
component; Panel composes it as a themed content body; SplitPrimary and
SplitSecondary specialize it as the required panes around SplitView's
accessible resizable separator. Application-owned semantic elements may use
the same classes directly. Breakpoints, persisted split sizes, exact dimensions,
ratios, and ordinary content gaps remain application policy. `CapillaryUiApp`
and `Layout` (including SplitPrimary/Secondary) accept static `islands?: boolean`:
true enables inherited managed island spacing, false stops it, omission or
undefined inherits. App defaults to vertical when explicitly enabled without
`layout`. The native equivalents are `cap-island-layout` and
`cap-island-layout-off`.

A direct app-root island header (`cap-app > header.island` or
`cap-app > cap-header.island`) has zero content padding, regardless of
`--island-padding` or managed/legacy island mode. Its navbar, toolbar, and
branding rows own their spacing. This does not change outer gutters, borders,
shadows, nested header padding, or other island surfaces.

TSX is the primary documented authoring syntax. TSX and `h()` lower to the
same vnode representation. A readable emitter in child position owns a
fine-grained binding range; normal props preserve the original object.
`Component.read()` and `snapshot()` establish render-time tracked dependencies.
`bind:value` and `bind:checked` are typed two-way bindings for native controls.

`DeclarativeRegion` and `readDeclarativeRegions()` support parent-specific,
non-visual named content regions. `PanelToolbar`, `SidebarToolbar`,
`DialogActions`, and `OptionGroupHeaderEnd` expose the non-visual built-in
region contracts. `SplitPrimary` and `SplitSecondary` are instead visible,
named Layout panes required directly by SplitView. Substantial
rendered content stays in the JSX child tree; configuration remains in props.

Components with no suitable native root declare a fixed host stem. A runtime
resolves it to `cap-<stem-without-hyphens>`. Runtime-configurable element names
were removed and are not supported. These light-DOM hosts are not registered
custom elements.

### Components

| Family | Public components |
| --- | --- |
| Actions | `Button`, `Icon`, `Toolbar`, `MenuButton`, `DropdownMenu` |
| Text and choices | `Label`, `Textbox`, `TextArea`, `Dropdown`, `ComboBox`, `RadioButton`, `RadioGroup`, `Toggle`, `Checkbox`, `TriCheckbox`, `QuadCheckbox` |
| Forms | `Form`, `FormSubmission`, `FormField`, `FormFieldControlProps`, `FormLayout` |
| Layout and navigation | `Breadcrumb`, `CapillaryUiApp`, `Layout`, `Drawer`, `PanZoomViewport`, `PanZoomToolbar`, `Header`, `GroupBox`, `NavigationBar`, `OptionGroup`, `OptionGroupHeaderEnd`, `OptionsBox`, `Panel`, `PanelToolbar`, `Sidebar`, `SidebarToolbar`, `SplitPrimary`, `SplitSecondary`, `SplitView`, `Tab`, `TabLine`, `TabPanel` |
| Records and collections | `DescriptionItem`, `DescriptionList`, `InfoField`, `InfoPanel`, `Placeholder`, `ListView`, `TreeItem`, `TreeView` |
| Tables and filters | `DataTable`, `FilterPanel`, `TableHeader`, `TableHeaderCell` |
| Dialog and status | `Dialog`, `DialogActions`, `Popover`, `Tooltip`, `ProgressBar`, `StatusPresentation` (shared styling dependency) |
| Presentation selection | `ThemePicker`, `ColorPicker` |
| Date and time (experimental) | `DatePicker`, `DateTimePicker`, `TimePicker` |

Every component and its key props are documented in the
[Capillary UI component reference](../packages/capillary-ui/README.md#component-reference).
Notable public behavior:

- Value controls expose `valueEmitter`; `defaultValue` initializes uncontrolled
  state. The old `value` form is an initial-value compatibility alias, not a
  continuously controlled prop.
- Prefer a matching Capillary UI or application-owned component for interactive
  UI; reserve raw native markup for semantic document content or a concrete
  component-contract gap. Extract repeated nontrivial behavior at its second use;
  trivial semantic fragments may stay inline.
- Application `disabled` accepts the exported `Disabled` type, either `false`
  or `{reason: string}` with nonempty text. Controls present the reason in a
  keyboard-accessible tooltip. This also applies to live bindings and supported
  item descriptors. Disabled forms pass the reason to their Capillary UI submit
  buttons. See [Disabled controls](../packages/capillary-ui/README.md#disabled-controls).
- `busy` is live presentation state on actions, input/choice controls, date/time
  controls, collections, tabs, table headers/filters and `OptionGroup`. Inputs
  and selections remain usable. Button guards activation by default;
  `disableWhileRunning={false}` explicitly permits repeat/replacement while
  retaining busy presentation. Explicit `disabled` always wins. Application
  commands and lifecycle stay in Capillary/application code.
- Applications define interaction completion: a required operation outcome,
  accepted state with required result loading, or a complete interaction with
  independent reactions. Explicit origin `busy` covers required work only;
  independent reactions expose their own query/command/connection errors.
  These are composition contracts, not new emitter modes or automatic awaiting
  of subscribers. A control's own data-loading state remains visible.
- `CapillaryUiRuntimeOptions.busyDelayMs` controls shared visual loading delay
  (150 ms by default; zero is immediate). ARIA, activation guards and errors
  remain immediate. Protected `Component.presentBusy(pending, slot?, identity?)`
  provides the same disposable timing to custom surfaces; exported
  `StatusPresentation` supplies their shared `cap-working` decoration using
  `data-cap-busy-visible`. Completion has no minimum display duration.
- Collection `busy` describes data loading; live `selectionBusy` describes
  required selected-item results. Selection commands decorate the selected
  items. Table loading decorates a header only for its own requested sort/filter;
  local synchronous sort/filter does not acquire a loading lifecycle.
- `Icon` renders a decorative, current-color intent glyph. `Button.icon`
  retains the glyph while working; icon-only buttons require `ariaLabel`.
  `appearance="subtle"` gives contextual buttons compact chrome without losing
  their native semantics, focus, error or busy presentation.
  `ariaControls`, `ariaExpanded` and `ariaHasPopup` describe the native opener.
  The closed `IconName` vocabulary includes generic record/status names `file`,
  `package`, `code`, `terminal`, `search`, `check`, `warning`, `info`, `error`,
  `sparkle`, `lightbulb`,
  alongside the existing action/navigation names. `IconProps.name` is required;
  unknown names are rejected at runtime as well as by TypeScript. Compose icons
  with visible text using `TreeView.renderItem`, `Panel.header`, or rich
  `Tab.label`; applications retain role/state mappings and text meanings.
- `RouteLink` and routed tabs present their own pending router transition.
  Explicit `busy` can additionally describe application-owned downstream work.
- `Button.command` declares a native activation, `changeCommand` declares a
  changed user-value execution, and `selectionCommand` declares a completed
  user-selection execution for ListView, DataTable, and TreeView. Controls
  present the original command's running/error state; mounting, programmatic
  writes, and source reconciliation never execute it.
- Command-aware controls default to inline command and invocation errors.
  `commandErrors="external"` requires `onCommandInvocationError`; it leaves
  presentation to an application-owned error region while preserving the
  command's own observable snapshot.
- `ProgressBar` only paints busy chrome for an emitter-backed indeterminate
  value whose `getFetchState()` is `FetchState.Loading`; a literal `null` value
  remains static.
- Error-capable controls connect their native surface to a focusable
  `role="alert"` overlay. Its icon and hidden message are absolutely positioned
  in every context, and hover or focus reveals the details without changing
  layout. Error visuals take precedence over simultaneous busy state.
- Emitter-backed `Dropdown.options` derives loading/error feedback from the
  options snapshot. Value emitters remain value state and are not treated as
  implicit request lifecycle.
- List, tree, and table selection reconcile fresh objects by stable key.
- `TreeView` provides controlled selection and expansion, keyboard navigation,
  typeahead, per-label class/style callbacks, and configurable loading
  placeholder rows.
- `ListView`, `TreeView`, and `DataTable` show hidden placeholder rows for an
  initial or result-less loading snapshot. Retained refresh rows remain visible
  and busy; application row renderers are not called for skeletons. Error
  snapshots retain visible error feedback alongside stale values.
- `DataTable` accepts exactly one of direct `data`, a caller-owned
  `dataSource`, or table-owned `rest` options.
  Static array updates and column render callbacks are installed coherently by
  `setProps`; changing to a different data source requires a new table instance.
- `DataTable`, `ListView`, and `TreeView` declare the static `dataSurface`
  trait, which materializes as `data-cap-surface="data"` on their hosts. An
  island Panel with a header and exactly one direct marked child removes its
  body inset; other Panel bodies retain it. A DataTable in that composition
  omits its own caption because the labelled Panel supplies the data-region
  name.
- `DataTable`, `ListView`, and `TreeView` shrink and own overflow inside a
  bounded flex layout before that layout must scroll. DataTable header cells
  remain sticky within its local scrollport.
- Rich `Checkbox` and `TableColumn` labels accept a textual `ariaLabel` for
  Capillary UI-generated state, sort, and filter accessibility messages.
- `Checkbox<boolean>` is an ordinary two-state control. When boolean state is
  supplied without custom symbols, it defaults to unchecked `false` and checked
  `true`; FilterMode checkboxes retain their existing semantic defaults.
- `Dialog` uses a native modal surface with focus containment and restoration.
- `Popover` uses the native nonmodal top layer, anchored to an element, with
  viewport clamping, outside/Escape dismissal and focus restoration. Its caller
  owns content and open state; current native Popover API support is required.
- Theme/color pickers stay busy until the selected stylesheet loads. Failure
  exposes the standard error and a localized retry action. Replacement and
  destruction abort observation of obsolete resources, not unrelated requests.
- `GroupBox` is a named group with a bordered body and vertical header by
  default. Its optional `section` variant is a natural-height full-inline
  section with a larger legend/top rule; its `column` variant is a
  natural-sized inner group with normal-size, semi-bold heading text separated
  slightly from its contents and sibling dividers in horizontal Layouts.
  Its body is itself the standard direct-child flex layout (vertical by
  default, horizontal for a section), using `--groupbox-content-gap`; nest a
  `Layout` only for a non-standard arrangement.
  Both variants transpose their rule/divider and fill the relevant cross-axis
  when the immediate Layout axis is reversed. GroupBox adds neither a synthetic preferred width nor an
  artificial size floor; fields retain their own floor before wrapping.
- `OptionGroup` renders a labelled `fieldset`/`legend` shell and accepts an
  `OptionGroupHeaderEnd` declarative region child. Use it for a collection of
  direct checkboxes or when its legend adds a distinct concept around several
  controls.
- `OptionsBox` extends `GroupBox` with a flex-column content area for compact
  `OptionGroup` and/or `RadioGroup` children. A single mutually exclusive
  choice belongs in a direct labelled `RadioGroup`; wrapping it in an
  `OptionGroup` creates redundant nested fieldsets unless the outer legend has
  separate semantic value.
- `ContentMountPolicy` selects eager, lazy-retained, or active-only content
  lifetime for `TabPanel`, `RouteOutlet` and `Drawer`; `TabPanelMountPolicy` remains an
  alias while tabs preserve semantic tabpanel shells.

`MenuButton` composes a named icon/text action trigger with `DropdownMenu`.
`MenuAction` requires an `id`, string `label` and exactly one `command` or
synchronous `onSelect`; optional fields are `icon` and `disabled`. `MenuEntry`
also supports `kind: 'separator'` and labelled `kind: 'group'` entries.
MenuButton accepts Boolean value-control open state, items, disabled/name/icon/
appearance/id, buttonRef/ariaDescribedBy/title and external busy/error props.
It retains invoked command feedback when closed; external outcomes cover
associated forms without disabling unrelated actions.
DropdownMenu requires label/anchor/items and accepts Boolean open state, id,
initialFocus, onClose, onAction and onActionError. It uses menu rather than dialog
semantics, composite keyboard focus, typeahead, native top-layer anchoring and
dismissal. Arbitrary form children, nested menus and persistent value selection
are not menu contracts. Standalone menu owners retain visible operation feedback.

`Form<TArguments>` owns native validity and one `submitCommand` invocation with
optional typed `submitArguments({form, submitter, event})` (required for non-void
arguments). It accepts id/name/label, submission disabled/repeat policy,
noValidate/formRef and command error options. Descendant Button type=submit
reuses the command and scoped origin feedback; no duplicate click command or
form-value store is created. Button exposes native formNoValidate and composed
ariaDescribedBy. Native submit() bypasses this adapter; use requestSubmit().
`TextArea` follows Textbox's string/change-command contract with native multiline
rows/cols/wrap/spellCheck, textarea ref, and focus/blur callbacks. Textbox also
exposes native `list`, `autoCapitalize`, `spellCheck`, `min`, `max`, and `step`.
Textbox, TextArea, Dropdown, ComboBox, Checkbox, RadioGroup, Toggle and date/time pickers accept
`ariaDescribedBy` and `ariaInvalid` for outer field associations. `FormField`
requires `controlId`, `label` and `control` and supplies ID, required, description
and invalid props to the control factory. Pass `label={null}` when the associated
control supplies its own label. The live `suggested` prop adds a palette-derived
tint, an overlaid lightbulb badge with a localized review tooltip, and an
accessible “Suggested” description.
An empty field can be required and suggested without throwing. Normal
required validation still applies at submission.
The tint defaults to amber and palettes can supply their own anchor.
Applications own validation, values and when suggestion state clears.
`FormLayout` supplies width-dependent aligned and stacked fields.

`ComboBox<TValue extends string | number = string>` accepts nullable value-control
state and readonly plain/live `ComboBoxOption<TValue>[]` (including an undefined
initial query result). Options have unique finite/string values, optional string
labels and disabled states. It separates accepted values from an optional
caller-owned string searchEmitter, supports synchronous local filtering or
filter=none for supplied results, and uses listbox active-descendant navigation.
allowCustomValue requires a broad string type. Native forms serialize accepted
ids and required validity never treats search text as the selected value.
It reuses changeCommand/onChange, busy/error, description, disabled/readOnly,
name/id/label/ariaLabel/optionsLabel/placeholder and inputRef contracts. Local
search is not asynchronous work; supplied query errors/replacement do not undo
selection. Runtime comboBox* messages supply UI-owned copy. Button.tabIndex is
available for composite-widget indicators excluded from sequential keyboard focus.

`Tooltip` requires nonempty plain `text` and a `trigger` factory receiving
`{ariaDescribedBy, triggerRef}`. It accepts id and a finite nonnegative delayMs
(default 350). Merge supplied description ids with other help/error associations
and attach triggerRef to the native trigger (Button.buttonRef is supported).
It uses a manual top-layer tooltip, delayed hover/focus, pointer transition grace,
Escape dismissal and owner cleanup; it never takes/restores focus or contains
actions. It does not supply the trigger's accessible name.

`SplitView.collapsed` is a controlled live-capable `CollapsedSplitPane` (primary,
secondary or null). It hides the pane/separator, retains expanded primary size,
fills the other pane and cancels resizing. Hidden children stay mounted. Only
focus inside a closing pane/separator returns to collapseFocusRef.current or the
programmatically focusable split host. The app owns show/hide controls and policy.
`Drawer` accepts a label, Boolean value state, logical edge/CSS size, scroll,
ContentMountPolicy, closeLabel, object initial/return focus refs and onClose.
It is an inline nonmodal region with no focus trap/default autofocus. Closing
only restores focus from inside or its own close activation; nested widgets can consume Escape. Mount policy
defaults to eager. App layout axis, breakpoints and persistence remain explicit.

`PanZoomViewport` accepts label/world dimensions, controlled camera/onCameraChange
or defaultCamera, limits/steps/height, disabled/panEnabled, canStartPan,
interactionKey, keyed fitRequest, direct PanZoomToolbar region, viewportRef, ariaDescribedBy and
onResize. Camera x/y are CSS scroll offsets; zoom is positive. It owns bounded
scaling, native scrolling and named controls, not graph/domain/selection policy.
Methods expose zoomTo/panBy/fit/reset and client/world conversion. Hidden fitting
is deferred, stale gestures never overwrite replacements, and wheel/touch/child
editing remain native. Runtime panZoom* messages supply UI text. World coordinates
stay LTR while content inherits surrounding text direction.
Pure panZoomClampCamera/panZoomZoomAt/panZoomFitCamera/panZoomClientToWorld/
panZoomWorldToClient and PanZoomCamera/Point/Size/Bounds/Limits types are exported.
Fit/zoom helpers do not know the world extent; apply clamp separately as needed.

### Data helpers

Capillary UI exports the following data-model utilities from its root:

- `FilterMode` and semantic filter state types; `matchesFilterState`,
  `filterByState`, `deriveFilterPredicate`, `deriveFilteredItems`,
  `serializeFilterState`, and `parseFilterState`;
- `BaseSelectionHandler`, `SingleSelectionHandler`, `MultiSelectionHandler`,
  `createSelectionHandler`, `defaultItemKey`, and selection/key types;
- `TreeNode`, `assertTreeNodes`, `findTreeNode`, `deriveTreeNode`,
  `updateTreeNode`, and `updateWritableTreeNode`;
- `createLocalTableDataSource`, `createQueryTableDataSource`,
  `createHandlerTableDataSource`, `createRestTableDataSource`, table data-source
  contracts, sort/filter/query types, local application and serialization
  helpers;
- column, row, header, and filter option types used by `DataTable`.

Component-created sources are component-owned. Explicit sources passed by a
caller remain caller-owned.

### Localization

`createCapillaryUiRuntime({localization: {locale, messages}})` accepts a non-empty BCP
47 locale and optional `CapillaryUiMessageOverrides`. Capillary UI canonicalizes the locale,
copies the overrides, and resolves each omitted semantic key from its English
default. Fixed messages are strings; parameterized messages have typed function
signatures. Explicit component label/message props take precedence over the
runtime defaults.

The built-in Web theme label can be overridden with `themeOptionWebLabel`.

`runtime.localization` is an immutable runtime-local `CapillaryUiLocalization` with
the canonical `locale` and typed `message(key)` resolver. If localization is
omitted, messages remain English and Capillary UI-owned `Intl` formatting uses the
browser default locale. The temporal inputs render native `date`, `time`, and
`datetime-local` elements, whose locale-aware display is owned by the browser.

Localization is static and is not a service-scope dependency. Catalogs,
translations, locale selection/fallback/loading/persistence, interpolation and
plurals, application-authored text, document `lang`/`dir`, RTL policy, and live
language switching remain application concerns.

### Services

| Export | Purpose |
| --- | --- |
| `defineService`, `ServiceKey` | Typed service identity |
| `provideService`, `ServiceProvider` | Composition-root factory selection |
| `ServiceScope`, `createServiceScope`, `ServiceResolver` | Fixed lazy scope, explicit dependency resolution, reverse-order disposal |

A runtime receives one scope through `createCapillaryUiRuntime({services})`. Nested
class components list `static requiredServices` and call `requireService()`
during `initialize()` or later. Missing providers, undeclared lookups, duplicate
providers, and cycles fail explicitly. There is no global registry, decorator
metadata, constructor inspection, or transient service lifetime.

### Routing

| Area | Public exports |
| --- | --- |
| Vocabulary | `defineRoute`, `defineRouteParameter`, `routeParameter`, `routeTarget`, `withRouteQuery`, route codecs/targets/descriptors, `redirectTo`, `RouteRedirect`, `RouteUnavailableError` |
| Router | `BrowserRouter`, `createBrowserRouter`, resolved route, transition, issue, registration, and option types; `waitForRouteValue` |
| Placement | `NavigationAdapter`, `createHistoryNavigation`, `createHashNavigation`, `MemoryNavigationAdapter`, location normalizer |
| Components | `RouteScope`, `RouteValue`, `RouteQuery`, `RouteLink`, `RouteOutlet`, `NavigationBar`, and prop/definition types |

Descriptors are immutable relative vocabulary. Mounted scopes establish
lineage and are discovered progressively. `RouteValue` binds one dynamic
segment to a writable emitter; `RouteQuery` binds one explicit query name;
`RouteLink` renders a real anchor, and `NavigationBar` groups router-aware
links and application-controlled native anchors in a labelled navigation list
without owning destination DOM. A
`NavigationBar` item may instead declare an `ExternalDestination`
(`{kind: 'external', href}`), rendered as a plain anchor the router never
intercepts. Only route items accept `exact` current-route matching; external
href trust and URL-scheme policy remain application responsibilities. Routed
`TabPanel` and `RouteOutlet` content register immediate literal child routes.
An outlet applies `ContentMountPolicy`, writes restoration to an
application-owned selection emitter, and supplies the selected branch's nested
scope; disconnected projections observe the same emitter without registering
the routes again.

Restoration never pushes history. Explicit navigation pushes by default;
redirects, fallback, canonicalization, and passive binding updates replace.
Resolvers are application-owned and cancellable. Failure settles at the
deepest valid parent and exposes structured issue state for application-owned
presentation. The caller owns and disposes the router.

### Styling and CSS entry points

The package exports:

- `./jsx-runtime` and `./jsx-dev-runtime`;
- `./themes/base.css` for defaults and palette derivation;
- `./styles/structural.css` for the complete generated component structure;
- named `./themes/<name>/theme.css` files;
- named `./colors/<name>/colors.css` files.

The root also exports `capillaryUiThemeVariableCatalog`, theme/color option catalogs,
stylesheet lookup and replacement helpers, and appearance get/set helpers.

Presentation loads as base variables, structural CSS, color anchors, then
theme overrides. Applications can collect structural CSS from declared root
dependencies instead of loading the complete artifact.

The [authoring convention and custom-component example](../packages/capillary-ui/docs/application-composition-guide.md#component-first-authoring)
cover reuse of matching components and encouraged application-owned groupings
or semantic/UI responsibilities. The
[theme-language reference](../packages/capillary-ui/themes/README.md#theme-language-for-component-authors)
documents public roles, value kinds and overrides. Application-defined `static css`
still requires dependency collection when the complete built-in stylesheet is loaded.

Built-in theme options are `capillary`, `shiny`, `soft`, `white`, and `minimal`.
Capillary is a fixed light card treatment. All distributed theme CSS is currently
light-only; Minimal's option metadata still reports adaptive capability despite
its light-only stylesheet, as documented in the
[theme contract](../packages/capillary-ui/themes/README.md#theme-files).
Theme surfaces, text, borders, and fills
derive from palette or shared UI roles; neutral black/white gloss and shadow
overlays remain literal by design.

`--palette-primary-surface-light`, `--palette-primary-surface-medium`, and
`--palette-primary-surface-dark` are muted surface tones derived in the base
from `--palette-primary-500` and `--palette-light`, using relative HSL and sRGB
mixing. The existing `--ui-primary-bg-color`, `--ui-medium-bg-color`, and
`--ui-dark-bg-color` alias them. Ice blue retains exactly `#f5f7f8`, `#ebeff3`,
and `#d7dee3`; custom anchors and other palettes recompute the tones.
`--palette-primary-surface-saturation` is a palette-level `0`–`1` multiplier
for these surfaces' primary saturation: `0` produces neutral chrome and `1`
is the calibrated default.

Palettes also supply `--palette-status-negative`,
`--palette-status-positive`, and `--palette-status-neutral`. These are semantic
status colors, not hue names; the neutral status color is distinct from the
`--palette-neutral-*` tonal ramp. Base maps negative and positive status colors
to error and success roles. Multi-state checkbox deny, require, and prefer
states use negative, positive, and neutral status chrome respectively.

Line controls share a row minimum of
`max(--control-min-height, --control-row-min-height)` plus twice
`--control-row-padding-block`. Defaults are `2em`, `0px`, and `.25em`
respectively: 30px rows at 12px UI text. Capillary sets the row floor to
`2.75em` (39px rows) to accommodate its native temporal inputs. Component CSS
centers existing bodies and text without enlarging checkbox/radio shapes;
rich content may increase row height. OptionsBox establishes inherited
compact rows without the common floor/padding. It owns a fixed `2px`, vertical
rhythm for OptionGroup, checkbox, and RadioGroup descendants regardless of
theme; RadioGroup's default `--radio-group-gap` outside an OptionsBox is
`0px`, matching ordinary checkbox stacks, and explicit gaps remain supported.
Field/button inline padding is 5px and toggle padding is 6px. Existing control
props are unchanged.

`NavigationBar` consumes its own `--navigation-bar-*` container and
`--navigation-link-*` item variables. These defaults are text-link navigation,
not aliases of the generic `--button-*` action family.

`CapillaryUiApp` has a fixed `cap-app` host, applies the published canvas, color, and
typography variables even when embedded, and offers independent viewport-axis
settings, horizontal/vertical child arrangement on the bounded root, plus a
`main`/`none` landmark policy. `mountCapillaryUiApp()` collects and
injects its declared structural CSS before mounting. The legacy
`cap-fill-horizontal` and `cap-fill-vertical` application-root traits remain
available and apply the same canvas, color, and typography values.

`cap-layout-horizontal`, `cap-layout-vertical`, `cap-size-natural`,
`cap-size-flexible`, and `cap-scroll` are additive structural traits. Layout
only distributes an existing bound; flexible allocation does not imply
overflow. Existing component and filled-island overflow remain compatibility
defaults, while an explicit inner scroll owner determines actual scroll range.
Collection data-surface components own their local overflow when constrained;
this component contract does not change generic trait behavior.

The `Layout` component maps required `horizontal` or `vertical` modifiers to
the direction traits. Scrolling Layout hosts default to tabIndex 0 for keyboard
scrolling, unless explicitly overridden; non-scrolling hosts have no default
focus entry. Panel uses Layout for its body. SplitView requires its
named SplitPrimary and SplitSecondary Layout panes and inserts a focusable
separator supporting pointer drag, arrow keys, Home, and End.

`Layout` and `Panel` accept `context="control" | "form"`, rendered as a
`data-cap-context` marker on the host. Context-sensitive components consume
inherited `--cap-<component>-*` custom properties whose complete set each
marker defines, so the nearest marked ancestor wins and unmarked containers
keep the control presentation.

`island` marks one explicit, non-nestable surface boundary. An outer
`cap-island-layout` contributes one `--island-inset`; participating nested
layouts and RouteOutlet content use `--island-gap` without repeating the inset.
Managed scrollports use equal negative margin and positive padding to include
half the surrounding gutter inside their clipping area without moving surfaces
or increasing gaps. RouteOutlet and SplitView leave clipping to their content
scrollports and panes; themes declare border/shadow chrome without a clearance
token. Managed islands have zero outer margin, with corresponding filled-root
bounds. Surface contents and explicit opt-outs stop managed gaps and scrollport
extensions. SplitView's separator occupies one gutter
and retains an overlapping pointer target at zero gap; horizontal pointer and
keyboard resizing follow RTL direction. Legacy `--island-margin` remains in
effect outside managed scopes. Base defaults gap and inset to `1rem`;
White makes gap and inset zero. This is layout ownership,
not automatic adjacency measurement or responsive behavior.

`colored` consumes
application-supplied `--c1`, `--c2`, and `--c3` values for a shared gradient
and `--colored-shadow`. Themes may change the values consumed by these traits
but do not own their selectors.

## Capillary Viz

`@capillaryjs/capillary-viz` is an optional analytical layer. It peers
on Capillary and Capillary UI and exports a root module plus
`./styles/structural.css`.

| Area | Public exports |
| --- | --- |
| Categories | `GroupingCriterion`, `staticCriterion`, `derivedCriterion`, `deriveCategories`, `filterByHidden`, `categoryCounts`, `categoryColorVariables`, `setsEqual` and category/visibility option types |
| Ordered splits | `SplitSelectionModel`, `createSplitSelection`, `SplitPreset` |
| Blocks | `BlockSelectionModel`, `createBlockSelection`, `buildBlockLayout`, `criterionSnapshot`, `findBlock` and block node/path/layout/issue types |
| History | `SeriesBuilder`, `HistoryShape`, `SeriesCategory` |
| Civil dates | `CivilDate`, `civilDateToDay`, `dayToCivilDate`, `addCivilDays`, `todayCivilDate`, `compareCivilDates` |
| Chart calculation | `buildLineChartModel`, `linePath`, `areaPath`, `valueAtDate`, `buildIntegerTicks` and chart model types |
| Components | `CategoryHidePanel`, `SplitSelectionPanel`, `BlockGraph` (including `BlockLabelOrientation`), `LineGraph` and their props |

The package never fetches or persists application data. Criteria, derived
emitters, split models, and block models are caller-owned. Every active block
criterion must partition each parent exactly; unmatched and multiply matched
items are reported rather than guessed. Dates are strict civil `YYYY-MM-DD`
values calculated with UTC-day arithmetic.

See the [Visualization guide](../packages/capillary-viz/README.md) for the
component contracts and examples.

## Non-goals

The public stack does not provide:

- server-side rendering or hydration;
- registered Web Components or Shadow DOM;
- a global application/service store, hooks, or hidden dependency discovery;
- application authentication, persistence, endpoint vocabulary, or domain
  validation policy;
- built-in pagination or table virtualization;
- CommonJS builds or legacy-browser compatibility;
- automatic theme selection or a nested theme/palette scope;
- localization catalogs, locale negotiation, live language switching, or RTL
  policy;
- a retained diagnostic history store.

## Capillary DevTools

`@capillaryjs/capillary-devtools` is an optional ESM peer package. The root exports
`TraceRecorder`, `TraceSelection`, `TracePlayback`, `devtoolsDiagnosticScope`,
`filterTrace`, `traceRoots`, `causalOutline`, `projectFlow`, `traceAttempts`,
`captureLimitations`, `nodeValueEvent`, `nodeActivity`, `eventValueText`, and recording/node/event/preview/filter/attempt/flow/capture/
playback/view types. `./model` exports only the headless model surface.

`TraceCaptureMode` includes opt-in `snapshot`. `maxSnapshotDepth` (default 3,
range 1–20) and `maxSnapshotEntries` (default 100) bound immutable `ValueSnapshot`
trees retained on `ValuePreview.snapshot`. `maxPreviewLength` also bounds each
snapshot's scalar text/property label. Optional `TraceEvent.consumer`,
`TraceRecording.capture.mode`, `suppressedInteractions`, and `walkDepthExceeded`
preserve compatibility with older recordings. The opt-in
`retainInteractionsWithoutDescendants: false` recorder option prunes interaction
roots that produce no recorded causal descendant and reports them via
`capture.suppressedInteractions`/`captureLimitations`.

Independently importable `./views/<Name>` exports are `CausalTraceView`,
`ChronologicalTraceView`, `FlowGraphView`, `TraceTimelineView`,
`ActivityOverviewView`, `TraceDetailsView`, `TracePlaybackControls`, and the
optional composed `TraceInspector`. Every view accepts `TraceViewProps`.
`./styles/structural.css` is the public all-view stylesheet; runtime style
registration can collect just selected dependencies.

See the [DevTools guide](../packages/capillary-devtools/README.md) for budgets,
privacy, capture limitations, lifecycle, composability, and non-executing replay.


### Bounded text comparison

Capillary UI exports `compareText`, `TEXT_COMPARISON_LIMITS`, `TextComparison`,
`TextSnapshot`, `TextComparisonLimits`, `TextLineEnding`, `TextComparisonLine`,
`TextSnapshotInfo`, `TextComparisonReason`, `TextComparisonResult`,
`TextComparisonProps`, and `TextComparisonView`. `compareText` accepts two known
strings or `{text, complete?}` snapshots plus optional lower budgets and returns
exact line rows/counts or explicit unavailable/null counts. `TextComparison`
consumes the result with caller labels and `initialView`; unified/split rendering
and narrow fallback are local presentation. See the package README for exact
limits and newline semantics. No I/O or mutation capability exists.
