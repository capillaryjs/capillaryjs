# Capillary UI base and themes

Capillary UI presentation is assembled from independently owned files in this order:

1. `themes/base.css` — defaults and palette derivation.
2. Collected component CSS or `styles/structural.css` — selectors and layout.
3. One `colors/<name>/colors.css` — palette anchors and endpoints.
4. One `themes/<name>/theme.css` — intentional semantic-role overrides.

Application layout CSS is separate from these inputs.

For application-owned components, start with the
[custom-component example](../docs/application-composition-guide.md#write-a-custom-component)
and use the variable language below. You do not need to read the base or
generated structural stylesheet to choose compatible spacing, surfaces and
states. Those files remain useful references for exact declarations.

## Theme language for component authors

A palette names colors; semantic roles describe how the interface uses them.
For example, `--palette-primary-500` is a color anchor,
`--selection-background` is a selected-item surface, and `--button-background`
is the treatment of a button. Prefer the role that matches your component's
meaning. Changing a palette should recolor the interface without requiring
each application component to choose new literal colors.

The hierarchy runs from palette roles through global UI roles and shared
families, then to variants and component-specific roles. A theme can change a
family rather than name every consumer. The following are existing public
variables, grouped by the decisions a component author makes:

| Purpose | Variables | How to use them |
| --- | --- | --- |
| Typography | `--font-family`, `--font-size`, `--line-height` | Normally inherit typography from `CapillaryUiApp`; preserve intentional code/monospace content. |
| Spacing | `--space-xs`, `--space-sm`, `--space-md`, `--space-lg` | Component padding and gaps; these are values, not automatic layout rules. |
| Shape and motion | `--radius-sm`, `--radius-md`, `--radius-lg`, `--motion-fast` | Corner radii and transition duration. Respect reduced-motion preferences when adding animation. |
| Canvas and shared UI | `--application-background`, `--ui-background`, `--ui-color`, `--ui-border`, `--ui-shadow` | Application canvas, ordinary surface/text, full border and elevation. |
| Panel family | `--panel-background`, `--panel-color`, `--panel-border`, `--panel-shadow`, `--panel-radius` | A panel-like surface's treatment; reuse `Panel` when its composition contract fits. |
| Islands | `--island-gap`, `--island-inset`, `--island-padding`, `--island-background`, `--island-border`, `--island-radius`, `--island-shadow` | Deliberate surface boundaries and their managed layout. Component extraction alone does not create an island. |
| Control geometry | `--control-min-height`, `--control-row-min-height`, `--control-row-padding-block` | Shared line-control body and row minima; compose built-in controls to retain their sizing mechanics. |
| Button family | `--button-background`, `--button-background-hover`, `--button-background-active`, `--button-background-disabled`, `--button-color`, `--button-border`, `--button-shadow` | State-specific button treatment; use `Button` to own activation, focus and state presentation. |
| Input family | `--input-background`, `--input-color`, `--input-border`, `--input-shadow`, `--input-background-disabled`, `--input-color-disabled` | Editable/disabled field treatment; reuse the matching input component. |
| Selection and hover | `--selection-background`, `--selection-color`, `--row-hover-background` | Selected-item surface/text and collection row hover. Keep semantic state in the owning control. |
| Focus | `--focus-ring`, `--focus-color` | A box-shadow value and a color respectively; retain visible keyboard focus. |
| Status | `--negative-color`, `--positive-color`, `--neutral-status-color`, `--error-color` | Semantic status/error colors; pair color with text or another accessible indication. |

See [island composition](../README.md#composing-islands-without-margin-doubling)
and [line-control sizing](../README.md#line-control-sizing) for their structural
rules. The [palette contract](../colors/README.md) owns anchors, derived ramps,
contrast endpoints and muted primary surfaces. A neutral status color describes
meaning; it is distinct from the neutral tonal ramp.

### Look up a variable

`capillaryUiThemeVariableCatalog` supplies `name`, owning `layer` (`palette` or
`theme`), semantic `family`, `value` kind, `description` and optional `fallback`:

```ts
import {capillaryUiThemeVariableCatalog} from '@capillaryjs/capillary-ui'

const panelBackground = capillaryUiThemeVariableCatalog.find(
    (entry) => entry.name === '--panel-background',
)
// Inspect panelBackground?.layer, .family, .value, .description and .fallback.
```

The catalog describes supported roles and their semantic relationships. It is
not an exhaustive list of every CSS declaration, and its fallback metadata is
not always the literal alias in the base stylesheet. For example, the catalog
relates panel backgrounds to the shared UI surface, while the current base
assigns `--panel-background` directly from `--palette-neutral-50`.

Two concrete default chains in the base are:

```text
--island-background → --panel-background → --palette-neutral-50
--error-color → --negative-color → --palette-status-negative
```

These explain defaults, not a guarantee that every component role changes
when any upstream variable is overridden. A theme may intentionally assign a
more specific role. For an exact override, select the role actually consumed
by the component. Use documented public variables and traits rather than
private implementation variables or copying generated selectors.

### Consume values according to their type

Background variables may contain gradients or images, so consume them with
`background`. A full border role belongs in `border`, not `border-color`;
`--focus-ring` belongs in `box-shadow`, not `color`. Dimensions, durations and
colors likewise belong in properties accepting those value kinds.

A custom component may expose a narrowly named application variable and fall
back to an existing semantic role at the point of consumption. Inside its
`static css`, for example:

```css
& {
  padding: var(--space-md);
  background: var(--app-record-summary-background, var(--panel-background));
  color: var(--panel-color);
  border: var(--panel-border);
  border-radius: var(--panel-radius);
}
```

Here `--app-record-summary-background` is an optional application contract,
not a framework export. Leave it unset to follow the selected theme. An
application can deliberately set it on one component host or an ancestor;
document its value kind if other application code depends on it. Do not assign
a default to the same variable on the host if that would mask an intended
inherited override.

Custom properties containing aliases resolve where they are declared. Changing
an upstream palette variable on a child does not necessarily recompute semantic
aliases inherited from `:root`. Set the consumed role or the component's own
optional variable on that host when a local override is needed. This does not
establish a nested theme or palette scope: selection remains document-wide.

### Keep selectors and behavior with their owner

Use a class component's `static css` for its selectors, native states, layout
and variable consumption. `&` resolves to its concrete host; scope descendant
rules explicitly, such as `& > h2`. Light DOM provides no Shadow DOM isolation,
and an unscoped native selector can affect other components.

Declare composed components in `static dependencies`, transitively from the
root, and mount through `mountCapillaryUiApp()` or register/inject the root's
styles explicitly. The collector follows declarations, not arbitrary JSX
discovery. The complete `styles/structural.css` includes built-in component
CSS; it cannot include application-defined `static css`, which still needs
collection. Do not edit generated structural CSS to add a custom component.

Variables alone do not style arbitrary markup. Keep the intended interface
inside `CapillaryUiApp` for typography and canvas treatment, compose existing
controls for their interaction behavior, and use public layout/surface traits
only at intentional boundaries. See the
[composition guide](../docs/application-composition-guide.md#component-first-authoring)
for custom-component decisions and the
[interaction guide](../docs/interaction-design-guide.md) for focus, feedback and
lifecycle obligations.

## Base file

`base.css` provides usable default palette anchors, derives primary, secondary,
and neutral ramps, and declares the semantic variable fallback hierarchy. It
contains no component selectors and no declarations that consume those
variables.

Applications import the base explicitly. Named themes and palettes never
import it, so the cascade and ownership order remain visible.

## Theme files

Published themes are:

| Theme | Appearance capability | Intent |
| --- | --- | --- |
| `capillary` | Light | Bright, compact card treatment with restrained elevation and palette-primary selection |
| `shiny` | Light | Gloss, depth, and chromed graphical surfaces |
| `soft` | Light | Soft, rounded treatment |
| `white` | Light | Airy, rounded treatment |
| `minimal` | Light | Restrained platform-oriented treatment |
| `web` | Light | Flat, compact treatment with palette-derived surfaces and underline tabs |

The distributed Minimal stylesheet is currently light-only. Its option metadata
still reports `adaptive`; that metadata does not establish dark appearance
support. The appearance API can select a mode only insofar as the active theme
implements it.

Custom properties are the primary instrument. A theme declares them on `:root`
inside `@layer theme`, and `color-scheme` is the only ordinary property that
belongs in that block. Start a new theme with no overrides and add a variable
only when it creates an intentional difference from `base.css`:

```css
@layer theme {
  :root {
    color-scheme: only light;
    --button-background: linear-gradient(var(--ui-primary-bg-color), var(--ui-dark-bg-color));
    --button-shadow: -1px 1px 2px rgb(0 0 0 / 0.4);
  }
}
```

### Ordinary rules and cascade ordering

A theme may also write ordinary CSS rules, including component-host, trait,
part, ARIA-state, and pseudo-element selectors, when no variable can express
the intended difference. Those rules must sit **outside** `@layer theme`, after
the closing brace:

```css
@layer theme {
  :root { --navigation-link-radius: 0; }
}

cap-navigationbar nav > ul > li > a {
  line-height: 1.7em;
}
```

The placement is a cascade requirement, not a style preference. Component CSS
is injected as an unlayered `<style>` element prepended to `<head>`, and the
theme link is loaded after it. Unlayered rules always outrank layered ones, so
a rule written inside `@layer theme` loses to component CSS no matter how
specific it is, while an unlayered theme rule wins at equal specificity through
document order.

Variables remain preferable because they compose with the fallback hierarchy
and survive component markup changes. Reach for a rule when the difference is
structural — layout, stacking, clipping, disclosure treatment — and keep it
scoped to a trait class the application opts into rather than retargeting every
instance of a component.

Themes still must not `@import`, must not declare `--palette-*` anchors, which
belong to `colors/<name>/colors.css`, and must not restate a value already set
by `base.css`.

Theme chrome that establishes a surface, text, border, or fill must derive from
the appropriate palette role or a shared UI role. Literal black and white may
remain in translucent gloss and shadow overlays: those effects are deliberately
neutral and must not tint the underlying palette-derived surface.

Use the [variable reference](#theme-language-for-component-authors) to choose
semantic roles and check the value kinds exposed by the public catalog.

## Runtime selection and appearance

`capillaryUiThemeOptions` lists built-in theme links and capability metadata,
subject to the Minimal discrepancy described above.
`ThemePicker` or `replaceCapillaryUiStylesheet('theme', option)` replaces the marked
theme link. `setCapillaryUiAppearance('light' | 'dark' | 'system')` controls adaptive
themes; `system` removes the explicit root attribute so browser preference
applies.

Theme availability, default selection, persistence, and whether users can
switch at runtime are application policy.

When changing a theme, verify all supported palettes, native control states,
keyboard focus, disabled/error/selection contrast, forced colors, reduced
motion, and 200% text.
