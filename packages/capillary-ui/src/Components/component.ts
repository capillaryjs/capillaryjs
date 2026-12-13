import type {
    DiagnosticDescription,
    DiagnosticConsumerDetails,
    DiagnosticScope,
    FetchStateValue,
    ReadableEmitter,
    WritableEmitter,
} from '@capillaryjs/capillary'
import {Diagnostics, diagnosticInfo, EventBubble} from '@capillaryjs/capillary'

import {CapillaryUiRuntime, defaultCapillaryUiRuntime} from '../runtime.js'
import type {ServiceKey} from '../services.js'
import type {ResolvedRoute} from '../routing/router.js'
import type {
    CapillaryUiLocalization,
    CapillaryUiMessage,
    CapillaryUiMessageOverrides,
} from '../localization.js'

export const Fragment = Symbol.for('@capillaryjs/capillary-ui.Fragment')

export type Key = string | number

export interface ComponentProps {
    key?: Key | null
    children?: CapillaryUiChild | readonly CapillaryUiChild[]
    class?: string | null
    className?: string | null
    /** Opt this host into the theme-defined, non-nestable island treatment. */
    island?: boolean
    [name: string]: unknown
}

/** Semantic surface a component host contributes to its parent composition. */
export type CapillaryUiDataSurface = 'data' | null

export type Ref<TNode extends Node = Node> =
    | ((value: TNode | null) => void)
    | {current: TNode | null}

export type FunctionComponent<TProps extends ComponentProps = ComponentProps> = ((
    props: TProps,
) => CapillaryUiChild) & {diagnosticLabel?: string}

export type ComponentConstructor<
    TProps extends ComponentProps = ComponentProps,
    TInstance extends Component<TProps> = Component<TProps>,
> = new(props: TProps) => TInstance

type AnyComponentConstructor = new(props?: never) => Component
type ConcreteComponentConstructor = new(...args: never[]) => Component

export type VNodeType<TProps extends ComponentProps = ComponentProps> =
    | string
    | typeof Fragment
    | ComponentConstructor<TProps>
    | FunctionComponent<TProps>

export interface VNode<TProps extends ComponentProps = ComponentProps> {
    readonly type: string | typeof Fragment | Function
    readonly key: Key | null
    readonly props: TProps & {children: NormalizedChild[]}
}

export type CapillaryUiChild =
    | string
    | number
    | boolean
    | null
    | undefined
    | VNode
    | Component
    | ReadableEmitter<CapillaryUiChild, unknown>
    | readonly CapillaryUiChild[]

type NormalizedChild = string | number | VNode | Component | ReadableEmitter<CapillaryUiChild, unknown>

declare const liveBindingBrand: unique symbol

/** Explicitly subscribe a DOM or component property to an emitter's current value. */
export interface LiveBinding<TValue> {
    readonly emitter: ReadableEmitter<TValue, unknown>
    readonly [liveBindingBrand]: true
}

/** Re-exported core contract used by native `bind:value` and `bind:checked`. */
export type {WritableEmitter} from '@capillaryjs/capillary'

export interface EmitterSnapshot<TValue, TError = unknown> {
    readonly value: TValue
    readonly fetchState: FetchStateValue
    readonly error: TError | null
}

declare const livePropContract: unique symbol

/** Type-only declaration of the component props that accept `live()` bindings. */
export interface LivePropContract<TName extends string> {
    readonly [livePropContract]?: TName
}

/** Components opt in to every supported `live()` prop through LivePropContract. */
type DefaultLivePropName<_TProps extends ComponentProps> = never

type DeclaredLivePropName<TProps extends ComponentProps> =
    typeof livePropContract extends keyof TProps
        ? Extract<Exclude<TProps[typeof livePropContract], undefined>, keyof TProps>
        : DefaultLivePropName<TProps>

export type TemplateProps<TProps extends ComponentProps> = {
    [TName in keyof TProps as TName extends typeof livePropContract ? never : TName]:
        TName extends 'key' | 'children'
        ? TProps[TName]
        : TName extends DeclaredLivePropName<TProps>
            ? TProps[TName] | LiveBinding<Exclude<TProps[TName], undefined>>
            : TProps[TName]
}

export interface ComponentDependency {
    registerStyles(runtime?: CapillaryUiRuntime, seen?: Set<ComponentDependency>): void
}

interface Watchable {
    subscribe(
        listener: (notification: {event: EventBubble<unknown> | null}) => void,
        options?: {emitCurrent?: boolean; diagnosticTarget?: object},
    ): () => void
}

const liveBindingValues = new WeakSet<object>()

const BOOLEAN_ATTRIBUTES = new Set([
    'allowFullScreen',
    'async',
    'autoFocus',
    'autoPlay',
    'checked',
    'controls',
    'default',
    'defer',
    'disabled',
    'formNoValidate',
    'hidden',
    'inert',
    'loop',
    'multiple',
    'muted',
    'noModule',
    'noValidate',
    'open',
    'playsInline',
    'readOnly',
    'required',
    'reversed',
    'selected',
])

const PROPERTY_PROPS = new Set([
    'checked',
    'defaultChecked',
    'defaultValue',
    'disabled',
    'indeterminate',
    'multiple',
    'muted',
    'readOnly',
    'required',
    'selected',
    'selectedIndex',
    'tabIndex',
    'value',
])

const CAPILLARY_UI_RENDERER_ATTRIBUTE = 'data-cap'

// Each consumer owns its writes; nested/excluded consumers suspend the outer count.
let rendererWrites: {count: number} | null = null
function recordRendererWrite(): void { if (rendererWrites) rendererWrites.count += 1 }

/** Mark an emitter as a one-way live value for a DOM or component property. */
export function live<TValue>(emitter: ReadableEmitter<TValue, unknown>): LiveBinding<TValue> {
    assertReadableEmitter(emitter, 'live')
    const binding = Object.freeze({emitter}) as LiveBinding<TValue>
    liveBindingValues.add(binding)
    return binding
}

/** Build a Capillary UI virtual node. */
export function h<TProps extends ComponentProps = ComponentProps>(
    type: VNodeType<TProps>,
    props: TemplateProps<TProps> | null = null,
    ...children: CapillaryUiChild[]
): VNode<TProps> {
    const suppliedProps = props ?? {} as TemplateProps<TProps>
    if (typeof suppliedProps !== 'object' || Array.isArray(suppliedProps)) {
        throw new TypeError('VNode props must be an object or null')
    }
    const {
        children: propChildren,
        key = null,
        ...restProps
    } = suppliedProps
    return {
        type,
        key,
        props: {
            ...restProps,
            children: normalizeChildren([propChildren, children]),
        } as TProps & {children: NormalizedChild[]},
    }
}

type LiveValue<TValue> = TValue | LiveBinding<Exclude<TValue, undefined>>

type AriaAttributes = {
    [TName in `aria-${string}`]?: LiveValue<string | number | boolean | null | undefined>
}

type DataAttributes = {
    [TName in `data-${string}`]?: LiveValue<string | number | boolean | null | undefined>
}

interface DOMEvents<TElement extends HTMLElement> {
    onClick?: ((event: MouseEvent & {currentTarget: TElement}) => void) | undefined
    onInput?: ((event: InputEvent & {currentTarget: TElement}) => void) | undefined
    onChange?: ((event: Event & {currentTarget: TElement}) => void) | undefined
    onKeyDown?: ((event: KeyboardEvent & {currentTarget: TElement}) => void) | undefined
    onKeyUp?: ((event: KeyboardEvent & {currentTarget: TElement}) => void) | undefined
    onFocus?: ((event: FocusEvent & {currentTarget: TElement}) => void) | undefined
    onBlur?: ((event: FocusEvent & {currentTarget: TElement}) => void) | undefined
    onPointerDown?: ((event: PointerEvent & {currentTarget: TElement}) => void) | undefined
    onPointerMove?: ((event: PointerEvent & {currentTarget: TElement}) => void) | undefined
    onPointerUp?: ((event: PointerEvent & {currentTarget: TElement}) => void) | undefined
    onPointerCancel?: ((event: PointerEvent & {currentTarget: TElement}) => void) | undefined
}

type CapillaryUiDOMProps<TElement extends HTMLElement> =
Omit<ComponentProps, 'class' | 'className'>
& DOMEvents<TElement>
& AriaAttributes
& DataAttributes
& {
    class?: LiveValue<string | undefined>
    className?: LiveValue<string | undefined>
    for?: string | undefined
    htmlFor?: string | undefined
    ref?: Ref<TElement> | undefined
    style?: LiveValue<string | Record<string, string | number | null | undefined> | undefined>
}

type LiveDOMProperties<TElement extends HTMLElement> = {
    [TName in keyof Omit<TElement, keyof ComponentProps | 'style' | 'children'>]?:
        LiveValue<TElement[TName] | undefined>
}

type NativeValueBinding<TElement extends HTMLElement> =
    TElement extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        ? {'bind:value'?: WritableEmitter<string> | undefined}
        : {}

type NativeCheckedBinding<TElement extends HTMLElement> =
    TElement extends HTMLInputElement
        ? {'bind:checked'?: WritableEmitter<boolean> | undefined}
        : {}

export interface CapillaryUiHostElementTagNameMap {
    'cap-content': HTMLElement
    'cap-checkshell': HTMLElement
    'cap-selectshell': HTMLElement
    'cap-expander': HTMLElement
    'cap-label': HTMLElement
    'cap-options': HTMLElement
    'cap-error': HTMLElement
    'cap-erroricon': HTMLElement
    'cap-errortext': HTMLElement
    'cap-toolbarcontent': HTMLElement
    'cap-primary': HTMLElement
    'cap-secondary': HTMLElement
    'cap-separator': HTMLElement
    'cap-progress': HTMLElement
    'cap-inverse': HTMLElement
    'cap-presets': HTMLElement
    'cap-draghandle': HTMLElement
    'cap-chart': HTMLElement
    'cap-readout': HTMLElement
    'cap-swatch': HTMLElement
    'cap-summary': HTMLElement
    'cap-scroller': HTMLElement
    'cap-blocks': HTMLElement
    'cap-blockskeleton': HTMLElement
    'cap-blockskeletoncolumn': HTMLElement
    'cap-blocklabel': HTMLElement
    'cap-blockname': HTMLElement
    'cap-blockgroup': HTMLElement
    'cap-categoryhidecontent': HTMLElement
    'cap-criteriongroups': HTMLElement
    'cap-categorygroupcontent': HTMLElement
    'cap-categories': HTMLElement
    'cap-categoryoption': HTMLElement
    'cap-categoryswatch': HTMLElement
    'cap-infopanel': HTMLElement
    'cap-datepicker': HTMLElement
    'cap-timepicker': HTMLElement
    'cap-datetimepicker': HTMLElement
}

export type CapillaryUiElementTagNameMap = HTMLElementTagNameMap & CapillaryUiHostElementTagNameMap

export type CapillaryUiIntrinsicElements = {
    [TTag in keyof CapillaryUiElementTagNameMap]: CapillaryUiDOMProps<CapillaryUiElementTagNameMap[TTag]>
        & LiveDOMProperties<CapillaryUiElementTagNameMap[TTag]>
        & NativeValueBinding<CapillaryUiElementTagNameMap[TTag]>
        & NativeCheckedBinding<CapillaryUiElementTagNameMap[TTag]>
}

/** Classic JSX type namespace for consumers configured with `jsxFactory: "h"`. */
export namespace h {
    export namespace JSX {
        export type Element = VNode | Component
        export interface ElementClass extends Component {}
        export interface ElementAttributesProperty {
            props: {}
        }
        export interface ElementChildrenAttribute {
            children: {}
        }
        export interface IntrinsicAttributes {
            key?: Key
        }
        export type LibraryManagedAttributes<_TComponent, TProps extends ComponentProps> =
            TemplateProps<TProps>
        export type IntrinsicElements = CapillaryUiIntrinsicElements
    }
}

export function css(strings: TemplateStringsArray, ...values: unknown[]): string {
    return strings.reduce((result, string, index) =>
        result + string + String(values[index] ?? ''), '')
}

export class Component<TProps extends ComponentProps = ComponentProps> {
    static dependencies: ComponentDependency[] = []
    static requiredServices: readonly ServiceKey<unknown>[] = []
    /** Component `live()` bindings are opt-in; subclasses declare their allowlist. */
    static liveProps: readonly string[] | null = []
    static css = css`
        .cap-fill-horizontal,
        .cap-fill-vertical {
            box-sizing: border-box;
            background: var(--application-background);
            color: var(--ui-color);
            font-family: var(--font-family);
            font-size: var(--font-size);
            line-height: var(--line-height);
        }

        .cap-fill-horizontal {
            width: 100vw;
            max-width: 100vw;
            min-width: 0;
            overflow-x: auto;
        }

        .cap-fill-vertical {
            height: 100vh;
            max-height: 100vh;
            min-height: 0;
            overflow-y: auto;
        }

        .cap-layout-horizontal,
        .cap-layout-vertical {
            display: flex;
            align-items: stretch;
            min-inline-size: 0;
            min-block-size: 0;
            gap: calc(var(--_cap-island-flow, 0) * var(--island-gap, 0px));
        }

        .cap-layout-horizontal {
            flex-direction: row;
        }

        .cap-layout-vertical {
            flex-direction: column;
        }

        .cap-size-natural {
            flex: 0 0 auto;
        }

        .cap-size-flexible {
            flex: 1 1 0;
            min-inline-size: 0;
            min-block-size: 0;
        }

        .cap-scroll {
            /* Move the clip into the surrounding gutter without moving the
             * content. The inherited allowance is owned by the parent layout,
             * so local gaps and nested scrollports do not add extra spacing. */
            --_cap-scroll-gutter: calc(var(--_cap-island-flow, 0) * var(--_cap-island-gutter, 0px));
            margin: calc(-1 * var(--_cap-scroll-gutter));
            padding: var(--_cap-scroll-gutter);
            overflow: auto;
            min-inline-size: 0;
            min-block-size: 0;
        }

        /* The mode crosses wrappers; each layout resolves its own public gap.
         * Only the first enabled scope contributes a perimeter inset. */
        .cap-island-layout {
            --_cap-island-flow: 1;
            --_cap-island-margin: 0px;
            --_cap-island-separator-background: transparent;
            box-sizing: border-box;
            padding: var(--_cap-island-outer-inset, var(--island-inset, 0px));
            gap: calc(var(--_cap-island-flow, 0) * var(--island-gap, 0px));
        }

        .cap-island-layout > * {
            --_cap-island-outer-inset: 0px;
        }

        .cap-layout-horizontal > *,
        .cap-layout-vertical > *,
        .cap-island-layout > * {
            --_cap-island-gutter: calc(var(--_cap-island-flow, 0) * var(--island-gap, 0px) / 2);
        }

        .cap-island-layout.cap-scroll {
            padding: calc(var(--_cap-island-outer-inset, var(--island-inset, 0px))
                + var(--_cap-scroll-gutter));
        }

        .cap-island-layout-off {
            --_cap-island-flow: 0;
            --_cap-island-margin: initial;
            --_cap-island-separator-background: initial;
        }

        .cap-island-layout-off > *,
        .island > * {
            --_cap-island-outer-inset: initial;
            --_cap-island-gutter: 0px;
        }

        .colored {
            --colored-base-bg:
                    linear-gradient(
                            15deg,
                            var(--c1) 0%,
                            var(--c2) 65%,
                            var(--c2) 65%,
                            var(--c3) 100%
                    );

            background: var(--colored-base-bg);
            box-shadow: var(--colored-shadow);
            border-radius: var(--ui-border-radius);
        }

        .app-footer.island,
        .island {
            --_cap-island-flow: 0;
            --_cap-island-separator-background: initial;
            box-sizing: border-box;
            min-width: 0;
            min-height: 0;
            margin: var(--_cap-island-margin, var(--island-margin));
            padding: var(--island-padding);
            background: var(--island-background);
            border: var(--island-border);
            border-radius: var(--island-radius);
            box-shadow: var(--island-shadow);
        }

        .cap-fill-horizontal.island,
        .cap-fill-horizontal .island {
            max-width: calc(100% - (2 * var(--_cap-island-margin, var(--island-margin))));
            overflow-x: auto;
        }

        .cap-fill-vertical.island,
        .cap-fill-vertical .island {
            max-height: calc(100% - (2 * var(--_cap-island-margin, var(--island-margin))));
            overflow-y: auto;
        }

        [data-cap-disabled-trigger]:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: -2px;
        }

        label[data-cap] {
            user-select: none;
        }
    `
    static hostName: string | null = null
    /** Override for a diagnostic-tool subtree; ordinary components inherit their owner/runtime. */
    static diagnosticScope: DiagnosticScope | null = null
    /** Optional stable display name for bundled application components. Built-ins use their host name. */
    static diagnosticLabel: string | null = null
    /** Optional host-level data surface marker for parent composition. */
    static dataSurface: CapillaryUiDataSurface = null

    static new<TConstructor extends ConcreteComponentConstructor>(
        this: TConstructor,
        ...args: ConstructorParameters<TConstructor>
    ): InstanceType<TConstructor> {
        const instance = new this(...args)
        if (!(instance instanceof Component)) {
            throw new TypeError('Component.new() requires a Component constructor')
        }
        return instance.mount() as InstanceType<TConstructor>
    }

    static registerStyles(
        this: ComponentDependency & {
            css?: string
            dependencies?: ComponentDependency[]
            hostName?: string | null
        },
        runtime: CapillaryUiRuntime = defaultCapillaryUiRuntime,
        seen: Set<ComponentDependency> = new Set(),
    ): void {
        if (seen.has(this)) return
        seen.add(this)

        const concreteHostName = this.hostName ?? null
        const styleChain = componentStyleChain(this)
        for (const owner of styleChain) {
            if (Object.hasOwn(owner, 'css') && owner.css) {
                if (concreteHostName == null) {
                    runtime.styleRegistry.registerCSS(owner.css)
                } else {
                    runtime.styleRegistry.registerHostCSS(
                        owner.css,
                        runtime.resolveElementName(concreteHostName),
                    )
                }
            }
        }
        for (const owner of styleChain) {
            if (!Object.hasOwn(owner, 'dependencies')) continue
            for (const dependency of owner.dependencies ?? []) {
                dependency.registerStyles(runtime, seen)
            }
        }
    }

    props: TProps
    dom: ChildNode | null = null
    /** @internal */
    _rendered: RenderRecord | null = null
    /** @internal */
    readonly _childComponents = new Set<Component>()
    /** @internal Component ancestry used to enforce structural invariants. */
    _parentComponent: Component | null = null
    private initialized = false
    private mounted = false
    private destroyed = false
    private updating = false
    private updateRequested = false
    private readonly cleanupFunctions = new Set<() => void>()
    private readonly busyPresentations = new Map<string, {
        identity: unknown; visible: boolean; timer: ReturnType<typeof setTimeout> | null
    }>()
    private readonly watched = new Map<Watchable, () => void>()
    private readonly renderReadSubscriptions = new Map<Watchable, () => void>()
    private collectingRenderReads: Set<Watchable> | null = null
    /** @internal */
    _runtime: CapillaryUiRuntime = defaultCapillaryUiRuntime
    /** @internal Route lineage inherited by nested routed components. */
    _routeContext: ResolvedRoute | null = null

    constructor(props: TProps = {} as TProps) {
        if (props == null || typeof props !== 'object' || Array.isArray(props)) {
            throw new TypeError(`${this.constructor.name} props must be an object`)
        }
        this.props = props
    }

    get diagnosticScope(): DiagnosticScope {
        return (this.constructor as typeof Component).diagnosticScope
            ?? this._parentComponent?.diagnosticScope ?? this._runtime.diagnosticScope
    }

    /** Stable instance label, captured when this component is first observed. */
    get diagnosticLabel(): string {
        const type = this.constructor as typeof Component
        return type.diagnosticLabel ?? type.hostName ?? type.name
    }

    [diagnosticInfo](): DiagnosticDescription {
        return {kind: 'component', label: componentDiagnosticLabel(this), scope: this.diagnosticScope,
            sources: [...this.watched.keys(), ...this.renderReadSubscriptions.keys()],
            targets: [...this._childComponents]}
    }

    /** One-time setup hook. Constructors must not subscribe or render. */
    initialize(): void {}

    render(): CapillaryUiChild {
        throw new Error(`${this.constructor.name} must implement render()`)
    }

    /** Render this component's configured custom host element. */
    protected host(props: ComponentProps | null = null, ...children: CapillaryUiChild[]): VNode {
        const componentType = this.constructor as typeof Component
        const hostName = componentType.hostName
        if (hostName == null) {
            throw new Error(`${this.constructor.name} does not declare a custom host name`)
        }
        const {
            class: classAlias,
            className: suppliedClassName,
            ...hostProps
        } = props ?? {}
        const componentClassName = suppliedClassName ?? classAlias
        const className = this.props.island === true
            ? mergeClassNames(componentClassName, 'island')
            : componentClassName
        return h(this._runtime.resolveElementName(hostName), {
            ...hostProps,
            ...(className == null ? {} : {className}),
            'data-cap-component': hostName,
            ...(componentType.dataSurface == null
                ? {}
                : {'data-cap-surface': componentType.dataSurface}),
        }, ...children)
    }

    /** JSX component for this instance's runtime-configured custom host. */
    protected readonly Host: (props: ComponentProps) => VNode = ({
        children = [],
        ...props
    }) => this.host(props, children)

    /** @internal Assign an immutable application runtime before initialization or mounting. */
    _setRuntime(runtime: CapillaryUiRuntime): this {
        if (!(runtime instanceof CapillaryUiRuntime)) {
            throw new TypeError('Component runtime must be a CapillaryUiRuntime')
        }
        if (runtime === this._runtime) return this
        if (this.initialized || this.mounted || this._rendered != null) {
            throw new Error('Cannot change a component runtime after initialization')
        }
        this._runtime = runtime
        if (this._routeContext == null) this._routeContext = runtime.router?.root ?? null
        return this
    }

    /** @internal Assign contextual route lineage before initialization. */
    _setRouteContext(context: ResolvedRoute | null): this {
        if (this.initialized || this.mounted || this._rendered != null) {
            throw new Error('Cannot change a component route context after initialization')
        }
        this._routeContext = context
        return this
    }

    /** @internal Route lineage inherited by component children. */
    _routeContextForChildren(): ResolvedRoute | null {
        return this._routeContext
    }

    /** @internal Assign the renderer-owned component ancestry. */
    _setParentComponent(parent: Component): this {
        if (this._parentComponent != null && this._parentComponent !== parent) {
            throw new Error('A component instance cannot move between component owners')
        }
        this._parentComponent = parent
        this.validateIslandAncestry(this.props)
        return this
    }

    mount(parent: ParentNode | null = null, before: Node | null = null): this {
        if (this.destroyed) throw new Error('Cannot mount a destroyed component')
        this.validateIslandAncestry(this.props)
        let mountedNow = false
        if (!this.initialized) {
            this.validateRequiredServices()
            this.initialized = true
            Diagnostics.withScope(this.diagnosticScope, () => this.initialize())
        }
        if (!this.mounted) {
            this.mounted = true
            this.update()
            mountedNow = true
        }
        if (parent != null) {
            assertParentNode(parent)
            insertRecord(parent, this._rendered, before)
        }
        if (mountedNow) this.afterMount(this.dom)
        return this
    }

    attachTo(parent: ParentNode): this {
        this.mount(parent)
        return this
    }

    update(_event?: unknown, trigger: DiagnosticConsumerDetails['trigger'] = _event instanceof EventBubble ? 'dependency' : 'explicit'): this {
        if (this.destroyed) return this
        if (!this.mounted) return this.mount()
        if (this.updating) {
            this.updateRequested = true
            return this
        }

        this.updating = true
        const diagnosticEvent = Diagnostics.event(this, 'consumer', {
            parent: _event instanceof EventBubble ? _event : Diagnostics.currentEvent,
            cause: 'component render', outcome: 'started',
            consumer: {trigger},
        })
        const outerWrites = rendererWrites
        const writes = diagnosticEvent ? {count: 0} : null
        let renderPasses = 0
        rendererWrites = writes
        try {
            Diagnostics.withEvent(diagnosticEvent, () => {
            do {
                renderPasses += 1
                this.updateRequested = false
                const nextReads = new Set<Watchable>()
                this.collectingRenderReads = nextReads
                let nextVNode: NormalizedChild
                try {
                    nextVNode = Diagnostics.withScope(this.diagnosticScope, () => normalizeRoot(this.render()))
                } finally {
                    this.collectingRenderReads = null
                }
                this._rendered = patchRoot(this._rendered, nextVNode, this)
                this.dom = firstNode(this._rendered)
                this.reconcileRenderReads(nextReads)
                this.afterUpdate(this.dom)
            } while (this.updateRequested && !this.destroyed)
            })
            if (diagnosticEvent) Diagnostics.event(this, 'consumer', {
                parent: diagnosticEvent, cause: 'component rendered', outcome: 'succeeded',
                consumer: {trigger, domWrites: writes!.count, renderPasses},
            })
        } catch (error) {
            if (diagnosticEvent) Diagnostics.event(this, 'consumer', {
                parent: diagnosticEvent, cause: 'component render failed', outcome: 'failed', error,
                consumer: {trigger, domWrites: writes!.count, renderPasses},
            })
            throw error
        } finally {
            rendererWrites = outerWrites
            this.updating = false
        }
        return this
    }

    setProps(nextProps: TProps): this {
        this.replaceProps(nextProps)
        if (this.mounted) this.update(undefined,
            Diagnostics.currentEvent?.diagnostic?.node.kind === 'binding' ? 'dependency' : 'parent')
        return this
    }

    /** Validate/install props before a subclass publishes owned derived inputs. */
    protected replaceProps(nextProps: TProps): void {
        if (nextProps == null || typeof nextProps !== 'object' || Array.isArray(nextProps)) {
            throw new TypeError(`${this.constructor.name} props must be an object`)
        }
        this.validateIslandAncestry(nextProps)
        this.props = nextProps
    }

    afterMount(_dom: ChildNode | null): void {}
    afterUpdate(_dom: ChildNode | null): void {}

    watch(...observables: Watchable[]): this {
        for (const observable of observables) {
            if (observable == null || typeof observable.subscribe !== 'function') {
                throw new TypeError('watch requires emitter-like values')
            }
            if (this.watched.has(observable)) continue
            const unsubscribe = observable.subscribe(({event}) => {
                if (this.mounted && !this.destroyed) this.update(event)
            }, {emitCurrent: false, diagnosticTarget: this})
            this.watched.set(observable, unsubscribe)
            this.onCleanup(() => {
                unsubscribe()
                this.watched.delete(observable)
            })
        }
        return this
    }

    watchFutureValues(...observables: Watchable[]): this {
        return this.watch(...observables)
    }

    /** Read an emitter during render and rerender when that dependency changes. */
    read<TValue, TError>(emitter: ReadableEmitter<TValue, TError>): TValue {
        this.trackRenderRead(emitter)
        return emitter.get()
    }

    /** Read a Capillary value, fetch state, and error as one tracked render dependency. */
    snapshot<TValue, TError>(
        emitter: ReadableEmitter<TValue, TError>,
    ): EmitterSnapshot<TValue, TError> {
        this.trackRenderRead(emitter)
        return Object.freeze({
            value: emitter.get(),
            fetchState: emitter.getFetchState(),
            error: emitter.getError(),
        })
    }

    /**
     * Delay visual loading only. Call every render with actual pending state;
     * use fixed slot names for independent surfaces and identity for replacement.
     * ARIA state, errors and interaction guards must use the original state.
     */
    protected presentBusy(pending: boolean, slot = 'default', identity: unknown = null): boolean {
        const previous = this.busyPresentations.get(slot)
        if (!pending || !Object.is(previous?.identity, identity)) {
            if (previous?.timer != null) clearTimeout(previous.timer)
            this.busyPresentations.delete(slot)
        }
        if (!pending || this.destroyed) return false
        const current = this.busyPresentations.get(slot)
        if (current != null) return current.visible
        if (this._runtime.busyDelayMs === 0) return true
        if (!this.mounted) return false
        const entry = {identity, visible: false, timer: null as ReturnType<typeof setTimeout> | null}
        this.busyPresentations.set(slot, entry)
        entry.timer = setTimeout(() => {
            if (this.destroyed || this.busyPresentations.get(slot) !== entry) return
            entry.timer = null
            entry.visible = true
            this.update()
        }, this._runtime.busyDelayMs)
        return false
    }

    onCleanup(cleanup: () => void): () => void {
        if (typeof cleanup !== 'function') throw new TypeError('cleanup must be a function')
        if (this.destroyed) {
            cleanup()
            return () => {}
        }
        this.cleanupFunctions.add(cleanup)
        let active = true
        return () => {
            if (!active) return
            active = false
            this.cleanupFunctions.delete(cleanup)
            cleanup()
        }
    }

    /** Resolve one explicitly declared application service from this component's runtime. */
    protected requireService<TService>(key: ServiceKey<TService>): TService {
        if (!this.initialized) {
            throw new Error('Components may resolve services during initialize() or later')
        }
        const componentType = this.constructor as typeof Component
        if (!componentType.requiredServices.includes(key)) {
            throw new Error(
                `${componentType.name} must declare service "${key.name}" in requiredServices`,
            )
        }
        return this._runtime.services.require(key)
    }

    /** Read the immutable Capillary UI localization selected for this component's runtime. */
    protected get localization(): CapillaryUiLocalization {
        return this._runtime.localization
    }

    /** Resolve one Capillary UI-authored message with the runtime's English fallback. */
    protected capillaryUiMessage<TKey extends keyof CapillaryUiMessageOverrides>(
        key: TKey,
    ): CapillaryUiMessage<TKey> {
        return this.localization.message(key)
    }

    listen<TEvent extends Event = Event>(
        target: EventTarget,
        type: string,
        listener: (event: TEvent) => void,
        options?: boolean | AddEventListenerOptions,
    ): this {
        if (target == null || typeof target.addEventListener !== 'function') {
            throw new TypeError('listen target must be an EventTarget')
        }
        const subject = {}
        Diagnostics.configure(subject, {kind: 'interaction', label: `${componentDiagnosticLabel(this)}: ${type}`,
            scope: this.diagnosticScope})
        const eventListener: EventListener = (event) => runUiInteraction(subject, this.diagnosticScope,
            event, eventListener, type, () => listener(event as TEvent))
        target.addEventListener(type, eventListener, options)
        this.onCleanup(() => {
            target.removeEventListener(type, eventListener, options)
            Diagnostics.dispose(subject)
        })
        return this
    }

    /**
     * Like {@link listen}, but returns a function that detaches the listener.
     * Use for listeners that are only active some of the time — for example
     * an outside-click handler that exists only while a popup is open — so
     * they neither fire nor appear in the trace while inactive. The listener
     * runs through the same traced native-event coalescing as listen(), and
     * is removed on destroy if it is still attached.
     */
    listenWhile<TEvent extends Event = Event>(
        target: EventTarget,
        type: string,
        listener: (event: TEvent) => void,
        options?: boolean | AddEventListenerOptions,
    ): () => void {
        if (target == null || typeof target.addEventListener !== 'function') {
            throw new TypeError('listen target must be an EventTarget')
        }
        const subject = {}
        Diagnostics.configure(subject, {kind: 'interaction', label: `${componentDiagnosticLabel(this)}: ${type}`,
            scope: this.diagnosticScope})
        const eventListener: EventListener = (event) => runUiInteraction(subject, this.diagnosticScope,
            event, eventListener, type, () => listener(event as TEvent))
        let attached = false
        const detach = (): void => {
            if (!attached) return
            attached = false
            target.removeEventListener(type, eventListener, options)
            Diagnostics.dispose(subject)
        }
        // onCleanup returns a disposer that removes the registration *and*
        // runs detach. Returning it (rather than detach) means a manual detach
        // also drops the cleanupFunctions entry, so repeated attach/detach
        // cycles don't accumulate retained closures until destroy.
        const unregister = this.onCleanup(detach)
        if (!this.destroyed) {
            attached = true
            target.addEventListener(type, eventListener, options)
        }
        return unregister
    }

    registerChild<TComponent extends Component>(component: TComponent): TComponent {
        if (!(component instanceof Component)) {
            throw new TypeError('registerChild requires a Component')
        }
        this._childComponents.add(component)
        if (Diagnostics.active) Diagnostics.inspect(this)
        return component
    }

    destroy(): void {
        if (this.destroyed) return
        this.destroyed = true
        this.mounted = false
        for (const entry of this.busyPresentations.values()) {
            if (entry.timer != null) clearTimeout(entry.timer)
        }
        this.busyPresentations.clear()
        Diagnostics.dispose(this)

        for (const cleanup of [...this.cleanupFunctions]) cleanup()
        this.cleanupFunctions.clear()
        this.watched.clear()
        for (const unsubscribe of this.renderReadSubscriptions.values()) unsubscribe()
        this.renderReadSubscriptions.clear()
        this.collectingRenderReads = null

        if (this._rendered) disposeRecord(this._rendered, true)
        this._rendered = null
        this.dom = null
        this._childComponents.clear()
        this.onDestroy()
    }

    private validateRequiredServices(): void {
        const componentType = this.constructor as typeof Component
        for (const key of componentType.requiredServices) {
            if (!this._runtime.services.has(key)) {
                throw new Error(`${componentType.name} requires unregistered service "${key.name}"`)
            }
        }
    }

    private validateIslandAncestry(props: ComponentProps): void {
        if (!hasIslandTrait(props)) return
        if (this.hasIslandDescendant()) {
            throw new Error('An island component cannot contain another island')
        }
        let ancestor = this._parentComponent
        while (ancestor != null) {
            if (hasIslandTrait(ancestor.props)) {
                throw new Error('An island component cannot be nested inside another island')
            }
            ancestor = ancestor._parentComponent
        }
    }

    private hasIslandDescendant(): boolean {
        for (const child of this._childComponents) {
            if (hasIslandTrait(child.props) || child.hasIslandDescendant()) return true
        }
        return false
    }

    onDestroy(): void {}

    private trackRenderRead(emitter: ReadableEmitter<unknown, unknown>): void {
        assertReadableEmitter(emitter, 'Component.read')
        if (this.collectingRenderReads == null) {
            throw new Error('Component.read() and snapshot() may only be called during render()')
        }
        this.collectingRenderReads.add(emitter)
    }

    private reconcileRenderReads(nextReads: Set<Watchable>): void {
        for (const [emitter, unsubscribe] of this.renderReadSubscriptions) {
            if (nextReads.has(emitter)) continue
            unsubscribe()
            this.renderReadSubscriptions.delete(emitter)
        }
        for (const emitter of nextReads) {
            if (this.watched.has(emitter) || this.renderReadSubscriptions.has(emitter)) continue
            const unsubscribe = emitter.subscribe(({event}) => {
                if (this.mounted && !this.destroyed) this.update(event)
            }, {emitCurrent: false, diagnosticTarget: this})
            this.renderReadSubscriptions.set(emitter, unsubscribe)
        }
    }
}

interface RecordBase {
    readonly kind: string
    key: Key | null
    owner: Component
}

interface TextRecord extends RecordBase {
    readonly kind: 'text'
    value: string | number
    node: Text
}

interface EmitterRecord extends RecordBase {
    readonly kind: 'emitter'
    source: ReadableEmitter<CapillaryUiChild, unknown>
    start: Comment
    end: Comment
    child: RenderRecord
    unsubscribe: () => void
}

interface LivePropRecord {
    source: ReadableEmitter<unknown, unknown>
    value: unknown
    unsubscribe: () => void
}

interface NativeBindingRecord extends LivePropRecord {
    eventName: 'input' | 'change'
    listener: EventListener
}

interface ElementRecord extends RecordBase {
    readonly kind: 'element'
    type: string
    node: HTMLElement
    props: ComponentProps
    listeners: Map<string, EventListener>
    liveProps: Map<string, LivePropRecord>
    nativeBindings: Map<string, NativeBindingRecord>
    ref: Ref<HTMLElement> | null
    children: RenderRecord[]
}

interface FragmentRecord extends RecordBase {
    readonly kind: 'fragment'
    type: typeof Fragment
    start: Comment
    end: Comment
    children: RenderRecord[]
}

interface ComponentRecord extends RecordBase {
    readonly kind: 'component'
    type: Function
    instance: Component
    prebuilt: boolean
    props: ComponentProps
    liveProps: Map<string, LivePropRecord>
}

interface FunctionRecord extends RecordBase {
    readonly kind: 'function'
    type: FunctionComponent
    props: ComponentProps
    sourceProps: ComponentProps
    liveProps: Map<string, LivePropRecord>
    child: RenderRecord
    diagnosticSubject: object | null
}

type RenderRecord =
    | TextRecord
    | EmitterRecord
    | ElementRecord
    | FragmentRecord
    | ComponentRecord
    | FunctionRecord

function normalizeRoot(value: CapillaryUiChild): NormalizedChild {
    if (Array.isArray(value)) return h(Fragment, null, value)
    if (value == null || typeof value === 'boolean') return h(Fragment)
    return value as NormalizedChild
}

function normalizeChildren(values: CapillaryUiChild | readonly CapillaryUiChild[]): NormalizedChild[] {
    const normalized: NormalizedChild[] = []
    const visit = (value: CapillaryUiChild): void => {
        if (Array.isArray(value)) {
            for (const child of value) visit(child)
        } else if (value != null && typeof value !== 'boolean') {
            normalized.push(value as NormalizedChild)
        }
    }
    visit(values)
    return normalized
}

function createRecord(value: NormalizedChild, owner: Component): RenderRecord {
    if (typeof value === 'string' || typeof value === 'number') {
        return {
            kind: 'text',
            key: null,
            value,
            node: document.createTextNode(String(value)),
            owner,
        }
    }

    if (isReadableEmitter(value)) {
        const start = document.createComment('cap-emitter-start')
        const end = document.createComment('cap-emitter-end')
        const current = value.get()
        if (Object.is(current, value)) {
            throw new TypeError('A Capillary UI emitter child cannot render itself')
        }
        const fragment = document.createDocumentFragment()
        fragment.append(start, end)
        recordRendererWrite(); recordRendererWrite()
        const child = createRecord(normalizeRoot(current), owner)
        insertRecord(fragment, child, end)
        const record: EmitterRecord = {
            kind: 'emitter',
            key: null,
            source: value,
            start,
            end,
            child,
            unsubscribe: () => {},
            owner,
        }
        record.unsubscribe = subscribeUi(value, record, owner, 'reactive child', (nextValue) => {
            if (Object.is(nextValue, value)) {
                throw new TypeError('A Capillary UI emitter child cannot render itself')
            }
            record.child = patchRoot(record.child, normalizeRoot(nextValue), owner)
        })
        return record
    }

    if (value instanceof Component) {
        value._setRuntime(owner._runtime)
        value._setRouteContext(owner._routeContextForChildren())
        value._setParentComponent(owner)
        value.mount()
        owner.registerChild(value)
        return {
            kind: 'component',
            key: readKey(value.props),
            type: value.constructor,
            instance: value,
            prebuilt: true,
            props: value.props,
            liveProps: new Map(),
            owner,
        }
    }

    if (!isVNode(value)) {
        throw new TypeError(`Invalid Capillary UI child: ${describeValue(value)}`)
    }

    const {type, key = null, props} = value
    if (type === Fragment) {
        const start = document.createComment('cap-fragment-start')
        const end = document.createComment('cap-fragment-end')
        const record: FragmentRecord = {
            kind: 'fragment',
            key,
            type,
            start,
            end,
            children: [],
            owner,
        }
        const fragment = document.createDocumentFragment()
        fragment.append(start, end)
        recordRendererWrite(); recordRendererWrite()
        record.children = patchChildren(
            fragment,
            [],
            props.children,
            owner,
            end,
            start,
        )
        return record
    }

    if (typeof type === 'string') {
        const node = document.createElement(type)
        const record: ElementRecord = {
            kind: 'element',
            key,
            type,
            node,
            props: {},
            listeners: new Map(),
            liveProps: new Map(),
            nativeBindings: new Map(),
            ref: null,
            children: [],
            owner,
        }
        patchElementProps(record, props)
        record.children = patchChildren(node, [], props.children, owner)
        return record
    }

    if (isComponentClass(type)) {
        const sourceProps = props as ComponentProps
        assertSupportedComponentLiveProps(type, sourceProps)
        const resolvedProps = resolveLivePropValues(sourceProps)
        const instance = Diagnostics.withScope((type as typeof Component).diagnosticScope ?? owner.diagnosticScope,
            () => new type(resolvedProps as never))
        instance._setRuntime(owner._runtime)
        instance._setRouteContext(owner._routeContextForChildren())
        instance._setParentComponent(owner)
        const record: ComponentRecord = {
            kind: 'component',
            key,
            type,
            instance,
            prebuilt: false,
            props: resolvedProps,
            liveProps: new Map(),
            owner,
        }
        subscribeComponentLiveProps(record, sourceProps)
        instance.mount()
        owner.registerChild(instance)
        return record
    }

    if (typeof type === 'function') {
        const functionType = type as FunctionComponent
        const sourceProps = props as ComponentProps
        const functionProps = resolveLivePropValues(sourceProps)
        const diagnosticSubject = functionType === Reflect.get(owner, 'Host') ? null : {}
        if (diagnosticSubject) Diagnostics.configure(diagnosticSubject, {kind: 'component',
            label: String(Reflect.get(functionType, 'diagnosticLabel') ?? functionType.name ?? 'Function component'),
            scope: owner.diagnosticScope, sources: [owner]})
        const child = renderFunction(diagnosticSubject, () => createRecord(normalizeRoot(functionType(functionProps)), owner))
        const record: FunctionRecord = {
            kind: 'function',
            key,
            type: functionType,
            props: functionProps,
            sourceProps,
            liveProps: new Map(),
            child,
            diagnosticSubject,
            owner,
        }
        subscribeFunctionLiveProps(record)
        return record
    }

    throw new TypeError(`Unsupported vnode type: ${describeValue(type)}`)
}

function patchRoot(
    previous: RenderRecord | null,
    value: NormalizedChild,
    owner: Component,
): RenderRecord {
    if (previous == null) return createRecord(value, owner)
    if (isCompatible(previous, value)) return patchCompatible(previous, value, owner)

    const next = createRecord(value, owner)
    const anchor = firstNode(previous)
    const parent = anchor?.parentNode ?? null
    if (parent) insertRecord(parent, next, anchor)
    disposeRecord(previous, true)
    return next
}

function patchCompatible(
    record: RenderRecord,
    value: NormalizedChild,
    owner: Component,
): RenderRecord {
    if (record.kind === 'text') {
        if (typeof value !== 'string' && typeof value !== 'number') return record
        if (!Object.is(record.value, value)) {
            record.value = value
            record.node.data = String(value)
            recordRendererWrite()
        }
        return record
    }

    if (record.kind === 'emitter') {
        if (!isReadableEmitter(value) || record.source !== value) return record
        return record
    }

    if (record.kind === 'component') {
        if (value instanceof Component) return record
        if (isVNode(value)) patchComponentLiveProps(record, value.props)
        return record
    }

    if (!isVNode(value)) return record

    if (record.kind === 'function') {
        patchFunctionLiveProps(record, value.props)
        return record
    }

    if (record.kind === 'fragment') {
        record.children = patchChildren(
            record.start.parentNode,
            record.children,
            value.props.children,
            owner,
            record.end,
            record.start,
        )
        return record
    }

    patchElementProps(record, value.props)
    record.children = patchChildren(
        record.node,
        record.children,
        value.props.children,
        owner,
    )
    return record
}

function resolveLivePropValues(sourceProps: ComponentProps): ComponentProps {
    return Object.fromEntries(Object.entries(sourceProps).map(([key, value]) => [
        key,
        isLiveBinding(value) ? value.emitter.get() : value,
    ]))
}

function subscribeComponentLiveProps(
    record: ComponentRecord,
    sourceProps: ComponentProps,
): void {
    reconcileLiveProps(record.liveProps, sourceProps, record.instance, componentDiagnosticLabel(record.instance), (key, value) => {
        record.props = {...record.props, [key]: value}
        record.instance.setProps(record.props)
    })
    record.props = resolvedLiveProps(record.liveProps, sourceProps)
    record.instance.setProps(record.props)
}

function patchComponentLiveProps(record: ComponentRecord, sourceProps: ComponentProps): void {
    assertSupportedComponentLiveProps(record.type, sourceProps)
    subscribeComponentLiveProps(record, sourceProps)
}

function assertSupportedComponentLiveProps(
    componentType: Function,
    sourceProps: ComponentProps,
): void {
    const declared = Reflect.get(componentType, 'liveProps') as unknown
    if (declared == null) return
    if (!Array.isArray(declared) || declared.some((name) => typeof name !== 'string')) {
        throw new TypeError(`${componentType.name || 'Component'}.liveProps must be an array`)
    }
    const supported = new Set<string>(declared)
    for (const [name, value] of Object.entries(sourceProps)) {
        if (isLiveBinding(value) && !supported.has(name)) {
            throw new TypeError(
                `${componentType.name || 'Component'} prop "${name}" does not support live()`,
            )
        }
    }
}

function subscribeFunctionLiveProps(record: FunctionRecord): void {
    reconcileLiveProps(record.liveProps, record.sourceProps, record.owner, record.type.diagnosticLabel ?? record.type.name, (key, value) => {
        record.props = {...record.props, [key]: value}
        rerenderFunctionRecord(record, 'dependency')
    })
    record.props = resolvedLiveProps(record.liveProps, record.sourceProps)
}

function patchFunctionLiveProps(record: FunctionRecord, sourceProps: ComponentProps): void {
    record.sourceProps = sourceProps
    reconcileLiveProps(record.liveProps, sourceProps, record.owner, record.type.diagnosticLabel ?? record.type.name, (key, value) => {
        record.props = {...record.props, [key]: value}
        rerenderFunctionRecord(record, 'dependency')
    })
    record.props = resolvedLiveProps(record.liveProps, sourceProps)
    rerenderFunctionRecord(record)
}

function rerenderFunctionRecord(record: FunctionRecord, trigger: DiagnosticConsumerDetails['trigger'] = 'parent'): void {
    renderFunction(record.diagnosticSubject, () => {
        const rendered = normalizeRoot(record.type(record.props))
        record.child = patchRoot(record.child, rendered, record.owner)
    }, trigger)
}

function renderFunction<T>(subject: object | null, render: () => T, trigger: DiagnosticConsumerDetails['trigger'] = 'parent'): T {
    if (!subject) return render()
    const event = Diagnostics.event(subject, 'consumer', {cause: 'function component render', outcome: 'started', consumer: {trigger}})
    const outerWrites = rendererWrites
    const writes = event ? {count: 0} : null
    rendererWrites = writes
    try {
        const result = event ? Diagnostics.withEvent(event, render) : render()
        if (event) Diagnostics.event(subject, 'consumer', {parent: event, cause: 'function component rendered', outcome: 'succeeded', consumer: {trigger, domWrites: writes!.count, renderPasses: 1}})
        return result
    } catch (error) {
        if (event) Diagnostics.event(subject, 'consumer', {parent: event, cause: 'function component failed', outcome: 'failed', error, consumer: {trigger, domWrites: writes!.count, renderPasses: 1}})
        throw error
    } finally { rendererWrites = outerWrites }
}

function reconcileLiveProps(
    subscriptions: Map<string, LivePropRecord>,
    sourceProps: ComponentProps,
    owner: Component,
    label: string,
    onValue: (key: string, value: unknown) => void,
): void {
    for (const [key, existing] of subscriptions) {
        const next = sourceProps[key]
        if (isLiveBinding(next) && next.emitter === existing.source) continue
        existing.unsubscribe()
        subscriptions.delete(key)
    }

    for (const [key, value] of Object.entries(sourceProps)) {
        if (!isLiveBinding(value) || subscriptions.has(key)) continue
        const liveProp: LivePropRecord = {
            source: value.emitter,
            value: value.emitter.get(),
            unsubscribe: () => {},
        }
        liveProp.unsubscribe = subscribeUi(value.emitter, liveProp, owner, `${label}.${key}`, (nextValue) => {
            if (subscriptions.get(key) !== liveProp) return
            liveProp.value = nextValue
            onValue(key, nextValue)
        })
        subscriptions.set(key, liveProp)
    }
}

function resolvedLiveProps(
    subscriptions: Map<string, LivePropRecord>,
    sourceProps: ComponentProps,
): ComponentProps {
    return Object.fromEntries(Object.entries(sourceProps).map(([key, value]) => [
        key,
        isLiveBinding(value) ? subscriptions.get(key)?.value ?? value.emitter.get() : value,
    ]))
}

function patchChildren(
    parent: ParentNode | null,
    previous: RenderRecord[],
    values: CapillaryUiChild | readonly CapillaryUiChild[],
    owner: Component,
    end: Node | null = null,
    start: Node | null = null,
): RenderRecord[] {
    if (parent == null) throw new Error('Cannot patch a detached fragment range')
    const nextValues = normalizeChildren(values)
    const keyed = new Map<Key, RenderRecord>()
    const unkeyed: RenderRecord[] = []
    for (const record of previous) {
        if (record.key == null) unkeyed.push(record)
        else if (!keyed.has(record.key)) keyed.set(record.key, record)
    }

    const seenKeys = new Set<Key>()
    const retained = new Set<RenderRecord>()
    const nextRecords: RenderRecord[] = []
    let unkeyedIndex = 0

    for (const value of nextValues) {
        const key = valueKey(value)
        if (key != null) {
            if (seenKeys.has(key)) throw new Error(`Duplicate sibling key: ${String(key)}`)
            seenKeys.add(key)
        }
        const candidate = key == null
            ? unkeyed[unkeyedIndex++]
            : keyed.get(key)
        if (candidate && isCompatible(candidate, value)) {
            retained.add(candidate)
            nextRecords.push(patchCompatible(candidate, value, owner))
        } else {
            nextRecords.push(createRecord(value, owner))
        }
    }

    for (const record of previous) {
        if (!retained.has(record)) disposeRecord(record, true)
    }

    let cursor = start ? start.nextSibling : parent.firstChild
    for (const record of nextRecords) {
        for (const node of recordNodes(record)) {
            if (node === cursor) {
                cursor = cursor.nextSibling
            } else {
                parent.insertBefore(node, cursor ?? end)
                recordRendererWrite()
                cursor = node.nextSibling
            }
        }
    }

    return nextRecords
}

function patchElementProps(record: ElementRecord, nextProps: ComponentProps): void {
    const next = Object.fromEntries(Object.entries(nextProps).filter(([key]) =>
        key !== 'children' && normalizeAttributeName(key) !== CAPILLARY_UI_RENDERER_ATTRIBUTE,
    )) as ComponentProps
    const previous = record.props
    const keys = new Set([...Object.keys(previous), ...Object.keys(next)])

    for (const property of ['value', 'checked'] as const) {
        if (Object.hasOwn(next, property) && Object.hasOwn(next, `bind:${property}`)) {
            throw new Error(`${property} and bind:${property} cannot be used together`)
        }
    }

    for (const key of keys) {
        const previousValue = previous[key]
        const nextValue = next[key]
        if (isNativeBindingProp(key)) {
            patchNativeBinding(record, key, nextValue)
        } else if (key === 'ref') {
            if (previousValue !== nextValue) patchRef(record, nextValue)
        } else if (isEventProp(key)) {
            patchEvent(record, key, nextValue)
        } else if (isLiveBinding(nextValue)) {
            patchLiveElementProp(record, key, nextValue)
        } else {
            const previousLive = record.liveProps.get(key)
            if (previousLive) {
                previousLive.unsubscribe()
                record.liveProps.delete(key)
            }
            const previousResolved = previousLive?.value ?? previousValue
            if (!Object.is(previousResolved, nextValue)) {
                patchDOMProp(record.node, key, previousResolved, nextValue)
            }
        }
    }
    setAttribute(record.node, CAPILLARY_UI_RENDERER_ATTRIBUTE, '')
    record.props = {...next}
}

function patchLiveElementProp(
    record: ElementRecord,
    key: string,
    binding: LiveBinding<unknown>,
): void {
    const existing = record.liveProps.get(key)
    if (existing?.source === binding.emitter) return

    existing?.unsubscribe()
    const value = binding.emitter.get()
    patchDOMProp(record.node, key, existing?.value ?? record.props[key], value)
    const liveProp: LivePropRecord = {
        source: binding.emitter,
        value,
        unsubscribe: () => {},
    }
    liveProp.unsubscribe = subscribeUi(binding.emitter, liveProp, record.owner, `${record.type}.${key}`, (nextValue) => {
        const previousValue = liveProp.value
        liveProp.value = nextValue
        if (!Object.is(previousValue, nextValue)) {
            patchDOMProp(record.node, key, previousValue, nextValue)
        }
    })
    record.liveProps.set(key, liveProp)
}

function patchNativeBinding(
    record: ElementRecord,
    key: 'bind:value' | 'bind:checked',
    next: unknown,
): void {
    const property = key.slice(5) as 'value' | 'checked'
    const existing = record.nativeBindings.get(key)
    if (next == null) {
        if (existing) {
            existing.unsubscribe()
            record.node.removeEventListener(existing.eventName, existing.listener)
            record.nativeBindings.delete(key)
            patchDOMProp(record.node, property, existing.value, undefined)
        }
        return
    }
    assertWritableEmitter(next, key)
    if (existing?.source === next) return

    if (existing) {
        existing.unsubscribe()
        record.node.removeEventListener(existing.eventName, existing.listener)
    }
    assertNativeBindingTarget(record.node, property)
    const eventName = nativeBindingEvent(record.node, property)
    const value = next.get()
    patchDOMProp(record.node, property, existing?.value, value)
    const listener: EventListener = (event) => {
        runUiInteraction(interactionSubject(record, eventName), record.owner.diagnosticScope,
            event, listener, `${key} changed`, () => next.set(Reflect.get(record.node, property), `${key} changed`))
    }
    const binding: NativeBindingRecord = {
        source: next,
        value,
        eventName,
        listener,
        unsubscribe: () => {},
    }
    binding.unsubscribe = subscribeUi(next, binding, record.owner, `${record.type}.${key}`, (nextValue) => {
        const previousValue = binding.value
        binding.value = nextValue
        if (!Object.is(previousValue, nextValue)) {
            patchDOMProp(record.node, property, previousValue, nextValue)
        }
    })
    record.node.addEventListener(eventName, listener)
    record.nativeBindings.set(key, binding)
}

function patchEvent(record: ElementRecord, key: string, next: unknown): void {
    const eventName = key.slice(2).toLowerCase()
    const registered = record.listeners.get(key)
    const previous = registered ? originalListeners.get(registered) ?? registered : null
    if (registered && previous !== next) {
        record.node.removeEventListener(eventName, registered)
        record.listeners.delete(key)
    }
    if (next != null && typeof next !== 'function') {
        throw new TypeError(`${key} must be a function or null`)
    }
    if (typeof next === 'function' && previous !== next) {
        const listener: EventListener = (event) => runUiInteraction(interactionSubject(record, eventName),
            record.owner.diagnosticScope, event, listener, eventName, () => (next as EventListener).call(record.node, event))
        originalListeners.set(listener, next)
        record.node.addEventListener(eventName, listener)
        record.listeners.set(key, listener)
    }
}

const interactions = new WeakMap<ElementRecord, Map<string, object>>()
const originalListeners = new WeakMap<EventListener, Function>()
const nativeInteractions = new WeakMap<Event, {event: EventBubble<unknown> | null; listeners: Set<object>}>()

function runUiInteraction<T>(subject: object, scope: DiagnosticScope, native: Event, listener: object,
    cause: string, action: () => T): T {
    return Diagnostics.withScope(scope, () => {
        if (!Diagnostics.active) return action()
        let interaction = nativeInteractions.get(native)
        if (!interaction || interaction.listeners.has(listener)) {
            interaction = {event: Diagnostics.event(subject, 'interaction', {cause, outcome: 'started'}), listeners: new Set()}
            nativeInteractions.set(native, interaction)
            queueMicrotask(() => nativeInteractions.delete(native))
        }
        interaction.listeners.add(listener)
        return Diagnostics.withEvent(interaction.event, action)
    })
}

function interactionSubject(record: ElementRecord, type: string): object {
    let subjects = interactions.get(record)
    if (!subjects) { subjects = new Map(); interactions.set(record, subjects) }
    let subject = subjects.get(type)
    if (!subject) {
        subject = {}
        const name = record.node.getAttribute('aria-label') ?? record.node.getAttribute('name')
            ?? record.node.textContent?.trim().slice(0, 80) ?? ''
        Diagnostics.configure(subject, {kind: 'interaction',
            label: `${componentDiagnosticLabel(record.owner)}: ${record.type} ${name} ${type}`.trim(),
            scope: record.owner.diagnosticScope})
        subjects.set(type, subject)
    }
    return subject
}

function subscribeUi<T>(
    source: ReadableEmitter<T, unknown>, subject: object, owner: Component, label: string,
    onValue: (value: T) => void,
): () => void {
    Diagnostics.configure(subject, {kind: 'binding', label: `${componentDiagnosticLabel(owner)}: ${label}`,
        scope: owner.diagnosticScope, sources: [source]})
    const unsubscribe = source.subscribe(({value, event}) => {
        const consumed = Diagnostics.event(subject, 'consumer', {parent: event,
            cause: 'binding update', value, outcome: 'started', consumer: {trigger: 'dependency'}})
        const outerWrites = rendererWrites
        const writes = consumed ? {count: 0} : null
        rendererWrites = writes
        try {
            Diagnostics.withEvent(consumed, () => onValue(value))
            if (consumed) Diagnostics.event(subject, 'consumer', {parent: consumed,
                cause: 'binding updated', value, outcome: 'succeeded', consumer: {trigger: 'dependency', domWrites: writes!.count}})
        } catch (error) {
            if (consumed) Diagnostics.event(subject, 'consumer', {parent: consumed,
                cause: 'binding update failed', outcome: 'failed', error, consumer: {trigger: 'dependency', domWrites: writes!.count}})
            throw error
        } finally { rendererWrites = outerWrites }
    }, {emitCurrent: false, diagnosticTarget: subject})
    return () => { unsubscribe(); Diagnostics.dispose(subject) }
}

function componentDiagnosticLabel(component: Component): string {
    return component.diagnosticLabel
}

function patchRef(record: ElementRecord, next: unknown): void {
    applyRef(record.ref, null)
    if (next != null && typeof next !== 'function' && typeof next !== 'object') {
        throw new TypeError('ref must be a function, object, or null')
    }
    record.ref = next as Ref<HTMLElement> | null
    applyRef(record.ref, record.node)
}

function patchDOMProp(
    node: HTMLElement,
    key: string,
    previous: unknown,
    next: unknown,
): void {
    if (key === 'class' || key === 'className') {
        setAttribute(node, 'class', next)
        return
    }
    if (key === 'for' || key === 'htmlFor') {
        setAttribute(node, 'for', next)
        return
    }
    if (key === 'dataset') {
        patchDataset(node, previous, next)
        return
    }
    if (key === 'style') {
        patchStyle(node, previous, next)
        return
    }
    if (key === 'dangerouslySetInnerHTML') {
        throw new Error('dangerouslySetInnerHTML is not supported')
    }

    const property = normalizePropertyName(key)
    // An explicit -1 must still create the attribute: a non-focusable host's
    // default tabIndex is already -1, but it cannot receive focus without it.
    if (property === 'tabIndex') {
        setAttribute(node, 'tabindex', next)
        return
    }
    if (BOOLEAN_ATTRIBUTES.has(property)) {
        const enabled = Boolean(next)
        if (property in node && Reflect.get(node, property) !== enabled) {
            Reflect.set(node, property, enabled)
            recordRendererWrite()
        }
        setAttribute(node, normalizeAttributeName(key), enabled)
        return
    }
    // `<option value="">` is semantically distinct from omitting `value`:
    // without the attribute, browsers use the option's label as its value.
    // Preserve an explicit empty sentinel for required selects.
    if (property === 'value' && node.localName === 'option') {
        setAttribute(node, normalizeAttributeName(key), next)
        return
    }
    if (PROPERTY_PROPS.has(property) && property in node) {
        const value = next ?? (property === 'value' ? '' : false)
        if (!Object.is(Reflect.get(node, property), value)) {
            Reflect.set(node, property, value)
            recordRendererWrite()
        }
        if (next == null) setAttribute(node, normalizeAttributeName(key), null)
        return
    }

    setAttribute(node, normalizeAttributeName(key), next)
}

function patchDataset(node: HTMLElement, previous: unknown, next: unknown): void {
    const oldValues = toPropertyRecord(previous, 'dataset')
    const newValues = toPropertyRecord(next, 'dataset')
    for (const key of new Set([...Object.keys(oldValues), ...Object.keys(newValues)])) {
        const value = newValues[key]
        if (node.dataset[key] === (value == null ? undefined : String(value))) continue
        if (value == null) delete node.dataset[key]
        else node.dataset[key] = String(value)
        recordRendererWrite()
    }
}

function patchStyle(node: HTMLElement, previous: unknown, next: unknown): void {
    if (typeof next === 'string') {
        if (node.style.cssText !== next) { node.style.cssText = next; recordRendererWrite() }
        return
    }
    const oldValues = typeof previous === 'string'
        ? {}
        : toPropertyRecord(previous, 'style')
    const newValues = toPropertyRecord(next, 'style')
    if (typeof previous === 'string' && node.style.cssText !== '') { node.style.cssText = ''; recordRendererWrite() }
    for (const key of new Set([...Object.keys(oldValues), ...Object.keys(newValues)])) {
        const value = newValues[key]
        if (key.startsWith('--')) {
            if (node.style.getPropertyValue(key) === (value == null ? '' : String(value))) continue
            if (value == null) node.style.removeProperty(key)
            else node.style.setProperty(key, String(value))
        } else {
            if (Reflect.get(node.style, key) === (value == null ? '' : String(value))) continue
            Reflect.set(node.style, key, value == null ? '' : String(value))
        }
        recordRendererWrite()
    }
}

function toPropertyRecord(value: unknown, label: string): Record<string, unknown> {
    if (value == null) return {}
    if (typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError(`${label} must be an object or null`)
    }
    return value as Record<string, unknown>
}

function setAttribute(node: HTMLElement, name: string, value: unknown): void {
    const next = value == null || value === false ? null : value === true ? '' : String(value)
    if (node.getAttribute(name) === next) return
    if (next === null) node.removeAttribute(name)
    else node.setAttribute(name, next)
    recordRendererWrite()
}

function normalizePropertyName(key: string): string {
    if (key === 'readonly') return 'readOnly'
    if (key === 'autofocus') return 'autoFocus'
    return key
}

function normalizeAttributeName(key: string): string {
    if (key === 'className') return 'class'
    if (key === 'htmlFor') return 'for'
    if (key === 'tabIndex') return 'tabindex'
    if (key === 'minLength') return 'minlength'
    if (key === 'maxLength') return 'maxlength'
    if (key === 'autoComplete') return 'autocomplete'
    if (key === 'inputMode') return 'inputmode'
    if (/^aria[A-Z]/.test(key)) return camelToKebab(key)
    if (/^data[A-Z]/.test(key)) return camelToKebab(key)
    return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function camelToKebab(value: string): string {
    return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function applyRef<TNode extends Node>(ref: Ref<TNode> | null, value: TNode | null): void {
    if (ref == null) return
    if (typeof ref === 'function') ref(value)
    else ref.current = value
}

function disposeRecord(record: RenderRecord, removeNodes: boolean): void {
    if (record.kind === 'emitter') {
        record.unsubscribe()
        disposeRecord(record.child, false)
        if (removeNodes) {
            for (const node of recordNodes(record)) removeRenderedNode(node)
        }
        return
    }
    if (record.kind === 'component') {
        for (const binding of record.liveProps.values()) binding.unsubscribe()
        record.liveProps.clear()
        record.owner._childComponents.delete(record.instance)
        record.instance.destroy()
        return
    }
    if (record.kind === 'function') {
        for (const binding of record.liveProps.values()) binding.unsubscribe()
        record.liveProps.clear()
        if (record.diagnosticSubject) Diagnostics.dispose(record.diagnosticSubject)
        disposeRecord(record.child, removeNodes)
        return
    }
    if (record.kind === 'element') {
        applyRef(record.ref, null)
        for (const [key, listener] of record.listeners) {
            record.node.removeEventListener(key.slice(2).toLowerCase(), listener)
        }
        record.listeners.clear()
        for (const binding of record.liveProps.values()) binding.unsubscribe()
        record.liveProps.clear()
        for (const binding of record.nativeBindings.values()) {
            binding.unsubscribe()
            record.node.removeEventListener(binding.eventName, binding.listener)
        }
        record.nativeBindings.clear()
        for (const child of record.children) disposeRecord(child, false)
        if (removeNodes) removeRenderedNode(record.node)
        return
    }
    if (record.kind === 'fragment') {
        for (const child of record.children) disposeRecord(child, false)
        if (removeNodes) {
            for (const node of recordNodes(record)) removeRenderedNode(node)
        }
        return
    }
    if (removeNodes) removeRenderedNode(record.node)
}

function removeRenderedNode(node: ChildNode): void {
    if (node.parentNode) { node.remove(); recordRendererWrite() }
}

function insertRecord(parent: ParentNode, record: RenderRecord | null, before: Node | null = null): void {
    if (record == null) return
    for (const node of recordNodes(record)) {
        if (node.parentNode === parent && node.nextSibling === before) continue
        parent.insertBefore(node, before)
        recordRendererWrite()
    }
}

function recordNodes(record: RenderRecord | null): ChildNode[] {
    if (record == null) return []
    if (record.kind === 'text' || record.kind === 'element') return [record.node]
    if (record.kind === 'component') return recordNodes(record.instance._rendered)
    if (record.kind === 'function') return recordNodes(record.child)

    const nodes: ChildNode[] = []
    let node: ChildNode | null = record.start
    while (node) {
        nodes.push(node)
        if (node === record.end) break
        node = node.nextSibling
    }
    return nodes
}

function firstNode(record: RenderRecord | null): ChildNode | null {
    return recordNodes(record)[0] ?? null
}

function valueKey(value: NormalizedChild): Key | null {
    if (value instanceof Component) return readKey(value.props)
    return isVNode(value) ? value.key : null
}

function readKey(props: ComponentProps): Key | null {
    const key = props.key
    return typeof key === 'string' || typeof key === 'number' ? key : null
}

function isCompatible(record: RenderRecord, value: NormalizedChild): boolean {
    if (record.kind === 'text') {
        return typeof value === 'string' || typeof value === 'number'
    }
    if (record.kind === 'emitter') {
        return isReadableEmitter(value) && record.source === value
    }
    if (record.kind === 'component') {
        if (value instanceof Component) return record.instance === value
        return isVNode(value)
            && isComponentClass(value.type)
            && record.type === value.type
            && record.key === valueKey(value)
    }
    if (record.kind === 'function') {
        return isVNode(value)
            && record.type === value.type
            && record.key === valueKey(value)
    }
    if (record.kind === 'fragment') {
        return isVNode(value)
            && value.type === Fragment
            && record.key === valueKey(value)
    }
    return isVNode(value)
        && typeof value.type === 'string'
        && record.type === value.type
        && record.key === valueKey(value)
}

export function isVNode(value: unknown): value is VNode {
    return value != null
        && typeof value === 'object'
        && Object.hasOwn(value, 'type')
}

function isComponentClass(value: unknown): value is AnyComponentConstructor {
    return typeof value === 'function'
        && (value === Component || value.prototype instanceof Component)
}

function isEventProp(key: string): boolean {
    return /^on[A-Z]/.test(key)
}

function isNativeBindingProp(key: string): key is 'bind:value' | 'bind:checked' {
    return key === 'bind:value' || key === 'bind:checked'
}

function isLiveBinding(value: unknown): value is LiveBinding<unknown> {
    return value != null
        && typeof value === 'object'
        && liveBindingValues.has(value)
}

function isReadableEmitter(value: unknown): value is ReadableEmitter<CapillaryUiChild, unknown> {
    if ((typeof value !== 'object' || value == null) && typeof value !== 'function') return false
    return typeof Reflect.get(value, 'get') === 'function'
        && typeof Reflect.get(value, 'getFetchState') === 'function'
        && typeof Reflect.get(value, 'getError') === 'function'
        && typeof Reflect.get(value, 'subscribe') === 'function'
}

function assertReadableEmitter(
    value: unknown,
    label: string,
): asserts value is ReadableEmitter<unknown, unknown> {
    if (!isReadableEmitter(value)) throw new TypeError(`${label} requires a readable emitter`)
}

function assertWritableEmitter(
    value: unknown,
    label: string,
): asserts value is WritableEmitter<unknown, unknown> {
    assertReadableEmitter(value, label)
    if (typeof Reflect.get(value, 'set') !== 'function') {
        throw new TypeError(`${label} requires a writable emitter`)
    }
}

function assertNativeBindingTarget(
    node: HTMLElement,
    property: 'value' | 'checked',
): void {
    const tagName = node.localName
    const valid = property === 'checked'
        ? tagName === 'input'
        : tagName === 'input' || tagName === 'textarea' || tagName === 'select'
    if (!valid) throw new TypeError(`bind:${property} is not supported on ${tagName}`)
}

function nativeBindingEvent(
    node: HTMLElement,
    property: 'value' | 'checked',
): 'input' | 'change' {
    return property === 'value' && node.localName !== 'select' ? 'input' : 'change'
}

function assertParentNode(value: unknown): asserts value is ParentNode {
    if (value == null
        || (typeof value !== 'object' && typeof value !== 'function')
        || typeof Reflect.get(value, 'insertBefore') !== 'function') {
        throw new TypeError('Component parent must be a DOM ParentNode')
    }
}

function describeValue(value: unknown): string {
    try {
        return String(value)
    } catch {
        return Object.prototype.toString.call(value)
    }
}

interface StyleOwner {
    css?: string
    dependencies?: ComponentDependency[]
}

function componentStyleChain(concrete: StyleOwner): StyleOwner[] {
    const chain: StyleOwner[] = []
    let owner: object | null = concrete
    while (owner != null && typeof owner === 'function') {
        chain.unshift(owner as unknown as StyleOwner)
        if (owner === Component) break
        owner = Object.getPrototypeOf(owner)
    }
    return chain
}

function mergeClassNames(...values: unknown[]): string {
    return [...new Set(values
        .flatMap((value) => typeof value === 'string' ? value.split(/\s+/) : [])
        .filter(Boolean))]
        .join(' ')
}

function hasIslandTrait(props: ComponentProps): boolean {
    if (props.island === true) return true
    const className = props.className ?? props.class
    return typeof className === 'string' && className.split(/\s+/).includes('island')
}
