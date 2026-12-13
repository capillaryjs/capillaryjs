import {AnchoredTooltip} from '../dialog/tooltip.js'
import {disabledReason, disabledTooltip} from '../dialog/disabled.js'
import {controlId} from '../controlUtils.js'
import type {Disabled} from '../dialog/disabled.js'
import {Component, css} from '../component.js'
import type {ComponentDependency, ComponentProps, CapillaryUiChild, Key} from '../component.js'
import type {CapillaryUiLayoutParticipantProps} from '../layout/layoutTraits.js'
import {layoutParticipantClass} from '../controlUtils.js'
import {RouteLink} from '../../routing/RouteLink.js'
import type {RouteDescriptor, RouteTarget} from '../../routing/route.js'
import type {ResolvedRoute} from '../../routing/router.js'

/**
 * A navigation destination outside the current router, rendered as a native
 * anchor. Used for cross-application or cross-origin links where the router
 * must not intercept activation.
 */
export interface ExternalDestination {
    readonly kind: 'external'
    readonly href: string
}

export function isExternalDestination(value: unknown): value is ExternalDestination {
    return value != null
        && typeof value === 'object'
        && (value as {kind?: unknown}).kind === 'external'
}

interface NavigationBarItemBase {
    id: Key
    label: CapillaryUiChild
    disabled?: Disabled
    target?: string
    download?: string | boolean
    title?: string
    onClick?: (event: MouseEvent) => void
}

/** A router-owned destination with optional route-current matching. */
export interface NavigationBarRouteItem extends NavigationBarItemBase {
    to: RouteDescriptor | RouteTarget | ResolvedRoute
    exact?: boolean
}

/** An application-controlled native-link destination outside the current router. */
export interface NavigationBarExternalItem extends NavigationBarItemBase {
    to: ExternalDestination
    /** External links have no router-current state, so exact matching is invalid. */
    exact?: never
}

/** One router-aware or application-controlled destination in a NavigationBar. */
export type NavigationBarItem = NavigationBarRouteItem | NavigationBarExternalItem

export interface NavigationBarProps extends ComponentProps, CapillaryUiLayoutParticipantProps {
    items: readonly NavigationBarItem[]
    label: string
}

/** Native application/document navigation over router-aware links. */
export class NavigationBar extends Component<NavigationBarProps> {
    static override liveProps: readonly string[] = []

    private readonly reasonId = controlId('navigation-disabled')

    constructor(props: NavigationBarProps) {
        super(props)
        validateNavigation(props)
    }

    render(): CapillaryUiChild {
        validateNavigation(this.props)
        const Host = this.Host
        return <Host className={layoutParticipantClass(this.props) || null}>
            <nav aria-label={this.props.label}>
                <ul>{this.props.items.map((item, index) => {
                    const reason = disabledReason(item.disabled)
                    const reasonId = `${this.reasonId}-${index}`
                    return <li key={String(item.id)}>
                        {reason != null
                            ? <span role="link" tabIndex={0} aria-disabled="true" aria-describedby={reasonId}>{item.label}</span>
                            : isExternalDestination(item.to)
                                ? <a
                                    href={item.to.href}
                                    {...(item.target == null ? {} : {target: item.target})}
                                    {...(item.download == null ? {} : {download: item.download})}
                                    {...(item.title == null ? {} : {title: item.title})}
                                    {...(item.onClick == null ? {} : {onClick: item.onClick})}
                                >{item.label}</a>
                                : <RouteLink
                                    to={item.to}
                                    {...(item.exact == null ? {} : {exact: item.exact})}
                                    {...(item.target == null ? {} : {target: item.target})}
                                    {...(item.download == null ? {} : {download: item.download})}
                                    {...(item.title == null ? {} : {title: item.title})}
                                    {...(item.onClick == null ? {} : {onClick: item.onClick})}
                                >{item.label}</RouteLink>}
                        {disabledTooltip(reason, reasonId, 'previous')}
                    </li>
                })}</ul>
            </nav>
        </Host>
    }

    static dependencies: ComponentDependency[] = [AnchoredTooltip, RouteLink]
    static override hostName = 'navigation-bar'

    static override css = css`
        & {
            display: block;
            flex: 0 0 auto;
            min-width: 0;
            color: var(--navigation-bar-color);
            background: var(--navigation-bar-background);
            border: var(--navigation-bar-border);
            box-shadow: var(--navigation-bar-shadow);
            user-select: none;
        }

        & > nav,
        & > nav > ul {
            min-width: 0;
        }

        & > nav > ul {
            display: flex;
            flex-flow: row wrap;
            gap: var(--navigation-bar-gap);

            align-items: center;
            justify-content: center;
            margin: 0;
            padding: var(--navigation-bar-padding);
            list-style: none;
        }

        & > nav > ul > li {
            display: flex;
        }

        & > nav > ul > li > a,
        & > nav > ul > li > span[aria-disabled="true"] {
            display: inline-flex;
            align-items: center;
            min-height: var(--control-min-height, 2rem);
            padding: var(--navigation-link-padding);
            box-sizing: border-box;
            color: var(--navigation-link-color);
            background: var(--navigation-link-background);
            border: var(--navigation-link-border);
            border-radius: var(--navigation-link-radius);
            box-shadow: var(--navigation-link-shadow);
            font-family: inherit;
            font-size: 1.1rem;
            line-height: calc(var(--ui-font-size) + var(--ui-padding) + var(--ui-padding));
            text-decoration: none;
            white-space: nowrap;
        }

        & > nav > ul > li > a:hover {
            color: var(--navigation-link-color-hover);
            background: var(--navigation-link-background-hover);
        }

        & > nav > ul > li > a:active {
            color: var(--navigation-link-color-active);
            background: var(--navigation-link-background-active);
        }

        & > nav > ul > li > a[aria-current="page"] {
            color: var(--navigation-link-color-current);
            background: var(--navigation-link-background-current);
            box-shadow: var(--navigation-link-shadow-current);
            font-weight: var(--navigation-link-font-weight-current);
        }

        & > nav > ul > li > a:focus-visible {
            outline: 2px solid transparent;
            outline-offset: 1px;
            box-shadow: var(--focus-ring);
        }

        & > nav > ul > li > span[aria-disabled="true"] {
            color: var(--navigation-link-color-disabled);
            background: var(--navigation-link-background-disabled);
            border: var(--navigation-link-border);
            cursor: not-allowed;
        }
    `
}

function validateNavigation(props: NavigationBarProps): void {
    if (typeof props.label !== 'string' || props.label.trim() === '') {
        throw new TypeError('NavigationBar label must be a non-empty string')
    }
    if (!Array.isArray(props.items)) throw new TypeError('NavigationBar items must be an array')
    const ids = new Set<Key>()
    for (const item of props.items) {
        if (item == null || item.id == null) throw new TypeError('Each navigation item requires an id')
        if (item.label == null) throw new TypeError('Each navigation item requires a label')
        if (item.to == null) throw new TypeError('Each navigation item requires a destination')
        if (isExternalDestination(item.to)) {
            if (typeof item.to.href !== 'string' || item.to.href.trim() === '') {
                throw new TypeError('External navigation item requires a non-blank href')
            }
            if (item.exact != null) {
                throw new TypeError('External navigation item cannot use exact route matching')
            }
        }
        if (ids.has(item.id)) throw new Error(`Duplicate navigation item id: ${String(item.id)}`)
        if (item.onClick != null && typeof item.onClick !== 'function') {
            throw new TypeError('Navigation item onClick must be a function')
        }
        ids.add(item.id)
    }
}
