import {AnchoredTooltip} from '../dialog/tooltip.js'
import {disabledHost, disabledReason, disabledTooltip} from '../dialog/disabled.js'
import type {Disabled} from '../dialog/disabled.js'
import {Component, css} from '../component.js'
import type {ComponentDependency, ComponentProps, CapillaryUiChild, LivePropContract} from '../component.js'
import type {CapillaryUiLayoutParticipantProps} from './layoutTraits.js'
import type {CapillaryUiOptionalLayoutDirectionProps, CapillaryUiPresentationContextProps} from './layoutTraits.js'
import {layoutDirectionFromProps} from './layoutTraits.js'
import {Header} from './header.js'
import {Layout} from './layout.js'
import {DeclarativeRegion, readDeclarativeRegions} from './declarativeRegion.js'
import {controlId, layoutParticipantClass} from '../controlUtils.js'

const panelLiveProps = ['disabled'] as const

/** Toolbar content rendered between a Panel heading and its ordinary children. */
export class PanelToolbar extends DeclarativeRegion {}

export type PanelProps = ComponentProps
& CapillaryUiLayoutParticipantProps
& CapillaryUiOptionalLayoutDirectionProps
& CapillaryUiPresentationContextProps
& LivePropContract<(typeof panelLiveProps)[number]>
& {
    id?: string | number | null
    header?: CapillaryUiChild
    /** @deprecated Supply `<PanelToolbar>` as a direct child. */
    toolbar?: never
    /** @deprecated Use the `horizontal` or `vertical` boolean modifier. */
    orientation?: 'horizontal' | 'vertical'
    /** Make the Panel body its overflow owner. Defaults to true for compatibility. */
    scroll?: boolean
    disabled?: Disabled
}

export class Panel extends Component<PanelProps> {
    static override liveProps = panelLiveProps
    readonly panelId: string
    readonly headerId: string
    private readonly inertChildren = new Set<HTMLElement>()

    constructor(props: PanelProps = {}) {
        super(props)
        this.panelId = controlId('panel', props.id)
        this.headerId = `${this.panelId}-title`
    }

    render() {
        if (this.props.toolbar != null) {
            throw new Error('Panel toolbar content must use a direct PanelToolbar child')
        }
        const {
            header = null,
            children = [],
            orientation,
            scroll = true,
            disabled = false,
            context = null,
        } = this.props
        const {content, regions} = readDeclarativeRegions('Panel', children, {
            toolbar: PanelToolbar,
        })
        if (orientation != null && !['horizontal', 'vertical'].includes(orientation)) {
            throw new TypeError('Panel orientation must be horizontal or vertical')
        }
        if (orientation != null
            && ((this.props.horizontal && orientation !== 'horizontal')
                || (this.props.vertical && orientation !== 'vertical'))) {
            throw new TypeError('Panel direction modifier conflicts with orientation')
        }
        const direction = layoutDirectionFromProps(
            this.props,
            orientation ?? 'vertical',
            'Panel',
        )

        const Host = this.Host
        const title = header == null
            ? null
            : <Header
                id={`${this.panelId}-header`}
                headingId={this.headerId}
            >{header}</Header>

        const reason = disabledReason(disabled), reasonId = `${this.panelId}-disabled`
        return <Host {...disabledHost(reason, reasonId)}
            id={this.panelId}
            data-cap-context={context}
            role={header == null ? (reason == null ? null : 'group') : 'region'}
            className={layoutParticipantClass(this.props)}
            aria-disabled={reason == null ? null : 'true'}
            aria-labelledby={header == null ? null : this.headerId}
        >
            {title}
            {regions.toolbar ?? null}
            <Layout
                {...(direction === 'horizontal' ? {horizontal: true} : {vertical: true})}
                scroll={scroll}
                className="panel-content"
            >{content}</Layout>
            {disabledTooltip(reason, reasonId)}
        </Host>
    }

    override afterUpdate(): void {
        const panel = this.dom
        if (!(panel instanceof HTMLElement)) return
        const disabled = Boolean(this.props.disabled)
        for (const child of this.inertChildren) {
            if (disabled && child.parentElement === panel) continue
            child.removeAttribute('inert')
            this.inertChildren.delete(child)
        }
        if (!disabled) return
        // Keep authored toolbar and body subtrees mounted. The reason tooltip is last.
        const tooltip = panel.lastElementChild
        for (const child of panel.children) {
            if (child === tooltip || !(child instanceof HTMLElement) || child.hasAttribute('inert')) continue
            child.setAttribute('inert', '')
            this.inertChildren.add(child)
        }
    }

    static override hostName = 'panel'
    static override dependencies: ComponentDependency[] = [AnchoredTooltip, Header, Layout, PanelToolbar]

    static css = css`
        & {
            background: var(--panel-background);
            border: var(--panel-border);
            border-radius: var(--panel-radius);
            box-shadow: var(--panel-shadow);
            color: var(--panel-color);
            display: flex;
            flex-direction: column;
            min-width: 0;
            min-height: 0;
            overflow: hidden;
            flex: 0 0 auto;
        }

        & > cap-layout.panel-content {
            flex: 1 1 auto;
            min-width: 0;
            min-height: 0;
            padding: var(--panel-content-padding, var(--panel-padding, 0.75rem));
            gap: var(--spacing-small, 1rem);
        }

        &.island:has(> cap-header) > cap-layout.panel-content:has(> [data-cap-surface='data']:only-child) {
            --panel-content-padding: 0;
        }

        &[aria-disabled="true"] {
            opacity: .65;
        }
    `
}
