import {AnchoredTooltip} from '../../dialog/tooltip.js'
import {disabledReason, disabledTooltip} from '../../dialog/disabled.js'
import type {Disabled} from '../../dialog/disabled.js'
import {Component, css} from '../../component.js'
import type {ComponentDependency, ComponentProps, CapillaryUiChild, Key, LivePropContract} from '../../component.js'
import {StatusPresentation} from '../../status/statusPresentation.js'
import {BusyIdentity} from '../../status/busyIdentity.js'
import {
    componentClass,
    createValueEmitter,
    invoke,
} from '../../controlUtils.js'
import type {ValueControlProps, ValueEmitter} from '../../controlUtils.js'

export interface TabLineTab {
    id: Key
    label?: CapillaryUiChild
    disabled?: Disabled
    busy?: boolean
}

export interface TabLineProps extends ValueControlProps<Key | null>, LivePropContract<'busy'> {
    /** Pending work for the selected tab, owned by the caller. */
    busy?: boolean
    tabs?: readonly TabLineTab[]
    activeTabEmitter?: ValueEmitter<Key | null>
    initialActiveTabId?: Key | null
    label?: string
    baseId?: string
    onChange?: (value: Key, event: Event | null) => void
    /** @internal Lets TabPanel route activation before changing the value. */
    onSelectTab?: (tab: TabLineTab, event: Event | null) => void
}

export class TabLine extends Component<TabLineProps> {
    private readonly busyTabs = new BusyIdentity()
    static override liveProps = ['busy'] as const
    static override dependencies: ComponentDependency[] = [AnchoredTooltip, StatusPresentation]
    readonly valueEmitter: ValueEmitter<Key | null>
    readonly activeTabEmitter: ValueEmitter<Key | null>

    constructor(props: TabLineProps = {}) {
        super(props)
        const tabs = props.tabs ?? []
        validateTabs(tabs)
        const emitterProps: TabLineProps = {...props}
        if (emitterProps.valueEmitter == null && props.activeTabEmitter != null) {
            emitterProps.valueEmitter = props.activeTabEmitter
        }
        if (emitterProps.defaultValue == null && props.initialActiveTabId != null) {
            emitterProps.defaultValue = props.initialActiveTabId
        }
        this.valueEmitter = createValueEmitter<Key | null>(
            this,
            emitterProps,
            tabs.find((tab) => !tab.disabled)?.id ?? null,
            'active tab',
        )
        this.activeTabEmitter = this.valueEmitter
    }

    initialize(): void {
        this.watch(this.valueEmitter)
    }

    selectTab(tab: TabLineTab | undefined, event: Event | null = null): void {
        if (tab == null || tab.disabled) return
        if (this.props.onSelectTab == null) {
            this.valueEmitter.set(tab.id, 'tab selected')
        } else {
            this.props.onSelectTab(tab, event)
        }
        invoke(this.props.onChange, tab.id, event)
    }

    render(): CapillaryUiChild {
        const {
            tabs = [],
            label = this.capillaryUiMessage('tabLineLabel'),
            baseId = 'cap-tabs',
        } = this.props
        validateTabs(tabs)
        const activeTabId = this.valueEmitter.get()
        const busyTabs = tabs.filter(tab => tab.busy || (this.props.busy && Object.is(activeTabId, tab.id)))
        const visibleBusy = this.presentBusy(busyTabs.length > 0, 'tabs', this.busyTabs.for(busyTabs.map(tab => tab.id)))

        const focusId = activeTabId ?? tabs[0]?.id
        const Host = this.Host
        return <Host
            role="tablist"
            className={componentClass(this.props) || null}
            aria-label={label}
        >
            {tabs.flatMap((tab, index) => {
                const reason = disabledReason(tab.disabled)
                const id = tabButtonId(baseId, tab.id), reasonId = `${id}-disabled`
                return [<button
                    key={String(tab.id)}
                    id={id}
                    type="button"
                    role="tab"
                    className="cap-working"
                    aria-busy={tab.busy || (this.props.busy && Object.is(activeTabId, tab.id)) ? 'true' : null}
                    data-cap-busy-visible={visibleBusy && busyTabs.includes(tab) ? '' : null}
                    aria-disabled={reason == null ? null : 'true'}
                    aria-describedby={reason == null ? null : reasonId}
                    aria-selected={Object.is(activeTabId, tab.id) ? 'true' : 'false'}
                    aria-controls={tabPanelId(baseId, tab.id)}
                    tabIndex={Object.is(focusId, tab.id) ? 0 : -1}
                    onClick={(event: MouseEvent) => this.selectTab(tab, event)}
                    onKeyDown={(event: KeyboardEvent) => this.handleKeyDown(event, index, tabs)}
                >{tab.label ?? String(tab.id)}</button>, disabledTooltip(reason, reasonId, 'previous')]
            })}
        </Host>
    }

    handleKeyDown(event: KeyboardEvent, index: number, tabs: readonly TabLineTab[]): void {
        let next: number
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = tabs.length - 1
        else return

        event.preventDefault()
        this.selectTab(tabs[next], event)
        if (this.dom instanceof Element) {
            this.dom.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
        }
    }

    static override hostName = 'tab-line'

    static override css = css`
        & {
            display: flex;
            background: var(--tabline-background);
            flex-flow: row wrap;
            overflow: hidden;
            padding-top: 3px;
            padding-inline-start: var(--tabline-padding-inline-start);
            flex: 0 0 auto;
            z-index: 0;
        }

        & > button[role="tab"] {
            position: relative;
            min-height: calc(var(--control-min-height, 2rem) - 5px);
            padding-block: 0;
            padding-inline: var(--space-sm);
            color: var(--button-color);
            background: var(--tab-button-background);
            border: none;
            border-radius: var(--ui-border-radius) var(--ui-border-radius) 0 0;
            box-shadow: var(--tab-button-shadow);
            box-sizing: border-box;
            align-self: flex-end;
            cursor: default;
            font-family: inherit;
            font-size: var(--ui-font-size);
            line-height: calc(var(--ui-font-size) + var(--ui-padding) + var(--ui-padding));
            margin-block-start: 3px;
            user-select: none;
            white-space: nowrap;
        }

        & > button[role="tab"]:hover:not([aria-disabled="true"])[aria-selected="false"] {
            background: var(--button-background-hover);
        }

        & > button[role="tab"]:not([aria-disabled="true"])[aria-selected="true"] {
            min-height: var(--control-min-height, 2rem);
            padding-block-start: 3px;
            background: var(--tab-button-background-active);
            box-shadow: var(--tab-button-shadow-active);
            margin-block-start: 0;
            z-index: 1;
        }

        & > button[role="tab"]:not([aria-disabled="true"])[aria-selected="false"]::after {
            content: '';
            position: absolute;
            inset-inline: 0;
            block-size: 1px;
            inset-block-end: -1px;
            box-shadow: var(--tab-button-inactive-bottom-shadow);
            z-index: 1;
        }

        & > button[role="tab"][aria-disabled="true"] {
            color: var(--input-color-disabled);
            background: var(--button-background-disabled);
            border: var(--button-border-disabled);
            cursor: not-allowed;
        }

    `
}

export function tabButtonId(baseId: string, id: Key): string {
    return `${baseId}-tab-${safeId(id)}`
}

export function tabPanelId(baseId: string, id: Key): string {
    return `${baseId}-panel-${safeId(id)}`
}

function safeId(value: Key): string {
    return encodeURIComponent(String(value)).replaceAll('%', '-')
}

function validateTabs(tabs: unknown): asserts tabs is readonly TabLineTab[] {
    if (!Array.isArray(tabs)) throw new TypeError('TabLine tabs must be an array')
    const ids = new Set<Key>()
    for (const tab of tabs) {
        if (tab == null || tab.id == null) throw new TypeError('Each tab requires an id')
        if (ids.has(tab.id)) throw new Error(`Duplicate tab id: ${String(tab.id)}`)
        disabledReason(tab.disabled)
        ids.add(tab.id)
    }
}
